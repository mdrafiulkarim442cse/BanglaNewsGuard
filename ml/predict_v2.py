"""Dual-model prediction for BanglaNewsGuard with explicit statuses and non-overwriting warnings."""
from __future__ import annotations

from ml.explain import (
    _pipeline_feature_step,
    assess_relation_triage,
    assess_uncertainty,
    build_bilingual_explanation_summary,
    compute_headline_content_overlap,
    explain_prediction,
)
from ml.preprocess import clean_bangla_text, combine_text

DISCLAIMER = "This is an automated ML prediction, not independent fact verification."


def _is_paired_pipeline(model) -> bool:
    return model is not None and "features" in getattr(model, "named_steps", {})


def _label_block(model, model_input, prob_keys: dict, pred_names: dict) -> dict:
    pred = int(model.predict([model_input])[0])
    probs = None
    score = None
    if hasattr(model, "predict_proba"):
        raw = model.predict_proba([model_input])[0]
        classes = [int(c) for c in model.classes_]
        probs = {prob_keys[c]: float(raw[classes.index(c)]) for c in classes}
        score = float(max(raw))
    return {
        "label": pred,
        "prediction": pred_names[pred],
        "model_score": score,
        "probabilities": probs,
    }


def predict_all(headline, content, fake_real_model, relation_model=None) -> dict:
    text = combine_text(headline, content)
    if not text:
        raise ValueError("Provide a headline or article content (or both).")

    fr = _label_block(
        fake_real_model,
        text,
        {1: "real", 0: "fake"},
        {1: "real_like", 0: "fake_like"},
    )
    fr["display_label"] = "সম্ভাব্য সত্য" if fr["label"] == 1 else "সম্ভাব্য ভুয়া"
    explanation_fr = explain_prediction(fake_real_model, text)
    uncertainty = None
    if fr["probabilities"] is not None:
        feat_step = _pipeline_feature_step(fake_real_model)
        probs = [fr["probabilities"].get("real", 0.0), fr["probabilities"].get("fake", 0.0)]
        uncertainty = assess_uncertainty(probs, text, feat_step)

    overlap = compute_headline_content_overlap(headline, content)
    lexical_overlap_score = overlap.get("lexical_overlap_score")
    mismatch_warning_obj = {
        "triggered": bool(overlap.get("possible_mismatch_warning")),
        "lexical_overlap_score": lexical_overlap_score,
        "overlap_threshold": overlap.get("overlap_threshold"),
        "word_overlap": overlap.get("word_overlap"),
        "stem_overlap": overlap.get("stem_overlap"),
        "char3_overlap": overlap.get("char3_overlap"),
        "matched_terms": overlap.get("matched_terms", []),
        "missing_terms": overlap.get("missing_terms", []),
        "matched_digits": overlap.get("matched_digits", []),
        "missing_digits": overlap.get("missing_digits", []),
        "message": overlap.get("warning_message", ""),
        "message_bn": overlap.get("warning_message_bn", ""),
    }

    relation = None
    explanation_rel = None
    relation_model_prediction = None
    if relation_model is not None:
        rel_input = (
            {"headline": clean_bangla_text(headline or ""), "content": clean_bangla_text(content or "")}
            if _is_paired_pipeline(relation_model)
            else text
        )
        relation = _label_block(
            relation_model,
            rel_input,
            {1: "related", 0: "unrelated"},
            {1: "related", 0: "unrelated"},
        )
        relation_model_prediction = relation["prediction"]
        relation["display_label"] = "সম্পর্কিত" if relation["label"] == 1 else "অসম্পর্কিত"
        relation["relation_model_prediction"] = relation_model_prediction
        relation["lexical_overlap_score"] = lexical_overlap_score
        relation["possible_mismatch_warning"] = bool(overlap.get("possible_mismatch_warning"))
        relation["overlap"] = overlap
        relation["mismatch_guard_triggered"] = bool(overlap.get("possible_mismatch_warning"))
        explanation_rel = explain_prediction(relation_model, rel_input)

    triage = assess_relation_triage(relation, overlap)
    if relation is not None:
        relation.update(triage)
    summary_en, summary_bn = build_bilingual_explanation_summary(
        fr, explanation_fr, uncertainty, relation, triage
    )

    prediction_status = (uncertainty or {}).get("prediction_status", "Normal prediction")
    prediction_statuses = (uncertainty or {}).get("prediction_statuses", [prediction_status])

    return {
        "prediction": fr["prediction"],
        "display_label": fr["display_label"],
        "model_score": fr["model_score"],
        "probabilities": fr["probabilities"],
        "prediction_status": prediction_status,
        "prediction_statuses": prediction_statuses,
        "relation": relation,
        "relation_model_prediction": relation_model_prediction,
        "lexical_overlap_score": lexical_overlap_score,
        "possible_mismatch_warning": mismatch_warning_obj,
        "explanation_fake_real": explanation_fr,
        "explanation_relation": explanation_rel,
        "explanation_summary_en": summary_en,
        "explanation_summary_bn": summary_bn,
        "uncertainty": uncertainty,
        "uncertainty_warning": uncertainty,
        "requires_verification": True,
        "disclaimer": DISCLAIMER,
    }
