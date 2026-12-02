"""Tests for Milestone 2/3 additions: whole-word Bangla tokenization,
Logistic Regression explanations, and calibrated uncertainty flags.

The tokenizer test is the regression test for a real bug found during
M2 verification: scikit-learn's default token pattern splits Bangla
words at vowel signs / hasanta ('উপজেলা' -> 'উপজ'), which both hurt
accuracy and made explanations show word fragments.
"""
import sys
from pathlib import Path

import joblib

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT))

from ml.explain import assess_uncertainty, explain_prediction  # noqa: E402
from ml.predict_v2 import predict_all  # noqa: E402
from ml.preprocess import clean_bangla_text  # noqa: E402
from sklearn.feature_extraction.text import TfidfVectorizer  # noqa: E402


def test_tokenizer_keeps_bangla_words_whole():
    vec = TfidfVectorizer(
        preprocessor=clean_bangla_text,
        token_pattern=r"(?u)[\w\u0980-\u09FF]+",
        ngram_range=(1, 2),
    )
    tokens = vec.build_analyzer()("উপজেলা সংবাদ এনসিপি ইসলামী সঙ্গে রয়েছে")
    assert "উপজেলা" in tokens
    assert "সংবাদ" in tokens
    assert "এনসিপি" in tokens
    assert "ইসলামী" in tokens
    assert "সঙ্গে" in tokens
    assert "উপজ" not in tokens  # the old fragment
    assert "এনস" not in tokens
    assert "সঙ" not in tokens

    default_vec = TfidfVectorizer(preprocessor=clean_bangla_text, ngram_range=(1, 2))
    default_tokens = default_vec.build_analyzer()("উপজেলা সংবাদ")
    assert "উপজ" in default_tokens  # documents the old broken behaviour


def _real_models():
    artifacts = PROJECT_ROOT / "ml" / "artifacts"
    fr = joblib.load(artifacts / "fake_real_production.joblib")
    rel = joblib.load(artifacts / "relation.joblib")
    return fr, rel


def test_explanation_returns_whole_words_with_directions():
    fr, _ = _real_models()
    text = "ঢাকায় আজ ভারী বৃষ্টির সম্ভাবনা, আবহাওয়া অধিদপ্তর জানিয়েছে"
    out = explain_prediction(fr, text, top_k=5)
    assert out["predicted_label"] in (0, 1)
    assert out["top_features"]
    for f in out["top_features"]:
        assert f["token"] and isinstance(f["contribution"], float)
        assert f["direction"] in ("towards_predicted", "against_predicted")
        assert f["token"] not in ("উপজ", "এনস", "সঙ", "ইসল", "রয")


def test_uncertainty_flags_english_not_bangla():
    fr, _ = _real_models()
    vec = fr.named_steps["tfidf"]
    bangla = "ঢাকায় আজ ভারী বৃষ্টির সম্ভাবনা, আবহাওয়া অধিদপ্তর জানিয়েছে"
    probs = fr.predict_proba([bangla])[0]
    u_bn = assess_uncertainty(probs, bangla, vec)
    assert u_bn["oov_rate"] < 0.5
    assert not u_bn["outside_distribution"]
    english = "This is an English news article about the stock market going up today in New York."
    probs_en = fr.predict_proba([english])[0]
    u_en = assess_uncertainty(probs_en, english, vec)
    assert u_en["oov_rate"] > 0.5
    assert u_en["outside_distribution"]
    assert u_en["uncertain"]
    assert u_en["reasons"]


def test_predict_all_returns_both_models():
    fr, rel = _real_models()
    out = predict_all("ঢাকায় আজ ভারী বৃষ্টি", "ঢাকা, ১ ডিসেম্বর — আবহাওয়া অধিদপ্তর জানিয়েছে, আজ ভারী বৃষ্টি হতে পারে।", fr, rel)
    assert out["prediction"] in ("fake_like", "real_like")
    assert out["relation"]["prediction"] in ("related", "unrelated")
    assert out["explanation_fake_real"]["top_features"]
    assert out["explanation_relation"]["top_features"]
    assert "uncertain" in out["uncertainty"]
    assert "not independent fact verification" in out["disclaimer"]


def test_lexical_overlap_warning_flags_mismatch_without_overwriting_verdict():
    fr, rel = _real_models()
    rain_body = (
        "ঢাকা, ১ ডিসেম্বর — আবহাওয়া অধিদপ্তর জানিয়েছে, আজ ঢাকা ও আশপাশের এলাকায় ভারী "
        "বৃষ্টি হতে পারে। সকাল থেকেই আকাশ মেঘলা রয়েছে এবং দক্ষিণ-পূর্ব দিক থেকে দমকা হাওয়া বইছে। "
        "নগরবাসীকে প্রয়োজনীয় সতর্কতা অবলম্বনের পরামর্শ দেওয়া হয়েছে এবং নিচু এলাকায় জলাবদ্ধতার "
        "আশঙ্কা রয়েছে বলে প্রতিবেদনে উল্লেখ করা হয়েছে।"
    )
    matched = predict_all("ঢাকায় আজ ভারী বৃষ্টির সম্ভাবনা", rain_body, fr, rel)
    mismatched = predict_all("চাঁদে আজ বাংলাদেশের পতাকা উড়েছে", rain_body, fr, rel)
    assert matched["relation"]["prediction"] == "related"
    assert matched["possible_mismatch_warning"]["triggered"] is False
    assert mismatched["relation_model_prediction"] == mismatched["relation"]["prediction"]
    assert mismatched["possible_mismatch_warning"]["triggered"] is True
    assert mismatched["lexical_overlap_score"] is not None
    assert mismatched["lexical_overlap_score"] < 0.30
    assert mismatched["relation"]["display_label"] == (
        "সম্পর্কিত" if mismatched["relation_model_prediction"] == "related" else "অসম্পর্কিত"
    )


def test_short_input_triggers_uncertainty_flag():
    fr, rel = _real_models()
    out = predict_all("ঢাকায় বৃষ্টি", "আজ সামান্য বৃষ্টি হতে পারে।", fr, rel)
    assert out["uncertainty"]["short_input"] is True
    assert out["uncertainty"]["uncertain"] is True
    assert out["uncertainty_warning"] == out["uncertainty"]
    assert any("word(s)" in r for r in out["uncertainty"]["reasons"])
