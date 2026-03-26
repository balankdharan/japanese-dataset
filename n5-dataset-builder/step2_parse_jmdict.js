// ─────────────────────────────────────────────────────
//  step2_parse_jmdict.js
//  Reads JMdict_e_examp XML
//  Looks up each N5 word → extracts full data
//  Handles semicolon words (tries all_forms)
//  Skips grammar patterns
//  Adds primary_meanings (top 3) + all_meanings
//
//  Output 1 → output/n5_with_sentences.json
//  Output 2 → output/n5_no_sentences.json
//  Output 3 → output/n5_grammar_patterns.json
//
//  Run: node step2_parse_jmdict.js
// ─────────────────────────────────────────────────────

const fs = require("fs");

const VOCAB_FILE = "./output/n5_raw.json";
const JMDICT_FILE = "../JMdict_e_examp";
const OUT_MATCHED = "./output/n5_with_sentences.json";
const OUT_EMPTY = "./output/n5_no_sentences.json";
const OUT_GRAMMAR = "./output/n5_grammar_patterns.json";

// ── Decode XML entities ───────────────────────────────
const ENTITY_MAP = {
  "&n;": "noun",
  "&v1;": "verb (ichidan)",
  "&v5r;": "verb (godan-ru)",
  "&v5k;": "verb (godan-ku)",
  "&v5g;": "verb (godan-gu)",
  "&v5s;": "verb (godan-su)",
  "&v5t;": "verb (godan-tsu)",
  "&v5n;": "verb (godan-nu)",
  "&v5b;": "verb (godan-bu)",
  "&v5m;": "verb (godan-mu)",
  "&v5u;": "verb (godan-u)",
  "&adj-i;": "adjective (i)",
  "&adj-na;": "adjective (na)",
  "&adv;": "adverb",
  "&pn;": "pronoun",
  "&prt;": "particle",
  "&conj;": "conjunction",
  "&int;": "interjection",
  "&exp;": "expression",
  "&aux-v;": "auxiliary verb",
  "&vs;": "noun or verb taking suru",
  "&vk;": "verb (kuru)",
  "&ok;": "old/rare kanji",
  "&rK;": "rare kanji form",
  "&uk;": "usually kana",
  "&col;": "colloquial",
  "&euph;": "euphemism",
  "&sl;": "slang",
  "&id;": "idiomatic",
};

function decodeEntities(text) {
  let result = text;
  for (const [entity, label] of Object.entries(ENTITY_MAP)) {
    const escaped = entity.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    result = result.replace(new RegExp(escaped, "g"), label);
  }
  result = result.replace(/&[^;]+;/g, "");
  return result.trim();
}

// ── XML helpers ───────────────────────────────────────
function extractEntries(xmlContent) {
  const entries = [];
  const regex = /<entry>([\s\S]*?)<\/entry>/g;
  let match;
  while ((match = regex.exec(xmlContent)) !== null) {
    entries.push(match[1]);
  }
  return entries;
}

function getTag(block, tag) {
  const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`));
  return match ? decodeEntities(match[1].trim()) : null;
}

function getAllTags(block, tag) {
  const results = [];
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "g");
  let match;
  while ((match = regex.exec(block)) !== null) {
    results.push(decodeEntities(match[1].trim()));
  }
  return results;
}

function getTagWithAttr(block, tag, attr) {
  const results = [];
  const regex = new RegExp(
    `<${tag}[^>]*${attr}="([^"]*)"[^>]*>([\\s\\S]*?)<\\/${tag}>`,
    "g",
  );
  let match;
  while ((match = regex.exec(block)) !== null) {
    results.push({ attr: match[1], text: match[2].trim() });
  }
  return results;
}

