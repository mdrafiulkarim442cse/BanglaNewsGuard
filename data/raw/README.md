# data/raw/ — BanglaFakeNews2025 dataset (NOT YET PROVIDED)

Place the provided Excel files here, e.g.:

- `BanglaFakeNews2025_Real.xlsx`
- `BanglaFakeNews2025_Fake.xlsx`

Any `*real*` / `*fake*` `.xlsx` / `.xls` / `.csv` files also work, or one
combined file with a label column (Real=1 / Fake=0).

Each file must have a headline/title column and/or a content/body/text
column. Publisher/source/author/URL columns are ignored as features.

**Status on 2026-11-30:** this folder is empty — no dataset files were
found anywhere in the workspace. `python -m ml.train` therefore fails
with a clear `FileNotFoundError` and trains nothing, rather than
inventing data. Upload the two Excel files here and re-run training.
