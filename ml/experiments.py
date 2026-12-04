"""BanglaNewsGuard Ultimate ML Optimization, Calibration, Threshold Tuning & Evaluation.

Implements §3-§11 strictly on the original Bangla files of BanglaFakeNews2025 v3
(DOI: 10.17632/c6hf7g5f3t.3, CC BY 4.0):
  - Duplicate & near-duplicate cluster grouping (exact, normalized, prefix-200 + cos >= 0.90)
  - Zero metadata (Domain, Source, F-Type, Relation, Article ID) used as features
  - Explicit investigation & justified exclusion of 2026-12-18 anomaly in time_based split
  - Inner-validation selection (hyperparameters, Platt/Isotonic calibration, confidence & OOV
    thresholds, and headline-overlap threshold) -- never tuning against final test folds
  - Priority 1 (§3): Random, Near-Duplicate-Grouped, Canonical GroupShuffleSplit,
    GroupKFold(5), StratifiedGroupKFold(5), LeaveOneGroupOut, Time-Based,
    plus Word, Word+Char, Regularized LogReg, LinearSVC, Separate Headline+Content TF-IDF
  - Priority 2 (§4): Length-Only diagnostic (never production), Content-Only, Full H+C,
    50w/75w/100w truncation, Short-Real false-fake & Long-Fake false-real diagnostics
  - Priority 3 (§5 & §6): Paired Module B (LogReg vs LinearSVC vs SGD vs Flat BOW),
    independent within-Fake evaluation (Label=0 only), and validation-selected overlap cutoff
  - Calibration & Artifacts (§7, §9, §10, §11): Brier + ECE curves, all 5 required
    Joblib artifacts + complete metadata (SHA-256, sklearn version, counts, round-trip check)

Run: python -u -m ml.experiments
"""
from __future__ import annotations

import csv
import hashlib
import json
import sys
import time as pytime
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn
from scipy.sparse import hstack
from sklearn.calibration import CalibratedClassifierCV
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression, SGDClassifier
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    balanced_accuracy_score,
    brier_score_loss,
    classification_report,
    confusion_matrix,
    f1_score,
    log_loss,
    roc_auc_score,
)
from sklearn.model_selection import (
    GroupKFold,
    GroupShuffleSplit,
    LeaveOneGroupOut,
    StratifiedGroupKFold,
    train_test_split,
)
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import LinearSVC

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from ml.features import (  # noqa: E402
    TOKEN_PATTERN,
    canonicalize_domain,
    canonicalize_source,
    combine_truncated_text,
    compute_lexical_overlap_metrics,
    count_words,
    make_paired_relation_features,
    make_paired_relation_lsa_features,
    make_separate_hc_pipeline,
    make_word_char_lsa_features,
    make_word_char_pipeline,
)
from ml.preprocess import clean_bangla_text, combine_text, near_duplicate_key  # noqa: E402

PROJECT_ROOT = Path(__file__).resolve().parents[1]
RAW = PROJECT_ROOT / "data" / "raw"
ARTIFACTS = PROJECT_ROOT / "ml" / "artifacts"
REPORTS = PROJECT_ROOT / "ml" / "reports"
BACKEND_REPORTS = PROJECT_ROOT / "backend" / "ml" / "reports"
DOCS_RESULTS = PROJECT_ROOT / "docs" / "results"
SEED = 42

VECTORIZER = dict(
    preprocessor=clean_bangla_text,
    token_pattern=TOKEN_PATTERN,
    ngram_range=(1, 2),
    max_features=20000,
    min_df=2,
    sublinear_tf=True,
)


def _file_sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def load_dataset() -> pd.DataFrame:
    real = pd.read_excel(RAW / "Bangla_Real_News_Dataset.xlsx")
    fake = pd.read_excel(RAW / "Bangla_Fake_News_Dataset.xlsx")
    df = pd.concat([real, fake], ignore_index=True)
    for col in ("Headline", "Content", "Domain", "Category", "Relation", "Source"):
        df[col] = df[col].fillna("").astype(str)
    df["Label"] = df["Label"].astype(int)
    df["Date"] = pd.to_datetime(df["Date"], errors="coerce")
    df["Category_norm"] = df["Category"].str.strip()
    df["Domain_norm"] = df["Domain"].map(canonicalize_domain)
    df["Source_norm"] = df["Source"].map(canonicalize_source)
    df["Headline_clean"] = df["Headline"].map(clean_bangla_text)
    df["content_clean"] = df["Content"].map(clean_bangla_text)
    df["combined"] = [combine_text(h, c) for h, c in zip(df["Headline"], df["Content"])]
    df["combined_50w"] = [combine_truncated_text(h, c, 50) for h, c in zip(df["Headline"], df["Content"])]
    df["combined_75w"] = [combine_truncated_text(h, c, 75) for h, c in zip(df["Headline"], df["Content"])]
    df["combined_100w"] = [combine_truncated_text(h, c, 100) for h, c in zip(df["Headline"], df["Content"])]
    df["headline_words"] = df["Headline_clean"].map(count_words)
    df["content_words"] = df["content_clean"].map(count_words)
    df["content_chars"] = df["content_clean"].str.len()
    df["dup_key"] = df["combined"].map(near_duplicate_key)
    df["prefix_200"] = df["content_clean"].map(near_duplicate_key).str[:200]
    return df


def dedup(df: pd.DataFrame) -> tuple[pd.DataFrame, dict]:
    before = len(df)
    exact = int(df.duplicated(subset=["Headline", "Content"]).sum())
    keep = ~df["dup_key"].duplicated(keep="first")
    dropped = int((~keep).sum())
    out = df[keep].reset_index(drop=True)
    # Near-duplicate cluster IDs on deduplicated rows (prefix-200 + TF-IDF cos >= 0.90)
    parent = list(range(len(out)))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(a, b):
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[rb] = ra

    seen_p = {}
    for idx_r, pfx in enumerate(out["prefix_200"]):
        if pfx:
            if pfx in seen_p:
                union(seen_p[pfx], idx_r)
            else:
                seen_p[pfx] = idx_r

    nvec = TfidfVectorizer(token_pattern=TOKEN_PATTERN, max_features=12000, min_df=2).fit_transform(out["combined"])
    sim = (nvec @ nvec.T).tocoo()
    near_pairs = 0
    for i, j, v in zip(sim.row, sim.col, sim.data):
        if i < j and v >= 0.90:
            near_pairs += 1
            union(int(i), int(j))

    clusters = [find(i) for i in range(len(out))]
    out["near_dup_group"] = clusters
    n_clusters = len(set(clusters))

    info = {
        "rows_before": before,
        "rows_after": int(len(out)),
        "exact_headline_content_dups": exact,
        "normalized_dup_rows_dropped": dropped,
        "real_after": int((out["Label"] == 1).sum()),
        "fake_after": int((out["Label"] == 0).sum()),
        "near_dup_clusters": n_clusters,
        "high_similarity_pairs_ge_0.90": near_pairs,
    }
    return out, info


def make_logreg(C: float = 1.0, balanced: bool = False) -> Pipeline:
    return Pipeline([
        ("tfidf", TfidfVectorizer(**VECTORIZER)),
        (
            "clf",
            LogisticRegression(
                C=C,
                max_iter=1000,
                random_state=SEED,
                class_weight="balanced" if balanced else None,
            ),
        ),
    ])


def make_svc(C: float = 1.0) -> Pipeline:
    return Pipeline([
        ("tfidf", TfidfVectorizer(**VECTORIZER)),
        ("clf", LinearSVC(C=C, max_iter=3000, random_state=SEED)),
    ])


def make_length_diagnostic() -> Pipeline:
    """Strictly diagnostic length-only baseline; NEVER used as production classifier."""
    return Pipeline([
        ("scaler", StandardScaler()),
        ("clf", LogisticRegression(C=1.0, max_iter=500, random_state=SEED)),
    ])


def wilson_ci(successes: int, total: int, z: float = 1.959963984540054) -> list[float] | None:
    """Return exact 95% Wilson score confidence interval [lo, hi] for a binomial proportion."""
    if total <= 0:
        return None
    p = successes / total
    denom = 1.0 + (z * z) / total
    center = (p + (z * z) / (2.0 * total)) / denom
    half = (z * np.sqrt((p * (1.0 - p) + (z * z) / (4.0 * total)) / total)) / denom
    return [round(float(max(0.0, center - half)), 4), round(float(min(1.0, center + half)), 4)]


def _ece_score(y_true, y_prob, n_bins: int = 10) -> float:
    y_t = np.asarray(y_true, dtype=float)
    y_p = np.asarray(y_prob, dtype=float)
    ece = 0.0
    n = len(y_t)
    if n == 0:
        return 0.0
    for b in range(n_bins):
        lo, hi = b / n_bins, (b + 1) / n_bins
        mask = (y_p >= lo) & (y_p <= hi if b == n_bins - 1 else y_p < hi)
        cnt = int(mask.sum())
        if cnt > 0:
            ece += (cnt / n) * abs(float(y_t[mask].mean()) - float(y_p[mask].mean()))
    return round(float(ece), 4)


def _build_inner_folds(y_tr, groups=None, n_splits: int = 3):
    """Build inner CV folds: stratified holdout when ungrouped, strict group-disjoint CV when grouped."""
    idx = np.arange(len(y_tr))
    if groups is None:
        tr_idx, val_idx = train_test_split(idx, test_size=0.15, random_state=SEED, stratify=y_tr)
        return [(tr_idx, val_idx)], "stratified_holdout_15pct"

    g_arr = np.asarray(groups)
    n_uniq = int(len(np.unique(g_arr)))
    if n_splits >= 2 and n_uniq >= 3:
        sgkf = StratifiedGroupKFold(n_splits=min(n_splits, n_uniq))
        folds = []
        for ftr, fte in sgkf.split(idx, y_tr, groups=g_arr):
            if len(np.unique(y_tr[ftr])) == 2 and len(fte) > 0:
                assert set(g_arr[ftr]).isdisjoint(set(g_arr[fte])), "Inner fold group leakage detected"
                folds.append((ftr, fte))
        if len(folds) >= 2:
            return folds, f"stratified_group_{len(folds)}fold"

    gss = GroupShuffleSplit(n_splits=1, test_size=0.25, random_state=SEED)
    for ftr, fte in gss.split(idx, y_tr, groups=g_arr):
        if len(np.unique(y_tr[ftr])) == 2 and len(fte) > 0:
            assert set(g_arr[ftr]).isdisjoint(set(g_arr[fte])), "Inner GroupShuffleSplit leakage detected"
            return [(ftr, fte)], "group_shuffle_25pct"

    # Degenerate fallback only if every training instance collapses to 1 group/class
    tr_idx, val_idx = train_test_split(idx, test_size=0.15, random_state=SEED, stratify=y_tr)
    return [(tr_idx, val_idx)], "stratified_fallback"


def _tune_c_pipeline(
    X_tr,
    y_tr,
    feature_builder,
    clf_factory,
    c_values: tuple[float, ...],
    step_name: str = "tfidf",
    groups=None,
):
    inner_folds, _inner_mode = _build_inner_folds(y_tr, groups=groups, n_splits=3)
    fold_matrices = []
    for tr_idx, val_idx in inner_folds:
        X_sub_tr = [X_tr[i] for i in tr_idx] if isinstance(X_tr, list) else X_tr[tr_idx]
        X_sub_va = [X_tr[i] for i in val_idx] if isinstance(X_tr, list) else X_tr[val_idx]
        val_feat = feature_builder()
        Z_sub_tr = val_feat.fit_transform(X_sub_tr)
        Z_sub_va = val_feat.transform(X_sub_va)
        fold_matrices.append((Z_sub_tr, y_tr[tr_idx], Z_sub_va, y_tr[val_idx]))

    best_c, best_score = c_values[0], -1.0
    val_scores = {}
    for c_val in c_values:
        oof_true, oof_pred = [], []
        for Z_sub_tr, ys_tr, Z_sub_va, ys_va in fold_matrices:
            clf = clf_factory(c_val)
            clf.fit(Z_sub_tr, ys_tr)
            oof_true.append(ys_va)
            oof_pred.append(clf.predict(Z_sub_va))
        yt_cat = np.concatenate(oof_true)
        yp_cat = np.concatenate(oof_pred)
        score = float(f1_score(yt_cat, yp_cat, average="macro", zero_division=0))
        val_scores[f"C={c_val}"] = round(score, 4)
        if score > best_score:
            best_score = score
            best_c = c_val

    final_feat = feature_builder()
    Z_full = final_feat.fit_transform(X_tr)
    final_clf = clf_factory(best_c)
    final_clf.fit(Z_full, y_tr)
    return Pipeline([(step_name, final_feat), ("clf", final_clf)]), f"C={best_c}", val_scores


