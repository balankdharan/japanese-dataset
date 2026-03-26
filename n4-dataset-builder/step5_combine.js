// ─────────────────────────────────────────────────────
//  step5_combine.js
//  Combines n4_with_sentences + grammar_patterns
//  Adds subtype to grammar patterns
//  Saves final n4_complete.json
//  Run: node step5_combine.js
// ─────────────────────────────────────────────────────

const fs = require("fs");

const WITH_SENTENCES = "./output/n4_with_sentences.json";
const GRAMMAR_FILE = "./output/n4_grammar_patterns.json";
const OUTPUT_FILE = "./output/n4_complete.json";

// ── Subtype map ───────────────────────────────────────
const SUBTYPE_MAP = {
  // counter — things
  "～本": "counter",
  "～枚": "counter",
  "～冊": "counter",
  "～個": "counter",
  "～台": "counter",
  "～匹": "counter",
  "～杯": "counter",
  "～回": "counter",
  "～度": "counter",
  "～番": "counter",
  "～階": "counter",
  // counter — people
  "～人": "counter",
  // counter — age
  "～歳": "counter",
  // time
  "～時": "time",
  "～時間": "time",
  "～分": "time",
  "～週間": "time",
  "～か月": "time",
  "～年": "time",
  "～月": "time",
  "～日": "time",
  "～ころ; ～ごろ": "time",
  "～中": "time",
  // suffix
  "～さん": "suffix",
  "～たち": "suffix",
  "～がる": "suffix",
  "～すぎ": "suffix",
  "～ずつ": "suffix",
  "～だけ": "suffix",
  "～など": "suffix",
  "～側": "suffix",
  "～語": "suffix",
  "～屋": "suffix",
  "～前": "suffix",
  "～くらい; ぐらい": "suffix",
  // prefix
  "お～": "prefix",
  "何～": "prefix",
  // currency
  "～円": "currency",
};

function getSubtype(word) {
  return SUBTYPE_MAP[word] || "suffix"; // default to suffix if unknown
}

// ── Main ──────────────────────────────────────────────
function main() {
  const withSentences = JSON.parse(fs.readFileSync(WITH_SENTENCES, "utf-8"));
  const grammarList = JSON.parse(fs.readFileSync(GRAMMAR_FILE, "utf-8"));

  console.log(`📋 Words with sentences : ${withSentences.length}`);
  console.log(`📌 Grammar patterns     : ${grammarList.length}\n`);

  // Add subtype to each grammar pattern
  const enrichedGrammar = grammarList.map((entry) => ({
    ...entry,
    subtype: getSubtype(entry.word),
  }));

  // Log subtype breakdown
  const subtypeCounts = {};
  enrichedGrammar.forEach((e) => {
    subtypeCounts[e.subtype] = (subtypeCounts[e.subtype] || 0) + 1;
  });

  console.log("📌 Grammar pattern subtypes:");
  Object.entries(subtypeCounts).forEach(([subtype, count]) => {
    console.log(`   ${subtype.padEnd(12)} → ${count}`);
  });
  console.log();

  // Combine both lists
  const combined = [...withSentences, ...enrichedGrammar];

  // Sort by original id
  combined.sort((a, b) => a.id - b.id);

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(combined, null, 2));

  console.log(`✅ Combined total       : ${combined.length}`);
  console.log(`📁 Saved to: ${OUTPUT_FILE}`);
  console.log("\n👉 Next: node step6_difficulty.js");
}

main();
