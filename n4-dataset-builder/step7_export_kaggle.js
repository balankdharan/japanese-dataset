// ─────────────────────────────────────────────────────
//  step7_export_kaggle.js
//  Exports filtered CSV + trimmed JSON for Kaggle
//  Run: node step7_export_kaggle.js
// ─────────────────────────────────────────────────────

const fs = require("fs");

const INPUT_FILE = "./output/n4_final.json";
const OUT_CSV = "./output/kaggle/n4_vocabulary.csv";
const OUT_JSON = "./output/kaggle/n4_vocabulary.json";

// ── Ensure output folder exists ───────────────────────
if (!fs.existsSync("./output/kaggle")) {
  fs.mkdirSync("./output/kaggle", { recursive: true });
}

// ── Flatten primary_meanings array → string ───────────
function joinMeanings(arr) {
  if (!arr || arr.length === 0) return "";
  return arr.join("; ");
}

// ── Flatten single_sentence → ja | en ─────────────────
function flattenSentence(s) {
  if (!s) return { sentence_ja: "", sentence_en: "" };
  return { sentence_ja: s.ja || "", sentence_en: s.en || "" };
}

// ── Escape CSV cell (handle commas, quotes, newlines) ─
function csvCell(value) {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

// ── Build one CSV row ──────────────────────────────────
function toCSVRow(entry) {
  const { sentence_ja, sentence_en } = flattenSentence(entry.single_sentence);

  return [
    entry.id,
    entry.word,
    entry.reading,
    entry.level,
    entry.type,
    entry.subtype || "",
    joinMeanings(entry.primary_meanings),
    sentence_ja,
    sentence_en,
    entry.kanji_frequency_difficulty ?? "",
    entry.kanji_usage_difficulty ?? "",
    entry.kanji_in_n4_list ? "true" : "false",
  ]
    .map(csvCell)
    .join(",");
}

// ── Build trimmed JSON entry ───────────────────────────
function toTrimmedEntry(entry) {
  const { sentence_ja, sentence_en } = flattenSentence(entry.single_sentence);

  return {
    id: entry.id,
    word: entry.word,
    reading: entry.reading,
    level: entry.level,
    type: entry.type,
    ...(entry.subtype ? { subtype: entry.subtype } : {}),
    primary_meanings: entry.primary_meanings || [],
    sentence_ja,
    sentence_en,
    kanji_frequency_difficulty: entry.kanji_frequency_difficulty ?? null,
    kanji_usage_difficulty: entry.kanji_usage_difficulty ?? null,
    kanji_in_n4_list: entry.kanji_in_n4_list || false,
  };
}

// ── Main ──────────────────────────────────────────────
function main() {
  const data = JSON.parse(fs.readFileSync(INPUT_FILE, "utf-8"));
  console.log(`📋 Loaded ${data.length} entries\n`);

  // ── CSV ───────────────────────────────────────────
  const headers = [
    "id",
    "word",
    "reading",
    "level",
    "type",
    "subtype",
    "primary_meanings",
    "sentence_ja",
    "sentence_en",
    "kanji_frequency_difficulty",
    "kanji_usage_difficulty",
    "kanji_in_n4_list",
  ].join(",");

  const rows = data.map(toCSVRow);
  const csvOut = [headers, ...rows].join("\n");
  fs.writeFileSync(OUT_CSV, csvOut, "utf-8");

  // ── Trimmed JSON ──────────────────────────────────
  const trimmed = data.map(toTrimmedEntry);
  fs.writeFileSync(OUT_JSON, JSON.stringify(trimmed, null, 2), "utf-8");

  // ── Stats ─────────────────────────────────────────
  const words = data.filter((e) => e.type === "word").length;
  const grammar = data.filter((e) => e.type === "grammar_pattern").length;
  const withSent = data.filter((e) => e.single_sentence).length;
  const noSent = data.filter((e) => !e.single_sentence).length;

  console.log("📊 Export summary:");
  console.log(`   Total entries     : ${data.length}`);
  console.log(`   Words             : ${words}`);
  console.log(`   Grammar patterns  : ${grammar}`);
  console.log(`   With sentence     : ${withSent}`);
  console.log(`   Without sentence  : ${noSent}`);
  console.log(`\n📁 CSV  → ${OUT_CSV}`);
  console.log(`📁 JSON → ${OUT_JSON}`);
  console.log(`\n👉 Upload both files to Kaggle`);
  console.log(`👉 Upload full n4_final.json to GitHub`);
}

main();
