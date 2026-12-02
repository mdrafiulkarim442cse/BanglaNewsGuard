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
    if prefix in ("lsa", "lsa_similarity"):
        return f"semantic:{name}"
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
    reasons_bn = []
    if low_confidence:
        reasons.append(f"Model confidence is only {round(max_prob * 100)}% (below validation threshold {round(conf_thr * 100)}%).")
        reasons_bn.append(f"মডেলের আত্মবিশ্বাস মাত্র {round(max_prob * 100)}% (যাচাইকৃত সীমা {round(conf_thr * 100)}%-এর নিচে)।")
    if outside_distribution:
        reasons.append(f"{round(oov_rate * 100)}% of the input words were not seen in training (threshold {round(oov_thr * 100)}%).")
        reasons_bn.append(f"লেখার {round(oov_rate * 100)}% শব্দ প্রশিক্ষণ ডেটায় ছিল না (সীমা {round(oov_thr * 100)}%)।")
    if unusual_input and not outside_distribution:
        reasons.append(f"Unusual script/input pattern detected ({round(bangla_ratio * 100)}% Bangla characters).")
        reasons_bn.append(f"অস্বাভাবিক ভাষা বা স্ক্রিপ্টের ধরন পাওয়া গেছে (বাংলা অক্ষর {round(bangla_ratio * 100)}%)।")
    if short_input:
        reasons.append(
            f"Input has only {token_count} word(s) (<{short_thr}); "
            "training real articles have median 250 words vs fake 53 words, so short snippets are sensitive to length bias."
        )
        reasons_bn.append(
            f"লেখাটি খুবই ছোট ({token_count} শব্দ, <{short_thr} শব্দ); "
            "প্রশিক্ষণ ডেটায় আসল সংবাদের গড় দৈর্ঘ্য বেশি হওয়ায় ছোট লেখায় দৈর্ঘ্য-পক্ষপাত (length bias) কাজ করতে পারে।"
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
        "reasons_bn": reasons_bn,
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
    lexical_note_en = (
        "Note: Lexical and Bangla stem overlap compares word/root matching, not deep semantic paraphrases or factual truth."
    )
    lexical_note_bn = (
        "দ্রষ্টব্য: শব্দ ও মূল-শব্দ মিল (lexical/stem overlap) গভীর অর্থগত প্যারাফ্রেজ বা তথ্যের সত্যতা পরিমাপ করে না।"
    )
    if not stats["sufficient_inputs"]:
        return {
            **stats,
            "overlap_threshold": threshold or float(load_calibrated_thresholds()["overlap_threshold"]),
            "possible_mismatch_warning": False,
            "mismatch_guard_triggered": False,
            "warning_message": "",
            "warning_message_bn": "",
            "lexical_note_en": lexical_note_en,
            "lexical_note_bn": lexical_note_bn,
        }
    thr = float(threshold if threshold is not None else load_calibrated_thresholds()["overlap_threshold"])
    score = float(stats["lexical_overlap_score"])
    word_ov = float(stats["word_overlap"])
    stem_ov = float(stats["stem_overlap"])
    c3_ov = float(stats["char3_overlap"])
    # For very short headlines (<=4 words) with a matching digit entity, reduce false alarm if stems/char3 show match.
    low_overlap = score < thr and not (stats["short_headline"] and stats.get("digit_entity_match") == 1.0 and c3_ov >= thr)
    matched_terms = stats.get("matched_terms", [])
    missing_terms = stats.get("missing_terms", [])
    matched_txt = ", ".join(matched_terms[:5]) if matched_terms else "none"
    missing_txt = ", ".join(missing_terms[:5]) if missing_terms else "none"
    msg_en = (
        f"Low headline-content similarity ({round(score * 100)}% composite; "
        f"{round(word_ov * 100)}% exact words, {round(stem_ov * 100)}% Bangla stems, "
        f"{round(c3_ov * 100)}% char roots; cutoff {round(thr * 100)}%). "
        f"Matched headline terms: {matched_txt}. Missing from body: {missing_txt}. "
        "The headline may not match the article body (paraphrasing is still possible)."
    ) if low_overlap else ""
    msg_bn = (
        f"শিরোনাম ও সংবাদের মধ্যে শব্দ ও রূপতাত্ত্বিক মিল কম ({round(score * 100)}% স্কোর; "
        f"{round(word_ov * 100)}% হুবহু শব্দ, {round(stem_ov * 100)}% মূল শব্দ, {round(c3_ov * 100)}% শব্দ-মূল)। "
        f"মিলে যাওয়া শব্দ: {matched_txt}; অনুপস্থিত শব্দ: {missing_txt}। "
        "শিরোনামটি মূল খবরের সাথে অসামঞ্জস্যপূর্ণ হতে পারে (প্যারাফ্রেজিংও হতে পারে)।"
    ) if low_overlap else ""
    return {
        **stats,
        "overlap_threshold": round(thr, 4),
        "possible_mismatch_warning": low_overlap,
        "mismatch_guard_triggered": low_overlap,
        "warning_message": msg_en,
        "warning_message_bn": msg_bn,
        "lexical_note_en": lexical_note_en,
        "lexical_note_bn": lexical_note_bn,
    }


def assess_relation_triage(relation_result: dict | None, overlap: dict) -> dict:
    """Derive 3-way user-facing triage (Related | Possibly Unrelated | Insufficient Evidence) cleanly."""
    matched_terms = list(overlap.get("matched_terms") or [])
    missing_terms = list(overlap.get("missing_terms") or [])
    matched_digits = list(overlap.get("matched_digits") or [])
    missing_digits = list(overlap.get("missing_digits") or [])

    if not overlap.get("sufficient_inputs"):
        h_tok = overlap.get("head_tokens", 0)
        b_tok = overlap.get("body_tokens", 0)
        return {
            "relation_assessment": "Insufficient Evidence",
            "relation_assessment_bn": "পর্যাপ্ত তথ্য নেই",
            "assessment_reason": (
                f"Both a multi-word headline ({h_tok} words, need >=2) and sufficient article body "
                f"({b_tok} words, need >=10) are required before assessing headline–content consistency."
            ),
            "assessment_reason_bn": (
                f"শিরোনাম ও সংবাদের সামঞ্জস্য যাচাই করতে পর্যাপ্ত শিরোনাম ({h_tok} শব্দ, ন্যূনতম ২) "
                f"ও মূল সংবাদ ({b_tok} শব্দ, ন্যূনতম ১০) প্রয়োজন।"
            ),
            "matched_terms": matched_terms,
            "missing_terms": missing_terms,
            "matched_digits": matched_digits,
            "missing_digits": missing_digits,
        }

    model_pred = (relation_result or {}).get("prediction")
    warn = bool(overlap.get("possible_mismatch_warning"))
    score_pct = round(float(overlap.get("lexical_overlap_score") or 0.0) * 100)
    matched_str = ", ".join(matched_terms[:6]) if matched_terms else "none"
    missing_str = ", ".join(missing_terms[:6]) if missing_terms else "none"

    if model_pred == "unrelated" or warn:
        digits_note_en = f" Unmatched headline numbers: {', '.join(missing_digits)}." if missing_digits else ""
        digits_note_bn = f" অমিল সংখ্যা/তারিখ: {', '.join(missing_digits)}।" if missing_digits else ""
        reason_en = (
            f"Flagged as Possibly Unrelated ({'paired model predicted unrelated' if model_pred == 'unrelated' else 'low lexical overlap ' + str(score_pct) + '%'}). "
            f"Matched headline key terms: {matched_str}. Unmatched headline terms: {missing_str}.{digits_note_en} "
            "Lexical overlap does not guarantee deep semantic understanding."
        )
        reason_bn = (
            f"সম্ভাব্য অসামঞ্জস্যপূর্ণ হিসেবে চিহ্নিত ({'মডেল অসম্পর্কিত শনাক্ত করেছে' if model_pred == 'unrelated' else 'শব্দ-মিল কম ' + str(score_pct) + '%'})। "
            f"মিলে যাওয়া মূল শব্দ: {matched_str}। অনুপস্থিত শব্দ: {missing_str}।{digits_note_bn} "
            "মনে রাখবেন: শব্দ-মিল গভীর অর্থগত বিশ্লেষণের বিকল্প নয়।"
        )
        return {
            "relation_assessment": "Possibly Unrelated",
            "relation_assessment_bn": "সম্ভাব্য অসামঞ্জস্যপূর্ণ",
            "assessment_reason": reason_en,
            "assessment_reason_bn": reason_bn,
            "matched_terms": matched_terms,
            "missing_terms": missing_terms,
            "matched_digits": matched_digits,
            "missing_digits": missing_digits,
        }

    digits_ok_en = f" Shared numbers/dates: {', '.join(matched_digits)}." if matched_digits else ""
    digits_ok_bn = f" মিলে যাওয়া সংখ্যা/তারিখ: {', '.join(matched_digits)}।" if matched_digits else ""
    return {
        "relation_assessment": "Related",
        "relation_assessment_bn": "শিরোনাম ও মূল সংবাদ সম্পর্কিত",
        "assessment_reason": (
            f"Paired classifier and lexical checks align as Related ({score_pct}% composite overlap; "
            f"matched key terms: {matched_str}).{digits_ok_en} "
            "Relatedness reflects topic alignment only, not factual verification."
        ),
        "assessment_reason_bn": (
            f"মডেল ও শব্দ-মিল বিশ্লেষণে শিরোনাম ও মূল সংবাদ সামঞ্জস্যপূর্ণ ({score_pct}% মিল; "
            f"মিলে যাওয়া মূল শব্দ: {matched_str})।{digits_ok_bn} "
            "সম্পর্কিত হওয়া মানেই খবরটি সত্য প্রমাণিত হওয়া নয়।"
        ),
        "matched_terms": matched_terms,
        "missing_terms": missing_terms,
        "matched_digits": matched_digits,
        "missing_digits": missing_digits,
    }


def build_bilingual_explanation_summary(
    fr: dict,
    explanation_fr: dict | None,
    uncertainty: dict | None,
    relation: dict | None,
    triage: dict,
) -> tuple[str, str]:
    """Generate transparent plain-English and Bangla explanations for non-technical readers."""
    is_fake = fr.get("prediction") == "fake_like"
    conf_pct = round(float(fr.get("model_score") or 0.0) * 100)
    feats = (explanation_fr or {}).get("top_features") or []
    toward = [f["token"] for f in feats if f.get("direction") == "towards_predicted"][:4]
    against = [f["token"] for f in feats if f.get("direction") == "against_predicted"][:3]

    toward_str = ", ".join(toward) if toward else "general vocabulary cues"
    against_str = ", ".join(against) if against else "none strongly opposite"
    verdict_en = "Fake-like" if is_fake else "Real-like"
    verdict_bn = "সম্ভাব্য ভুয়া" if is_fake else "সম্ভাব্য সত্য"

    summary_en = (
        f"Classifier leaned {verdict_en} ({conf_pct}% score) mainly driven by word patterns [{toward_str}] "
        f"while counter-signals included [{against_str}]. {triage.get('assessment_reason', '')}"
    ).strip()
    summary_bn = (
        f"মডেলটি লেখাটিকে '{verdict_bn}' ({conf_pct}% স্কোর) হিসেবে চিহ্নিত করেছে, যার প্রধান শব্দ-সংকেত হলো [{toward_str}] "
        f"(বিপরীত সংকেত: [{against_str}])। {triage.get('assessment_reason_bn', '')}"
    ).strip()
    if uncertainty and uncertainty.get("uncertain"):
        status_str = ", ".join(uncertainty.get("prediction_statuses") or [uncertainty.get("prediction_status", "Uncertain")])
        summary_en += f" Caution triggered: {status_str}."
        summary_bn += f" সতর্কতা: {' '.join(uncertainty.get('reasons_bn') or [])}".rstrip()
    return summary_en, summary_bn
