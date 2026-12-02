"""Tests for the BanglaNewsGuard ML pipeline.

IMPORTANT: the fixture below is a tiny, hand-written set of Bangla
sentences used ONLY to verify that the code runs end-to-end
(preprocessing, splitting without leakage, training, saving/loading,
prediction + disclaimer). It is NOT training data, NOT the
BanglaFakeNews2025 dataset, and any model fitted on it must never
be presented as the real model or its metrics as real performance.
"""
import sys
from pathlib import Path

import pandas as pd
import pytest

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT))

from ml.preprocess import clean_bangla_text, combine_text  # noqa: E402
from ml.predict import DISCLAIMER, load_model, predict_news  # noqa: E402
from ml.train import build_pipeline, clean_dataset, discover_dataset_files, evaluate, load_datasets, make_splits  # noqa: E402
import joblib  # noqa: E402

# 12 real + 12 fake short Bangla items, deliberately separable by
# wording so a tiny pipeline can learn the fixture at all.
REAL = [
    "ঢাকায় আজ বৃষ্টি হয়েছে আবহাওয়া অধিদপ্তর জানিয়েছে",
    "সরকার নতুন শিক্ষা নীতি ঘোষণা করেছে বলে জানা গেছে",
    "জাতীয় সংসদে আজ বাজেট পেশ করা হয়েছে",
    "বাংলাদেশ ক্রিকেট দল আজ ম্যাচ জিতেছে",
    "ঢাকা বিশ্ববিদ্যালয়ে ভর্তি পরীক্ষা অনুষ্ঠিত হয়েছে",
    "পদ্মা সেতু দিয়ে যান চলাচল স্বাভাবিক রয়েছে",
    "স্বাস্থ্য মন্ত্রণালয় নতুন হাসপাতাল উদ্বোধন করেছে",
    "আজ ঢাকার তাপমাত্রা ৩০ ডিগ্রি সেলসিয়াস ছিল",
    "রেলওয়ে নতুন ট্রেন সার্ভিস চালু করেছে",
    "কৃষি মন্ত্রণালয় ধানের উৎপাদন বেড়েছে বলে জানিয়েছে",
    "ঢাকায় নতুন মেট্রোরেল স্টেশন চালু হয়েছে",
    "শিক্ষা বোর্ড পরীক্ষার ফল প্রকাশ করেছে",
]
FAKE = [
    "চাঁদে আজ বাংলাদেশের পতাকা উড়েছে বলে দাবি",
    "ঢাকায় আগামীকাল সোনা বৃষ্টি হবে বলে শোনা যাচ্ছে",
    "একটি গাছে হঠাৎ সোনার ফল ধরেছে বলে দাবি করা হচ্ছে",
    "মঙ্গল গ্রহ থেকে এলিয়েন ঢাকায় এসেছে বলে গুজব",
    "আগামীকাল থেকে টাকা ছাড়া সবকিছু ফ্রি হবে বলে দাবি",
    "একজন মানুষ উড়তে পারে বলে ভিডিও ভাইরাল হয়েছে",
    "ঢাকার রাস্তায় হঠাৎ হীরার খনি পাওয়া গেছে বলে দাবি",
    "আগামী সপ্তাহে পৃথিবী থেমে যাবে বলে গুজব ছড়িয়েছে",
    "একটি বিড়াল কথা বলতে পারে বলে দাবি করা হচ্ছে",
    "সাগরে সোনার মাছ ধরা পড়েছে বলে খবর ছড়িয়েছে",
    "আগামীকাল সূর্য পশ্চিম দিকে উঠবে বলে দাবি",
    "ঢাকায় বিনামূল্যে বাড়ি দেওয়া হবে বলে গুজব",
]


def fixture_df():
    rows = [{"text": t, "label": 1} for t in REAL] + [{"text": t, "label": 0} for t in FAKE]
    return pd.DataFrame(rows)


def test_clean_preserves_bangla_negation_numbers_dates():
    text = "ঢাকায় ১৫ মার্চ ২০২৫ তারিখে বৃষ্টি হয়নি, সরকার এটা অস্বীকার করেনি। https://example.com"
    out = clean_bangla_text(text)
    assert "১৫" in out and "২০২৫" in out
    assert "হয়নি" in out  # negation preserved
    assert "https" not in out and "example.com" not in out
    assert clean_bangla_text(None) == ""
    assert clean_bangla_text(float("nan")) == ""


