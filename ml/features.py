"""Shared canonicalization, Bangla morphology normalization, truncation, and paired transformers.

All transformers in this module live at top-level import paths (``ml.features``)
so scikit-learn pipelines serialized with ``joblib`` can be unpickled safely
across training, evaluation, and FastAPI serving processes.
"""
from __future__ import annotations

import re
import numpy as np
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics.pairwise import paired_cosine_distances
from sklearn.pipeline import FeatureUnion, Pipeline
from sklearn.preprocessing import Normalizer, StandardScaler

from ml.preprocess import clean_bangla_text

TOKEN_PATTERN = r"(?u)[\w\u0980-\u09FF]+"
_TOKEN_RE = re.compile(TOKEN_PATTERN)
_DIGIT_RE = re.compile(r"[0-9\u09E6-\u09EF]+")

_BANGLA_SUFFIXES = (
    "গুলোকে", "গুলির", "গুলোর", "সমূহের", "দেরকে", "গুলোতে",
    "গুলো", "গুলি", "সমূহ", "ভাবে", "খানা", "খানি",
    "দের", "েরটা", "েরটি", "েতে", "য়ের", "য়ে", "ের", "কে", "তে", "টা", "টি", "য়", "র",
)

_DOMAIN_ALIASES = {
    "independent news": "Independent News",
    "news 24": "News 24",
    "news24": "News 24",
    "prothom alo": "Prothom Alo",
    "prothomalo": "Prothom Alo",
    "samakal": "Samakal",
    "samakal news": "Samakal",
    "dhaka post": "Dhaka Post",
    "dhakatribune": "Dhaka Tribune",
    "deshrupantor": "Desh Rupantor",
    "facebook page": "Facebook Page",
}


def canonicalize_domain(value: str | None) -> str:
    """Normalize whitespace and known publisher name variants for auditing/grouping."""
    raw = re.sub(r"\s+", " ", (value or "")).strip()
    if not raw:
        return "Unknown"
    return _DOMAIN_ALIASES.get(raw.lower(), raw)


def canonicalize_source(value: str | None) -> str:
    """Normalize trailing whitespace/newlines in Source strings (e.g. 'Reuters\\n')."""
    raw = re.sub(r"\s+", " ", (value or "")).strip()
    return raw if raw else "Unknown"


def count_words(text: str | None) -> int:
    """Count whole Bangla/alphanumeric tokens in cleaned text."""
    return len(_TOKEN_RE.findall(clean_bangla_text(text or "")))


def truncate_words(text: str | None, max_words: int) -> str:
    """Truncate cleaned text deterministically to its first ``max_words`` tokens."""
    cleaned = clean_bangla_text(text or "")
    if max_words <= 0 or not cleaned:
        return cleaned
    return " ".join(_TOKEN_RE.findall(cleaned)[:max_words])


def combine_truncated_text(headline: str | None, content: str | None, max_content_words: int) -> str:
    """Combine cleaned headline with the first ``max_content_words`` content tokens."""
    parts = []
    h = clean_bangla_text(headline or "")
    if h:
        parts.append(h)
    c = truncate_words(content or "", max_content_words)
    if c:
        parts.append(c)
    return " ".join(parts).strip()


def strip_bangla_inflections(token: str) -> str:
    """Strip common Bangla inflectional suffixes while keeping at least 3 base chars."""
    t = token.strip()
    if len(t) <= 3:
        return t
    for suf in _BANGLA_SUFFIXES:
        if t.endswith(suf) and (len(t) - len(suf)) >= 3:
            return t[: -len(suf)]
    return t


