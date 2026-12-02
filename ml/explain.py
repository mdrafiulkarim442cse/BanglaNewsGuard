"""Explainable predictions (LogReg, SVM & Calibrated), validation-derived uncertainty & overlap warnings."""
from __future__ import annotations

import json
import re
from pathlib import Path

import numpy as np

from ml.features import _TOKEN_RE, compute_lexical_overlap_metrics
from ml.preprocess import clean_bangla_text

PROJECT_ROOT = Path(__file__).resolve().parents[1]
THRESHOLDS_PATH = PROJECT_ROOT / "ml" / "reports" / "calibration_thresholds.json"

DEFAULT_CONFIDENCE_THRESHOLD = 0.60
DEFAULT_OOV_THRESHOLD = 0.45
DEFAULT_SHORT_INPUT_WORDS = 25
DEFAULT_OVERLAP_SCORE_THRESHOLD = 0.34
_BANGLA_CHAR_RE = re.compile(r"[\u0980-\u09FF]")


def load_calibrated_thresholds() -> dict:
    """Load validation-selected thresholds when present, else safe defaults."""
    base = {
        "confidence_threshold": DEFAULT_CONFIDENCE_THRESHOLD,
        "oov_threshold": DEFAULT_OOV_THRESHOLD,
        "short_input_words": DEFAULT_SHORT_INPUT_WORDS,
        "overlap_threshold": DEFAULT_OVERLAP_SCORE_THRESHOLD,
        "source": "default_fallback",
    }
    try:
        if THRESHOLDS_PATH.exists():
            data = json.loads(THRESHOLDS_PATH.read_text(encoding="utf-8"))
            for key in ("confidence_threshold", "oov_threshold", "short_input_words", "overlap_threshold"):
                if data.get(key) is not None:
                    base[key] = data[key]
            base["source"] = "validation_calibrated"
    except Exception:
        pass
    return base


def _format_feature_label(raw_name: str) -> str:
    if "__" not in raw_name:
        return str(raw_name)
    prefix, name = raw_name.split("__", 1)
    if prefix == "headline_tfidf":
        return f"H: {name}"
    if prefix == "content_tfidf":
        return f"C: {name}"
    if prefix in ("pairwise_similarity", "word"):
        return name
    if prefix == "char":
        return f"char:{name}"
    return name


def _pipeline_feature_step(pipeline):
    if "features" in pipeline.named_steps:
        return pipeline.named_steps["features"]
    if "tfidf" in pipeline.named_steps:
        return pipeline.named_steps["tfidf"]
    return None


def _unwrap_linear_estimator(pipeline):
    """Extract (coef_vector, classes, is_svm_margin) from LogReg, LinearSVC, or CalibratedClassifierCV."""
    clf = pipeline.named_steps["clf"]
    if hasattr(clf, "coef_"):
        is_svm = not hasattr(clf, "predict_proba")
        return np.asarray(clf.coef_[0], dtype=float), list(clf.classes_), is_svm
    cal_list = getattr(clf, "calibrated_classifiers_", None)
    if cal_list:
        coefs = []
        for cc in cal_list:
            est = getattr(cc, "estimator", None)
            if est is not None and hasattr(est, "coef_"):
                coefs.append(np.asarray(est.coef_[0], dtype=float))
        if coefs:
            avg_coef = np.mean(coefs, axis=0)
            return avg_coef, list(clf.classes_), False
    return None, None, False


def explain_prediction(pipeline, model_input, top_k: int = 10) -> dict:
    """Exact model-derived feature contributions (supports LogReg, LinearSVC, Calibrated, and Paired)."""
    feat_step = _pipeline_feature_step(pipeline)
    coef, classes, is_svm = _unwrap_linear_estimator(pipeline)
    if feat_step is None or coef is None:
        return {
            "predicted_label": None,
            "top_features": [],
            "note": "Model has no linear coefficients to explain.",
        }
    X_in = [model_input]
    vec = feat_step.transform(X_in)
    pred = int(pipeline.predict(X_in)[0])
    signed = coef if pred == classes[1] else -coef
    x = vec.toarray()[0] if hasattr(vec, "toarray") else np.asarray(vec)[0]
    contrib = x * signed
    feature_names = feat_step.get_feature_names_out()
    order = np.argsort(-np.abs(contrib))[:top_k]
    top = []
    for i in order:
        if contrib[i] == 0:
            continue
        top.append({
            "token": _format_feature_label(str(feature_names[i])),
            "contribution": round(float(contrib[i]), 4),
            "direction": "towards_predicted" if contrib[i] > 0 else "against_predicted",
        })
    out = {"predicted_label": pred, "top_features": top}
    if is_svm and hasattr(pipeline.named_steps["clf"], "decision_function"):
        out["decision_margin"] = round(float(pipeline.named_steps["clf"].decision_function(vec)[0]), 4)
        out["explanation_method"] = "svm_linear_hyperplane_contribution"
    else:
        out["explanation_method"] = "linear_feature_coefficient_contribution"
    return out


def _extract_unigram_vocab_and_tokens(pipeline_step, text: str) -> tuple[list[str], set[str]]:
    vec = pipeline_step
    if hasattr(pipeline_step, "transformer_list"):
        for name, tr in pipeline_step.transformer_list:
            if name == "word":
                vec = tr
                break
    analyzer = vec.build_analyzer()
    tokens = [t for t in analyzer(text) if " " not in t]
    vocab = {f for f in vec.get_feature_names_out() if " " not in f}
    return tokens, vocab


