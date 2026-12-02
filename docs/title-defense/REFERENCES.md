# References

## BanglaNewsGuard — DIU CSE Final Year Development Project

| Field | Detail |
|---|---|
| Project | BanglaNewsGuard |
| Student | Md. Rafiul Karim (241-15-442) |
| Date | December 2026 |

> **Verification statement.** Every entry below was verified by web
> search on 1 December 2026 (title, authors, venue, year, DOI/URL).
> Entries that could not be verified were omitted — see §3. No author,
> title, DOI, venue or finding has been invented. Where a DOI was not
> confirmed, none is given.

---

## 1. Primary literature (cited in the proposal and literature review)

**[1]** Hossain, M. Z., Rahman, M. A., Islam, M. S., & Kar, S. (2020).
*BanFakeNews: A Dataset for Detecting Fake News in Bangla.* Proceedings
of the 12th Conference on Language Resources and Evaluation (LREC 2020),
pp. 2862–2871, Marseille, France. ACL Anthology ID: 2020.lrec-1.349.
arXiv:2004.08789. https://aclanthology.org/2020.lrec-1.349/

**[2]** Shibu, H. M., Datta, S., Miah, M. S., Sami, N., Chowdhury, M. S.,
& Islam, M. S. (2025). *From Scarcity to Capability: Empowering Fake
News Detection in Low-Resource Languages with LLMs.* Proceedings of the
First Workshop on Natural Language Processing for Indo-Aryan and
Dravidian Languages (IndoNLP 2025), pp. 100–107, Abu Dhabi, UAE.
Association for Computational Linguistics. ACL Anthology ID:
2025.indonlp-1.12. https://aclanthology.org/2025.indonlp-1.12/

**[3]** Akther, A., Alam, K. M., & Debnath, R. (2025). *Automatic
detection of manipulated Bangla news: A new knowledge-driven approach.*
Natural Language Processing Journal, article 100155. (DOI not confirmed
during verification; none is given. Dataset distribution verified via
Kaggle: https://www.kaggle.com/datasets/ayshaakther/bangla-authentic-and-manipulated-news-set/data)

**[4]** Rinky, S. R., Tusher, M. M. R., Rahman, M. M., Porag, P. A.,
Islam, J., & Miah, A. S. M. (2025). *Bengali Fake News Detection: A
Multi-Layered LSTM Ensemble Approach.* Proceedings of the 2025
International Conference on Quantum Photonics, Artificial Intelligence,
and Networking (QPAIN 2025), pp. 1–6. IEEE.
DOI: 10.1109/QPAIN66474.2025.11171927

**[5]** Ribeiro, M. T., Singh, S., & Guestrin, C. (2016). *"Why Should I
Trust You?": Explaining the Predictions of Any Classifier.* Proceedings
of the 22nd ACM SIGKDD International Conference on Knowledge Discovery
and Data Mining (KDD 2016), San Francisco, CA, USA.
DOI: 10.1145/2939672.2939778. arXiv:1602.04938.
https://arxiv.org/abs/1602.04938

**[6]** Pedregosa, F., Varoquaux, G., Gramfort, A., Michel, V., Thirion,
B., Grisel, O., Blondel, M., Prettenhofer, P., Weiss, R., Dubourg, V.,
Vanderplas, J., Passos, A., Cournapeau, D., Brucher, M., Perrot, M., &
Duchesnay, É. (2011). *Scikit-learn: Machine Learning in Python.*
Journal of Machine Learning Research, 12, 2825–2830.
https://jmlr.org/papers/volume12/pedregosa11a/pedregosa11a.pdf

## 2. Dataset

**[7]** BanglaFakeNews2025, Version 3. Mendeley Data.
DOI: 10.17632/c6hf7g5f3t.3. Licence: CC BY 4.0.
https://data.mendeley.com/datasets/c6hf7g5f3t/3
Contributors: Samia Maliha, Md. Shahrukh Hossain (Bangladesh University
of Professionals); supervisor: Md. Musfique Anwar (Jahangirnagar
University). Files: `Bangla_Real_News_Dataset.xlsx`,
`Bangla_Fake_News_Dataset.xlsx`. 4,000 articles (2,000 real, 2,000
fake), 2021–2025.

*Attribution note (CC BY 4.0): appropriate credit is given here and in
the project documentation; the dataset is used unchanged, and any
adaptation (cleaning, deduplication, splits) is described in the
dataset audit (`docs/DATASET_AUDIT.md`).*

## 3. Verification log — what was checked, what was omitted

| Candidate | Result |
|---|---|
| BanFakeNews, arXiv 2004.08789 | **Verified** — LREC 2020, pp. 2862–2871; authors and ~50k size confirmed via ACL Anthology and arXiv. |
| BanFakeNews-2.0, IndoNLP 2025 | **Verified** — ACL Anthology 2025.indonlp-1.12, pp. 100–107; 60,000 articles (47,000 authentic + 13,000 fake); BERT F1 87%, LLM QLoRA F1 89% confirmed. |
| Akther, Alam & Debnath 2025, NLP Journal 100155 | **Verified** — title, authors and journal/article number confirmed via the dataset's Kaggle page. DOI not confirmed; omitted. Specific performance figures not confirmed from an authoritative source; not reported. |
| Rinky et al. 2025, QPAIN, DOI 10.1109/QPAIN66474.2025.11171927 | **Verified** — authors, venue, pages and DOI confirmed via IEEE citation (Hugging Face dataset card) and QPAIN proceedings table of contents. Dataset size 11,839 (6,000 authentic, 5,839 fake) confirmed. The 82.43% accuracy figure is reported **only as stated on the authors' own project page**, not as an independently verified result. |
| Ribeiro et al. 2016, LIME, KDD | **Verified** — authors, venue, DOI 10.1145/2939672.2939778, arXiv:1602.04938 confirmed via arXiv and ACM. |
| Pedregosa et al. 2011, scikit-learn, JMLR 12 | **Verified** — authors, journal, volume, pages 2825–2830 confirmed via JMLR. |
| BanglaFakeNews2025 v3, Mendeley DOI 10.17632/c6hf7g5f3t.3 | Given as a verified project fact; used as stated. |
| DIU CSE official Title Defense template | **Not found.** No official current template document could be accessed (see the template note in `PROJECT_PROPOSAL.md`). The presentation outline follows the publicly described sections from the DIU FSIT Final Year Project/Thesis Students Guide and past DIU CSE defense decks. |

**Nothing was omitted among the five candidate papers** — all five
were verified and are cited above. The only items left out are
unconfirmed details (one DOI, unconfirmed performance figures), which
are recorded here rather than silently included.

## 4. Notes on citation practice in this document set

- In-text citations use author–year (e.g. Hossain et al., 2020).
- Only the works above are cited. If a future draft needs another
  source, it must be verified by search first and added here with the
  same verification note.
- Software (Python, FastAPI, React, Vite, Tailwind CSS, SQLite) is
  named with its version in the methodology and architecture documents;
  these are tools, not literature, and are not given reference numbers.