_BANGLA_KEYTERM_STOPWORDS = {
    "ও", "এবং", "আর", "বা", "কিন্তু", "তবে", "যে", "যা", "যার", "যাদের",
    "এই", "সেই", "ওই", "তা", "তাই", "তার", "তাদের", "তিনি", "তাঁর",
    "হয়", "হয়েছে", "হবে", "হয়ে", "হলো", "হল", "করা", "করে", "করেছে",
    "করেন", "বলেন", "বলেছেন", "জানান", "জানিয়েছেন", "নিয়ে", "থেকে", "জন্য",
    "সাথে", "সঙ্গে", "মধ্যে", "দিয়ে", "পরে", "আগে", "কাছে", "উপর", "প্রতি",
    "না", "নয়", "নেই", "ছিল", "ছিলেন", "আছে", "আছেন", "একটি", "এক",
}


def compute_lexical_overlap_metrics(headline: str | None, content: str | None) -> dict:
    """Compute surface, morphological stem, character-3gram, bigram, and entity overlap.

    Returns ``word_overlap``, ``stem_overlap``, ``char3_overlap``, ``bigram_overlap``,
    ``digit_entity_match``, ``short_headline``, ``matched_terms``, ``missing_terms``,
    ``matched_digits``, ``missing_digits``, and composite ``lexical_overlap_score``
    without altering any classifier prediction.
    """
    h_clean = clean_bangla_text(headline or "")
    c_clean = clean_bangla_text(content or "")
    ht = _TOKEN_RE.findall(h_clean)
    ct = _TOKEN_RE.findall(c_clean)
    h_digits = sorted(set(_DIGIT_RE.findall(h_clean)))
    c_digits_set = set(_DIGIT_RE.findall(c_clean))
    matched_digits = [d for d in h_digits if d in c_digits_set][:8]
    missing_digits = [d for d in h_digits if d not in c_digits_set][:8]
    if len(ht) < 2 or len(ct) < 10:
        return {
            "sufficient_inputs": False,
            "head_tokens": len(ht),
            "body_tokens": len(ct),
            "short_headline": len(ht) <= 4,
            "word_overlap": None,
            "stem_overlap": None,
            "char3_overlap": None,
            "bigram_overlap": None,
            "digit_entity_match": None,
            "lexical_overlap_score": None,
            "matched_terms": [],
            "missing_terms": [],
            "matched_digits": matched_digits,
            "missing_digits": missing_digits,
        }
    hs, cs = set(ht), set(ct)
    word_ov = len(hs & cs) / len(hs)

    h_stems = {strip_bangla_inflections(w) for w in hs}
    c_stems = {strip_bangla_inflections(w) for w in cs}
    stem_ov = len(h_stems & c_stems) / len(h_stems) if h_stems else 0.0

    # Ordered human-readable key headline terms present/missing in body
    matched_terms: list[str] = []
    missing_terms: list[str] = []
    seen_disp: set[str] = set()
    for w in ht:
        if w in seen_disp or w in _BANGLA_KEYTERM_STOPWORDS or len(w) < 2:
            continue
        seen_disp.add(w)
        stem_w = strip_bangla_inflections(w)
        if w in cs or stem_w in c_stems:
            if len(matched_terms) < 12:
                matched_terms.append(w)
        else:
            if len(missing_terms) < 12:
                missing_terms.append(w)

    hb = set(zip(ht, ht[1:])) if len(ht) >= 2 else set()
    cb = set(zip(ct, ct[1:])) if len(ct) >= 2 else set()
    bi_ov = (len(hb & cb) / len(hb)) if hb else 0.0

    h3 = {w[i:i + 3] for w in ht for i in range(max(1, len(w) - 2))}
    c3 = {w[i:i + 3] for w in ct for i in range(max(1, len(w) - 2))}
    c3_ov = (len(h3 & c3) / len(h3)) if h3 else 0.0

    h_digits_set = set(h_digits)
    digit_match = round(float(len(h_digits_set & c_digits_set) / len(h_digits_set)), 4) if h_digits_set else None

    score = round(float(0.30 * word_ov + 0.25 * stem_ov + 0.35 * c3_ov + 0.10 * bi_ov), 4)
    return {
        "sufficient_inputs": True,
        "head_tokens": len(ht),
        "body_tokens": len(ct),
        "short_headline": len(ht) <= 4,
        "word_overlap": round(float(word_ov), 4),
        "stem_overlap": round(float(stem_ov), 4),
        "char3_overlap": round(float(c3_ov), 4),
        "bigram_overlap": round(float(bi_ov), 4),
        "digit_entity_match": digit_match,
        "lexical_overlap_score": score,
        "matched_terms": matched_terms,
        "missing_terms": missing_terms,
        "matched_digits": matched_digits,
        "missing_digits": missing_digits,
    }


