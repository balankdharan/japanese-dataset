// Quick debug — check what JMdict returns for problematic words
const fs = require("fs");

const JMDICT_FILE = "../../JMdict_e_examp";

function decodeEntities(text) {
  return text.replace(/&[^;]+;/g, "").trim();
}

function extractEntries(xmlContent) {
  const entries = [];
  const regex = /<entry>([\s\S]*?)<\/entry>/g;
  let match;
  while ((match = regex.exec(xmlContent)) !== null) {
    entries.push(match[1]);
  }
  return entries;
}

function parseEntry(block) {
  const kanjiElements = [];
  const keleRegex = /<k_ele>([\s\S]*?)<\/k_ele>/g;
  let km;
  while ((km = keleRegex.exec(block)) !== null) {
    const m = km[1].match(/<keb>([\s\S]*?)<\/keb>/);
    if (m) kanjiElements.push(decodeEntities(m[1].trim()));
  }

  const readings = [];
  const releRegex = /<r_ele>([\s\S]*?)<\/r_ele>/g;
  let rm;
  while ((rm = releRegex.exec(block)) !== null) {
    const m = rm[1].match(/<reb>([\s\S]*?)<\/reb>/);
    if (m) readings.push(decodeEntities(m[1].trim()));
  }

  const glosses = [];
  const glossRegex = /<gloss>([\s\S]*?)<\/gloss>/g;
  let gm;
  while ((gm = glossRegex.exec(block)) !== null) {
    glosses.push(decodeEntities(gm[1].trim()));
  }

  const hasExamples = block.includes("<example>");

  return { kanjiElements, readings, glosses, hasExamples };
}

// Test words from our missing list
const testWords = [
  "かばん",
  "できる",
  "ひがし",
  "ひと",
  "へた",
  "まん",
  "ない",
  "どう",
  "どの",
];

console.log("📂 Loading JMdict...");
const xmlContent = fs.readFileSync(JMDICT_FILE, "utf-8");
const entryBlocks = extractEntries(xmlContent);
console.log(`✅ ${entryBlocks.length} entries loaded\n`);

for (const testWord of testWords) {
  console.log(`\n🔍 Searching for: ${testWord}`);
  const matches = [];

  for (const block of entryBlocks) {
    const parsed = parseEntry(block);
    const allForms = [...parsed.kanjiElements, ...parsed.readings];
    if (allForms.includes(testWord)) {
      matches.push(parsed);
    }
  }

  if (matches.length === 0) {
    console.log(`  ❌ Not found in JMdict`);
  } else {
    matches.forEach((m, i) => {
      console.log(
        `  Match ${i + 1}: kanji=[${m.kanjiElements.join(", ")}] reading=[${m.readings.join(", ")}]`,
      );
      console.log(`           meanings=[${m.glosses.slice(0, 3).join(", ")}]`);
      console.log(`           hasExamples=${m.hasExamples}`);
    });
  }
}
