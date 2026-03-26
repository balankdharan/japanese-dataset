// ─────────────────────────────────────────────────────
//  step1_fix_vocab.js
//  Reads n4.csv → cleans → saves n4_raw.json
//  Handles semicolon words: "いい; よい" → splits them
//  Run: node step1_fix_vocab.js
// ─────────────────────────────────────────────────────

const fs = require("fs");

const INPUT_FILE = "./n4.csv";
const OUTPUT_FILE = "./output/n4_raw.json";

// ── Parse CSV (handles commas inside quotes) ──────────
function parseCSV(content) {
  const lines = content.trim().split("\n");

  // skip header row
  const dataLines = lines[0].startsWith("expression") ? lines.slice(1) : lines;

  return dataLines.map((line) => {
    const values = [];
    let current = "";
    let insideQuotes = false;

    for (const char of line) {
      if (char === '"') {
        insideQuotes = !insideQuotes;
      } else if (char === "," && !insideQuotes) {
        values.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    values.push(current.trim());

    return {
      expression: values[0] || "",
      reading: values[1] || "",
      meaning: values[2] || "",
      tags: values[3] || "",
    };
  });
}

// ── Detect grammar pattern words (～ prefix) ──────────
function isGrammarPattern(word) {
  return (
    word.startsWith("～") || word.startsWith("お～") || word.includes("～")
  );
}

// ── Clean one entry ───────────────────────────────────
// Returns ONE or MORE entries (semicolon words split into multiple)
function cleanEntry(raw, index) {
  const word = raw.expression?.trim() || "";
  const reading = raw.reading?.trim() || "";

  // split meanings by comma, clean each one
  const meanings = raw.meaning
    ? raw.meaning
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean)
    : [];

  // skip broken or empty entries
  if (!word || !meanings.length) return [];

  // ── Handle grammar pattern words (check FIRST) ──────
  // Must be before semicolon check — e.g. ～ころ; ～ごろ has both
  if (isGrammarPattern(word)) {
    return [
      {
        id: index + 1,
        word,
        all_forms: [word],
        reading,
        all_readings: [reading],
        meanings,
        level: "N4",
        type: "grammar_pattern",
        sentences: [],
      },
    ];
  }

  // ── Handle semicolon words: "いい; よい" ─────────────
  if (word.includes(";") || reading.includes(";")) {
    const wordForms = word
      .split(";")
      .map((w) => w.trim())
      .filter(Boolean);
    const readingForms = reading
      .split(";")
      .map((r) => r.trim())
      .filter(Boolean);
    return [
      {
        id: index + 1,
        word: wordForms[0],
        all_forms: wordForms,
        reading: readingForms[0],
        all_readings: readingForms,
        meanings,
        level: "N4",
        type: "word",
        sentences: [],
      },
    ];
  }

  // ── Normal word ───────────────────────────────────────
  return [
    {
      id: index + 1,
      word,
      all_forms: [word],
      reading,
      all_readings: [reading],
      meanings,
      level: "N4",
      type: "word",
      sentences: [],
    },
  ];
}

// ── Main ──────────────────────────────────────────────
function main() {
  if (!fs.existsSync("./output")) fs.mkdirSync("./output");

  const content = fs.readFileSync(INPUT_FILE, "utf-8");
  const rows = parseCSV(content);

  console.log(`📋 Read ${rows.length} rows from ${INPUT_FILE}\n`);

  const results = [];
  let skipped = 0;
  let semicolonWords = 0;
  let grammarPatterns = 0;

  rows.forEach((row, i) => {
    const entries = cleanEntry(row, i);

    if (entries.length === 0) {
      console.log(
        `⚠️  Skipped row ${i + 1}: "${row.expression}" — missing data`,
      );
      skipped++;
      return;
    }

    entries.forEach((entry) => {
      results.push(entry);
      if (entry.all_forms.length > 1) semicolonWords++;
      if (entry.type === "grammar_pattern") grammarPatterns++;
    });
  });

  // Re-assign IDs cleanly after all processing
  results.forEach((e, i) => {
    e.id = i + 1;
  });

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(results, null, 2));

  console.log(`✅ ${results.length} entries cleaned`);
  console.log(`🔀 ${semicolonWords} semicolon words (multiple forms stored)`);
  console.log(`📌 ${grammarPatterns} grammar pattern words (～ type)`);
  console.log(`⚠️  ${skipped} entries skipped`);
  console.log(`📁 Saved to: ${OUTPUT_FILE}`);

  // preview first 5
  console.log("\n── Preview (first 5 entries) ──────────────");
  results.slice(0, 5).forEach((e) => {
    const forms =
      e.all_forms.length > 1 ? ` [forms: ${e.all_forms.join(", ")}]` : "";
    console.log(
      `${e.id}. ${e.word} (${e.reading}) → ${e.meanings.join(", ")}${forms} [${e.type}]`,
    );
  });

  console.log("\n👉 Next: node step2_parse_jmdict.js");
}

main();