def _extract_pair(item) -> tuple[str, str]:
    if isinstance(item, dict):
        return clean_bangla_text(item.get("headline", "")), clean_bangla_text(item.get("content", ""))
    if isinstance(item, (tuple, list)) and len(item) >= 2:
        return clean_bangla_text(item[0]), clean_bangla_text(item[1])
    return clean_bangla_text(item), ""


class PairFieldSelector(BaseEstimator, TransformerMixin):
    """Select either 'headline' or 'content' text from paired inputs."""

    def __init__(self, field: str = "headline"):
        self.field = field

    def fit(self, X, y=None):
        return self

    def transform(self, X):
        idx = 0 if self.field == "headline" else 1
        return [_extract_pair(item)[idx] for item in X]

    def get_feature_names_out(self, input_features=None):
        return np.array([self.field])


class PairwiseOverlapTransformer(BaseEstimator, TransformerMixin):
    """Compute leak-free pairwise similarity features between Headline and Content."""

    def __init__(self, max_word_features: int = 15000, max_char_features: int = 20000):
        self.max_word_features = max_word_features
        self.max_char_features = max_char_features
        self._word_vec = None
        self._char_vec = None

    def fit(self, X, y=None):
        pairs = [_extract_pair(item) for item in X]
        corpus = [h for h, _ in pairs] + [c for _, c in pairs]
        self._word_vec = TfidfVectorizer(
            token_pattern=TOKEN_PATTERN,
            ngram_range=(1, 2),
            max_features=self.max_word_features,
            min_df=2,
            sublinear_tf=True,
        ).fit(corpus)
        self._char_vec = TfidfVectorizer(
            analyzer="char_wb",
            ngram_range=(3, 4),
            max_features=self.max_char_features,
            min_df=4,
            sublinear_tf=True,
        ).fit(corpus)
        return self

    def transform(self, X) -> np.ndarray:
        pairs = [_extract_pair(item) for item in X]
        heads = [h for h, _ in pairs]
        bodies = [c for _, c in pairs]
        hw = self._word_vec.transform(heads)
        cw = self._word_vec.transform(bodies)
        wcos = np.asarray(hw.multiply(cw).sum(axis=1)).ravel()

        hc = self._char_vec.transform(heads)
        cc = self._char_vec.transform(bodies)
        ccos = np.asarray(hc.multiply(cc).sum(axis=1)).ravel()

        rows = []
        for idx, (h, c) in enumerate(pairs):
            ht = _TOKEN_RE.findall(h)
            ct = _TOKEN_RE.findall(c)
            hs, cs = set(ht), set(ct)
            word_ov = len(hs & cs) / len(hs) if hs else 0.0
            h_st = {strip_bangla_inflections(w) for w in hs}
            c_st = {strip_bangla_inflections(w) for w in cs}
            stem_ov = len(h_st & c_st) / len(h_st) if h_st else 0.0
            hb = set(zip(ht, ht[1:])) if len(ht) >= 2 else set()
            cb = set(zip(ct, ct[1:])) if len(ct) >= 2 else set()
            bi_ov = len(hb & cb) / len(hb) if hb else 0.0
            h3 = {w[i:i + 3] for w in ht for i in range(max(1, len(w) - 2))}
            c3 = {w[i:i + 3] for w in ct for i in range(max(1, len(w) - 2))}
            c3_ov = len(h3 & c3) / len(h3) if h3 else 0.0
            rows.append([float(wcos[idx]), float(ccos[idx]), float(word_ov), float(stem_ov), float(c3_ov), float(bi_ov)])
        return np.array(rows, dtype=float)

    def get_feature_names_out(self, input_features=None):
        return np.array([
            "pair:word_tfidf_cosine",
            "pair:char_ngram_cosine",
            "pair:headline_word_overlap",
            "pair:headline_stem_overlap",
            "pair:headline_char3_overlap",
            "pair:headline_bigram_overlap",
        ])


