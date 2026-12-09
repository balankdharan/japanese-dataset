// ─────────────────────────────────────────────────────
//  step4_ai_sentences.js
//  Generates sentences for the final missing words
//  using Grok API
//  Run: node step4_ai_sentences.js
// ─────────────────────────────────────────────────────

const fs = require("fs");

const MISSING_FILE = "./output/n4_still_missing.json";
const WITH_SENTENCES = "./output/n4_with_sentences.json";
const OUTPUT_FILE = "./output/n4_with_sentences.json";
// Free key from https://console.groq.com, e.g. GROQ_API_KEY=gsk_... node step4_ai_sentences.js
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const DELAY_MS = 600;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateSentences(word, reading, meanings) {
  const meaning = meanings.slice(0, 2).join(", ");

  const prompt = `Generate 3 simple Japanese example sentences using the word "${word}" (reading: ${reading}, meaning: ${meaning}).

Requirements:
- JLPT N4 level (very simple, beginner Japanese)
- Each sentence maximum 15 words
- Natural and commonly used
- Return ONLY a JSON array, no extra text:
[
  { "ja": "Japanese sentence 1", "en": "English translation 1" },
  { "ja": "Japanese sentence 2", "en": "English translation 2" },
  { "ja": "Japanese sentence 3", "en": "English translation 3" }
]`;

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
    }),
  });

  if (!res.ok) throw new Error(`Grok API error ${res.status}`);

  const data = await res.json();
  const text = data.choices?.[0]?.message?.content || "";
  const clean = text.replace(/```json|```/g, "").trim();

  return JSON.parse(clean);
}

async function main() {
  if (!GROQ_API_KEY) {
    console.error("Set GROQ_API_KEY first, e.g. GROQ_API_KEY=gsk_... node step4_ai_sentences.js");
    process.exit(1);
  }
  const missing = JSON.parse(fs.readFileSync(MISSING_FILE, "utf-8"));
  const withSentences = JSON.parse(fs.readFileSync(WITH_SENTENCES, "utf-8"));

  console.log(`📋 ${missing.length} words need AI sentences\n`);

  const recovered = [];
  const failed = [];

  for (const entry of missing) {
    process.stdout.write(
      `🤖 Generating for: ${entry.word} (${entry.reading}) ... `,
    );

    try {
      const sentences = await generateSentences(
        entry.word,
        entry.reading,
        entry.all_meanings,
      );

      recovered.push({
        ...entry,
        sentences,
        sentence_source: "ai_generated",
      });

      console.log(`✅ ${sentences.length} sentences generated`);
      await sleep(DELAY_MS);
    } catch (err) {
      console.log(`❌ Failed: ${err.message}`);
      failed.push(entry);
    }
  }

  // Merge into withSentences
  const final = [...withSentences, ...recovered];
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(final, null, 2));

  console.log("\n─────────────────────────────────────────────");
  console.log(`✅ AI generated : ${recovered.length}`);
  console.log(`❌ Failed       : ${failed.length}`);
  console.log(`📁 ${OUTPUT_FILE}`);

  if (failed.length === 0) {
    console.log("\n🎉 All N4 words now have sentences!");
    console.log(`📊 Total words with sentences: ${final.length}`);
    console.log("\n👉 Next: node step5_difficulty.js");
  }
}

main();