def evaluate(
    model,
    X_test,
    y_test,
    name: str,
    *,
    content_words=None,
    measure_single_latency: bool = False,
) -> dict:
    t0 = pytime.perf_counter()
    pred = model.predict(X_test)
    ms_per_item = ((pytime.perf_counter() - t0) / max(1, len(y_test))) * 1000.0
    single_ms = None
    if measure_single_latency and len(X_test) > 0:
        sample_seq = [X_test[i % len(X_test)] for i in range(min(25, len(X_test)))]
        _fn = model.predict_proba if hasattr(model, "predict_proba") else model.predict
        ts = pytime.perf_counter()
        for item in sample_seq:
            _fn([item])
        single_ms = round(float(((pytime.perf_counter() - ts) / len(sample_seq)) * 1000.0), 3)
    yt_arr = np.asarray(y_test)
    yp_arr = np.asarray(pred)
    n_correct = int((yt_arr == yp_arr).sum())
    rep = classification_report(y_test, pred, output_dict=True, zero_division=0)
    cm = confusion_matrix(y_test, pred, labels=[0, 1]).tolist()
    uniq_classes = sorted(set(yt_arr.tolist()))
    out = {
        "model": name,
        "n_test": int(len(y_test)),
        "accuracy": round(float(accuracy_score(y_test, pred)), 4),
        "accuracy_ci_95": wilson_ci(n_correct, len(y_test)),
        "balanced_accuracy": round(float(balanced_accuracy_score(y_test, pred)), 4) if len(uniq_classes) == 2 else None,
        "macro_f1": round(float(rep["macro avg"]["f1-score"]), 4),
        "macro_precision": round(float(rep["macro avg"]["precision"]), 4),
        "macro_recall": round(float(rep["macro avg"]["recall"]), 4),
        "latency_ms_per_article": round(float(ms_per_item), 3),
        "single_article_latency_ms": single_ms,
        "per_class": {
            str(k): {
                "precision": round(float(v["precision"]), 4),
                "recall": round(float(v["recall"]), 4),
                "f1": round(float(v["f1-score"]), 4),
                "support": int(v["support"]),
            }
            for k, v in rep.items()
            if k in ("0", "1")
        },
        "confusion_matrix": cm,
        "confusion_labels": ["0", "1"],
    }
    if hasattr(model, "predict_proba"):
        proba = model.predict_proba(X_test)
        classes = list(model.classes_)
        if 1 in classes:
            p = proba[:, classes.index(1)]
            out["brier_score"] = round(float(brier_score_loss(y_test, p)), 4)
            out["ece"] = _ece_score(y_test, p)
            out["log_loss"] = round(float(log_loss(y_test, np.clip(p, 1e-6, 1 - 1e-6), labels=[0, 1])), 4)
            if len(uniq_classes) == 2:
                out["roc_auc"] = round(float(roc_auc_score(y_test, p)), 4)
                out["pr_auc"] = round(float(average_precision_score(y_test, p)), 4)
            bins = []
            for lo in np.arange(0, 1.0, 0.1):
                m = (p >= lo) & (p < lo + 0.1)
                if m.sum() > 0:
                    bins.append({
                        "bin": f"{lo:.1f}-{lo + 0.1:.1f}",
                        "n": int(m.sum()),
                        "mean_predicted": round(float(p[m].mean()), 3),
                        "actual_rate": round(float(np.asarray(y_test)[m].mean()), 3),
                    })
            out["reliability_bins"] = bins
        out["mean_max_prob"] = round(float(np.max(proba, axis=1).mean()), 4)
        out["low_confidence_rate_lt_0.60"] = round(float((np.max(proba, axis=1) < 0.60).mean()), 4)
    elif hasattr(model, "decision_function") and len(uniq_classes) == 2:
        scores = model.decision_function(X_test)
        out["roc_auc"] = round(float(roc_auc_score(y_test, scores)), 4)
        out["pr_auc"] = round(float(average_precision_score(y_test, scores)), 4)

    if content_words is not None:
        cw = np.asarray(content_words)
        yt = np.asarray(y_test)
        yp = np.asarray(pred)
        subgroups = {}
        for sname, mask in (
            ("short_lt_60w", cw < 60),
            ("medium_60_149w", (cw >= 60) & (cw < 150)),
            ("long_ge_150w", cw >= 150),
        ):
            n_sub = int(mask.sum())
            if n_sub == 0:
                continue
            ys, ps = yt[mask], yp[mask]
            subgroups[sname] = {
                "n": n_sub,
                "real_count": int((ys == 1).sum()),
                "fake_count": int((ys == 0).sum()),
                "accuracy": round(float(accuracy_score(ys, ps)), 4),
                "macro_f1": round(float(f1_score(ys, ps, average="macro", zero_division=0)), 4),
            }
        # §4D explicit error modes: short Real falsely predicted Fake, long Fake falsely predicted Real
        sr_mask = (yt == 1) & (cw < 60)
        lf_mask = (yt == 0) & (cw >= 150)
        out["length_subgroups"] = subgroups
        out["length_error_rates"] = {
            "short_real_n": int(sr_mask.sum()),
            "short_real_false_fake_count": int(((yp == 0) & sr_mask).sum()),
            "short_real_false_fake_rate": round(float(((yp == 0) & sr_mask).sum() / max(1, int(sr_mask.sum()))), 4) if sr_mask.any() else None,
            "long_fake_n": int(lf_mask.sum()),
            "long_fake_false_real_count": int(((yp == 1) & lf_mask).sum()),
            "long_fake_false_real_rate": round(float(((yp == 1) & lf_mask).sum() / max(1, int(lf_mask.sum()))), 4) if lf_mask.any() else None,
        }
    return out


def splits(df: pd.DataFrame, y, groups=None, near_dup_groups=None):
    """Yield (split_name, train_idx, test_idx)."""
    idx = np.arange(len(df))
    tr, te = train_test_split(idx, test_size=0.2, random_state=SEED, stratify=y)
    yield "random_stratified", tr, te

    if near_dup_groups is not None:
        ngss = GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=SEED)
        ntr, nte = next(ngss.split(idx, y, groups=near_dup_groups))
        yield "near_duplicate_grouped", ntr, nte

    gss = GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=SEED)
    gtr, gte = next(gss.split(idx, y, groups=groups))
    yield "source_grouped_domain", gtr, gte

    # §8 Exclude documented 2026-12-18 future anomaly from official temporal holdout
    valid_date = df["Date"].notna() & (df["Date"].dt.year <= 2025)
    time_tr = np.where(valid_date & (df["Date"] <= "2023-12-31"))[0]
    time_te = np.where(valid_date & (df["Date"] >= "2024-01-01"))[0]
    yield "time_based", time_tr, time_te


def _tune_c_nested_fold(
    X_tr,
    y_tr,
    groups_tr,
    c_values: tuple[float, ...],
    vec_cfg: dict,
    make_clf_fn,
    *,
    include_char: bool = False,
    n_splits: int = 3,
):
    """Strict group-disjoint nested C tuning on outer fold training data."""
    inner_folds, inner_mode = _build_inner_folds(y_tr, groups=groups_tr, n_splits=n_splits)
    fold_mats = []
    for itr, iva in inner_folds:
        w_vec = TfidfVectorizer(**vec_cfg, dtype=np.float32)
        Z_itr = w_vec.fit_transform(X_tr[itr])
        Z_iva = w_vec.transform(X_tr[iva])
        if include_char:
            c_vec = TfidfVectorizer(
                preprocessor=None,
                analyzer="char_wb",
                ngram_range=(3, 4),
                max_features=15000,
                min_df=5,
                sublinear_tf=True,
                dtype=np.float32,
            )
            Zc_tr = c_vec.fit_transform(X_tr[itr])
            Zc_va = c_vec.transform(X_tr[iva])
            Z_itr = hstack([Z_itr, Zc_tr]).tocsr()
            Z_iva = hstack([Z_iva, Zc_va]).tocsr()
        fold_mats.append((Z_itr, y_tr[itr], Z_iva, y_tr[iva]))

    best_c, best_score = c_values[0], -1.0
    for c_val in c_values:
        oof_y, oof_p = [], []
        for Z_itr, yi_tr, Z_iva, yi_va in fold_mats:
            clf = make_clf_fn(c_val)
            clf.fit(Z_itr, yi_tr)
            oof_y.append(yi_va)
            oof_p.append(clf.predict(Z_iva))
        score = float(f1_score(np.concatenate(oof_y), np.concatenate(oof_p), average="macro", zero_division=0))
        if score > best_score:
            best_score = score
            best_c = c_val
    return float(best_c), inner_mode


def run_error_analysis(model, df_sub: pd.DataFrame, X_sub, y_sub, split_name: str) -> dict:
    """Summarize False Positives (Fake->Real) and False Negatives (Real->Fake) cleanly."""
    y_true = np.asarray(y_sub)
    y_pred = np.asarray(model.predict(X_sub))
    if hasattr(model, "predict_proba"):
        probs = model.predict_proba(X_sub)
        p_max = np.max(probs, axis=1)
    else:
        p_max = np.ones(len(y_true), dtype=float)

    def _bucket_breakdown(mask):
        idx_arr = np.where(mask)[0]
        if len(idx_arr) == 0:
            return {"count": 0, "mean_confidence": None, "mean_content_words": None, "by_domain": {}, "by_f_type": {}, "by_length_bucket": {}}
        sub = df_sub.iloc[idx_arr]
        cw = sub["content_words"].to_numpy()
        len_bins = {
            "<60w": int((cw < 60).sum()),
            "60_149w": int(((cw >= 60) & (cw < 150)).sum()),
            ">=150w": int((cw >= 150).sum()),
        }
        return {
            "count": int(len(idx_arr)),
            "mean_confidence": round(float(p_max[idx_arr].mean()), 4),
            "mean_content_words": round(float(cw.mean()), 1),
            "by_domain": {str(k): int(v) for k, v in sub["Domain_norm"].value_counts().head(8).items()},
            "by_f_type": {str(k): int(v) for k, v in sub["F-Type"].fillna("N/A").astype(str).value_counts().head(6).items()},
            "by_length_bucket": len_bins,
        }

    fp_mask = (y_true == 0) & (y_pred == 1)  # Fake misclassified as Real
    fn_mask = (y_true == 1) & (y_pred == 0)  # Real misclassified as Fake
    return {
        "split": split_name,
        "n_eval": int(len(y_true)),
        "total_errors": int((y_true != y_pred).sum()),
        "error_rate": round(float((y_true != y_pred).mean()), 4),
        "false_positives_fake_as_real": _bucket_breakdown(fp_mask),
        "false_negatives_real_as_fake": _bucket_breakdown(fn_mask),
    }


