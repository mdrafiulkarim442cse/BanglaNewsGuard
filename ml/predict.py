"""Reusable prediction for BanglaNewsGuard.

Loads the single saved scikit-learn Pipeline (TF-IDF + Logistic
Regression, with preprocessing baked in) and predicts on new text.

A prediction is a machine-learning estimate, NOT proof of factual
truth. Every result carries that disclaimer -- see DISCLAIMER.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

# Imported for its side effect: joblib needs ml.preprocess importable
# when it unpickles the vectorizer's preprocessor function.
from ml.preprocess import clean_bangla_text, combine_text  # noqa: F401,E402

import joblib  # noqa: E402

DISCLAIMER = (
    "Disclaimer: This is a machine-learning estimate based on patterns "
    "in the training data. It does not prove whether a news item is "
    "factually true or false. Please verify important claims with "
    "trusted sources before sharing or acting on them."
)
DISCLAIMER_BN = (
    "দাবিত্যাগ: এটি প্রশিক্ষণ তথ্যের ধরনের ভিত্তিতে একটি মেশিন লার্নিং "
    "অনুমান মাত্র। এটি কোনো সংবাদের সত্যতা প্রমাণ করে না। গুরুত্বপূর্ণ "
    "দাবি শেয়ার বা আমলে নেওয়ার আগে নির্ভরযোগ্য উৎস থেকে যাচাই করুন।"
)

DEFAULT_MODEL_PATH = PROJECT_ROOT / "ml" / "artifacts" / "model.joblib"
DEFAULT_METADATA_PATH = PROJECT_ROOT / "ml" / "artifacts" / "model_metadata.json"

_LABEL_NAME = {1: "Real", 0: "Fake"}
_LABEL_NAME_BN = {1: "সত্য", 0: "ভুয়া"}


def load_model(model_path: str | Path = DEFAULT_MODEL_PATH):
    """Load the saved pipeline. Raises FileNotFoundError if absent.

    Fail closed: no fallback rule, no hardcoded label.
    """
    model_path = Path(model_path)
    if not model_path.exists():
        raise FileNotFoundError(
            f"Model artifact not found: {model_path}. "
            "Run `python -m ml.train` first -- a real model must be "
            "trained on the BanglaFakeNews2025 dataset before predicting."
        )
    return joblib.load(model_path)


def load_metadata(metadata_path: str | Path = DEFAULT_METADATA_PATH) -> dict:
    path = Path(metadata_path)
    if not path.exists():
        return {}
    return json.loads(path.read_text(encoding="utf-8"))


def predict_news(text=None, headline=None, model=None, model_path=DEFAULT_MODEL_PATH):
    """Predict on new Bangla news text.

    Args:
        text: article body (or the whole article if no headline).
        headline: optional headline; combined with ``text`` as in training.
        model: an already-loaded pipeline (avoids reloading per call).
        model_path: used only when ``model`` is None.

    Returns a dict with:
        predicted_label: "Real" | "Fake"
        label: 1 (Real) | 0 (Fake)
        score: probability of the predicted class (0..1), when available
        probabilities: {"real": float, "fake": float}
        model_version: from model_metadata.json when present, else None
        disclaimer / disclaimer_bn: always present
    """
    if model is None:
        model = load_model(model_path)
    combined = combine_text(headline, text) if headline else clean_bangla_text(text)
    if not combined:
        raise ValueError("Empty text after cleaning: provide a headline or article text.")

    pred = int(model.predict([combined])[0])
    probabilities = {"real": None, "fake": None}
    score = None
    if hasattr(model, "predict_proba"):
        proba = model.predict_proba([combined])[0]
        classes = list(model.classes_)
        prob_map = {int(c): float(p) for c, p in zip(classes, proba)}
        probabilities = {
            "real": prob_map.get(1),
            "fake": prob_map.get(0),
        }
        score = prob_map.get(pred)

    # Metadata lives next to the model file when a custom path is used.
    _meta_path = Path(model_path).parent / "model_metadata.json"
    metadata = load_metadata(_meta_path) if _meta_path.exists() else load_metadata()
    return {
        "predicted_label": _LABEL_NAME[pred],
        "predicted_label_bn": _LABEL_NAME_BN[pred],
        "label": pred,
        "score": score,
        "probabilities": probabilities,
        "model_version": metadata.get("model_version"),
        "disclaimer": DISCLAIMER,
        "disclaimer_bn": DISCLAIMER_BN,
    }


# Backwards-friendly alias used by the API layer.
predict_text = predict_news


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Predict Bangla fake news with the trained model.")
    parser.add_argument("text", nargs="?", help="Bangla news text to classify")
    parser.add_argument("--headline", default=None, help="Optional headline")
    parser.add_argument("--model", default=str(DEFAULT_MODEL_PATH))
    args = parser.parse_args()
    if not args.text:
        parser.error("provide news text, e.g. python -m ml.predict 'ঢাকায় ...'")
    result = predict_news(args.text, headline=args.headline, model_path=args.model)
    print(json.dumps(result, ensure_ascii=False, indent=2))