// ── Parse one <entry> block ───────────────────────────
function parseEntry(block) {
  const kanjiElements = [];
  const keleRegex = /<k_ele>([\s\S]*?)<\/k_ele>/g;
  let km;
  while ((km = keleRegex.exec(block)) !== null) {
    const keb = getTag(km[1], "keb");
    if (keb) kanjiElements.push(keb);
  }

  const readings = [];
  const releRegex = /<r_ele>([\s\S]*?)<\/r_ele>/g;
  let rm;
  while ((rm = releRegex.exec(block)) !== null) {
    const reb = getTag(rm[1], "reb");
    if (reb) readings.push(reb);
  }

  const senses = [];
  const senseRegex = /<sense>([\s\S]*?)<\/sense>/g;
  let sm;
  while ((sm = senseRegex.exec(block)) !== null) {
    const senseBlock = sm[1];
    const glosses = getAllTags(senseBlock, "gloss");
    const posList = getAllTags(senseBlock, "pos").filter((p) => p !== "");

    const examples = [];
    const exRegex = /<example>([\s\S]*?)<\/example>/g;
    let ex;
    while ((ex = exRegex.exec(senseBlock)) !== null) {
      const sentences = getTagWithAttr(ex[1], "ex_sent", "xml:lang");
      const jpn = sentences.find((s) => s.attr === "jpn")?.text || "";
      const eng = sentences.find((s) => s.attr === "eng")?.text || "";
      if (jpn && eng) examples.push({ ja: jpn, en: eng });
    }

    if (glosses.length > 0) {
      senses.push({ pos: posList, glosses, examples });
    }
  }

  return {
    word: kanjiElements[0] || readings[0] || "",
    allForms: kanjiElements,
    reading: readings[0] || "",
    allReadings: readings,
    senses,
  };
}

// ── Build lookup map — stores ALL matches per key ─────
function buildLookupMap(entries) {
  console.log("🔍 Building lookup map from JMdict...");
  const map = new Map();

  for (const block of entries) {
    const parsed = parseEntry(block);
    if (!parsed.word) continue;
    for (const form of parsed.allForms) {
      if (!map.has(form)) map.set(form, []);
      map.get(form).push(parsed);
    }
    for (const reading of parsed.allReadings) {
      if (!map.has(reading)) map.set(reading, []);
      map.get(reading).push(parsed);
    }
  }

  console.log(`✅ Lookup map built: ${map.size} keys\n`);
  return map;
}

// Pick best match — prefer entry with examples, fallback to first
function bestMatch(candidates) {
  if (!candidates || candidates.length === 0) return null;
  const withExamples = candidates.find((m) =>
    m.senses.some((s) => s.examples.length > 0),
  );
  return withExamples || candidates[0];
}

// ── Build result from a JMdict match ─────────────────
function buildResult(entry, match) {
  const allSentences = match.senses.flatMap((s) => s.examples);

  // all_meanings — every gloss from every sense
  const allMeanings = match.senses.flatMap((s) => s.glosses);

  // primary_meanings — first 3 meanings by sense order
  const primaryMeanings = allMeanings.slice(0, 3);

  const cleanSenses = match.senses.map((s) => ({
    pos: s.pos,
    meanings: s.glosses,
    examples: s.examples,
  }));

  return {
    id: entry.id,
    word: match.word || entry.word,
    all_forms: entry.all_forms,
    reading: match.reading || entry.reading,
    all_readings: entry.all_readings,
    level: "N5",
    type: entry.type,
    primary_meanings: primaryMeanings,
    all_meanings: allMeanings,
    senses: cleanSenses,
    sentences: allSentences,
  };
}