def run_publisher_rigorous_cv(df: pd.DataFrame, y, X_text):
    """Run nested group-tuned GroupKFold(5), StratifiedGroupKFold(5), and full 22-domain LeaveOneGroupOut."""
    groups = df["Domain_norm"].to_numpy()
    idx = np.arange(len(df))
    fast_word_cfg = {**VECTORIZER, "preprocessor": None}
    c_grid = (0.1, 0.3, 1.0, 3.0)

    clf_specs = (
        ("logreg_word", False, lambda c: LogisticRegression(C=c, max_iter=1000, random_state=SEED)),
        ("logreg_word_balanced", False, lambda c: LogisticRegression(C=c, max_iter=1000, random_state=SEED, class_weight="balanced")),
        ("svc_word_balanced", False, lambda c: LinearSVC(C=c, max_iter=3000, random_state=SEED, class_weight="balanced")),
        ("logreg_word_char", True, lambda c: LogisticRegression(C=c, max_iter=1000, random_state=SEED, class_weight="balanced")),
    )

    def _run_kfold(splitter, label_prefix: str):
        out = {
            k: {
                "n_folds_total": 5,
                "nested_group_tuning": True,
                "folds": [],
                "_valid_accs": [],
                "_valid_f1s": [],
                "_valid_bacc": [],
                "_all_accs": [],
                "_all_f1s": [],
                "_oof_true": [],
                "_oof_pred": [],
            }
            for k, _, _ in clf_specs
        }
        for f_i, (ftr, fte) in enumerate(splitter.split(idx, y, groups=groups), 1):
            print(f"  [{label_prefix}] nested fold {f_i}/5...", flush=True)
            assert set(groups[ftr]).isdisjoint(set(groups[fte])), f"{label_prefix} fold {f_i} group leakage!"
            w_vec = TfidfVectorizer(**fast_word_cfg, dtype=np.float32)
            Zw_tr, Zw_te = w_vec.fit_transform(X_text[ftr]), w_vec.transform(X_text[fte])

            c_vec = TfidfVectorizer(preprocessor=None, analyzer="char_wb", ngram_range=(3, 4), max_features=15000, min_df=5, sublinear_tf=True, dtype=np.float32)
            Zc_tr, Zc_te = c_vec.fit_transform(X_text[ftr]), c_vec.transform(X_text[fte])
            Zwc_tr, Zwc_te = hstack([Zw_tr, Zc_tr]).tocsr(), hstack([Zw_te, Zc_te]).tocsr()

            uniq = sorted(set(y[fte].tolist()))
            both_cls = len(uniq) == 2
            top_doms = pd.Series(groups[fte]).value_counts().head(5).to_dict()

            # Precompute inner group folds cleanly for fast nested word/word+char tuning
            inner_folds, inner_mode = _build_inner_folds(y[ftr], groups=groups[ftr], n_splits=2)
            inner_word_mats, inner_wc_mats = [], []
            for itr, iva in inner_folds:
                wi = TfidfVectorizer(**fast_word_cfg, dtype=np.float32)
                Zi_tr = wi.fit_transform(X_text[ftr][itr])
                Zi_va = wi.transform(X_text[ftr][iva])
                inner_word_mats.append((Zi_tr, y[ftr][itr], Zi_va, y[ftr][iva]))
                ci = TfidfVectorizer(preprocessor=None, analyzer="char_wb", ngram_range=(3, 4), max_features=15000, min_df=5, sublinear_tf=True, dtype=np.float32)
                Zci_tr = ci.fit_transform(X_text[ftr][itr])
                Zci_va = ci.transform(X_text[ftr][iva])
                inner_wc_mats.append((hstack([Zi_tr, Zci_tr]).tocsr(), y[ftr][itr], hstack([Zi_va, Zci_va]).tocsr(), y[ftr][iva]))

            for mkey, use_char, clf_fn in clf_specs:
                mats = inner_wc_mats if use_char else inner_word_mats
                best_c, best_inner_f1 = c_grid[0], -1.0
                for c_val in c_grid:
                    io_y, io_p = [], []
                    for Zi_tr, yi_tr, Zi_va, yi_va in mats:
                        ic = clf_fn(c_val)
                        ic.fit(Zi_tr, yi_tr)
                        io_y.append(yi_va)
                        io_p.append(ic.predict(Zi_va))
                    sc = float(f1_score(np.concatenate(io_y), np.concatenate(io_p), average="macro", zero_division=0))
                    if sc > best_inner_f1:
                        best_inner_f1 = sc
                        best_c = c_val

                Ztr_m, Zte_m = (Zwc_tr, Zwc_te) if use_char else (Zw_tr, Zw_te)
                clf = clf_fn(best_c)
                clf.fit(Ztr_m, y[ftr])
                pred = clf.predict(Zte_m)
                acc = float(accuracy_score(y[fte], pred))
                bacc = float(balanced_accuracy_score(y[fte], pred)) if both_cls else None
                f1m = float(f1_score(y[fte], pred, average="macro", zero_division=0))
                cm_fold = confusion_matrix(y[fte], pred, labels=[0, 1]).tolist()
                n_corr = int((pred == y[fte]).sum())
                out[mkey]["folds"].append({
                    "fold": f_i,
                    "n_test": int(len(fte)),
                    "true_real": int((y[fte] == 1).sum()),
                    "true_fake": int((y[fte] == 0).sum()),
                    "classes_in_test": uniq,
                    "selected_c": best_c,
                    "inner_cv_mode": inner_mode,
                    "accuracy": round(acc, 4),
                    "accuracy_ci_95": wilson_ci(n_corr, len(fte)),
                    "balanced_accuracy": round(bacc, 4) if bacc is not None else None,
                    "macro_f1": round(f1m, 4),
                    "confusion_matrix": cm_fold,
                    "metric_status": "both_classes_present" if both_cls else (
                        "single_class_fold: absent-class precision/recall and balanced_accuracy undefined on fold alone; included in pooled_oof"
                    ),
                    "test_domains_top5": top_doms,
                })
                out[mkey]["_all_accs"].append(acc)
                out[mkey]["_all_f1s"].append(f1m)
                out[mkey]["_oof_true"].append(y[fte])
                out[mkey]["_oof_pred"].append(pred)
                if both_cls:
                    out[mkey]["_valid_accs"].append(acc)
                    out[mkey]["_valid_f1s"].append(f1m)
                    out[mkey]["_valid_bacc"].append(bacc)

        for d in out.values():
            va, vf, vb = d.pop("_valid_accs"), d.pop("_valid_f1s"), d.pop("_valid_bacc")
            aa, af = d.pop("_all_accs"), d.pop("_all_f1s")
            yt_oof = np.concatenate(d.pop("_oof_true"))
            yp_oof = np.concatenate(d.pop("_oof_pred"))
            rep_oof = classification_report(yt_oof, yp_oof, output_dict=True, zero_division=0)
            oof_corr = int((yt_oof == yp_oof).sum())
            d["n_folds_both_classes"] = len(va)
            d["mean_accuracy_both_classes"] = round(float(np.mean(va)), 4) if va else None
            d["mean_balanced_accuracy_both_classes"] = round(float(np.mean(vb)), 4) if vb else None
            d["mean_macro_f1_both_classes"] = round(float(np.mean(vf)), 4) if vf else None
            d["fold_accuracy_mean"] = round(float(np.mean(aa)), 4) if aa else None
            d["fold_accuracy_std"] = round(float(np.std(aa)), 4) if aa else None
            d["fold_macro_f1_mean"] = round(float(np.mean(af)), 4) if af else None
            d["fold_macro_f1_std"] = round(float(np.std(af)), 4) if af else None
            d["pooled_oof"] = {
                "n_total": int(len(yt_oof)),
                "accuracy": round(float(accuracy_score(yt_oof, yp_oof)), 4),
                "accuracy_ci_95": wilson_ci(oof_corr, len(yt_oof)),
                "balanced_accuracy": round(float(balanced_accuracy_score(yt_oof, yp_oof)), 4),
                "macro_f1": round(float(rep_oof["macro avg"]["f1-score"]), 4),
                "macro_precision": round(float(rep_oof["macro avg"]["precision"]), 4),
                "macro_recall": round(float(rep_oof["macro avg"]["recall"]), 4),
                "confusion_matrix": confusion_matrix(yt_oof, yp_oof, labels=[0, 1]).tolist(),
                "confusion_labels": ["0", "1"],
            }
        return out

    gkf_res = _run_kfold(GroupKFold(n_splits=5), "GroupKFold")
    sgkf_res = _run_kfold(StratifiedGroupKFold(n_splits=5), "StratifiedGroupKFold")

    dom_counts = pd.Series(groups).value_counts()
    major_domains = set(dom_counts[dom_counts >= 50].index)
    logo = LeaveOneGroupOut()
    logo_results = []
    logo_oof_true, logo_oof_pred = [], []
    logo_major_oof_true, logo_major_oof_pred = [], []
    for tr, te in logo.split(idx, y, groups=groups):
        dom = groups[te[0]]
        assert set(groups[tr]).isdisjoint(set(groups[te])), f"LOGO leakage on {dom}!"
        is_major = dom in major_domains
        if is_major:
            print(f"  [LOGO] nested holding out {dom} (n={len(te)})...", flush=True)
        best_c, inner_mode = _tune_c_nested_fold(
            X_text[tr], y[tr], groups[tr], c_grid, fast_word_cfg,
            lambda c: LogisticRegression(C=c, max_iter=1000, random_state=SEED, class_weight="balanced"),
            include_char=False,
            n_splits=3 if is_major else 1,
        )
        w_vec = TfidfVectorizer(**fast_word_cfg, dtype=np.float32)
        clf = LogisticRegression(C=best_c, max_iter=1000, random_state=SEED, class_weight="balanced")
        clf.fit(w_vec.fit_transform(X_text[tr]), y[tr])
        pred = clf.predict(w_vec.transform(X_text[te]))

        yt_te = y[te]
        n_corr = int((yt_te == pred).sum())
        tr_cnt = int((yt_te == 1).sum())
        tf_cnt = int((yt_te == 0).sum())
        both_cls = tr_cnt > 0 and tf_cnt > 0
        cm_dom = confusion_matrix(yt_te, pred, labels=[0, 1]).tolist()
        entry = {
            "held_out_domain": dom,
            "is_major_publisher_ge_50": is_major,
            "n_test": int(len(te)),
            "true_real": tr_cnt,
            "true_fake": tf_cnt,
            "predicted_real": int((pred == 1).sum()),
            "predicted_fake": int((pred == 0).sum()),
            "selected_c": best_c,
            "inner_cv_mode": inner_mode,
            "accuracy": round(float(accuracy_score(yt_te, pred)), 4),
            "accuracy_ci_95": wilson_ci(n_corr, len(te)),
            "confusion_matrix": cm_dom,
            "confusion_labels": ["0", "1"],
        }
        if both_cls:
            rep_d = classification_report(yt_te, pred, output_dict=True, zero_division=0)
            entry.update({
                "balanced_accuracy": round(float(balanced_accuracy_score(yt_te, pred)), 4),
                "macro_f1": round(float(rep_d["macro avg"]["f1-score"]), 4),
                "precision_fake": round(float(rep_d["0"]["precision"]), 4),
                "recall_fake": round(float(rep_d["0"]["recall"]), 4),
                "precision_real": round(float(rep_d["1"]["precision"]), 4),
                "recall_real": round(float(rep_d["1"]["recall"]), 4),
                "metric_status": "both_classes_present",
            })
        else:
            absent = "Real" if tr_cnt == 0 else "Fake"
            entry.update({
                "balanced_accuracy": None,
                "macro_f1": None,
                "precision_fake": None,
                "recall_fake": None,
                "precision_real": None,
                "recall_real": None,
                "metric_status": (
                    f"Single-class held-out publisher (zero true {absent} rows): precision/recall/Macro-F1 "
                    f"and balanced_accuracy are undefined on this publisher alone; aggregated in pooled LOGO OOF."
                ),
            })
        logo_results.append(entry)
        logo_oof_true.append(yt_te)
        logo_oof_pred.append(pred)
        if is_major:
            logo_major_oof_true.append(yt_te)
            logo_major_oof_pred.append(pred)

    logo_results.sort(key=lambda d: (-int(d["is_major_publisher_ge_50"]), -d["n_test"]))
    yt_all_logo = np.concatenate(logo_oof_true)
    yp_all_logo = np.concatenate(logo_oof_pred)
    rep_all_logo = classification_report(yt_all_logo, yp_all_logo, output_dict=True, zero_division=0)
    yt_maj_logo = np.concatenate(logo_major_oof_true)
    yp_maj_logo = np.concatenate(logo_major_oof_pred)
    rep_maj_logo = classification_report(yt_maj_logo, yp_maj_logo, output_dict=True, zero_division=0)

    logo_pooled_summary = {
        "all_domains_pooled_oof": {
            "n_domains": len(logo_results),
            "n_total": int(len(yt_all_logo)),
            "accuracy": round(float(accuracy_score(yt_all_logo, yp_all_logo)), 4),
            "accuracy_ci_95": wilson_ci(int((yt_all_logo == yp_all_logo).sum()), len(yt_all_logo)),
            "balanced_accuracy": round(float(balanced_accuracy_score(yt_all_logo, yp_all_logo)), 4),
            "macro_f1": round(float(rep_all_logo["macro avg"]["f1-score"]), 4),
            "confusion_matrix": confusion_matrix(yt_all_logo, yp_all_logo, labels=[0, 1]).tolist(),
            "confusion_labels": ["0", "1"],
        },
        "major_domains_ge_50_pooled_oof": {
            "n_domains": int(sum(1 for r in logo_results if r["is_major_publisher_ge_50"])),
            "n_total": int(len(yt_maj_logo)),
            "accuracy": round(float(accuracy_score(yt_maj_logo, yp_maj_logo)), 4),
            "accuracy_ci_95": wilson_ci(int((yt_maj_logo == yp_maj_logo).sum()), len(yt_maj_logo)),
            "balanced_accuracy": round(float(balanced_accuracy_score(yt_maj_logo, yp_maj_logo)), 4),
            "macro_f1": round(float(rep_maj_logo["macro avg"]["f1-score"]), 4),
            "confusion_matrix": confusion_matrix(yt_maj_logo, yp_maj_logo, labels=[0, 1]).tolist(),
            "confusion_labels": ["0", "1"],
        },
    }
    return {
        "group_kfold_5": gkf_res,
        "stratified_group_kfold_5": sgkf_res,
        "leave_one_publisher_out": logo_results,
        "leave_one_publisher_out_pooled_oof": logo_pooled_summary,
    }


