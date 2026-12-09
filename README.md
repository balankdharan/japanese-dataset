# 🎌 JLPT Japanese-English Vocabulary Dataset

A clean, structured Japanese-English vocabulary dataset covering JLPT N5 to N3 level words, built from multiple open sources and processed using custom Node.js scripts.

Each level is published as a separate dataset on Kaggle with an accompanying data analysis notebook.

---

## 📂 Repository Structure

```
DATASET/
├── n5-dataset-builder/    ← N5 vocabulary pipeline + output
├── n4-dataset-builder/    ← N4 vocabulary pipeline + output
└── n3-dataset-builder/    ← coming soon
```

---

## 📊 Datasets on Kaggle

| Level | Link                                                                                                                                                                | Entries |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| N5    | [JLPT N5 Japanese-English Vocabulary with Sentences & Kanji Difficulty](https://www.kaggle.com/datasets/balankdharan7/jlpt-n5-japanese-english-vocabulary-and-more) | 718     |
| N4    | [JLPT N4 Japanese-English Vocabulary with Sentences & Kanji Difficulty](https://www.kaggle.com/datasets/balankdharan7/jlpt-n4-japanese-english-vocabulary-and-more) | 668     |
| N3    | Coming soon                                                                                                                                                         | —       |

---

## 💻 Using it locally

```bash
git clone https://github.com/balankdharan/japanese-dataset.git
cd japanese-dataset/n5-dataset-builder     # or n4-dataset-builder
```

- **Just the data:** the finished CSV and JSON are in `output/kaggle/`, ready to use.
- **Explore it:** `pip install -r requirements.txt`, then open `noteBook/n5_analysis.ipynb` (or `n4_analysis.ipynb`) in Jupyter.
- **Rebuild it:** download the source files below, then run the seven `node stepN_*.js` scripts in order with Node.js 18+. Step 4 needs a free Groq API key in `GROQ_API_KEY`.

Each level's own README has the full steps.

---

## 📥 Required Source Files (not included due to size)

Download these files and place them in the respective level folder before running the pipeline:

| File              | Source                                              |
| ----------------- | --------------------------------------------------- |
| `JMdict_e_examp`  | https://www.edrdg.org/jmdict                        |
| `sentences.csv`   | https://tatoeba.org/downloads                       |
| `jpn.txt`         | https://www.manythings.org/anki                     |
| `jlpt-kanji.json` | https://github.com/AnchorI/jlpt-kanji-dictionary    |
| `n5.csv, n4.csv`  | https://github.com/jamsinclair/open-anki-jlpt-decks |

---

## 🗺️ Roadmap

- [x] N5 dataset
- [x] N4 dataset
- [ ] N3 dataset
- [ ] Combined N5-N3 dataset

---

## 📜 License

All datasets are released under **CC BY-SA 4.0**.

### Data Sources & Attribution

- JLPT vocabulary list by [jamsinclair](https://github.com/jamsinclair/open-anki-jlpt-decks)
- JMdict by the Electronic Dictionary Research and Development Group — https://www.edrdg.org (CC BY-SA 4.0)
- Example sentences from Tatoeba Project — https://tatoeba.org (CC BY 2.0 FR)
- Sentence pairs from ManyThings.org — https://www.manythings.org/anki (CC BY 2.0 FR)
- Kanji metadata from [AnchorI/jlpt-kanji-dictionary](https://github.com/AnchorI/jlpt-kanji-dictionary)

---

## 🙏 Acknowledgements

Thanks to the open source Japanese language community for maintaining JMdict, Tatoeba, and the various JLPT word lists that made this dataset possible.