// ── Main ──────────────────────────────────────────────
function main() {
  if (!fs.existsSync("./output")) fs.mkdirSync("./output");

  const vocab = JSON.parse(fs.readFileSync(VOCAB_FILE, "utf-8"));
  console.log(`📋 Loaded ${vocab.length} N5 words\n`);

  console.log("📂 Loading JMdict_e_examp (large file, please wait)...");
  const xmlContent = fs.readFileSync(JMDICT_FILE, "utf-8");
  const entryBlocks = extractEntries(xmlContent);
  console.log(`✅ Found ${entryBlocks.length} entries in JMdict\n`);

  const lookup = buildLookupMap(entryBlocks);

  console.log(`📋 Matching N5 words to JMdict...\n`);

  const withSentences = [];
  const noSentences = [];
  const grammarList = [];

  for (const entry of vocab) {
    // ── Grammar patterns → separate file, no lookup ───
    if (entry.type === "grammar_pattern") {
      grammarList.push({
        id: entry.id,
        word: entry.word,
        all_forms: entry.all_forms,
        reading: entry.reading,
        all_readings: entry.all_readings,
        level: "N5",
        type: "grammar_pattern",
        primary_meanings: entry.meanings.slice(0, 3),
        all_meanings: entry.meanings,
        senses: [],
        sentences: [],
      });
      console.log(
        `📌 [${entry.id}] ${entry.word} → grammar pattern, skipped lookup`,
      );
      continue;
    }

    // ── Smart lookup strategy ─────────────────────────
    // If the CSV word is kana-only → search by reading first
    // This avoids matching wrong kanji entries (e.g. かばん → 下番 instead of 鞄)
    const isKanaWord = /^[\u3040-\u309f\u30a0-\u30ff]+$/.test(entry.word);

    let match = null;

    if (isKanaWord) {
      // kana word → try readings first, then forms
      for (const reading of entry.all_readings) {
        const candidates = lookup.get(reading);
        if (candidates) {
          match = bestMatch(candidates);
          break;
        }
      }
      if (!match) {
        for (const form of entry.all_forms) {
          const candidates = lookup.get(form);
          if (candidates) {
            match = bestMatch(candidates);
            break;
          }
        }
      }
    } else {
      // kanji word → try kanji forms first, then readings
      for (const form of entry.all_forms) {
        const candidates = lookup.get(form);
        if (candidates) {
          match = bestMatch(candidates);
          break;
        }
      }
      if (!match) {
        for (const reading of entry.all_readings) {
          const candidates = lookup.get(reading);
          if (candidates) {
            match = bestMatch(candidates);
            break;
          }
        }
      }
    }

    if (!match) {
      noSentences.push({
        id: entry.id,
        word: entry.word,
        all_forms: entry.all_forms,
        reading: entry.reading,
        all_readings: entry.all_readings,
        level: "N5",
        type: entry.type,
        primary_meanings: entry.meanings.slice(0, 3),
        all_meanings: entry.meanings,
        senses: [],
        sentences: [],
      });
      console.log(`⚠️  [${entry.id}] ${entry.word} — not found in JMdict`);
      continue;
    }

    const result = buildResult(entry, match);

    if (result.sentences.length > 0) {
      withSentences.push(result);
      console.log(
        `✅ [${entry.id}] ${entry.word} → ${result.sentences.length} sentence(s)`,
      );
    } else {
      noSentences.push(result);
      console.log(`⚠️  [${entry.id}] ${entry.word} → found but no sentences`);
    }
  }

  // Save all 3 files
  fs.writeFileSync(OUT_MATCHED, JSON.stringify(withSentences, null, 2));
  fs.writeFileSync(OUT_EMPTY, JSON.stringify(noSentences, null, 2));
  fs.writeFileSync(OUT_GRAMMAR, JSON.stringify(grammarList, null, 2));

  console.log("\n─────────────────────────────────────────────");
  console.log(`✅ Words WITH sentences  : ${withSentences.length}`);
  console.log(`⚠️  Words WITHOUT sentences: ${noSentences.length}`);
  console.log(`📌 Grammar patterns      : ${grammarList.length}`);
  console.log(`📁 ${OUT_MATCHED}`);
  console.log(`📁 ${OUT_EMPTY}`);
  console.log(`📁 ${OUT_GRAMMAR}`);
  console.log(`\n👉 Next: node step3_backup_sentences.js`);
}

main();
