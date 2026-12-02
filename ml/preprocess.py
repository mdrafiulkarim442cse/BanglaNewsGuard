"""Bangla text preprocessing for BanglaNewsGuard.

Design rules (see the project README and the Phase 0 plan):
- Preserve Bangla characters (U+0980-U+09FF), Bengali and ASCII digits,
  dates and numbers -- they can carry signal.
- Preserve negations (না, নয়, নি, ...). There is NO stopword removal
  in v1, precisely so negations are never stripped.
- Normalise carefully: NFC Unicode, URLs / HTML removed, excess
  whitespace collapsed. Punctuation is mostly left for TF-IDF to
  tokenise; only characters outside the allowed set are replaced.
- This function is used as TfidfVectorizer(preprocessor=...), so the
  exact same cleaning runs at training time and at prediction time.
  It must stay importable as ``ml.preprocess.clean_bangla_text`` --
  joblib pickles the pipeline by reference to this function.
"""
from __future__ import annotations

import re
import unicodedata

# Bangla block, Latin letters, Bengali digits (০-৯) and ASCII digits.
# Everything else that is not whitespace or listed punctuation is
# replaced with a space. Punctuation kept: . , ! ? ; : - ' " ( ) / %
_URL_RE = re.compile(r"https?://\S+|www\.\S+", re.UNICODE)
_HTML_RE = re.compile(r"<[^>]+>", re.UNICODE)
_ALLOWED_SUB_RE = re.compile(r"[^\w\s\u0980-\u09ff.,!?;:'\"()/\-%।]", re.UNICODE)
_WS_RE = re.compile(r"\s+", re.UNICODE)
# Punctuation-insensitive key used only for near-duplicate detection.
_PUNCT_WS_RE = re.compile(r"[^\w\u0980-\u09ff]+", re.UNICODE)


def clean_bangla_text(text) -> str:
    """Clean one Bangla (or mixed Bangla/English) string.

    Returns "" for missing / non-string input. Never raises on
    ordinary text -- a prediction must not crash on a stray character.
    """
    if text is None:
        return ""
    # pandas NaN / NA / NaT all float / non-str: treat as empty.
    if not isinstance(text, str):
        try:
            import math

            if isinstance(text, float) and math.isnan(text):
                return ""
        except Exception:
            pass
        return ""
    text = unicodedata.normalize("NFC", text)
    text = _URL_RE.sub(" ", text)
    text = _HTML_RE.sub(" ", text)
    # Keep Bangla, alphanumeric, whitespace and small punctuation set using fast C regex.
    text = _ALLOWED_SUB_RE.sub(" ", text)
    # Latin letters only are lowercased; Bangla has no case.
    text = text.lower()
    text = _WS_RE.sub(" ", text).strip()
    return text


def combine_text(headline, content) -> str:
    """Combine headline + article body into the single model input.

    Headline first (it is short and information-dense), then body.
    Missing parts contribute nothing; the result is cleaned once.
    """
    parts = []
    for part in (headline, content):
        if isinstance(part, str) and part.strip():
            parts.append(part.strip())
    return clean_bangla_text(" ".join(parts))


def near_duplicate_key(cleaned_text: str) -> str:
    """Punctuation/whitespace-insensitive key for near-dup detection.

    Two records that differ only in punctuation or spacing share a key.
    This is an *investigation* key -- see train.py -- not a feature.
    """
    return _PUNCT_WS_RE.sub("", cleaned_text or "")


def text_hash(cleaned_text: str) -> str:
    """Stable hash of the cleaned text, used for leakage checks."""
    import hashlib

    return hashlib.sha256((cleaned_text or "").encode("utf-8")).hexdigest()
