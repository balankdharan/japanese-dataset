// ─────────────────────────────────────────────────────
//  test_difficulty.js
//  Tests difficulty formula against benchmark words
//  Run: node test_difficulty.js
// ─────────────────────────────────────────────────────

const fs = require("fs");
const kanjiList = JSON.parse(fs.readFileSync("../../jlpt-kanji.json", "utf-8"));
const kanjiMap = new Map();
kanjiList.forEach((k) => kanjiMap.set(k.kanji, k));

function extractKanji(text) {
  return text.match(/[\u4e00-\u9faf\u3400-\u4dbf]/g) || [];
}

const testWords = [
  { word: "水", reading: "みず", pos: "" },
  { word: "はい", reading: "はい", pos: "" },
  { word: "猫", reading: "ねこ", pos: "noun" },
  { word: "食べる", reading: "たべる", pos: "verb ichidan" },
  { word: "学校", reading: "がっこう", pos: "noun" },
  { word: "勉強", reading: "べんきょう", pos: "noun" },
  { word: "電話", reading: "でんわ", pos: "noun" },
  { word: "図書館", reading: "としょかん", pos: "noun" },
];

// ── Score by frequency (how rare kanji is in real Japanese) ──
function scoreByFrequency(word, pos) {
  const kanji = extractKanji(word);
  const isKana = /^[\u3040-\u309f\u30a0-\u30ff]+$/.test(word);
  const len = word.length;

  if (isKana || kanji.length === 0) {
    if (len <= 2) return 1;
    if (len <= 4) return 2;
    return 3;
  }

  let total = 0;
  for (const k of kanji) {
    const freq = kanjiMap.get(k)?.frequency;
    if (!freq) total += 4;
    else if (freq <= 50) total += 1;
    else if (freq <= 200) total += 2;
    else if (freq <= 500) total += 3;
    else total += 4;
  }

  let score = Math.round((total / kanji.length) * 1.8);
  if (kanji.length === 2) score += 1;
  if (kanji.length >= 3) score += 2;
  if (pos.includes("godan")) score += 1;
  if (pos.includes("adjective")) score += 1;
  return Math.max(1, Math.min(10, score));
}

// ── Score by usage (how many words use this kanji) ──
// high used_in = kanji appears in many words = worth learning = easier
function scoreByUsage(word, pos) {
  const kanji = extractKanji(word);
  const isKana = /^[\u3040-\u309f\u30a0-\u30ff]+$/.test(word);
  const len = word.length;

  if (isKana || kanji.length === 0) {
    if (len <= 2) return 1;
    if (len <= 4) return 2;
    return 3;
  }

  let total = 0;
  for (const k of kanji) {
    const usedIn = kanjiMap.get(k)?.used_in || 0;
    // more used_in = easier (inverse relationship)
    if (usedIn >= 1000) total += 1;
    else if (usedIn >= 500) total += 2;
    else if (usedIn >= 200) total += 3;
    else if (usedIn >= 100) total += 4;
    else total += 5;
  }

  let score = Math.round((total / kanji.length) * 1.6);
  if (kanji.length === 2) score += 1;
  if (kanji.length >= 3) score += 2;
  return Math.max(1, Math.min(10, score));
}

// ── Overall = average of both ─────────────────────────
function scoreOverall(word, pos) {
  const byFreq = scoreByFrequency(word, pos);
  const byUsage = scoreByUsage(word, pos);
  return Math.round((byFreq + byUsage) / 2);
}

console.log("🧪 Testing difficulty scores\n");
console.log(
  "Word".padEnd(10) + "Frequency".padEnd(12) + "Usage".padEnd(8) + "Overall",
);
console.log("─".repeat(40));

testWords.forEach((w) => {
  const f = scoreByFrequency(w.word, w.pos);
  const u = scoreByUsage(w.word, w.pos);
  const o = scoreOverall(w.word, w.pos);
  console.log(
    `${w.word.padEnd(10)}${String(f).padEnd(12)}${String(u).padEnd(8)}${o}`,
  );
});
