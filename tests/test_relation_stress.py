"""SYNTHETIC STRESS TEST SUITE for Module B (Headline-Content Consistency).

IMPORTANT ACADEMIC NOTE (§4C):
- This suite uses controlled synthetic headline substitutions on genuine
  Bangla articles ONLY as an out-of-distribution robustness stress test.
- Synthetic pairs are NEVER included in supervised training or mixed into
  official BanglaFakeNews2025 v3 holdout evaluation metrics.
- Low lexical overlap raises ``possible_mismatch_warning=True`` cleanly while
  strictly preserving ``relation_model_prediction`` without overwriting it (§4D).
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT))

from ml.experiments import SEED, dedup, load_dataset  # noqa: E402
from ml.predict_v2 import predict_all  # noqa: E402


def _load_real_models():
    artifacts = PROJECT_ROOT / "ml" / "artifacts"
    fr = joblib.load(artifacts / "fake_real_production.joblib")
    rel = joblib.load(artifacts / "relation.joblib")
    return fr, rel


def run_synthetic_stress_benchmark(sample_n: int = 50) -> dict:
    """Evaluate paired Module B + mismatch warnings on real vs swapped-headline pairs."""
    fr, rel = _load_real_models()
    df_raw = load_dataset()
    df, _ = dedup(df_raw)
    real_df = df[df["Label"] == 1].sample(n=sample_n, random_state=SEED).reset_index(drop=True)
    swapped_heads = np.roll(real_df["Headline"].to_numpy(), 1)

    matched_model_rel = 0
    matched_warn_triggered = 0
    swapped_model_unrel = 0
    swapped_warn_triggered = 0
    swapped_any_signal = 0

    for i in range(sample_n):
        body = real_df.loc[i, "Content"]
        h_match = real_df.loc[i, "Headline"]
        h_swap = str(swapped_heads[i])

        out_m = predict_all(h_match, body, fr, rel)
        out_s = predict_all(h_swap, body, fr, rel)

        if out_m["relation_model_prediction"] == "related":
            matched_model_rel += 1
        if out_m["possible_mismatch_warning"]["triggered"]:
            matched_warn_triggered += 1

        if out_s["relation_model_prediction"] == "unrelated":
            swapped_model_unrel += 1
        if out_s["possible_mismatch_warning"]["triggered"]:
            swapped_warn_triggered += 1
        if out_s["relation_model_prediction"] == "unrelated" or out_s["possible_mismatch_warning"]["triggered"]:
            swapped_any_signal += 1

    return {
        "benchmark_type": "SYNTHETIC_STRESS_TEST_ONLY",
        "note": "Not included in supervised training or official BanglaFakeNews2025 v3 holdout metrics.",
        "n_real_articles_tested": sample_n,
        "matched_real_kept_related_by_model_pct": round(matched_model_rel / sample_n * 100, 2),
        "matched_real_false_overlap_warning_pct": round(matched_warn_triggered / sample_n * 100, 2),
        "swapped_unrelated_caught_by_model_pct": round(swapped_model_unrel / sample_n * 100, 2),
        "swapped_unrelated_flagged_by_overlap_warning_pct": round(swapped_warn_triggered / sample_n * 100, 2),
        "swapped_unrelated_caught_or_warned_pct": round(swapped_any_signal / sample_n * 100, 2),
    }


def test_synthetic_mismatch_stress_suite_never_overwrites_model():
    """Verify §4C & §4D on controlled irrelevant headline substitutions."""
    fr, rel = _load_real_models()
    real_articles = [
        (
            "ঢাকায় আজ ভারী বৃষ্টির সম্ভাবনা",
            "চাঁদে আজ বাংলাদেশের পতাকা উড়েছে বলে গুজব",
            "ঢাকা, ১ ডিসেম্বর — আবহাওয়া অধিদপ্তর জানিয়েছে, আজ ঢাকা ও আশপাশের এলাকায় ভারী বৃষ্টি হতে পারে। সকাল থেকেই আকাশ মেঘলা রয়েছে এবং দক্ষিণ-পূর্ব দিক থেকে দমকা হাওয়া বইছে।",
        ),
        (
            "বাংলাদেশ ক্রিকেট দল আজ ম্যাচ জিতেছে",
            "শেয়ার বাজারে সোনার দাম সর্বকালের সর্বোচ্চ পর্যায়ে পৌঁছেছে",
            "মিরপুর শের-ই-বাংলা জাতীয় ক্রিকেট স্টেডিয়ামে আজ রোমাঞ্চকর ম্যাচে বাংলাদেশ ক্রিকেট দল দুর্দান্ত জয় পেয়েছে। ব্যাটসম্যানদের অসাধারণ পারফরম্যান্সে দর্শকরা উল্লাস প্রকাশ করেন।",
        ),
        (
            "জাতীয় সংসদে আগামী অর্থবছরের বাজেট পেশ করা হয়েছে",
            "অ্যান্টার্কটিকায় নতুন ধরনের পেঙ্গুইন প্রজাতি আবিষ্কৃত হয়েছে",
            "আজ বৃহস্পতিবার জাতীয় সংসদে অর্থমন্ত্রী আগামী অর্থবছরের প্রস্তাবিত বাজেট পেশ করেছেন। বাজেটে শিক্ষা, স্বাস্থ্য এবং যোগাযোগ অবকাঠামো খাতে উল্লেখযোগ্য বরাদ্দ রাখা হয়েছে।",
        ),
    ]
    for h_match, h_irrel, body in real_articles:
        res_m = predict_all(h_match, body, fr, rel)
        res_s = predict_all(h_irrel, body, fr, rel)

        # Exact contract checks (§4D)
        assert res_m["relation_model_prediction"] == res_m["relation"]["prediction"]
        assert res_m["lexical_overlap_score"] is not None
        assert res_m["possible_mismatch_warning"]["triggered"] is False

        assert res_s["relation_model_prediction"] == res_s["relation"]["prediction"]
        assert res_s["lexical_overlap_score"] is not None
        assert res_s["possible_mismatch_warning"]["triggered"] is True
        assert res_s["possible_mismatch_warning"]["lexical_overlap_score"] == res_s["lexical_overlap_score"]
        assert res_s["possible_mismatch_warning"]["message"]
        assert res_s["uncertainty_warning"] == res_s["uncertainty"]


def test_paraphrased_matching_headline_still_preserves_model_verdict():
    """Even if a paraphrased valid headline gets a low-overlap warning, model output must not be silently overwritten."""
    fr, rel = _load_real_models()
    body = "রাজধানী শহরের বিভিন্ন স্থানে সকালে হালকা শীত অনুভূত হয়েছে এবং উত্তর দিক থেকে ঠান্ডা বাতাস প্রবাহিত হচ্ছে বলে আবহাওয়া পর্যবেক্ষণ কেন্দ্র জানিয়েছে।"
    headline = "ঢাকায় শীতের আমেজ অনুভূত হচ্ছে"
    out = predict_all(headline, body, fr, rel)
    assert out["relation_model_prediction"] == out["relation"]["prediction"]
    assert out["relation"]["possible_mismatch_warning"] == out["possible_mismatch_warning"]["triggered"]


if __name__ == "__main__":
    summary = run_synthetic_stress_benchmark(50)
    print(json.dumps(summary, indent=2, ensure_ascii=False))
    for out_dir in (PROJECT_ROOT / "ml" / "reports", PROJECT_ROOT / "backend" / "ml" / "reports"):
        out_dir.mkdir(parents=True, exist_ok=True)
        (out_dir / "synthetic_stress_report.json").write_text(
            json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8"
        )