def make_word_char_pipeline(clf, *, max_word_features: int = 20000, max_char_features: int = 15000) -> Pipeline:
    """Combined Word (1-2) + Character-WB (3-4) TF-IDF pipeline without metadata."""
    feats = FeatureUnion([
        (
            "word",
            TfidfVectorizer(
                preprocessor=clean_bangla_text,
                token_pattern=TOKEN_PATTERN,
                ngram_range=(1, 2),
                max_features=max_word_features,
                min_df=2,
                sublinear_tf=True,
            ),
        ),
        (
            "char",
            TfidfVectorizer(
                preprocessor=clean_bangla_text,
                analyzer="char_wb",
                ngram_range=(3, 4),
                max_features=max_char_features,
                min_df=5,
                sublinear_tf=True,
            ),
        ),
    ])
    return Pipeline([("tfidf", feats), ("clf", clf)])


def make_separate_hc_pipeline(clf, *, head_features: int = 8000, content_features: int = 16000) -> Pipeline:
    """Separate Headline TF-IDF and Content TF-IDF pipeline for Fake/Real classification (§3C)."""
    feats = FeatureUnion([
        (
            "headline_tfidf",
            Pipeline([
                ("sel", PairFieldSelector("headline")),
                (
                    "tfidf",
                    TfidfVectorizer(
                        token_pattern=TOKEN_PATTERN,
                        ngram_range=(1, 2),
                        max_features=head_features,
                        min_df=2,
                        sublinear_tf=True,
                    ),
                ),
            ]),
        ),
        (
            "content_tfidf",
            Pipeline([
                ("sel", PairFieldSelector("content")),
                (
                    "tfidf",
                    TfidfVectorizer(
                        token_pattern=TOKEN_PATTERN,
                        ngram_range=(1, 2),
                        max_features=content_features,
                        min_df=2,
                        sublinear_tf=True,
                    ),
                ),
            ]),
        ),
    ])
    return Pipeline([("features", feats), ("clf", clf)])


def make_paired_relation_features() -> FeatureUnion:
    """Build FeatureUnion of separate Headline TF-IDF, Content TF-IDF & 6 Pairwise Similarity features."""
    return FeatureUnion([
        (
            "headline_tfidf",
            Pipeline([
                ("sel", PairFieldSelector("headline")),
                (
                    "tfidf",
                    TfidfVectorizer(
                        token_pattern=TOKEN_PATTERN,
                        ngram_range=(1, 2),
                        max_features=8000,
                        min_df=2,
                        sublinear_tf=True,
                    ),
                ),
            ]),
        ),
        (
            "content_tfidf",
            Pipeline([
                ("sel", PairFieldSelector("content")),
                (
                    "tfidf",
                    TfidfVectorizer(
                        token_pattern=TOKEN_PATTERN,
                        ngram_range=(1, 2),
                        max_features=16000,
                        min_df=2,
                        sublinear_tf=True,
                    ),
                ),
            ]),
        ),
        (
            "pairwise_similarity",
            Pipeline([
                ("pair", PairwiseOverlapTransformer()),
                ("scaler", StandardScaler()),
            ]),
        ),
    ])