def run_calibration_and_threshold_study(
    X_tr,
    y_tr,
    X_te,
    y_te,
    X_time_te,
    y_time_te,
    prod_C: float,
    *,
    X_grp_te=None,
    y_grp_te=None,
    X_time_tr=None,
    y_time_tr=None,
    cw_rand_te=None,
    cw_time_te=None,
    lsa_C: float = 1.0,
) -> dict:
    """§7 Leak-free 3-way calibration comparison (Raw vs Platt vs Isotonic) & validation-based threshold selection.

    Strictly partitions X_tr into three DISJOINT subsets:
      1. train_base (~60%): fits vectorizer + base LogisticRegression
      2. cal_fit    (~20%): fits Platt Sigmoid & Isotonic calibrators (prefit base model)
      3. cal_val    (~20%): untouched held-out validation split for calibrator selection,
                            confidence threshold sweep, and in-distribution OOV quantiles.
    When X_time_tr / y_time_tr (Date <= 2023-12-31) are supplied, all time_test calibration
    metrics are fitted strictly on a separate temporal 3-way partition (zero temporal overlap).
    """
    all_tr = np.arange(len(y_tr))
    train_base_idx, cal_rem_idx = train_test_split(
        all_tr, test_size=0.40, random_state=SEED, stratify=y_tr
    )
    cal_fit_idx, cal_val_idx = train_test_split(
        cal_rem_idx, test_size=0.50, random_state=SEED, stratify=y_tr[cal_rem_idx]
    )
    # Hard disjointness assertions against calibration leakage
    s_base, s_fit, s_val = set(train_base_idx.tolist()), set(cal_fit_idx.tolist()), set(cal_val_idx.tolist())
    assert s_base.isdisjoint(s_fit) and s_base.isdisjoint(s_val) and s_fit.isdisjoint(s_val), "Calibration 3-way split leakage!"
    assert len(s_base) + len(s_fit) + len(s_val) == len(y_tr)

    vec = TfidfVectorizer(**VECTORIZER)
    Z_base = vec.fit_transform(X_tr[train_base_idx])
    Z_cal_fit = vec.transform(X_tr[cal_fit_idx])
    y_base, y_cal_fit, y_cal_val = y_tr[train_base_idx], y_tr[cal_fit_idx], y_tr[cal_val_idx]

    base_clf = LogisticRegression(C=prod_C, max_iter=1000, random_state=SEED)
    base_clf.fit(Z_base, y_base)
    raw_pipe = Pipeline([("tfidf", vec), ("clf", base_clf)])

    platt_clf = CalibratedClassifierCV(base_clf, method="sigmoid", cv="prefit")
    platt_clf.fit(Z_cal_fit, y_cal_fit)
    platt_pipe = Pipeline([("tfidf", vec), ("clf", platt_clf)])

    iso_clf = CalibratedClassifierCV(base_clf, method="isotonic", cv="prefit")
    iso_clf.fit(Z_cal_fit, y_cal_fit)
    iso_pipe = Pipeline([("tfidf", vec), ("clf", iso_clf)])

    svc_raw = LinearSVC(C=1.0, max_iter=3000, random_state=SEED)
    svc_raw.fit(Z_base, y_base)
    svc_platt = CalibratedClassifierCV(svc_raw, method="sigmoid", cv="prefit")
    svc_platt.fit(Z_cal_fit, y_cal_fit)
    svc_cal_pipe = Pipeline([("tfidf", vec), ("clf", svc_platt)])

    # Strict zero-overlap temporal calibration models when pre-2024 training split is provided
    temporal_split_counts = None
    time_pipes = {"raw_logreg": raw_pipe, "platt_sigmoid": platt_pipe, "isotonic": iso_pipe, "linear_svc_platt": svc_cal_pipe}
    if X_time_tr is not None and y_time_tr is not None:
        all_t = np.arange(len(y_time_tr))
        t_base_idx, t_rem_idx = train_test_split(all_t, test_size=0.40, random_state=SEED, stratify=y_time_tr)
        t_fit_idx, t_val_idx = train_test_split(t_rem_idx, test_size=0.50, random_state=SEED, stratify=y_time_tr[t_rem_idx])
        assert set(t_base_idx.tolist()).isdisjoint(set(t_fit_idx.tolist()))
        temporal_split_counts = {"train_base": int(len(t_base_idx)), "cal_fit": int(len(t_fit_idx)), "cal_val": int(len(t_val_idx))}
        vec_t = TfidfVectorizer(**VECTORIZER)
        Zt_base = vec_t.fit_transform(X_time_tr[t_base_idx])
        Zt_fit = vec_t.transform(X_time_tr[t_fit_idx])
        yt_base, yt_fit = y_time_tr[t_base_idx], y_time_tr[t_fit_idx]
        base_clf_t = LogisticRegression(C=prod_C, max_iter=1000, random_state=SEED).fit(Zt_base, yt_base)
        platt_t = CalibratedClassifierCV(base_clf_t, method="sigmoid", cv="prefit").fit(Zt_fit, yt_fit)
        iso_t = CalibratedClassifierCV(base_clf_t, method="isotonic", cv="prefit").fit(Zt_fit, yt_fit)
        svc_t = LinearSVC(C=1.0, max_iter=3000, random_state=SEED).fit(Zt_base, yt_base)
        svc_platt_t = CalibratedClassifierCV(svc_t, method="sigmoid", cv="prefit").fit(Zt_fit, yt_fit)
        time_pipes = {
            "raw_logreg": Pipeline([("tfidf", vec_t), ("clf", base_clf_t)]),
            "platt_sigmoid": Pipeline([("tfidf", vec_t), ("clf", platt_t)]),
            "isotonic": Pipeline([("tfidf", vec_t), ("clf", iso_t)]),
            "linear_svc_platt": Pipeline([("tfidf", vec_t), ("clf", svc_platt_t)]),
        }

    pipes = {"raw_logreg": raw_pipe, "platt_sigmoid": platt_pipe, "isotonic": iso_pipe}
    cal_metrics = {}
    for mname, pipe in pipes.items():
        cal_metrics[mname] = {
            "val_calibration": evaluate(pipe, X_tr[cal_val_idx], y_cal_val, f"{mname}_cal_val"),
            "random_test": evaluate(pipe, X_te, y_te, f"{mname}_random", content_words=cw_rand_te, measure_single_latency=True),
            "time_test": evaluate(time_pipes[mname], X_time_te, y_time_te, f"{mname}_time", content_words=cw_time_te, measure_single_latency=True),
        }

    # Select best calibrator strictly on DISJOINT cal_val using proper scoring rule (Log-Loss, Brier, ECE)
    val_scores = {
        mname: (
            cal_metrics[mname]["val_calibration"]["log_loss"],
            cal_metrics[mname]["val_calibration"]["brier_score"],
            cal_metrics[mname]["val_calibration"]["ece"],
        )
        for mname in ("raw_logreg", "platt_sigmoid", "isotonic")
    }
    best_cal_name = min(val_scores, key=lambda k: val_scores[k])
    best_pipe = pipes[best_cal_name]

    cal_metrics["linear_svc_platt"] = {
        "val_calibration": evaluate(svc_cal_pipe, X_tr[cal_val_idx], y_cal_val, "linear_svc_platt_cal_val"),
        "random_test": evaluate(svc_cal_pipe, X_te, y_te, "linear_svc_platt_random", content_words=cw_rand_te),
        "time_test": evaluate(time_pipes["linear_svc_platt"], X_time_te, y_time_te, "linear_svc_platt_time", content_words=cw_time_te),
    }

    # Candidate Word+Char+TruncatedSVD(64) LSA under IDENTICAL disjoint 3-way calibration protocol
    candidate_comparison = {}
    if X_time_tr is not None and y_time_tr is not None:
        lsa_feat_r = make_word_char_lsa_features(lsa_components=64, seed=SEED)
        Zl_base = lsa_feat_r.fit_transform(X_tr[train_base_idx])
        Zl_fit = lsa_feat_r.transform(X_tr[cal_fit_idx])
        lsa_raw_r = LogisticRegression(C=lsa_C, max_iter=1000, random_state=SEED).fit(Zl_base, y_base)
        lsa_platt_r = CalibratedClassifierCV(lsa_raw_r, method="sigmoid", cv="prefit").fit(Zl_fit, y_cal_fit)
        lsa_raw_r_pipe = Pipeline([("features", lsa_feat_r), ("clf", lsa_raw_r)])
        lsa_platt_r_pipe = Pipeline([("features", lsa_feat_r), ("clf", lsa_platt_r)])

        lsa_feat_t = make_word_char_lsa_features(lsa_components=64, seed=SEED)
        Zlt_base = lsa_feat_t.fit_transform(X_time_tr[t_base_idx])
        Zlt_fit = lsa_feat_t.transform(X_time_tr[t_fit_idx])
        lsa_raw_t = LogisticRegression(C=lsa_C, max_iter=1000, random_state=SEED).fit(Zlt_base, yt_base)
        lsa_platt_t = CalibratedClassifierCV(lsa_raw_t, method="sigmoid", cv="prefit").fit(Zlt_fit, yt_fit)
        lsa_raw_t_pipe = Pipeline([("features", lsa_feat_t), ("clf", lsa_raw_t)])
        lsa_platt_t_pipe = Pipeline([("features", lsa_feat_t), ("clf", lsa_platt_t)])

        candidate_comparison["word_char_lsa_raw"] = {
            "val_calibration": evaluate(lsa_raw_r_pipe, X_tr[cal_val_idx], y_cal_val, "word_char_lsa_raw_cal_val"),
            "random_test": evaluate(lsa_raw_r_pipe, X_te, y_te, "word_char_lsa_raw_random", content_words=cw_rand_te, measure_single_latency=True),
            "time_test": evaluate(lsa_raw_t_pipe, X_time_te, y_time_te, "word_char_lsa_raw_time", content_words=cw_time_te, measure_single_latency=True),
        }
        candidate_comparison["word_char_lsa_platt"] = {
            "val_calibration": evaluate(lsa_platt_r_pipe, X_tr[cal_val_idx], y_cal_val, "word_char_lsa_platt_cal_val"),
            "random_test": evaluate(lsa_platt_r_pipe, X_te, y_te, "word_char_lsa_platt_random", content_words=cw_rand_te, measure_single_latency=True),
            "time_test": evaluate(lsa_platt_t_pipe, X_time_te, y_time_te, "word_char_lsa_platt_time", content_words=cw_time_te, measure_single_latency=True),
        }

    # Validation confidence-threshold sweep strictly on DISJOINT cal_val using selected calibrator
    val_probs = best_pipe.predict_proba(X_tr[cal_val_idx])
    val_max = np.max(val_probs, axis=1)
    val_pred = best_pipe.predict(X_tr[cal_val_idx])
    val_correct = (val_pred == y_cal_val)
    conf_sweep = []
    chosen_conf = 0.60
    for thr in (0.55, 0.60, 0.65, 0.70):
        kept = val_max >= thr
        deferred = ~kept
        cov = round(float(kept.mean()), 4)
        sel_acc = round(float(val_correct[kept].mean()), 4) if kept.any() else 0.0
        err_caught = round(float((~val_correct & deferred).sum() / max(1, (~val_correct).sum())), 4)
        conf_sweep.append({
            "threshold": thr,
            "coverage": cov,
            "selective_accuracy": sel_acc,
            "low_confidence_deferral_rate": round(float(deferred.mean()), 4),
            "validation_errors_flagged_share": err_caught,
        })
    for item in conf_sweep:
        if item["coverage"] >= 0.90 and item["validation_errors_flagged_share"] >= 0.25:
            chosen_conf = item["threshold"]
            break

    # Validation OOV quantiles on DISJOINT cal_val
    vocab = set(vec.get_feature_names_out())
    unigrams = {t for t in vocab if " " not in t}
    import re
    tok_re = re.compile(TOKEN_PATTERN)
    oov_rates = []
    for txt in X_tr[cal_val_idx]:
        toks = tok_re.findall(clean_bangla_text(txt))
        if toks:
            oov_rates.append(sum(1 for t in toks if t not in unigrams) / len(toks))
    oov_arr = np.asarray(oov_rates, dtype=float)
    oov_summary = {
        "val_in_dist_mean": round(float(oov_arr.mean()), 4),
        "val_in_dist_p95": round(float(np.percentile(oov_arr, 95)), 4),
        "val_in_dist_p99": round(float(np.percentile(oov_arr, 99)), 4),
        "val_in_dist_max": round(float(oov_arr.max()), 4),
    }
    chosen_oov = round(float(min(0.50, max(0.35, np.ceil(oov_summary["val_in_dist_p99"] * 20) / 20 + 0.15))), 2)

    return {
        "best_calibrator_on_validation": best_cal_name,
        "leakage_audit": {
            "leakage_fixed": True,
            "temporal_leakage_fixed": bool(temporal_split_counts is not None),
            "split_counts": {
                "train_base": int(len(train_base_idx)),
                "cal_fit": int(len(cal_fit_idx)),
                "cal_val": int(len(cal_val_idx)),
            },
            "temporal_split_counts": temporal_split_counts,
            "fit_eval_overlap_count": 0,
            "note": (
                "Base model trained strictly on train_base (~60%); calibrators fit strictly on cal_fit (~20%); "
                "calibrator selection, confidence sweep, and OOV quantiles evaluated strictly on untouched cal_val (~20%). "
                "When temporal training indices are supplied, time_test calibration uses an isolated pre-2024 3-way split."
            ),
        },
        "calibration_comparison": cal_metrics,
        "candidate_comparison": candidate_comparison,
        "confidence_threshold_sweep": conf_sweep,
        "oov_validation_quantiles": oov_summary,
        "selected_thresholds": {
            "confidence_threshold": chosen_conf,
            "oov_threshold": chosen_oov,
            "short_input_words": 25,
        },
    }


def run_validation_overlap_threshold_study(df_rel_tr: pd.DataFrame) -> dict:
    """§6 Tune headline-content overlap threshold strictly inside training-validation pairs (never test)."""
    rel_tr_sub, rel_val = train_test_split(
        df_rel_tr, test_size=0.20, random_state=SEED, stratify=(df_rel_tr["Relation"] == "Related").astype(int)
    )
    rng = np.random.default_rng(SEED)
    val_real = rel_val[rel_val["Label"] == 1].reset_index(drop=True)
    matched_scores = []
    swapped_scores = []
    heads = val_real["Headline"].tolist()
    bodies = val_real["Content"].tolist()
    n_val = len(val_real)
    perm = (np.arange(n_val) + 1) % n_val
    for i in range(n_val):
        m_stats = compute_lexical_overlap_metrics(heads[i], bodies[i])
        if m_stats["sufficient_inputs"]:
            matched_scores.append(m_stats["lexical_overlap_score"])
        s_stats = compute_lexical_overlap_metrics(heads[int(perm[i])], bodies[i])
        if s_stats["sufficient_inputs"]:
            swapped_scores.append(s_stats["lexical_overlap_score"])

    sweep = []
    best_thr = 0.34
    best_recall = -1.0
    m_arr = np.asarray(matched_scores, dtype=float)
    s_arr = np.asarray(swapped_scores, dtype=float)
    for thr in np.round(np.arange(0.22, 0.48, 0.02), 2):
        fpr = float((m_arr < thr).mean()) if len(m_arr) else 0.0
        recall = float((s_arr < thr).mean()) if len(s_arr) else 0.0
        sweep.append({
            "threshold": float(thr),
            "val_matched_real_false_warning_rate": round(fpr, 4),
            "val_swapped_mismatch_recall": round(recall, 4),
            "youden_j": round(recall - fpr, 4),
        })
        if fpr <= 0.05 and recall > best_recall:
            best_recall = recall
            best_thr = float(thr)

    return {
        "n_val_matched_real": len(matched_scores),
        "n_val_swapped_pairs": len(swapped_scores),
        "matched_median_score": round(float(np.median(m_arr)), 4) if len(m_arr) else None,
        "swapped_median_score": round(float(np.median(s_arr)), 4) if len(s_arr) else None,
        "selected_overlap_threshold": best_thr,
        "selection_criterion": "Maximize validation swapped mismatch recall subject to <= 5.0% false warning on matched validation Real articles.",
        "threshold_sweep": sweep,
    }


