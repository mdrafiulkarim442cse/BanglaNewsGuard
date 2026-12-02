"""Train BanglaNewsGuard: TF-IDF + Logistic Regression, Bangla fake news.

Usage (from the project root, in the project venv):
    python -m ml.train
    python -m ml.train --data-dir data/raw --random-state 42

Dataset contract -- files in data/raw/ (Excel .xlsx/.xls, or .csv):
  * Two files, one real and one fake, with "real"/"fake" (or
    "true"/"genuine") in the filename, e.g.
    BanglaFakeNews2025_Real.xlsx / BanglaFakeNews2025_Fake.xlsx, OR
  * One combined file with a label column.
  Each file must have a headline/title column and/or a content/body/
  text column. Column names are detected, not assumed -- the actual
  columns and dtypes are printed and saved in dataset_summary.json.
  Publisher / source / author / URL columns are NEVER used as features.

Labels: Real = 1, Fake = 0 (as specified).

Leakage controls:
  1. Exact + punctuation-insensitive duplicates are removed BEFORE
     any split.
  2. Stratified train / validation / test split (70 / 15 / 15).
  3. TF-IDF is fit only on the training split (it lives inside the
     Pipeline, so this is enforced by construction).
  4. After splitting, the overlap of cleaned-text hashes across
     splits is asserted to be zero.
  5. Hyperparameters are selected on validation only; the test set
     is evaluated once, at the end.

Nothing here invents results: every metric in the reports comes
from the actual run on the actual files found in data/raw/.
If no dataset files are found, this script fails with a clear
FileNotFoundError and trains nothing.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
import unicodedata
from datetime import datetime, timezone
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

import joblib
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

from ml.preprocess import clean_bangla_text, combine_text, near_duplicate_key, text_hash

RANDOM_STATE = 42
LABEL_MAP = {"real": 1, "fake": 0}
LABEL_NAMES = ["Fake", "Real"]  # index 0, 1 -- matches labels 0, 1

TITLE_COLUMNS = ["headline", "title", "শিরোনাম", "heading", "news_title", "news headline"]
CONTENT_COLUMNS = [
    "content", "article", "body", "text", "news", "description",
    "details", "article_content", "news_content", "সংবাদ", "বিষয়বস্তু",
    "news_text", "article_text",
]
LABEL_COLUMNS = ["label", "class", "target", "is_fake", "fake", "category_label"]
# Columns that must never become features.
FORBIDDEN_FEATURE_COLUMNS = {
    "source", "publisher", "website", "domain", "url", "link",
    "author", "reporter", "published_date", "date", "published",
}

EXPERIMENTS = [
    {"name": "word_unigram", "analyzer": "word", "ngram_range": (1, 1), "max_features": 20000},
    {"name": "word_unigram_bigram", "analyzer": "word", "ngram_range": (1, 2), "max_features": 30000},
    {"name": "char_wb_3_5", "analyzer": "char_wb", "ngram_range": (3, 5), "max_features": 30000},
]
C_VALUES = [0.1, 1.0, 10.0]


# ------------------------------------------------------------------ loading
def _find_column(df: pd.DataFrame, candidates) -> str | None:
    cols = {str(c).strip().lower(): c for c in df.columns}
    for cand in candidates:
        if cand.lower() in cols:
            return cols[cand.lower()]
    return None


def _read_table(path: Path) -> pd.DataFrame:
    if path.suffix.lower() in {".xlsx", ".xls"}:
        return pd.read_excel(path, engine="openpyxl")
    if path.suffix.lower() == ".csv":
        return pd.read_csv(path)
    raise ValueError(f"Unsupported dataset file type: {path}")


def _label_from_filename(name: str) -> int | None:
    """Label from filename -- careful: 'BanglaFakeNews2025_Real.xlsx'
    contains the substring 'fake' (in 'FakeNews'), so a plain
    substring check would label the REAL file as fake. Tokenise and
    let the distinguishing last token win.
    """
    import re

    stem = Path(name).stem.lower()
    tokens = [t for t in re.split(r"[^a-z0-9]+", stem) if t]
    if not tokens:
        return None
    # Distinguishing token is usually last: ..._Real / ..._Fake.
    if tokens[-1] in {"real", "true", "genuine"}:
        return 1
    if tokens[-1] == "fake":
        return 0
    if "real" in tokens and "fake" not in tokens:
        return 1
    if "fake" in tokens and "real" not in tokens:
        return 0
    # e.g. "real_news.xlsx" / "fake_news.xlsx": first token wins.
    if tokens[0] in {"real", "true", "genuine"}:
        return 1
    if tokens[0] == "fake":
        return 0
    return None


def _label_from_value(value) -> int | None:
    if isinstance(value, (int, np.integer)) and value in (0, 1):
        return int(value)
    s = str(value).strip().lower()
    if s in {"1", "real", "true", "genuine", "সত্য"}:
        return 1
    if s in {"0", "fake", "false", "ভুয়া", "ভুয়া", "মিথ্যা"}:
        return 0
    return None


def discover_dataset_files(data_dir: Path) -> list[Path]:
    files = sorted(
        p for p in data_dir.iterdir()
        if p.is_file() and p.suffix.lower() in {".xlsx", ".xls", ".csv"}
        and not p.name.startswith("~$")
    ) if data_dir.exists() else []
    return files


def load_datasets(data_dir: Path) -> pd.DataFrame:
    """Load + combine real/fake files. Returns df[text, label, source_file].

    Raises FileNotFoundError / ValueError with the actual columns seen.
    """
    files = discover_dataset_files(data_dir)
    if not files:
        raise FileNotFoundError(
            "No dataset files found in "
            f"{data_dir.resolve()}. Expected the provided "
            "BanglaFakeNews2025 Excel files in data/raw/, e.g. "
            "BanglaFakeNews2025_Real.xlsx and BanglaFakeNews2025_Fake.xlsx "
            "(any *real* / *fake* .xlsx/.xls/.csv also works), or one "
            "combined file with a label column. Nothing was trained."
        )
    frames, inspection = [], []
    for path in files:
        df = _read_table(path)
        inspection.append(
            {"file": path.name, "rows": len(df),
             "columns": [str(c) for c in df.columns],
             "dtypes": {str(c): str(t) for c, t in df.dtypes.items()}}
        )
        print(f"\n[{path.name}] rows={len(df)} columns={list(df.columns)}")
        print(f"  dtypes: {dict(df.dtypes.astype(str))}")

        title_col = _find_column(df, TITLE_COLUMNS)
        content_col = _find_column(df, CONTENT_COLUMNS)
        label_col = _find_column(df, LABEL_COLUMNS)
        if title_col is None and content_col is None:
            raise ValueError(
                f"{path.name}: no headline/title or content/body/text column found. "
                f"Actual columns: {list(df.columns)}. "
                f"Looked for titles {TITLE_COLUMNS} and content {CONTENT_COLUMNS}."
            )
        file_label = _label_from_filename(path.name)
        # An explicit label column wins over the filename: a combined
        # file may be named "...FakeNews..." yet contain both classes.
        if label_col is not None:
            labels = df[label_col].map(_label_from_value)
            if labels.isna().any():
                bad = df.loc[labels.isna(), label_col].unique()[:5]
                raise ValueError(
                    f"{path.name}: unrecognised label values in '{label_col}': {list(bad)}. "
                    "Expected Real=1 / Fake=0 (or real/fake words)."
                )
            file_label_series = labels.astype(int)
        elif file_label is not None:
            file_label_series = pd.Series(file_label, index=df.index)
        else:
            raise ValueError(
                f"{path.name}: cannot tell Real from Fake -- filename has no "
                "real/fake marker and there is no label column. "
                f"Actual columns: {list(df.columns)}."
            )
        texts = [
            combine_text(row_title, row_content)
            for row_title, row_content in zip(
                df[title_col] if title_col else pd.Series([""] * len(df)),
                df[content_col] if content_col else pd.Series([""] * len(df)),
            )
        ]
        frames.append(pd.DataFrame({
            "text": texts, "label": file_label_series.values,
            "source_file": path.name,
        }))
    combined = pd.concat(frames, ignore_index=True)
    combined["_inspection"] = None  # placeholder, dropped below
    combined = combined.drop(columns=["_inspection"])
    print(f"\nCombined: {len(combined)} rows before cleaning.")
    print(f"Label counts (raw):\n{combined['label'].value_counts(dropna=False)}")
    print(f"Missing text values: {combined['text'].isna().sum()}; "
          f"missing labels: {combined['label'].isna().sum()}")
    return combined, inspection


# ------------------------------------------------------------------ cleaning
def clean_dataset(df: pd.DataFrame) -> tuple[pd.DataFrame, dict]:
    """Drop empty text, exact + near duplicates. Returns (df, summary)."""
    summary = {"rows_in": len(df)}
    df = df.copy()
    df["text"] = df["text"].map(lambda t: clean_bangla_text(t) if isinstance(t, str) else "")
    empty = (df["text"] == "").sum()
    df = df[df["text"] != ""].copy()
    summary["empty_text_dropped"] = int(empty)

    # Exact duplicates on cleaned text (first occurrence kept).
    before = len(df)
    df = df.drop_duplicates(subset=["text"], keep="first")
    summary["exact_duplicates_dropped"] = int(before - len(df))

    # Near duplicates: same text after removing all punctuation/space.
    df["near_key"] = df["text"].map(near_duplicate_key)
    before = len(df)
    df = df.drop_duplicates(subset=["near_key"], keep="first")
    summary["near_duplicates_dropped"] = int(before - len(df))
    df = df.drop(columns=["near_key"])

    # Investigation: records sharing the same first 200 chars (possible
    # near-dups that were NOT dropped -- reported, not silently removed).
    prefixes = df["text"].str.slice(0, 200)
    dup_prefix_groups = int((prefixes.value_counts() > 1).sum())
    summary["shared_200char_prefix_groups"] = dup_prefix_groups
    summary["rows_out"] = len(df)
    summary["label_counts"] = {str(k): int(v) for k, v in df["label"].value_counts().items()}
    summary["label_counts_named"] = {
        "Real (1)": int((df["label"] == 1).sum()),
        "Fake (0)": int((df["label"] == 0).sum()),
    }
    summary["mean_chars"] = float(df["text"].str.len().mean())
    summary["median_chars"] = float(df["text"].str.len().median())
    return df.reset_index(drop=True), summary


# ------------------------------------------------------------------ splitting
def make_splits(df: pd.DataFrame, random_state=RANDOM_STATE):
    """Stratified 70/15/15 train/val/test; asserts zero text leakage."""
    X, y = df["text"], df["label"]
    X_temp, X_test, y_temp, y_test = train_test_split(
        X, y, test_size=0.15, random_state=random_state, stratify=y)
    # 15% of total from the remaining 85% -> 0.15/0.85 of temp.
    X_train, X_val, y_train, y_val = train_test_split(
        X_temp, y_temp, test_size=0.15 / 0.85,
        random_state=random_state, stratify=y_temp)
    for name, a, b in [
        ("train/val", X_train, X_val), ("train/test", X_train, X_test),
        ("val/test", X_val, X_test),
    ]:
        overlap = set(map(text_hash, a)) & set(map(text_hash, b))
        assert not overlap, f"Leakage: {len(overlap)} texts shared between {name}"
    return (X_train, y_train), (X_val, y_val), (X_test, y_test)


# ------------------------------------------------------------------ modelling
def build_pipeline(experiment: dict, c_value: float) -> Pipeline:
    return Pipeline([
        ("tfidf", TfidfVectorizer(
            preprocessor=clean_bangla_text,
            analyzer=experiment["analyzer"],
            ngram_range=experiment["ngram_range"],
            max_features=experiment["max_features"],
            min_df=2,
            sublinear_tf=True,
            # Whole-word Bangla tokens: the default \b\w+\b pattern splits
            # Bangla words at vowel signs / hasanta (e.g. 'উপজেলা' -> 'উপজ'),
            # producing fragments and misleading explanations. See
            # ml/experiments.py VECTORIZER for the same fix + measurements.
            token_pattern=r"(?u)[\w\u0980-\u09FF]+",
        )),
        ("clf", LogisticRegression(
            C=c_value, max_iter=1000, class_weight="balanced",
            solver="lbfgs", random_state=RANDOM_STATE,
        )),
    ])


def evaluate(y_true, y_pred) -> dict:
    return {
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "precision_macro": float(precision_score(y_true, y_pred, average="macro", zero_division=0)),
        "recall_macro": float(recall_score(y_true, y_pred, average="macro", zero_division=0)),
        "f1_macro": float(f1_score(y_true, y_pred, average="macro", zero_division=0)),
        "f1_weighted": float(f1_score(y_true, y_pred, average="weighted", zero_division=0)),
        "precision_per_class": {
            "Fake (0)": float(precision_score(y_true, y_pred, labels=[0], average="macro", zero_division=0)),
            "Real (1)": float(precision_score(y_true, y_pred, labels=[1], average="macro", zero_division=0)),
        },
        "recall_per_class": {
            "Fake (0)": float(recall_score(y_true, y_pred, labels=[0], average="macro", zero_division=0)),
            "Real (1)": float(recall_score(y_true, y_pred, labels=[1], average="macro", zero_division=0)),
        },
        "confusion_matrix": confusion_matrix(y_true, y_pred, labels=[0, 1]).tolist(),
        "classification_report": classification_report(
            y_true, y_pred, target_names=LABEL_NAMES, zero_division=0),
    }


def save_confusion_matrix(cm, path: Path):
    fig, ax = plt.subplots(figsize=(5, 4))
    im = ax.imshow(np.array(cm), cmap="Blues")
    ax.set_xticks([0, 1]); ax.set_yticks([0, 1])
    ax.set_xticklabels(["Fake (0)", "Real (1)"])
    ax.set_yticklabels(["Fake (0)", "Real (1)"])
    ax.set_xlabel("Predicted label"); ax.set_ylabel("True label")
    ax.set_title("Confusion Matrix -- BanglaNewsGuard (test set)")
    for i in range(2):
        for j in range(2):
            ax.text(j, i, str(cm[i][j]), ha="center", va="center",
                    color="white" if cm[i][j] > max(1, np.array(cm).max() / 2) else "black")
    fig.colorbar(im, ax=ax)
    fig.tight_layout()
    fig.savefig(path, dpi=150)
    plt.close(fig)


# ------------------------------------------------------------------ main run
def train(data_dir: Path, artifacts_dir: Path, reports_dir: Path,
          processed_dir: Path, random_state=RANDOM_STATE) -> dict:
    started = datetime.now(timezone.utc)
    raw_df, inspection = load_datasets(data_dir)
    df, clean_summary = clean_dataset(raw_df)
    print(f"\nCleaning summary: {json.dumps(clean_summary, ensure_ascii=False, indent=2)}")
    if len(df) < 30 or df["label"].nunique() < 2:
        raise ValueError(
            f"Too little usable data after cleaning: {len(df)} rows, "
            f"labels present: {sorted(df['label'].unique())}. Cannot train."
        )
    processed_dir.mkdir(parents=True, exist_ok=True)
    df[["text", "label"]].to_csv(processed_dir / "cleaned_dataset.csv", index=False)

    (X_train, y_train), (X_val, y_val), (X_test, y_test) = make_splits(df, random_state)
    print(f"\nSplits -- train={len(X_train)} val={len(X_val)} test={len(X_test)}")
    for name, yy in [("train", y_train), ("val", y_val), ("test", y_test)]:
        print(f"  {name}: Real={int((yy == 1).sum())} Fake={int((yy == 0).sum())}")

    # Hyperparameter selection on validation only.
    results = []
    for exp in EXPERIMENTS:
        for c_value in C_VALUES:
            pipe = build_pipeline(exp, c_value)
            pipe.fit(X_train, y_train)
            val_pred = pipe.predict(X_val)
            val_f1 = float(f1_score(y_val, val_pred, average="macro", zero_division=0))
            results.append({"experiment": exp["name"], "analyzer": exp["analyzer"],
                            "ngram_range": list(exp["ngram_range"]),
                            "max_features": exp["max_features"], "C": c_value,
                            "val_f1_macro": val_f1})
            print(f"  val | {exp['name']:22s} C={c_value:<4} macro-F1={val_f1:.4f}")
    best = max(results, key=lambda r: r["val_f1_macro"])
    print(f"\nBest on validation: {best}")

    # Final model: refit the winning configuration on train+val.
    # Test data is still untouched.
    best_exp = next(e for e in EXPERIMENTS if e["name"] == best["experiment"])
    X_final = pd.concat([X_train, X_val]); y_final = pd.concat([y_train, y_val])
    final_pipe = build_pipeline(best_exp, best["C"])
    final_pipe.fit(X_final, y_final)

    test_pred = final_pipe.predict(X_test)
    metrics = evaluate(y_test, test_pred)
    print("\n=== TEST SET (untouched) ===")
    print(metrics["classification_report"])
    print(f"Accuracy={metrics['accuracy']:.4f}  F1-macro={metrics['f1_macro']:.4f}")
    print(f"Confusion matrix [[TN, FP], [FN, TP]] (rows=true Fake/Real):\n"
          f"{np.array(metrics['confusion_matrix'])}")

    artifacts_dir.mkdir(parents=True, exist_ok=True)
    reports_dir.mkdir(parents=True, exist_ok=True)
    model_path = artifacts_dir / "model.joblib"
    joblib.dump(final_pipe, model_path)
    save_confusion_matrix(metrics["confusion_matrix"], reports_dir / "confusion_matrix.png")

    dataset_summary = {
        "dataset_files": inspection,
        "cleaning": clean_summary,
        "splits": {"train": len(X_train), "validation": len(X_val), "test": len(X_test)},
        "label_definition": {"Real": 1, "Fake": 0},
        "features_used": "headline + article text only (cleaned Bangla text). "
                         "Publisher/source/author/URL columns were NOT used as features.",
        "random_state": random_state,
    }
    metadata = {
        "model_version": started.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "trained_at_utc": started.isoformat(),
        "model": "TfidfVectorizer + LogisticRegression (single scikit-learn Pipeline)",
        "best_experiment": best,
        "validation_results": results,
        "test_metrics": metrics,
        "dataset_summary": dataset_summary,
        "label_mapping": {"Real": 1, "Fake": 0},
        "sklearn_version": __import__("sklearn").__version__,
    }
    (artifacts_dir / "model_metadata.json").write_text(
        json.dumps(metadata, ensure_ascii=False, indent=2), encoding="utf-8")
    (reports_dir / "evaluation_report.json").write_text(
        json.dumps(metrics, ensure_ascii=False, indent=2), encoding="utf-8")
    (reports_dir / "evaluation_report.txt").write_text(
        "BanglaNewsGuard -- evaluation on untouched test set\n\n"
        + metrics["classification_report"]
        + f"\nAccuracy: {metrics['accuracy']:.4f}\n"
        + f"F1 (macro): {metrics['f1_macro']:.4f}\n"
        + f"Confusion matrix (rows=true Fake/Real, cols=pred Fake/Real):\n"
        + f"{np.array(metrics['confusion_matrix'])}\n",
        encoding="utf-8")
    (reports_dir / "dataset_summary.json").write_text(
        json.dumps(dataset_summary, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nSaved: {model_path}")
    print(f"Saved: {artifacts_dir / 'model_metadata.json'}")
    print(f"Saved: {reports_dir / 'evaluation_report.json'} (+ .txt)")
    print(f"Saved: {reports_dir / 'confusion_matrix.png'}")
    print(f"Saved: {reports_dir / 'dataset_summary.json'}")
    print(f"Saved: {processed_dir / 'cleaned_dataset.csv'}")
    return metadata


def main():
    parser = argparse.ArgumentParser(description="Train BanglaNewsGuard ML pipeline.")
    parser.add_argument("--data-dir", default=str(PROJECT_ROOT / "data" / "raw"))
    parser.add_argument("--random-state", type=int, default=RANDOM_STATE)
    args = parser.parse_args()
    metadata = train(
        data_dir=Path(args.data_dir),
        artifacts_dir=PROJECT_ROOT / "ml" / "artifacts",
        reports_dir=PROJECT_ROOT / "ml" / "reports",
        processed_dir=PROJECT_ROOT / "data" / "processed",
        random_state=args.random_state,
    )
    print("\nTraining complete. Test accuracy: "
          f"{metadata['test_metrics']['accuracy']:.4f}")


if __name__ == "__main__":
    main()