def make_paired_relation_pipeline(C: float = 1.0, seed: int = 42) -> Pipeline:
    """Paired Headline+Content Relation classifier with balanced class weights."""
    return Pipeline([
        ("features", make_paired_relation_features()),
        (
            "clf",
            LogisticRegression(
                C=C,
                max_iter=1000,
                class_weight="balanced",
                random_state=seed,
            ),
        ),
    ])


class PairLsaSemanticTransformer(BaseEstimator, TransformerMixin):
    """CPU-lightweight LSA (TruncatedSVD) semantic cosine & concept features for (headline, content) pairs."""

    def __init__(self, n_components: int = 96, random_state: int = 42):
        self.n_components = n_components
        self.random_state = random_state

    def fit(self, X, y=None):
        pairs = [_extract_pair(item) for item in X]
        combined = [f"{h} {c}".strip() for h, c in pairs]
        self.vec_ = TfidfVectorizer(
            preprocessor=None,
            token_pattern=TOKEN_PATTERN,
            ngram_range=(1, 2),
            max_features=20000,
            min_df=2,
            sublinear_tf=True,
        )
        Z = self.vec_.fit_transform(combined)
        n_comp = max(2, min(int(self.n_components), max(2, min(Z.shape[0] - 1, Z.shape[1] - 1))))
        self.svd_ = TruncatedSVD(n_components=n_comp, random_state=self.random_state)
        self.svd_.fit(Z)
        self.norm_ = Normalizer(copy=False)
        return self

    def transform(self, X):
        pairs = [_extract_pair(item) for item in X]
        heads = [h for h, _ in pairs]
        bodies = [c for _, c in pairs]
        zh = self.norm_.transform(self.svd_.transform(self.vec_.transform(heads)))
        zc = self.norm_.transform(self.svd_.transform(self.vec_.transform(bodies)))
        lsa_cos = 1.0 - paired_cosine_distances(zh, zc)
        return lsa_cos.reshape(-1, 1)

    def get_feature_names_out(self, input_features=None):
        return np.array(["lsa_semantic_cosine"], dtype=object)


def make_word_char_lsa_features(
    *,
    max_word_features: int = 20000,
    max_char_features: int = 15000,
    lsa_components: int = 120,
    seed: int = 42,
) -> FeatureUnion:
    """Sparse word + char_wb TF-IDF combined with CPU TruncatedSVD semantic concept features."""
    return FeatureUnion([
        (
            "word",
            TfidfVectorizer(
                preprocessor=clean_bangla_text,
                token_pattern=TOKEN_PATTERN,
                ngram_range=(1, 2),
                max_features=max_word_features,
                min_df=2,
                sublinear_tf=True,
            ),
        ),
        (
            "char",
            TfidfVectorizer(
                preprocessor=clean_bangla_text,
                analyzer="char_wb",
                ngram_range=(3, 5),
                max_features=max_char_features,
                min_df=3,
                sublinear_tf=True,
            ),
        ),
        (
            "lsa",
            Pipeline([
                (
                    "tfidf",
                    TfidfVectorizer(
                        preprocessor=clean_bangla_text,
                        token_pattern=TOKEN_PATTERN,
                        ngram_range=(1, 2),
                        max_features=max_word_features,
                        min_df=2,
                        sublinear_tf=True,
                    ),
                ),
                ("svd", TruncatedSVD(n_components=lsa_components, random_state=seed)),
                ("scaler", StandardScaler()),
            ]),
        ),
    ])


def make_paired_relation_lsa_features(lsa_components: int = 96, seed: int = 42) -> FeatureUnion:
    """Paired relation features plus CPU TruncatedSVD headline-body latent semantic similarity."""
    base_union = make_paired_relation_features()
    return FeatureUnion(
        base_union.transformer_list
        + [
            (
                "lsa_similarity",
                Pipeline([
                    ("lsa_cos", PairLsaSemanticTransformer(n_components=lsa_components, random_state=seed)),
                    ("scaler", StandardScaler()),
                ]),
            ),
        ]
    )