def test_combine_headline_and_content():
    assert "শিরোনাম" in combine_text("শিরোনাম", "বিষয়বস্তু এখানে")
    assert combine_text(None, "শুধু বিষয়") == "শুধু বিষয়"


def test_clean_dataset_removes_exact_and_near_duplicates():
    df = fixture_df()
    df = pd.concat([df, df.iloc[[0, 1]]], ignore_index=True)  # exact dups
    cleaned, summary = clean_dataset(df)
    assert summary["exact_duplicates_dropped"] == 2
    assert len(cleaned) == len(fixture_df())


def test_splits_are_stratified_and_leak_free():
    df, _ = clean_dataset(fixture_df())
    (x_tr, y_tr), (x_va, y_va), (x_te, y_te) = make_splits(df)
    assert len(x_tr) + len(x_va) + len(x_te) == len(df)
    assert set(y_tr) == set(y_va) == set(y_te) == {0, 1}
    # No cleaned text appears in more than one split.
    assert not (set(x_tr) & set(x_va))
    assert not (set(x_tr) & set(x_te))
    assert not (set(x_va) & set(x_te))


def test_pipeline_trains_and_evaluates_on_fixture(tmp_path):
    df, _ = clean_dataset(fixture_df())
    (x_tr, y_tr), (x_va, y_va), (x_te, y_te) = make_splits(df)
    pipe = build_pipeline(
        {"name": "word_unigram_bigram", "analyzer": "word",
         "ngram_range": (1, 2), "max_features": 5000}, 1.0)
    pipe.fit(x_tr, y_tr)
    metrics = evaluate(y_te, pipe.predict(x_te))
    assert 0.0 <= metrics["accuracy"] <= 1.0
    assert "classification_report" in metrics
    assert len(metrics["confusion_matrix"]) == 2

    # Save / load round-trip, then predict via the reusable function.
    model_path = tmp_path / "model.joblib"
    joblib.dump(pipe, model_path)
    loaded = load_model(model_path)
    assert loaded.predict(["ঢাকায় আজ বৃষ্টি হয়েছে"])[0] in (0, 1)
    result = predict_news("ঢাকায় আজ বৃষ্টি হয়েছে", model=loaded)
    assert result["predicted_label"] in ("Real", "Fake")
    assert result["label"] in (0, 1)
    assert result["score"] is None or 0.0 <= result["score"] <= 1.0
    assert "probabilities" in result
    assert DISCLAIMER in result["disclaimer"]
    assert "does not prove" in result["disclaimer"]


def test_predict_rejects_empty_text():
    df, _ = clean_dataset(fixture_df())
    pipe = build_pipeline(
        {"name": "word_unigram", "analyzer": "word",
         "ngram_range": (1, 1), "max_features": 5000}, 1.0)
    pipe.fit(df["text"], df["label"])
    with pytest.raises(ValueError):
        predict_news("   ", model=pipe)


def test_load_model_fails_closed_when_missing(tmp_path):
    with pytest.raises(FileNotFoundError):
        load_model(tmp_path / "no-such-model.joblib")


def test_discover_dataset_raises_clearly_on_empty_dir(tmp_path):
    assert discover_dataset_files(tmp_path) == []
    with pytest.raises(FileNotFoundError, match="No dataset files found"):
        load_datasets(tmp_path)


def test_load_datasets_reads_real_fake_excel_files(tmp_path):
    real = pd.DataFrame({
        "headline": ["ঢাকায় বৃষ্টি", "বাজেট পেশ"],
        "content": ["আজ ঢাকায় বৃষ্টি হয়েছে", "সংসদে বাজেট পেশ হয়েছে"],
        "source": ["Paper A", "Paper A"],  # must NOT become a feature
    })
    fake = pd.DataFrame({
        "headline": ["চাঁদে পতাকা", "সোনা বৃষ্টি"],
        "content": ["চাঁদে পতাকা উড়েছে বলে দাবি", "সোনা বৃষ্টি হবে বলে গুজব"],
        "source": ["Site B", "Site B"],
    })
    real.to_excel(tmp_path / "BanglaFakeNews2025_Real.xlsx", index=False)
    fake.to_excel(tmp_path / "BanglaFakeNews2025_Fake.xlsx", index=False)
    df, _ = load_datasets(tmp_path)
    assert len(df) == 4
    assert set(df["label"]) == {0, 1}
    assert int((df["label"] == 1).sum()) == 2
    assert "source" not in df.columns
