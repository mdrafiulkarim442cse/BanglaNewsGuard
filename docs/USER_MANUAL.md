# BanglaNewsGuard — User Manual

BanglaNewsGuard is a web app. It reads a Bangla news headline and the full article, and gives two results: (1) whether the article looks like Fake News or Real News, and (2) whether the headline matches the article content.

This is an automated model prediction. It is **not** independent verification of the news claim. Always check important news through reliable sources.

## Start the app

See INSTALLATION_GUIDE.md for setup. In short:

1. Start the backend: `uvicorn backend.app.main:app --host 127.0.0.1 --port 8000`
2. Start the frontend: `npm run dev`
3. Open `http://127.0.0.1:5173` in your browser.

On Windows, double-click `start.bat` in the project root instead.

## Change the language

The app opens in Bangla by default. Use the language button in the top navigation bar to switch between Bangla and English. Your choice is saved in the browser.

## Pages

### Home

The home page is the starting point. It explains what the app does and links to the Analyzer.

![Home page](screenshots/home-bn.png)

### Analyzer — analyze a news article

1. Go to the Analyzer page.
2. Paste the news **headline** (up to 500 characters).
3. Paste the full **article content** (up to 20,000 characters).
4. Click **Analyze**.

The app checks your input first. Empty fields and text that is too long are rejected with a message.

### Result — read the two cards

After analysis, the Result page shows two cards.

**Card 1: Fake/Real Assessment.** It shows whether the model predicts Fake News or Real News, with a confidence score.

**Card 2: Headline–Content Consistency.** It shows whether the headline matches the article: Related or Unrelated.

![Result page](screenshots/result.png)

Below the cards, the **Explanation** section shows the words that most influenced each prediction. These words are model features. They are not factual evidence.

If the model is unsure, an **uncertainty warning** appears. A low-confidence result needs extra care. Confidence is a model score, never a guarantee of truth.

### History

The History page lists your past analyses. History is stored in a local SQLite database on your computer only. You can delete one entry or clear all history.

On a fresh install, History is empty. That is normal. It fills up as you analyze articles.

### Dashboard

The Dashboard shows summary numbers from your analysis history, such as how many articles were analyzed and how many were predicted Fake or Real.

### Methodology

The Methodology page shows how the system works and the live model evaluation numbers from `GET /api/model/metrics`. The numbers come from the real trained models, not from examples.

![Methodology page](screenshots/methodology.png)

### Limitations

The Limitations page (`/limitations`) discloses the five primary empirical boundaries of the project: unseen-publisher collapse (29.17% on canonical grouped split; LOGO 2.59% on `Facebook Page` and 0.38% on `Earki.com`), Relation–Label confounding (527/536 Unrelated rows sit in `Earki.com` satire, mitigated by a separate non-overwriting mismatch warning), article length disparity (82.96% length-only diagnostic accuracy; 250 Real vs. 53 Fake median words), dataset scale/anomalies, and the non-verification screening boundary.

### References

The References page (`/references`) lists the primary dataset attribution (`BanglaFakeNews2025 v3`, DOI `10.17632/c6hf7g5f3t.3`, CC BY 4.0) alongside the six verified research and software citations used in the system.

### About

The About page describes the project: its aim, its limits, and the dataset it was trained on.

## What the app does not do

- It does not prove a news claim is true or false.
- It does not check facts against outside sources.
- It does not label anything "VERIFIED TRUE" or "PROVEN FAKE".
- A headline that matches the article does not mean the claim in the article is true.
- The non-overwriting `Possible Headline–Content Mismatch Warning` reflects low lexical overlap; paraphrased matching headlines can still occur.

## Real measured results

These are the actual holdout numbers of the validation-tuned models (`seed = 42`):

- **Fake/Real production (`fake-real-v3-sigmoid`, Platt Sigmoid `CalibratedClassifierCV` over LogReg `C=3.0`):** **95.24%** accuracy / **95.24%** Macro-F1 (`ECE = 0.0181`, `Brier = 0.0364`) on calibrated random split (`n = 798`); uncalibrated `logreg_reg_tuned` (`C=3.0`) historical baseline `95.11%` (`C=1.0` `94.74%`).
- **Fake/Real comparison models (random split):** Content-only LogReg `94.99%`, Word+Char LogReg `95.86%`, Word+Char+LSA `95.24%`, Linear SVM `95.61%`, Isotonic Calibrated `94.99%` (`ECE = 0.0146`, `LogLoss = 0.1537`).
- **Headline–content paired model (`relation-paired-v2`):** **98.62%** accuracy / **97.04%** Macro-F1 (`97.23%` balanced accuracy) on random split, and **94.99%** accuracy (`96.28%` balanced accuracy) when evaluated strictly inside Fake articles (`n = 399`); validation overlap cutoff `0.42` flags **96.5%** of `200` isolated swapped-Real headlines (`2.0%` false alarm) without altering the model label.

Three honest limits:

- On a canonical source-grouped split (`n = 2,036`, testing on publishers the model never saw), Fake/Real accuracy falls to **29.17%** (`49.57%` balanced acc), **50.51%** Pooled OOF on nested 5-fold `StratifiedGroupKFold` (`35.85%` Macro-F1), and **50.01%** Pooled OOF across `22`-domain `LOGO`. The model does **not** generalise reliably across skewed source groups (`Facebook Page` LOGO `2.31%`, `Earki.com` LOGO `0.19%`).
- On a time-based split excluding anomalous `Article ID 1417` (`n = 2,447`), `fake-real-v3-sigmoid` (`platt_sigmoid`) scores **98.45%** (`ECE 0.0161`), while uncalibrated `logreg_reg_tuned` (`C=3.0`) scores **87.41%** (`87.42%` including `1417`), Word+Char `89.50%`, Word+Char+LSA `92.40%`, and Linear SVM `90.68%`. Explicit `prediction_status` badges (`Normal prediction`, `Low confidence`, `Unusual input`, `Short input`, `High unseen vocabulary`, `Model unavailable`) report uncertainty transparently.

## If something goes wrong

See TROUBLESHOOTING.md for common problems and fixes.
