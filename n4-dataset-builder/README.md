# 🎌 JLPT N4 Japanese-English Vocabulary Dataset

A clean, structured Japanese-English vocabulary dataset covering all JLPT N4 level words — the entry level of the Japanese Language Proficiency Test.

The raw data was collected from multiple open sources online, processed and enriched using custom Node.js scripts, and published on Kaggle with an accompanying data analysis notebook.

---

## 📊 Dataset on Kaggle

> **[JLPT N4 Japanese-English Vocabulary with Sentences & Kanji Difficulty](https://www.kaggle.com/datasets/balankdharan7/jlpt-n4-japanese-english-vocabulary-and-more)**

---

## 📦 Output Files

| File                         | Description                                                   |
| ---------------------------- | ------------------------------------------------------------- |
| `output/n4_vocabulary.csv`   | Main dataset — 718 entries in CSV format for Kaggle           |
| `output/n4_vocabulary.json`  | Same dataset in trimmed JSON format for Kaggle                |
| `output/n4_final.json`       | Full dataset with all fields, sentences and senses for GitHub |
| `noteBook/n4_analysis.ipynb` | Data analysis and visualization notebook                      |

---

## 🗂️ Dataset Columns

| Column                       | Description                                                                                               |
| ---------------------------- | --------------------------------------------------------------------------------------------------------- |
| `id`                         | Unique entry ID                                                                                           |
| `word`                       | Japanese word (kanji or kana form)                                                                        |
| `reading`                    | Hiragana reading                                                                                          |
| `level`                      | JLPT level (N4)                                                                                           |
| `type`                       | `word` or `grammar_pattern`                                                                               |
| `subtype`                    | Grammar pattern subtype: counter, time, suffix, prefix, currency                                          |
| `primary_meanings`           | Top 3 English meanings                                                                                    |
| `sentence_ja`                | Example sentence in Japanese                                                                              |
| `sentence_en`                | Example sentence in English                                                                               |
| `kanji_frequency_difficulty` | Difficulty based on kanji rarity in Japanese text (1=easy, 10=hard). Null for kana-only words.            |
| `kanji_usage_difficulty`     | Difficulty based on how many vocabulary words use this kanji (1=easy, 10=hard). Null for kana-only words. |
| `kanji_in_n4_list`           | True if all kanji in the word are N4 level kanji                                                          |

---

## ⚙️ How the Dataset Was Built

| Step | Script                      | Description                                                                                     |
| ---- | --------------------------- | ----------------------------------------------------------------------------------------------- |
| 1    | `step1_fix_vocab.js`        | Reads and cleans `n4.csv`, handles semicolon words and grammar patterns                         |
| 2    | `step2_parse_jmdict.js`     | Parses `JMdict_e_examp` XML, matches each N4 word to its dictionary entry and example sentences |
| 3    | `step3_backup_sentences.js` | For words with no JMdict sentences, searches `jpn.txt` and `sentences.csv` as backup            |
| 4    | `step4_ai_sentences.js`     | Generates sentences for remaining words using Groq API                                          |
| 5    | `step5_combine.js`          | Combines vocabulary words and grammar patterns, adds subtypes                                   |
| 6    | `step6_difficulty.js`       | Adds kanji difficulty signals using `jlpt-kanji.json` metadata                                  |
| 7    | `step7_export_kaggle.js`    | Filters and exports CSV + trimmed JSON for Kaggle upload                                        |

---

## 🚀 Using it locally

### Explore the data

The finished dataset is already in `output/kaggle/` (`n4_vocabulary.csv` and `.json`), so you can open the analysis notebook straight away:

```bash
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
jupyter notebook noteBook/n4_analysis.ipynb
```

### Rebuild the dataset

The pipeline only needs Node.js 18+ (no `npm install`, it uses built-in modules).

1. Download the source files listed below and put them in this folder.
2. Run each step in order:

```bash
node step1_fix_vocab.js
node step2_parse_jmdict.js
node step3_backup_sentences.js
GROQ_API_KEY=gsk_your_key node step4_ai_sentences.js   # free key from console.groq.com
node step5_combine.js
node step6_difficulty.js
node step7_export_kaggle.js
```

Step 4 uses the Groq API to write example sentences for the few words that have none in Tatoeba or ManyThings. On Windows PowerShell, set the key first with `$env:GROQ_API_KEY="gsk_your_key"`.

Output files will be saved in the `output/` folder.

---

## 📥 Required Source Files (not included due to size)

Download these files and place them in the `root` folder:

| File              | Source                                           |
| ----------------- | ------------------------------------------------ |
| `JMdict_e_examp`  | https://www.edrdg.org/jmdict                     |
| `sentences.csv`   | https://tatoeba.org/downloads                    |
| `jpn.txt`         | https://www.manythings.org/anki                  |
| `jlpt-kanji.json` | https://github.com/AnchorI/jlpt-kanji-dictionary |

Download this file and place them in the `n4-dataset-builder` folder:

| `n4.csv` | https://github.com/jamsinclair/open-anki-jlpt-decks |

---

## 📜 License

Released under **CC BY-SA 4.0**.

### Data Sources & Attribution

- JLPT vocabulary list by [jamsinclair](https://github.com/jamsinclair/open-anki-jlpt-decks)
- JMdict by the Electronic Dictionary Research and Development Group — https://www.edrdg.org (CC BY-SA 4.0)
- Example sentences from Tatoeba Project — https://tatoeba.org (CC BY 2.0 FR)
- Sentence pairs from ManyThings.org — https://www.manythings.org/anki (CC BY 2.0 FR)
- Kanji metadata from [AnchorI/jlpt-kanji-dictionary](https://github.com/AnchorI/jlpt-kanji-dictionary)
