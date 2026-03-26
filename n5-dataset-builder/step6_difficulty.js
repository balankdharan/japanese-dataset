// ─────────────────────────────────────────────────────
//  step6_difficulty.js
//  Adds kanji_frequency_difficulty + kanji_usage_difficulty
//  Adds kanji_in_n5_list flag
//  Adds single_sentence (easiest sentence)
//  Kana-only words get null for both difficulty scores
//  Run: node step6_difficulty.js
// ─────────────────────────────────────────────────────

const fs = require("fs");

const INPUT_FILE = "./output/n5_complete.json";
const KANJI_FILE = "../jlpt-kanji.json";
const OUTPUT_FILE = "./output/n5_final.json";

// ── Extract kanji characters from a string ────────────
function extractKanji(text) {
  return text.match(/[\u4e00-\u9faf\u3400-\u4dbf]/g) || [];
}

// ── Sentence easiness score (lower = easier) ─────────
function sentenceScore(sentence) {
  const ja = sentence.ja || "";
  const charCount = ja.length;
  const kanjiCount = extractKanji(ja).length;
  return charCount * 0.6 + kanjiCount * 2;
}

// ── Pick the single easiest sentence ───────────────────
function pickEasiest(sentences, n = 1) {
  if (!sentences || sentences.length === 0) return [];
  return sentences
    .filter((s) => s.ja && s.en)
    .map((s) => ({ ...s, _score: sentenceScore(s) }))
    .sort((a, b) => a._score - b._score)
    .slice(0, n)
    .map(({ _score, ...rest }) => rest);
}

// ── kanji_frequency_difficulty (1-10) ────────────────────
// Based on how rare the kanji is in general Japanese text
// Lower frequency number = more common = easier
// Kana-only words → null
function difficultyByFrequency(entry, kanjiMap) {
  if (entry.type === "grammar_pattern") return null;

  const word = entry.word || "";
  const kanji = extractKanji(word);

  if (kanji.length === 0) return null; // kana only → no kanji signal

  let total = 0;
  for (const k of kanji) {
    const freq = kanjiMap.get(k)?.frequency;
    if (!freq) total += 4;
    else if (freq <= 50) total += 1;
    else if (freq <= 200) total += 2;
    else if (freq <= 500) total += 3;
    else total += 4;
  }

  const avg = total / kanji.length;
  let score = Math.round(avg * 2.2);

  // multi-kanji bump
  if (kanji.length === 2) score += 1;
  if (kanji.length >= 3) score += 2;

  return Math.max(1, Math.min(10, score));
}

// ── kanji_usage_difficulty (1-10) ────────────────────────
// Based on how many vocabulary words use this kanji (used_in)
// High used_in = kanji appears in many words = worth learning = easier
// Kana-only words → null
function difficultyByUsage(entry, kanjiMap) {
  if (entry.type === "grammar_pattern") return null;

  const word = entry.word || "";
  const kanji = extractKanji(word);

  if (kanji.length === 0) return null; // kana only → no kanji signal

  let total = 0;
  for (const k of kanji) {
    const usedIn = kanjiMap.get(k)?.used_in || 0;
    // inverse: more used_in = easier (lower score)
    if (usedIn >= 1500) total += 1;
    else if (usedIn >= 800) total += 2;
    else if (usedIn >= 400) total += 3;
    else if (usedIn >= 150) total += 4;
    else if (usedIn >= 50) total += 5;
    else total += 6;
  }

  const avg = total / kanji.length;
  let score = Math.round(avg * 1.5);

  // multi-kanji bump
  if (kanji.length === 2) score += 1;
  if (kanji.length >= 3) score += 2;

  return Math.max(1, Math.min(10, score));
}

// ── kanji_in_n5_list flag ──────────────────────────────────
// true only if ALL kanji in the word are N5 level
// kana-only words → false (no kanji present)
function checkN5Kanji(entry, kanjiMap) {
  if (entry.type === "grammar_pattern") return false;

  const word = entry.word || "";
  const kanji = extractKanji(word);

  if (kanji.length === 0) return false;

  return kanji.every((k) => {
    const data = kanjiMap.get(k);
    return data && data.jlpt === "N5";
  });
}

// ── Main ──────────────────────────────────────────────
function main() {
  console.log("📂 Loading jlpt-kanji.json...");
  const kanjiList = JSON.parse(fs.readFileSync(KANJI_FILE, "utf-8"));
  const kanjiMap = new Map();
  kanjiList.forEach((k) => kanjiMap.set(k.kanji, k));
  console.log(`✅ Loaded ${kanjiMap.size} kanji entries\n`);

  const data = JSON.parse(fs.readFileSync(INPUT_FILE, "utf-8"));
  console.log(`📋 Processing ${data.length} N5 entries...\n`);

  const result = data.map((entry) => {
    // remove old single difficulty field if present
    const { difficulty, ...rest } = entry;

    return {
      ...rest,
      kanji_frequency_difficulty: difficultyByFrequency(entry, kanjiMap),
      kanji_usage_difficulty: difficultyByUsage(entry, kanjiMap),
      kanji_in_n5_list: checkN5Kanji(entry, kanjiMap),
      single_sentence: pickEasiest(entry.sentences, 1)[0] || null,
    };
  });

  // ── Stats ─────────────────────────────────────────
  const freqDist = Array(10).fill(0);
  const usageDist = Array(10).fill(0);

  result.forEach((e) => {
    if (e.type !== "word") return;
    if (e.kanji_frequency_difficulty !== null)
      freqDist[e.kanji_frequency_difficulty - 1]++;
    if (e.kanji_usage_difficulty !== null)
      usageDist[e.kanji_usage_difficulty - 1]++;
  });

  console.log("📊 kanji_frequency_difficulty distribution:");
  freqDist.forEach((count, i) => {
    const bar = "█".repeat(Math.round(count / 3));
    console.log(`   Level ${i + 1}: ${String(count).padStart(3)} ${bar}`);
  });

  console.log("\n📊 kanji_usage_difficulty distribution:");
  usageDist.forEach((count, i) => {
    const bar = "█".repeat(Math.round(count / 3));
    console.log(`   Level ${i + 1}: ${String(count).padStart(3)} ${bar}`);
  });

  const n5KanjiCount = result.filter((e) => e.kanji_in_n5_list).length;
  const kanaCount = result.filter(
    (e) => e.type === "word" && e.kanji_frequency_difficulty === null,
  ).length;

  console.log(`\n🈳 Words where ALL kanji are N5 : ${n5KanjiCount}`);
  console.log(`🈳 Kana-only words (null scores) : ${kanaCount}`);

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(result, null, 2));
  console.log(`\n✅ Done!`);
  console.log(`📁 Saved to: ${OUTPUT_FILE}`);
  console.log(`\n👉 Next: filter columns for Kaggle upload`);
}

main();