def assess_uncertainty(probs, text: str, vectorizer, *, thresholds: dict | None = None) -> dict:
    """Compute validation-calibrated uncertainty flags & §7 prediction statuses without altering verdict."""
    cfg = thresholds or load_calibrated_thresholds()
    conf_thr = float(cfg["confidence_threshold"])
    oov_thr = float(cfg["oov_threshold"])
    short_thr = int(cfg["short_input_words"])

    probs = np.asarray(probs, dtype=float)
    max_prob = float(np.max(probs))
    cleaned = clean_bangla_text(text)
    tokens, vocab = _extract_unigram_vocab_and_tokens(vectorizer, cleaned)
    oov_rate = None
    if tokens:
        oov_rate = round(float(sum(1 for t in tokens if t not in vocab) / len(tokens)), 4)

    non_ws = re.sub(r"\s+", "", cleaned)
    bangla_ratio = (len(_BANGLA_CHAR_RE.findall(non_ws)) / len(non_ws)) if non_ws else 0.0

    low_confidence = max_prob < conf_thr
    outside_distribution = oov_rate is not None and oov_rate > oov_thr
    token_count = len(_TOKEN_RE.findall(cleaned))
    short_input = len(text.strip()) < 20 or token_count < short_thr
    unusual_input = bangla_ratio < 0.35 or (oov_rate is not None and oov_rate >= 0.70)

    statuses = []
    if low_confidence:
        statuses.append("Low confidence")
    if unusual_input:
        statuses.append("Unusual input")
    if short_input:
        statuses.append("Short input")
    if outside_distribution:
        statuses.append("High unseen vocabulary")
    if not statuses:
        statuses = ["Normal prediction"]

    primary_status = "Normal prediction" if statuses == ["Normal prediction"] else statuses[0]

    reasons = []
    if low_confidence:
        reasons.append(f"Model confidence is only {round(max_prob * 100)}% (below validation threshold {round(conf_thr * 100)}%).")
    if outside_distribution:
        reasons.append(f"{round(oov_rate * 100)}% of the input words were not seen in training (threshold {round(oov_thr * 100)}%).")
    if unusual_input and not outside_distribution:
        reasons.append(f"Unusual script/input pattern detected ({round(bangla_ratio * 100)}% Bangla characters).")
    if short_input:
        reasons.append(
            f"Input has only {token_count} word(s) (<{short_thr}); "
            "training real articles have median 250 words vs fake 53 words, so short snippets are sensitive to length bias."
        )
    return {
        "max_probability": round(max_prob, 4),
        "oov_rate": oov_rate,
        "bangla_char_ratio": round(float(bangla_ratio), 4),
        "low_confidence": low_confidence,
        "outside_distribution": outside_distribution,
        "short_input": short_input,
        "unusual_input": unusual_input,
        "token_count": token_count,
        "thresholds_applied": {
            "confidence_threshold": conf_thr,
            "oov_threshold": oov_thr,
            "short_input_words": short_thr,
            "source": cfg.get("source", "default_fallback"),
        },
        "prediction_status": primary_status,
        "prediction_statuses": statuses,
        "uncertain": low_confidence or outside_distribution or short_input or unusual_input,
        "reasons": reasons,
    }


def compute_headline_content_overlap(
    headline: str | None,
    content: str | None,
    *,
    threshold: float | None = None,
) -> dict:
    """Compute morphological+lexical overlap and non-overwriting mismatch warning (§6).

    Uses validation-calibrated ``overlap_threshold`` when available rather than arbitrary
    thresholds, and NEVER alters the supervised Module B ``relation_model_prediction``.
    """
    stats = compute_lexical_overlap_metrics(headline, content)
    if not stats["sufficient_inputs"]:
        return {
            **stats,
            "overlap_threshold": threshold or float(load_calibrated_thresholds()["overlap_threshold"]),
            "possible_mismatch_warning": False,
            "mismatch_guard_triggered": False,
            "warning_message": "",
            "warning_message_bn": "",
        }
    thr = float(threshold if threshold is not None else load_calibrated_thresholds()["overlap_threshold"])
    score = float(stats["lexical_overlap_score"])
    word_ov = float(stats["word_overlap"])
    stem_ov = float(stats["stem_overlap"])
    c3_ov = float(stats["char3_overlap"])
    # For very short headlines (<=4 words) with a matching digit entity, reduce false alarm if stems/char3 show match.
    low_overlap = score < thr and not (stats["short_headline"] and stats.get("digit_entity_match") == 1.0 and c3_ov >= thr)
    msg_en = (
        f"Low headline-content similarity ({round(score * 100)}% composite; "
        f"{round(word_ov * 100)}% exact words, {round(stem_ov * 100)}% Bangla stems, "
        f"{round(c3_ov * 100)}% char roots; validation cutoff {round(thr * 100)}%): "
        "the headline may not match the article body (paraphrasing is still possible)."
    ) if low_overlap else ""
    msg_bn = (
        f"শিরোনাম ও সংবাদের মধ্যে শব্দ ও রূপতাত্ত্বিক মিল কম ({round(score * 100)}% স্কোর; "
        f"{round(word_ov * 100)}% হুবহু শব্দ, {round(stem_ov * 100)}% মূল শব্দ, {round(c3_ov * 100)}% শব্দ-মূল): "
        "শিরোনামটি মূল খবরের সাথে অসামঞ্জস্যপূর্ণ হতে পারে — তবে কম শব্দ-মিল সব সময় অসঙ্গতির চূড়ান্ত প্রমাণ নয় (প্যারাফ্রেজিংও হতে পারে)।"
    ) if low_overlap else ""
    return {
        **stats,
        "overlap_threshold": round(thr, 4),
        "possible_mismatch_warning": low_overlap,
        "mismatch_guard_triggered": low_overlap,
        "warning_message": msg_en,
        "warning_message_bn": msg_bn,
    }
