// ─────────────────────────────────────────────────────
//  step3_backup_sentences.js
//  For words with no JMdict sentences:
//  Search jpn.txt (JP+EN pairs) first
//  Then sentences.csv (Tatoeba, JP only)
//  Saves updated n5_with_sentences.json
//  Run: node step3_backup_sentences.js
// ─────────────────────────────────────────────────────

const fs = require("fs");

const NO_SENTENCES_FILE = "./output/n5_no_sentences.json";
const WITH_SENTENCES_FILE = "./output/n5_with_sentences.json";
const JPN_FILE = "../jpn.txt";
const TATOEBA_FILE = "../sentences.csv";
const OUTPUT_FILE = "./output/n5_with_sentences.json";
const REMAINING_FILE = "./output/n5_still_missing.json";

// ── Load jpn.txt (EN TAB JP TAB attribution) ─────────
function loadJpn(filePath) {
  console.log("📂 Loading jpn.txt...");
  const content = fs.readFileSync(filePath, "utf-8");
  const lines = content.trim().split("\n");
  const pairs = [];

  for (const line of lines) {
    const parts = line.split("\t");
    const en = parts[0]?.trim() || "";
    const ja = parts[1]?.trim() || "";
    if (ja && en && /[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf]/.test(ja)) {
      pairs.push({ ja, en });
    }
  }

  console.log(`✅ Loaded ${pairs.length} JP+EN pairs\n`);
  return pairs;
}

// ── Load sentences.csv line by line (file too large for readFileSync) ──
function loadTatoeba(filePath) {
  console.log("📂 Loading sentences.csv (Tatoeba) line by line...");
  const readline = require("readline");
  const fsStream = require("fs");
  const jpn = [];

  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: fsStream.createReadStream(filePath, { encoding: "utf-8" }),
      crlfDelay: Infinity,
    });

    rl.on("line", (line) => {
      const parts = line.split("\t");
      const lang = parts[1]?.trim() || "";
      const text = parts[2]?.trim() || "";
      if (lang === "jpn" && text) {
        jpn.push({ ja: text, en: "" });
      }
    });

    rl.on("close", () => {
      console.log(`✅ Loaded ${jpn.length} Japanese sentences\n`);
      resolve(jpn);
    });
  });
}

// ── Search sentences for a word ───────────────────────
// tries word form first, then reading, then kana variants
function findSentences(entry, pool) {
  const searchTerms = [
    entry.word,
    entry.reading,
    ...entry.all_forms,
    ...entry.all_readings,
  ]
    .filter(Boolean)
    .filter((t) => !t.includes("～")) // skip grammar pattern terms
    .map((t) => t.replace(/する$/, "")); // コピーする → コピー
  // deduplicate
  const terms = [...new Set(searchTerms)];

  return pool.filter((s) =>
    terms.some((term) => term.length > 1 && s.ja.includes(term)),
  );
}

// ── Main ──────────────────────────────────────────────
async function main() {
  // Load files
  const noSentences = JSON.parse(fs.readFileSync(NO_SENTENCES_FILE, "utf-8"));
  const withSentences = JSON.parse(
    fs.readFileSync(WITH_SENTENCES_FILE, "utf-8"),
  );

  console.log(`📋 ${noSentences.length} words need backup sentences\n`);

  const jpnPairs = loadJpn(JPN_FILE);
  const tatoeba = await loadTatoeba(TATOEBA_FILE);

  const recovered = [];
  const stillEmpty = [];

  for (const entry of noSentences) {
    process.stdout.write(`🔍 ${entry.word} (${entry.reading}) ... `);

    // Search jpn.txt first (has EN translations)
    const jpnMatches = findSentences(entry, jpnPairs);

    if (jpnMatches.length > 0) {
      recovered.push({
        ...entry,
        sentences: jpnMatches,
        sentence_source: "jpn.txt",
      });
      console.log(`✅ jpn.txt → ${jpnMatches.length} sentence(s)`);
      continue;
    }

    // Search Tatoeba (JP only, no EN)
    const tatMatches = findSentences(entry, tatoeba);

    if (tatMatches.length > 0) {
      recovered.push({
        ...entry,
        sentences: tatMatches,
        sentence_source: "tatoeba",
      });
      console.log(`✅ tatoeba → ${tatMatches.length} sentence(s)`);
      continue;
    }

    // Still nothing
    stillEmpty.push(entry);
    console.log(`❌ not found in any source`);
  }

  // Merge recovered into withSentences
  const finalWithSentences = [...withSentences, ...recovered];

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(finalWithSentences, null, 2));
  fs.writeFileSync(REMAINING_FILE, JSON.stringify(stillEmpty, null, 2));

  console.log("\n─────────────────────────────────────────────");
  console.log(`✅ Recovered from backup : ${recovered.length}`);
  console.log(`❌ Still missing         : ${stillEmpty.length}`);
  console.log(`📁 ${OUTPUT_FILE}`);
  console.log(`📁 ${REMAINING_FILE}`);

  if (stillEmpty.length > 0) {
    console.log("\n⚠️  Still missing words:");
    stillEmpty.forEach((e) => console.log(`   ${e.word} (${e.reading})`));
    console.log("\n👉 These will need AI-generated sentences");
  } else {
    console.log("\n🎉 All words have sentences!");
  }
}

main();