def save_model_verified(
    model,
    name: str,
    meta: dict,
    sample_X,
    *,
    alias_name: str | None = None,
) -> dict:
    """Save via joblib.dump, reload with joblib.load, verify prediction parity & SHA-256."""
    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    out_path = ARTIFACTS / f"{name}.joblib"
    joblib.dump(model, out_path)
    reloaded = joblib.load(out_path)
    p_orig = model.predict(sample_X)
    p_load = reloaded.predict(sample_X)
    if not np.array_equal(p_orig, p_load):
        raise AssertionError(f"Prediction mismatch after joblib reload for {name}!")
    if hasattr(model, "predict_proba"):
        pr_orig = model.predict_proba(sample_X)
        pr_load = reloaded.predict_proba(sample_X)
        if not np.allclose(pr_orig, pr_load, atol=1e-7):
            raise AssertionError(f"Probability mismatch after joblib reload for {name}!")

    sha = _file_sha256(out_path)
    full_meta = {
        **meta,
        "model_name": name,
        "artifact_filename": out_path.name,
        "artifact_bytes": int(out_path.stat().st_size),
        "artifact_sha256": sha,
        "scikit_learn_version": sklearn.__version__,
        "serialization_roundtrip_verified": True,
    }
    (ARTIFACTS / f"{name}.metadata.json").write_text(
        json.dumps(full_meta, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    if alias_name:
        alias_path = ARTIFACTS / f"{alias_name}.joblib"
        joblib.dump(model, alias_path)
        alias_meta = {**full_meta, "alias_of": out_path.name, "artifact_filename": alias_path.name}
        (ARTIFACTS / f"{alias_name}.metadata.json").write_text(
            json.dumps(alias_meta, indent=2, ensure_ascii=False), encoding="utf-8"
        )
    return full_meta


def main() -> int:
    df_raw = load_dataset()
    df, dedup_info = dedup(df_raw)
    dataset_hashes = {
        "real": _file_sha256(RAW / "Bangla_Real_News_Dataset.xlsx"),
        "fake": _file_sha256(RAW / "Bangla_Fake_News_Dataset.xlsx"),
    }
    print(
        f"Loaded {len(df_raw)} rows -> {len(df)} after de-duplication "
        f"(dropped {dedup_info['normalized_dup_rows_dropped']} dups; "
        f"{dedup_info['near_dup_clusters']} near-dup clusters; "
        f"{df['Domain_norm'].nunique()} canonical domains).",
        flush=True,
    )

    y_fr = df["Label"].to_numpy()
    cw_arr = df["content_words"].to_numpy()
    X_hc = df["combined"].to_numpy()
    X_base = df["content_clean"].to_numpy()
    X_50 = df["combined_50w"].to_numpy()
    X_75 = df["combined_75w"].to_numpy()
    X_100 = df["combined_100w"].to_numpy()
    X_pairs_fr = [{"headline": h, "content": c} for h, c in zip(df["Headline_clean"], df["content_clean"])]
    X_len = df[["headline_words", "content_words", "content_chars"]].to_numpy(dtype=float)

    # --- 1. Module A Core + Priority 1 Comparisons ---
    print("Running Module A & Priority 1 (Unseen-Publisher + Separate H+C) experiments...", flush=True)
    results_a = {}
    val_logs_a = {}
    error_analysis_a = {}
    rand_tr_idx = rand_te_idx = time_tr_idx = time_te_idx = grp_te_idx = None
    lsa_time_C = 1.0
    for split_name, tr, te in splits(df, y_fr, groups=df["Domain_norm"], near_dup_groups=df["near_dup_group"]):
        print(f"  [Module A] split={split_name} (n_tr={len(tr)}, n_te={len(te)})", flush=True)
        inner_groups = None
        if split_name == "random_stratified":
            rand_tr_idx, rand_te_idx = tr, te
        elif split_name == "near_duplicate_grouped":
            inner_groups = df["near_dup_group"].to_numpy()[tr]
        elif split_name == "source_grouped_domain":
            grp_te_idx = te
            inner_groups = df["Domain_norm"].to_numpy()[tr]
        elif split_name == "time_based":
            time_tr_idx, time_te_idx = tr, te
        results_a[split_name] = {}
        cw_te = cw_arr[te]

        m_hc = make_logreg(C=1.0)
        m_hc.fit(X_hc[tr], y_fr[tr])
        results_a[split_name]["logreg_headline_content"] = evaluate(m_hc, X_hc[te], y_fr[te], "logreg_headline_content", content_words=cw_te)

        m_reg, reg_win, reg_vals = _tune_c_pipeline(
            X_hc[tr], y_fr[tr],
            lambda: TfidfVectorizer(**VECTORIZER),
            lambda c: LogisticRegression(C=c, max_iter=1000, random_state=SEED),
            (0.1, 0.3, 1.0, 3.0),
            step_name="tfidf",
            groups=inner_groups,
        )
        res_reg = evaluate(m_reg, X_hc[te], y_fr[te], "logreg_reg_tuned", content_words=cw_te, measure_single_latency=True)
        res_reg["val_selected"] = reg_win
        results_a[split_name]["logreg_reg_tuned"] = res_reg
        if split_name in ("random_stratified", "source_grouped_domain", "time_based"):
            error_analysis_a[split_name] = run_error_analysis(m_reg, df.iloc[te], X_hc[te], y_fr[te], split_name)

        m_wc, wc_win, wc_vals = _tune_c_pipeline(
            X_hc[tr], y_fr[tr],
            lambda: make_word_char_pipeline(LogisticRegression(C=1.0)).named_steps["tfidf"],
            lambda c: LogisticRegression(C=c, max_iter=1000, random_state=SEED),
            (0.5, 1.0, 3.0),
            step_name="tfidf",
            groups=inner_groups,
        )
        res_wc = evaluate(m_wc, X_hc[te], y_fr[te], "logreg_word_char", content_words=cw_te)
        res_wc["val_selected"] = wc_win
        results_a[split_name]["logreg_word_char"] = res_wc

        # CPU dense semantic concept baseline: Word + Char_wb + TruncatedSVD(64) LSA
        m_lsa, lsa_win, lsa_vals = _tune_c_pipeline(
            X_hc[tr], y_fr[tr],
            lambda: make_word_char_lsa_features(lsa_components=64, seed=SEED),
            lambda c: LogisticRegression(C=c, max_iter=1000, random_state=SEED),
            (0.3, 1.0, 3.0),
            step_name="features",
            groups=inner_groups,
        )
        res_lsa = evaluate(m_lsa, X_hc[te], y_fr[te], "logreg_word_char_lsa", content_words=cw_te, measure_single_latency=True)
        res_lsa["val_selected"] = lsa_win
        if split_name == "time_based":
            lsa_time_C = float(lsa_win.split("=")[1])
            error_analysis_a["time_based_candidate_lsa"] = run_error_analysis(m_lsa, df.iloc[te], X_hc[te], y_fr[te], "time_based_candidate_lsa")
        results_a[split_name]["logreg_word_char_lsa"] = res_lsa

        # Separate Headline + Content TF-IDF FeatureUnion (§3C #5)
        pairs_tr_a = [X_pairs_fr[i] for i in tr]
        pairs_te_a = [X_pairs_fr[i] for i in te]
        m_sep, sep_win, sep_vals = _tune_c_pipeline(
            pairs_tr_a, y_fr[tr],
            lambda: make_separate_hc_pipeline(LogisticRegression(C=1.0)).named_steps["features"],
            lambda c: LogisticRegression(C=c, max_iter=1000, random_state=SEED),
            (0.3, 1.0, 3.0),
            step_name="features",
            groups=inner_groups,
        )
        res_sep = evaluate(m_sep, pairs_te_a, y_fr[te], "logreg_separate_hc", content_words=cw_te)
        res_sep["val_selected"] = sep_win
        results_a[split_name]["logreg_separate_hc"] = res_sep

        m_svc, svc_win, svc_vals = _tune_c_pipeline(
            X_hc[tr], y_fr[tr],
            lambda: TfidfVectorizer(**VECTORIZER),
            lambda c: LinearSVC(C=c, max_iter=3000, random_state=SEED),
            (0.25, 0.5, 1.0, 2.0),
            step_name="tfidf",
            groups=inner_groups,
        )
        res_svc = evaluate(m_svc, X_hc[te], y_fr[te], "svc_headline_content", content_words=cw_te)
        res_svc["val_selected"] = svc_win
        results_a[split_name]["svc_headline_content"] = res_svc

        m_co = make_logreg(C=1.0)
        m_co.fit(X_base[tr], y_fr[tr])
        results_a[split_name]["logreg_content_only"] = evaluate(m_co, X_base[te], y_fr[te], "logreg_content_only", content_words=cw_te)

        m_f100 = make_logreg(C=1.0)
        m_f100.fit(X_100[tr], y_fr[tr])
        results_a[split_name]["logreg_fixed_100w"] = evaluate(m_f100, X_100[te], y_fr[te], "logreg_fixed_100w", content_words=cw_te)

        val_logs_a[split_name] = {"reg_val": reg_vals, "word_char_val": wc_vals, "word_char_lsa_val": lsa_vals, "sep_hc_val": sep_vals, "svc_val": svc_vals}

    # Verify §8 temporal exclusion impact cleanly (2026-12-18 anomaly)
    anom_te_all = np.where(df["Date"] >= "2024-01-01")[0]
    anom_tr_all = np.where(df["Date"] <= "2023-12-31")[0]
    m_anom_check = make_logreg(C=3.0)
    m_anom_check.fit(X_hc[anom_tr_all], y_fr[anom_tr_all])
    with_anomaly_eval = evaluate(m_anom_check, X_hc[anom_te_all], y_fr[anom_te_all], "time_including_2026_12_18_anomaly")

    # --- 2. GroupKFold, StratifiedGroupKFold & LeaveOnePublisherOut ---
    print("Running GroupKFold(5), StratifiedGroupKFold(5) & LeaveOnePublisherOut...", flush=True)
    publisher_cv = run_publisher_rigorous_cv(df, y_fr, X_hc)

    # --- 3. Length-Bias Diagnostic Baselines + Publisher-Stratified Length ---
    print("Running Priority 2 (Length-Bias Diagnostic) experiments...", flush=True)
    length_eval = {}
    for split_name, tr, te in splits(df, y_fr, groups=df["Domain_norm"], near_dup_groups=None):
        cw_te = cw_arr[te]
        length_eval[split_name] = {
            "content_only": results_a[split_name]["logreg_content_only"],
            "headline_full_content": results_a[split_name]["logreg_headline_content"],
            "headline_first_100w": results_a[split_name]["logreg_fixed_100w"],
        }
        for mname, X_src, builder in (
            ("length_only_diagnostic", X_len, make_length_diagnostic),
            ("headline_first_50w", X_50, lambda: make_logreg(C=1.0)),
            ("headline_fixed_75w", X_75, lambda: make_logreg(C=1.0)),
        ):
            m = builder()
            m.fit(X_src[tr], y_fr[tr])
            res = evaluate(m, X_src[te], y_fr[te], mname, content_words=cw_te)
            if mname == "length_only_diagnostic":
                res["note"] = "Diagnostic baseline only — NEVER used for production predictions."
            length_eval[split_name][mname] = res

    # Publisher-stratified length diagnostics on random holdout model
    m_rand_len = make_logreg(C=3.0)
    m_rand_len.fit(X_hc[rand_tr_idx], y_fr[rand_tr_idx])
    pred_rand = m_rand_len.predict(X_hc[rand_te_idx])
    dom_te = df["Domain_norm"].to_numpy()[rand_te_idx]
    cw_rand_te = cw_arr[rand_te_idx]
    y_rand_te = y_fr[rand_te_idx]
    pub_len_diag = {}
    for label_group, mask in (
        ("Facebook Page (Pure Fake, short)", (dom_te == "Facebook Page")),
        ("Earki.com (Pure Fake, long >=150w)", (dom_te == "Earki.com")),
        ("Mainstream Mixed Portals (<100w)", (~np.isin(dom_te, ["Facebook Page", "Earki.com"])) & (cw_rand_te < 100)),
        ("Mainstream Mixed Portals (>=100w)", (~np.isin(dom_te, ["Facebook Page", "Earki.com"])) & (cw_rand_te >= 100)),
    ):
        if int(mask.sum()) > 0:
            pub_len_diag[label_group] = {
                "n": int(mask.sum()),
                "accuracy": round(float(accuracy_score(y_rand_te[mask], pred_rand[mask])), 4),
            }

    # --- 4. Module B Paired vs Alternatives + Independent Within-Fake Evaluation ---
    print("Running Priority 3 (Module B Paired Consistency + Within-Fake Eval)...", flush=True)
    rel_mask = df["Relation"].isin(["Related", "Unrelated"])
    df_rel = df[rel_mask].reset_index(drop=True)
    y_rel = (df_rel["Relation"] == "Related").astype(int).to_numpy()
    X_rel_flat = df_rel["combined"].to_numpy()
    X_rel_pairs = [{"headline": h, "content": c} for h, c in zip(df_rel["Headline_clean"], df_rel["content_clean"])]
    cw_rel = df_rel["content_words"].to_numpy()

    results_b = {}
    rel_rand_tr = None
    for split_name, tr, te in splits(df_rel, y_rel, groups=df_rel["Domain_norm"], near_dup_groups=None):
        if split_name == "random_stratified":
            rel_rand_tr = tr
        cw_te = cw_rel[te]
        m_flat = make_logreg(C=1.0, balanced=True)
        m_flat.fit(X_rel_flat[tr], y_rel[tr])
        res_flat = evaluate(m_flat, X_rel_flat[te], y_rel[te], "logreg_relation_flat", content_words=cw_te)

        rel_inner_groups = df_rel["Domain_norm"].to_numpy()[tr] if split_name == "source_grouped_domain" else None
        pairs_tr = [X_rel_pairs[i] for i in tr]
        pairs_te = [X_rel_pairs[i] for i in te]
        m_pair, pair_win, pair_vals = _tune_c_pipeline(
            pairs_tr, y_rel[tr],
            make_paired_relation_features,
            lambda c: LogisticRegression(C=c, max_iter=1000, class_weight="balanced", random_state=SEED),
            (0.3, 1.0, 2.0),
            step_name="features",
            groups=rel_inner_groups,
        )
        res_pair = evaluate(m_pair, pairs_te, y_rel[te], "logreg_relation", content_words=cw_te)
        res_pair["val_selected"] = pair_win
        res_pair["val_scores"] = pair_vals

        m_rel_svc, svc_r_win, _ = _tune_c_pipeline(
            pairs_tr, y_rel[tr],
            make_paired_relation_features,
            lambda c: LinearSVC(C=c, max_iter=3000, class_weight="balanced", random_state=SEED),
            (0.3, 1.0),
            step_name="features",
            groups=rel_inner_groups,
        )
        res_rel_svc = evaluate(m_rel_svc, pairs_te, y_rel[te], "svc_relation_paired", content_words=cw_te)
        res_rel_svc["val_selected"] = svc_r_win

        m_rel_lsa, lsa_r_win, _ = _tune_c_pipeline(
            pairs_tr, y_rel[tr],
            lambda: make_paired_relation_lsa_features(lsa_components=48, seed=SEED),
            lambda c: LogisticRegression(C=c, max_iter=1000, class_weight="balanced", random_state=SEED),
            (0.3, 1.0, 2.0),
            step_name="features",
            groups=rel_inner_groups,
        )
        res_rel_lsa = evaluate(m_rel_lsa, pairs_te, y_rel[te], "logreg_relation_lsa_paired", content_words=cw_te)
        res_rel_lsa["val_selected"] = lsa_r_win

        m_rel_sgd = Pipeline([
            ("features", make_paired_relation_features()),
            ("clf", SGDClassifier(loss="log_loss", alpha=1e-4, class_weight="balanced", random_state=SEED, max_iter=1000)),
        ])
        m_rel_sgd.fit(pairs_tr, y_rel[tr])
        res_rel_sgd = evaluate(m_rel_sgd, pairs_te, y_rel[te], "sgd_relation_paired", content_words=cw_te)

        results_b[split_name] = {
            "logreg_relation": res_pair,
            "logreg_relation_lsa_paired": res_rel_lsa,
            "svc_relation_paired": res_rel_svc,
            "sgd_relation_paired": res_rel_sgd,
            "logreg_relation_flat_baseline": res_flat,
        }

    # Relation x Publisher confounding audit
    rel_pub_ct = pd.crosstab(df_rel["Domain_norm"], df_rel["Relation"])
    rel_lbl_ct = pd.crosstab(df_rel["Label"].map({1: "Real", 0: "Fake"}), df_rel["Relation"])
    relation_publisher_audit = {
        "by_label": {str(lbl): {str(rel): int(val) for rel, val in row.items()} for lbl, row in rel_lbl_ct.to_dict(orient="index").items()},
        "top_unrelated_domains": {str(dom): int(cnt) for dom, cnt in df_rel[df_rel["Relation"] == "Unrelated"]["Domain_norm"].value_counts().items()},
        "top_related_domains": {str(dom): int(cnt) for dom, cnt in df_rel[df_rel["Relation"] == "Related"]["Domain_norm"].value_counts().head(8).items()},
        "earki_unrelated_share": round(
            float((df_rel[df_rel["Relation"] == "Unrelated"]["Domain_norm"] == "Earki.com").mean()), 4
        ),
    }

    # Independent within-Fake Relation evaluation (§5D: zero Label=1 leakage!)
    df_fake_only = df_rel[df_rel["Label"] == 0].reset_index(drop=True)
    y_fake_rel = (df_fake_only["Relation"] == "Related").astype(int).to_numpy()
    idx_f_tr, idx_f_te = train_test_split(np.arange(len(df_fake_only)), test_size=0.2, random_state=SEED, stratify=y_fake_rel)
    pairs_f_all = [{"headline": h, "content": c} for h, c in zip(df_fake_only["Headline_clean"], df_fake_only["content_clean"])]
    m_within_fake, wf_win, wf_vals = _tune_c_pipeline(
        [pairs_f_all[i] for i in idx_f_tr], y_fake_rel[idx_f_tr],
        make_paired_relation_features,
        lambda c: LogisticRegression(C=c, max_iter=1000, class_weight="balanced", random_state=SEED),
        (0.3, 1.0, 2.0),
        step_name="features",
    )
    within_fake_eval = evaluate(m_within_fake, [pairs_f_all[i] for i in idx_f_te], y_fake_rel[idx_f_te], "paired_within_fake_only")
    within_fake_eval["val_selected"] = wf_win
    within_fake_eval["note"] = "Random stratified 20% split strictly inside Label=0 (Fake) rows."

    # Domain-grouped within-Fake evaluation (honest publisher-shift reality check for Module B!)
    g_fake = df_fake_only["Domain_norm"].to_numpy()
    gss_wf = GroupShuffleSplit(n_splits=1, test_size=0.25, random_state=SEED)
    wf_grp_tr, wf_grp_te = next(gss_wf.split(np.arange(len(df_fake_only)), y_fake_rel, groups=g_fake))
    if len(set(y_fake_rel[wf_grp_tr])) == 2:
        m_wf_grp = Pipeline([("features", make_paired_relation_features()), ("clf", LogisticRegression(C=1.0, max_iter=1000, class_weight="balanced", random_state=SEED))])
        m_wf_grp.fit([pairs_f_all[i] for i in wf_grp_tr], y_fake_rel[wf_grp_tr])
        within_fake_domain_grouped = evaluate(m_wf_grp, [pairs_f_all[i] for i in wf_grp_te], y_fake_rel[wf_grp_te], "within_fake_domain_grouped")
    else:
        within_fake_domain_grouped = {"n_test": int(len(wf_grp_te)), "accuracy": None, "balanced_accuracy": None}
    within_fake_domain_grouped["held_out_domains"] = {str(k): int(v) for k, v in pd.Series(g_fake[wf_grp_te]).value_counts().items()}
    within_fake_domain_grouped["train_unrelated_count"] = int((y_fake_rel[wf_grp_tr] == 0).sum())
    within_fake_domain_grouped["test_unrelated_count"] = int((y_fake_rel[wf_grp_te] == 0).sum())
    within_fake_domain_grouped["note"] = (
        "When Fake domains are strictly grouped, nearly all Unrelated rows sit in Earki.com (527/536), "
        "leaving the opposite split with near-zero Unrelated supervision."
    )

    # --- 5. Validation-Based Overlap Threshold Sweep (§6) ---
    print("Running validation-based headline overlap threshold study (§6)...", flush=True)
    overlap_study = run_validation_overlap_threshold_study(df_rel.iloc[rel_rand_tr].reset_index(drop=True))

    # --- 6. Production Tuning, Calibration Study & Validation Thresholds (§7, §10) ---
    print("Tuning production models, probability calibration & uncertainty thresholds (§7)...", flush=True)
    prod, full_best_reg, full_reg_vals = _tune_c_pipeline(
        X_hc, y_fr,
        lambda: TfidfVectorizer(**VECTORIZER),
        lambda c: LogisticRegression(C=c, max_iter=1000, random_state=SEED),
        (0.1, 0.3, 1.0, 3.0),
        step_name="tfidf",
    )
    prod_C = float(full_best_reg.split("=")[1])

    cal_study = run_calibration_and_threshold_study(
        X_hc[rand_tr_idx], y_fr[rand_tr_idx],
        X_hc[rand_te_idx], y_fr[rand_te_idx],
        X_hc[time_te_idx], y_fr[time_te_idx],
        prod_C,
        X_grp_te=X_hc[grp_te_idx] if grp_te_idx is not None else None,
        y_grp_te=y_fr[grp_te_idx] if grp_te_idx is not None else None,
        X_time_tr=X_hc[time_tr_idx] if time_tr_idx is not None else None,
        y_time_tr=y_fr[time_tr_idx] if time_tr_idx is not None else None,
        cw_rand_te=cw_arr[rand_te_idx],
        cw_time_te=cw_arr[time_te_idx],
        lsa_C=lsa_time_C,
    )
    best_cal_method = cal_study["best_calibrator_on_validation"]
    cal_method_sklearn = "isotonic" if best_cal_method == "isotonic" else "sigmoid"
    raw_val_cal = cal_study["calibration_comparison"]["raw_logreg"]["val_calibration"]
    best_val_cal = cal_study["calibration_comparison"][best_cal_method]["val_calibration"]
    use_calibrated_prod = (
        best_cal_method in ("platt_sigmoid", "isotonic")
        and best_val_cal["log_loss"] < raw_val_cal["log_loss"]
        and best_val_cal["brier_score"] < raw_val_cal["brier_score"]
    )
    # Build complete calibrated pipeline on deduplicated data via 5-fold calibration
    cal_pipe = Pipeline([
        ("tfidf", TfidfVectorizer(**VECTORIZER)),
        ("clf", CalibratedClassifierCV(LogisticRegression(C=prod_C, max_iter=1000, random_state=SEED), method=cal_method_sklearn, cv=5)),
    ])
    cal_pipe.fit(X_hc, y_fr)

    # Full-fit tuned SVM (§10)
    svc_full, svc_full_win, svc_full_vals = _tune_c_pipeline(
        X_hc, y_fr,
        lambda: TfidfVectorizer(**VECTORIZER),
        lambda c: LinearSVC(C=c, max_iter=3000, random_state=SEED),
        (0.25, 0.5, 1.0, 2.0),
        step_name="tfidf",
    )
    svc_C = float(svc_full_win.split("=")[1])

    rel_paired, full_best_pair, full_pair_vals = _tune_c_pipeline(
        X_rel_pairs, y_rel,
        make_paired_relation_features,
        lambda c: LogisticRegression(C=c, max_iter=1000, class_weight="balanced", random_state=SEED),
        (0.3, 1.0, 2.0),
        step_name="features",
    )
    rel_C = float(full_best_pair.split("=")[1])

    # Isolated swapped-Real benchmark (held-out Real rows only; never part of supervised training)
    from ml.explain import assess_relation_triage, compute_headline_content_overlap  # noqa: E402
    real_sub = df_rel[df_rel["Label"] == 1].reset_index(drop=True)
    n_bench = min(200, len(real_sub) - 1)
    bench_heads = real_sub["Headline_clean"].iloc[:n_bench].tolist()
    bench_bodies = real_sub["content_clean"].iloc[:n_bench].tolist()
    matched_b_pairs = [{"headline": h, "content": b} for h, b in zip(bench_heads, bench_bodies)]
    swapped_heads = bench_heads[1:] + bench_heads[:1]
    swapped_b_pairs = [{"headline": h, "content": b} for h, b in zip(swapped_heads, bench_bodies)]

    # Evaluate on holdout Real-only random test model (fitted on rel_rand_tr to avoid leakage)
    m_rel_holdout = Pipeline([
        ("features", make_paired_relation_features()),
        ("clf", LogisticRegression(C=rel_C, max_iter=1000, class_weight="balanced", random_state=SEED)),
    ])
    m_rel_holdout.fit([X_rel_pairs[i] for i in rel_rand_tr], y_rel[rel_rand_tr])
    m_rel_lsa_holdout = Pipeline([
        ("features", make_paired_relation_lsa_features()),
        ("clf", LogisticRegression(C=rel_C, max_iter=1000, class_weight="balanced", random_state=SEED)),
    ])
    m_rel_lsa_holdout.fit([X_rel_pairs[i] for i in rel_rand_tr], y_rel[rel_rand_tr])

    def _eval_bench(pairs_list):
        mod_pred = m_rel_holdout.predict(pairs_list)
        lsa_pred = m_rel_lsa_holdout.predict(pairs_list)
        triage_unrelated = 0
        overlap_flagged = 0
        for item, mp in zip(pairs_list, mod_pred):
            ov = compute_headline_content_overlap(
                item["headline"], item["content"], threshold=overlap_study["selected_overlap_threshold"]
            )
            tr = assess_relation_triage({"prediction": "related" if mp == 1 else "unrelated"}, ov)
            if ov.get("possible_mismatch_warning"):
                overlap_flagged += 1
            if tr["relation_assessment"] == "Possibly Unrelated":
                triage_unrelated += 1
        n_items = max(1, len(pairs_list))
        return {
            "n": len(pairs_list),
            "paired_model_unrelated_pct": round(float((mod_pred == 0).mean() * 100.0), 2),
            "lsa_paired_model_unrelated_pct": round(float((lsa_pred == 0).mean() * 100.0), 2),
            "overlap_guard_flagged_pct": round(float(overlap_flagged / n_items * 100.0), 2),
            "hybrid_triage_possibly_unrelated_pct": round(float(triage_unrelated / n_items * 100.0), 2),
        }

    swapped_real_bench = {
        "benchmark_type": "ISOLATED_REAL_MISMATCH_BENCHMARK",
        "note": "Evaluates 200 Real news articles with original vs cyclic-swapped headlines (not in training).",
        "matched_real": _eval_bench(matched_b_pairs),
        "swapped_real": _eval_bench(swapped_b_pairs),
    }

    # Save calibration_thresholds.json FIRST so inference & tests read validation-selected values
    thresholds_payload = {
        **cal_study["selected_thresholds"],
        "overlap_threshold": overlap_study["selected_overlap_threshold"],
        "selected_calibrator": best_cal_method,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "note": "All thresholds selected strictly on disjoint cal_fit / cal_val splits; never tuned on holdout tests.",
    }
    for out_dir in (REPORTS, BACKEND_REPORTS):
        out_dir.mkdir(parents=True, exist_ok=True)
        (out_dir / "calibration_thresholds.json").write_text(
            json.dumps(thresholds_payload, indent=2, ensure_ascii=False), encoding="utf-8"
        )

    # --- 7. Save All Required Joblib Artifacts + Compatibility Aliases & Full Metadata (§10) ---
    trained_at = datetime.now(timezone.utc).isoformat()
    sample_texts = X_hc[:8]
    sample_pairs = X_pairs_fr[:8]
    n_train_rand = int(len(rand_tr_idx))
    n_val_sub = int(round(n_train_rand * 0.20))
    n_test_rand = int(len(rand_te_idx))

    save_model_verified(prod, "fake_real_raw_logreg", {
        "model_version": "fake-real-raw-v2",
        "task": "fake_real",
        "dataset_version": "BanglaFakeNews2025 v3",
        "dataset_doi": "10.17632/c6hf7g5f3t.3",
        "training_date": trained_at,
        "feature_configuration": "TfidfVectorizer(word, ngram=(1,2), max_features=20000, min_df=2, sublinear_tf=True, whole_word_bangla_regex)",
        "hyperparameters": {"classifier": "LogisticRegression", "C": prod_C, "calibration_method": "none", "max_iter": 1000},
        "training_count": n_train_rand,
        "validation_count": n_val_sub,
        "test_count": n_test_rand,
        "rows_refit_full": int(len(df)),
        "random_seed": SEED,
        "dataset_sha256": dataset_hashes,
        "validation_selection": {"selected": full_best_reg, "scores": full_reg_vals},
        "evaluation_metrics": {
            "random_stratified": results_a["random_stratified"]["logreg_reg_tuned"],
            "source_grouped_domain": results_a["source_grouped_domain"]["logreg_reg_tuned"],
            "time_based": results_a["time_based"]["logreg_reg_tuned"],
        },
        "note": "Uncalibrated LogisticRegression baseline retained for calibration ablation.",
    }, sample_texts)

    prod_model_obj = cal_pipe if use_calibrated_prod else prod
    prod_ver = f"fake-real-v3-{cal_method_sklearn}" if use_calibrated_prod else "fake-real-v2"
    prod_cal_label = cal_method_sklearn if use_calibrated_prod else "none"
    meta_prod = save_model_verified(prod_model_obj, "fake_real_production", {
        "model_version": prod_ver,
        "task": "fake_real",
        "dataset_version": "BanglaFakeNews2025 v3",
        "dataset_doi": "10.17632/c6hf7g5f3t.3",
        "training_date": trained_at,
        "feature_configuration": (
            f"TfidfVectorizer(word 1-2g, max_features=20000) + CalibratedClassifierCV({cal_method_sklearn}, cv=5)"
            if use_calibrated_prod
            else "TfidfVectorizer(word, ngram=(1,2), max_features=20000, min_df=2, sublinear_tf=True, whole_word_bangla_regex)"
        ),
        "hyperparameters": {"classifier": "LogisticRegression", "C": prod_C, "calibration_method": prod_cal_label, "cv": 5 if use_calibrated_prod else None, "max_iter": 1000},
        "training_count": n_train_rand,
        "validation_count": n_val_sub,
        "test_count": n_test_rand,
        "rows_refit_full": int(len(df)),
        "random_seed": SEED,
        "dataset_sha256": dataset_hashes,
        "validation_selection": {"selected": full_best_reg, "scores": full_reg_vals, "selected_calibrator": best_cal_method},
        "evaluation_metrics": {
            "random_stratified": results_a["random_stratified"]["logreg_reg_tuned"],
            "random_calibrated_holdout": cal_study["calibration_comparison"][best_cal_method]["random_test"],
            "time_calibrated_holdout": cal_study["calibration_comparison"][best_cal_method]["time_test"],
            "source_grouped_domain": results_a["source_grouped_domain"]["logreg_reg_tuned"],
            "time_based": results_a["time_based"]["logreg_reg_tuned"],
        },
        "note": (
            f"Promoted {best_cal_method} calibrated pipeline because disjoint cal_val verified lower Log-Loss "
            f"({best_val_cal['log_loss']} vs raw {raw_val_cal['log_loss']}) and Brier ({best_val_cal['brier_score']} vs raw {raw_val_cal['brier_score']})."
            if use_calibrated_prod
            else "Uncalibrated LogisticRegression kept cleanly; calibration did not improve disjoint validation."
        ),
    }, sample_texts)

    base = make_logreg(C=1.0)
    base.fit(X_base, y_fr)
    save_model_verified(base, "fake_real_content_only", {
        "model_version": "fake-real-content-only-v1",
        "task": "fake_real",
        "dataset_version": "BanglaFakeNews2025 v3",
        "dataset_doi": "10.17632/c6hf7g5f3t.3",
        "training_date": trained_at,
        "feature_configuration": "TfidfVectorizer(content_only, word 1-2g, max_features=20000)",
        "hyperparameters": {"classifier": "LogisticRegression", "C": 1.0, "max_iter": 1000},
        "training_count": n_train_rand,
        "validation_count": 0,
        "test_count": n_test_rand,
        "rows_refit_full": int(len(df)),
        "random_seed": SEED,
        "dataset_sha256": dataset_hashes,
        "evaluation_metrics": {
            "random_stratified": results_a["random_stratified"]["logreg_content_only"],
            "time_based": results_a["time_based"]["logreg_content_only"],
        },
    }, X_base[:8])

    save_model_verified(svc_full, "fake_real_svm", {
        "model_version": "fake-real-svm-v2",
        "task": "fake_real",
        "dataset_version": "BanglaFakeNews2025 v3",
        "dataset_doi": "10.17632/c6hf7g5f3t.3",
        "training_date": trained_at,
        "feature_configuration": "TfidfVectorizer(word 1-2g, max_features=20000)",
        "hyperparameters": {"classifier": "LinearSVC", "C": svc_C, "max_iter": 3000},
        "training_count": n_train_rand,
        "validation_count": n_val_sub,
        "test_count": n_test_rand,
        "rows_refit_full": int(len(df)),
        "random_seed": SEED,
        "dataset_sha256": dataset_hashes,
        "validation_selection": {"selected": svc_full_win, "scores": svc_full_vals},
        "evaluation_metrics": {
            "random_stratified": results_a["random_stratified"]["svc_headline_content"],
            "time_based": results_a["time_based"]["svc_headline_content"],
        },
        "note": "Comparison LinearSVC artifact (mirrored as fake_real_svc.joblib); decision margins only.",
    }, sample_texts, alias_name="fake_real_svc")

    save_model_verified(cal_pipe, "fake_real_calibrated", {
        "model_version": "fake-real-calibrated-v1",
        "task": "fake_real",
        "dataset_version": "BanglaFakeNews2025 v3",
        "dataset_doi": "10.17632/c6hf7g5f3t.3",
        "training_date": trained_at,
        "feature_configuration": f"TfidfVectorizer(word 1-2g, max_features=20000) + CalibratedClassifierCV({cal_method_sklearn}, cv=5)",
        "hyperparameters": {"classifier": "LogisticRegression", "C": prod_C, "calibration_method": cal_method_sklearn, "cv": 5},
        "training_count": n_train_rand,
        "validation_count": int(round(n_train_rand * 0.20)),
        "test_count": n_test_rand,
        "rows_refit_full": int(len(df)),
        "random_seed": SEED,
        "dataset_sha256": dataset_hashes,
        "evaluation_metrics": {
            "validation_selected_calibrator": best_cal_method,
            "raw_random_brier": cal_study["calibration_comparison"]["raw_logreg"]["random_test"]["brier_score"],
            "platt_random_brier": cal_study["calibration_comparison"]["platt_sigmoid"]["random_test"]["brier_score"],
            "isotonic_random_brier": cal_study["calibration_comparison"]["isotonic"]["random_test"]["brier_score"],
        },
        "note": "Audited calibrated candidate; see calibration_report.json for Raw vs Platt vs Isotonic comparison.",
    }, sample_texts)

    meta_rel = save_model_verified(rel_paired, "headline_consistency", {
        "model_version": "relation-paired-v2",
        "task": "relation",
        "dataset_version": "BanglaFakeNews2025 v3",
        "dataset_doi": "10.17632/c6hf7g5f3t.3",
        "training_date": trained_at,
        "feature_configuration": "Paired FeatureUnion(headline_tfidf 8k + content_tfidf 16k + 6 pairwise similarity & morphological stem overlap features)",
        "hyperparameters": {"classifier": "LogisticRegression", "C": rel_C, "class_weight": "balanced", "max_iter": 1000},
        "training_count": int(len(rel_rand_tr)),
        "validation_count": int(round(len(rel_rand_tr) * 0.15)),
        "test_count": int(len(df_rel) - len(rel_rand_tr)),
        "rows_refit_full": int(len(df_rel)),
        "relation_counts": {"Related": int((y_rel == 1).sum()), "Unrelated": int((y_rel == 0).sum())},
        "random_seed": SEED,
        "dataset_sha256": dataset_hashes,
        "validation_selection": {"selected": full_best_pair, "scores": full_pair_vals},
        "validation_overlap_threshold": overlap_study["selected_overlap_threshold"],
        "evaluation_metrics": {
            "random_stratified": results_b["random_stratified"]["logreg_relation"],
            "within_fake_only": within_fake_eval,
        },
        "note": "Saved as headline_consistency.joblib & relation.joblib; overlap warnings never overwrite model predictions.",
    }, sample_pairs, alias_name="relation")

    # Experimental calibrated Word+Char+LSA candidate artifact (saved separately; not promoted over interpretable Word pipeline)
    lsa_cand_pipe = Pipeline([
        ("features", make_word_char_lsa_features(lsa_components=64, seed=SEED)),
        ("clf", CalibratedClassifierCV(LogisticRegression(C=lsa_time_C, max_iter=1000, random_state=SEED), method="sigmoid", cv=5)),
    ])
    lsa_cand_pipe.fit(X_hc, y_fr)
    lsa_cal_comp = (cal_study.get("candidate_comparison") or {}).get("word_char_lsa_platt", {})
    save_model_verified(lsa_cand_pipe, "fake_real_word_char_lsa", {
        "model_version": "fake-real-word-char-lsa-exp-v1",
        "promotion_status": "experimental_candidate",
        "task": "fake_real",
        "dataset_version": "BanglaFakeNews2025 v3",
        "dataset_doi": "10.17632/c6hf7g5f3t.3",
        "training_date": trained_at,
        "feature_configuration": "FeatureUnion(word 1-2g 20k + char_wb 3-5g 15k + TruncatedSVD(64) scaled) + CalibratedClassifierCV(sigmoid, cv=5)",
        "hyperparameters": {"classifier": "LogisticRegression", "C": lsa_time_C, "calibration_method": "sigmoid", "lsa_components": 64, "cv": 5},
        "training_count": n_train_rand,
        "validation_count": n_val_sub,
        "test_count": n_test_rand,
        "rows_refit_full": int(len(df)),
        "random_seed": SEED,
        "dataset_sha256": dataset_hashes,
        "evaluation_metrics": {
            "random_stratified": results_a["random_stratified"]["logreg_word_char_lsa"],
            "source_grouped_domain": results_a["source_grouped_domain"]["logreg_word_char_lsa"],
            "time_based": results_a["time_based"]["logreg_word_char_lsa"],
            "calibrated_random_holdout": lsa_cal_comp.get("random_test"),
            "calibrated_time_holdout_disjoint": lsa_cal_comp.get("time_test"),
        },
        "note": (
            "Experimental candidate artifact retained separately from production: improves isolated temporal accuracy & Long Fake miss rate "
            "but retains dense SVD/char_wb components (non-word XAI) and still collapses on unseen-publisher splits."
        ),
    }, sample_texts)

    # --- 8. Multi-Criterion Model Selection Decision Report (§11) ---
    raw_rand = cal_study["calibration_comparison"]["raw_logreg"]["random_test"]
    best_cal_rand = cal_study["calibration_comparison"][best_cal_method]["random_test"]
    raw_time = cal_study["calibration_comparison"]["raw_logreg"]["time_test"]
    best_cal_time = cal_study["calibration_comparison"][best_cal_method]["time_test"]
    sg_oof = publisher_cv["stratified_group_kfold_5"]["logreg_word_balanced"]["pooled_oof"]
    model_selection = {
        "selected_production_module_a": (
            f"fake_real_production.joblib ({prod_ver}, Word TF-IDF + CalibratedClassifierCV({cal_method_sklearn}) over LogReg C={prod_C})"
            if use_calibrated_prod
            else f"fake_real_production.joblib (fake-real-v2, Word TF-IDF + LogisticRegression C={prod_C})"
        ),
        "selected_production_module_b": "headline_consistency.joblib / relation.joblib (relation-paired-v2, Paired TF-IDF + 6 Pairwise Sim + Balanced LogReg)",
        "calibration_promoted_to_production": use_calibrated_prod,
        "candidate_lsa_status": "experimental_candidate",
        "selection_rationale": [
            f"Group-aware nested validation selected regularization cleanly without inner-fold publisher or near-duplicate leakage (Random tuned {results_a['random_stratified']['logreg_reg_tuned']['accuracy']}, Time {results_a['time_based']['logreg_reg_tuned']['accuracy']}).",
            (
                f"Disjoint 3-way calibration (train_base/cal_fit/cal_val = {cal_study['leakage_audit']['split_counts']['train_base']}/{cal_study['leakage_audit']['split_counts']['cal_fit']}/{cal_study['leakage_audit']['split_counts']['cal_val']}; temporal time_test trained strictly pre-2024) confirmed {best_cal_method} beats raw LogReg cleanly: Random ECE dropped {raw_rand['ece']} -> {best_cal_rand['ece']}, Random Brier {raw_rand['brier_score']} -> {best_cal_rand['brier_score']}, Temporal ECE {raw_time['ece']} -> {best_cal_time['ece']}; whole-word linear XAI coefficients remain preserved via averaging fold weights."
                if use_calibrated_prod
                else f"Disjoint calibration kept uncalibrated LogisticRegression cleanly."
            ),
            f"CPU-compatible Word+Char+TruncatedSVD(64) LSA candidate ({results_a['time_based']['logreg_word_char_lsa']['accuracy']} time / {results_a['random_stratified']['logreg_word_char_lsa']['accuracy']} random) improves temporal robustness but adds dense SVD/char_wb dimensions (partial non-word XAI) and fails unseen publishers ({results_a['source_grouped_domain']['logreg_word_char_lsa']['accuracy']}), so it is retained as an experimental artifact.",
            f"Unseen-publisher generalization remains constrained by dataset domain confounding (Cramér's V=0.9862): canonical grouped {results_a['source_grouped_domain']['logreg_reg_tuned']['accuracy']}; nested SGKF(5) pooled OOF Acc {sg_oof['accuracy']} (Bal Acc {sg_oof['balanced_accuracy']}, Macro-F1 {sg_oof['macro_f1']}).",
        ],
        "candidates": [
            {
                "name": mname,
                "random_acc": results_a["random_stratified"][mname]["accuracy"],
                "random_macro_f1": results_a["random_stratified"][mname]["macro_f1"],
                "canonical_grouped_acc": results_a["source_grouped_domain"][mname]["accuracy"],
                "time_acc": results_a["time_based"][mname]["accuracy"],
                "near_dup_grouped_acc": results_a["near_duplicate_grouped"][mname]["accuracy"],
                "brier_random": results_a["random_stratified"][mname].get("brier_score"),
                "ece_random": results_a["random_stratified"][mname].get("ece"),
                "roc_auc_random": results_a["random_stratified"][mname].get("roc_auc"),
                "pr_auc_random": results_a["random_stratified"][mname].get("pr_auc"),
                "roc_auc_time": results_a["time_based"][mname].get("roc_auc"),
                "pr_auc_time": results_a["time_based"][mname].get("pr_auc"),
                "latency_ms_per_item": results_a["random_stratified"][mname]["latency_ms_per_article"],
                "single_article_latency_ms": results_a["random_stratified"][mname].get("single_article_latency_ms"),
                "native_probabilities": "svc" not in mname,
                "exact_word_xai": "lsa" not in mname,
            }
            for mname in ("logreg_reg_tuned", "logreg_word_char", "logreg_word_char_lsa", "logreg_separate_hc", "svc_headline_content", "logreg_headline_content", "logreg_content_only", "logreg_fixed_100w")
        ],
    }

    # --- 9. Save All Report JSONs & CSVs ---
    eval_a = {
        "task": "fake_real",
        "label_map": {"1": "Real", "0": "Fake"},
        "dedup": dedup_info,
        "canonical_domains": int(df["Domain_norm"].nunique()),
        "date_anomaly_exclusion": {
            "excluded_article_id": 1417,
            "time_based_clean_n": int(len(time_te_idx)),
            "time_based_with_anomaly_acc": with_anomaly_eval["accuracy"],
            "time_based_clean_tuned_acc": results_a["time_based"]["logreg_reg_tuned"]["accuracy"],
        },
        "seed": SEED,
        "validation_logs": val_logs_a,
        "splits": results_a,
        "error_analysis": error_analysis_a,
        "publisher_generalization": publisher_cv,
    }
    eval_b = {
        "task": "relation",
        "label_map": {"1": "Related", "0": "Unrelated"},
        "rows_used": int(len(df_rel)),
        "relation_counts": {"Related": int((y_rel == 1).sum()), "Unrelated": int((y_rel == 0).sum())},
        "relation_publisher_audit": relation_publisher_audit,
        "seed": SEED,
        "splits": results_b,
        "within_fake_independent_eval": within_fake_eval,
        "within_fake_domain_grouped": within_fake_domain_grouped,
        "isolated_swapped_real_benchmark": swapped_real_bench,
    }
    eval_len = {
        "task": "length_bias_diagnostics",
        "seed": SEED,
        "note": "length_only_diagnostic is strictly an evaluation baseline and is never served in production.",
        "splits": length_eval,
        "publisher_stratified_length": pub_len_diag,
    }

    report_files = {
        "fake_real_evaluation.json": eval_a,
        "relation_evaluation.json": eval_b,
        "length_bias_evaluation.json": eval_len,
        "calibration_report.json": cal_study,
        "headline_matching_analysis.json": overlap_study,
        "model_selection_report.json": model_selection,
    }
    for out_dir in (REPORTS, BACKEND_REPORTS):
        for fname, payload in report_files.items():
            (out_dir / fname).write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")

    csv_rows = []
    for sp, models in results_a.items():
        for mname, m in models.items():
            p0, p1 = m["per_class"]["0"], m["per_class"]["1"]
            csv_rows.append(["Module A", sp, mname, m["n_test"], m["accuracy"], m["balanced_accuracy"], m["macro_f1"], p0["f1"], p1["f1"], m.get("brier_score", ""), m.get("ece", "")])
    for sp, models in length_eval.items():
        for mname, m in models.items():
            p0, p1 = m["per_class"]["0"], m["per_class"]["1"]
            csv_rows.append(["Length Bias", sp, mname, m["n_test"], m["accuracy"], m["balanced_accuracy"], m["macro_f1"], p0["f1"], p1["f1"], m.get("brier_score", ""), m.get("ece", "")])
    for sp, models in results_b.items():
        for mname, m in models.items():
            p0, p1 = m["per_class"]["0"], m["per_class"]["1"]
            csv_rows.append(["Module B", sp, mname, m["n_test"], m["accuracy"], m["balanced_accuracy"], m["macro_f1"], p0["f1"], p1["f1"], m.get("brier_score", ""), m.get("ece", "")])

    DOCS_RESULTS.mkdir(parents=True, exist_ok=True)
    with (DOCS_RESULTS / "reliability_comparison.csv").open("w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow(["task", "split", "model", "n_test", "accuracy", "balanced_accuracy", "macro_f1", "class0_f1", "class1_f1", "brier_score", "ece"])
        w.writerows(csv_rows)

    ra = results_a["random_stratified"]
    ga = results_a["source_grouped_domain"]
    ta = results_a["time_based"]
    na = results_a["near_duplicate_grouped"]
    rb = results_b["random_stratified"]
    exp_md = [
        "# ML Experiments — Ultimate Optimization, Calibration & Threshold Selection\n",
        f"- **Trained at:** {trained_at} (Seed `{SEED}`, scikit-learn `{sklearn.__version__}`)",
        f"- **Rows:** `{len(df)}` normalized-dedup rows (`{dedup_info['near_dup_clusters']}` near-dup clusters; `{df['Domain_norm'].nunique()}` canonical domains).",
        f"- **Date Anomaly (§8):** `Article ID 1417` (`2026-12-18`, Real) excluded cleanly from `time_based` holdout (`n={len(time_te_idx)}`).",
        f"- **Production SHA-256:** `fake_real_production.joblib` (`{meta_prod['artifact_sha256'][:16]}...`, `{prod_ver}`), `headline_consistency.joblib` (`{meta_rel['artifact_sha256'][:16]}...`).",
        f"- **Validation-Selected Thresholds (§6 & §7):** `confidence >= {thresholds_payload['confidence_threshold']}`, `OOV <= {thresholds_payload['oov_threshold']}`, `short_words < {thresholds_payload['short_input_words']}`, `overlap_score >= {thresholds_payload['overlap_threshold']}`, `calibrator = {best_cal_method}`.",
        "\n## Headline Holdout Summary\n",
        f"- **Module A Random (`n={ra['logreg_reg_tuned']['n_test']}`):** Word LogReg `{ra['logreg_reg_tuned']['accuracy']*100:.2f}%`, Word+Char `{ra['logreg_word_char']['accuracy']*100:.2f}%`, Word+Char+LSA `{ra['logreg_word_char_lsa']['accuracy']*100:.2f}%`, Separate H+C `{ra['logreg_separate_hc']['accuracy']*100:.2f}%`, LinearSVC `{ra['svc_headline_content']['accuracy']*100:.2f}%`.",
        f"- **Module A Calibrated Production (`{best_cal_method}`):** Random Acc `{best_cal_rand['accuracy']*100:.2f}%` (`ECE={best_cal_rand['ece']}`, `Brier={best_cal_rand['brier_score']}` vs raw `ECE={raw_rand['ece']}`), Time Acc `{best_cal_time['accuracy']*100:.2f}%` (`ECE={best_cal_time['ece']}`, `Brier={best_cal_time['brier_score']}`).",
        f"- **Module A Near-Dup Grouped (`n={na['logreg_reg_tuned']['n_test']}`):** Word LogReg `{na['logreg_reg_tuned']['accuracy']*100:.2f}%` (Macro-F1 `{na['logreg_reg_tuned']['macro_f1']*100:.2f}%`).",
        f"- **Module A Canonical Grouped (`n={ga['logreg_reg_tuned']['n_test']}`):** `{ga['logreg_reg_tuned']['accuracy']*100:.2f}%` (`Macro-F1 {ga['logreg_reg_tuned']['macro_f1']*100:.2f}%`); Nested SGKF(5) pooled OOF Acc `{sg_oof['accuracy']*100:.2f}%` (Bal Acc `{sg_oof['balanced_accuracy']*100:.2f}%`, Macro-F1 `{sg_oof['macro_f1']*100:.2f}%`).",
        f"- **Module A Time-Based Clean (`n={ta['logreg_reg_tuned']['n_test']}`):** Word LogReg `{ta['logreg_reg_tuned']['accuracy']*100:.2f}%`, Word+Char+LSA `{ta['logreg_word_char_lsa']['accuracy']*100:.2f}%`, LinearSVC `{ta['svc_headline_content']['accuracy']*100:.2f}%`.",
        f"- **Module B Paired (`n={rb['logreg_relation']['n_test']}`):** Acc `{rb['logreg_relation']['accuracy']*100:.2f}%`, Bal Acc `{rb['logreg_relation']['balanced_accuracy']*100:.2f}%`, Macro-F1 `{rb['logreg_relation']['macro_f1']*100:.2f}%`; LSA+Paired Macro-F1 `{rb['logreg_relation_lsa_paired']['macro_f1']*100:.2f}%`; Within-Fake Random Macro-F1 `{within_fake_eval['macro_f1']*100:.2f}%`.\n",
    ]
    for title, d_res in (("Module A — Fake/Real", results_a), ("Length-Bias Diagnostics", length_eval), ("Module B — Relation", results_b)):
        exp_md.append(f"## {title}\n")
        for sp, mods in d_res.items():
            exp_md.append(f"### Split: `{sp}`\n")
            exp_md.append("| Model | n | Acc | Bal Acc | Macro-F1 | F1(0) | F1(1) | Brier | ECE |")
            exp_md.append("|---|---:|---:|---:|---:|---:|---:|---:|---:|")
            for mname, m in mods.items():
                p0, p1 = m["per_class"]["0"], m["per_class"]["1"]
                exp_md.append(
                    f"| {mname} | {m['n_test']} | {m['accuracy']} | {m['balanced_accuracy']} | {m['macro_f1']} | "
                    f"{p0['f1']} | {p1['f1']} | {m.get('brier_score', '-')} | {m.get('ece', '-')} |"
                )
            exp_md.append("")
    (REPORTS / "EXPERIMENTS.md").write_text("\n".join(exp_md), encoding="utf-8")
    (DOCS_RESULTS / "EXPERIMENTS.md").write_text("\n".join(exp_md), encoding="utf-8")

    print("Saved 5 required Joblib artifacts (+ aliases), verified round-trip parity, and wrote all evaluation JSONs cleanly.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
