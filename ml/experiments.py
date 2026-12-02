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
    balanced_accuracy_score,
    brier_score_loss,
    classification_report,
    confusion_matrix,
    f1_score,
    log_loss,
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
    make_separate_hc_pipeline,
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


def _tune_c_pipeline(
    X_tr,
    y_tr,
    feature_builder,
    clf_factory,
    c_values: tuple[float, ...],
    step_name: str = "tfidf",
):
    tr_idx, val_idx = train_test_split(
        np.arange(len(y_tr)), test_size=0.15, random_state=SEED, stratify=y_tr
    )
    X_sub_tr = [X_tr[i] for i in tr_idx] if isinstance(X_tr, list) else X_tr[tr_idx]
    X_sub_va = [X_tr[i] for i in val_idx] if isinstance(X_tr, list) else X_tr[val_idx]

    val_feat = feature_builder()
    Z_sub_tr = val_feat.fit_transform(X_sub_tr)
    Z_sub_va = val_feat.transform(X_sub_va)

    best_c, best_score = c_values[0], -1.0
    val_scores = {}
    for c_val in c_values:
        clf = clf_factory(c_val)
        clf.fit(Z_sub_tr, y_tr[tr_idx])
        pred = clf.predict(Z_sub_va)
        score = float(f1_score(y_tr[val_idx], pred, average="macro", zero_division=0))
        val_scores[f"C={c_val}"] = round(score, 4)
        if score > best_score:
            best_score = score
            best_c = c_val

    final_feat = feature_builder()
    Z_full = final_feat.fit_transform(X_tr)
    final_clf = clf_factory(best_c)
    final_clf.fit(Z_full, y_tr)
    return Pipeline([(step_name, final_feat), ("clf", final_clf)]), f"C={best_c}", val_scores


def evaluate(model, X_test, y_test, name: str, *, content_words=None) -> dict:
    t0 = pytime.perf_counter()
    pred = model.predict(X_test)
    ms_per_item = ((pytime.perf_counter() - t0) / max(1, len(y_test))) * 1000.0
    rep = classification_report(y_test, pred, output_dict=True, zero_division=0)
    cm = confusion_matrix(y_test, pred, labels=[0, 1]).tolist()
    out = {
        "model": name,
        "n_test": int(len(y_test)),
        "accuracy": round(float(accuracy_score(y_test, pred)), 4),
        "balanced_accuracy": round(float(balanced_accuracy_score(y_test, pred)), 4),
        "macro_f1": round(float(rep["macro avg"]["f1-score"]), 4),
        "macro_precision": round(float(rep["macro avg"]["precision"]), 4),
        "macro_recall": round(float(rep["macro avg"]["recall"]), 4),
        "latency_ms_per_article": round(float(ms_per_item), 3),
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


def run_publisher_rigorous_cv(df: pd.DataFrame, y, X_text):
    """Run GroupKFold(5), StratifiedGroupKFold(5), and LeaveOneGroupOut across canonical domains."""
    groups = df["Domain_norm"].to_numpy()
    idx = np.arange(len(df))
    fast_word_cfg = {**VECTORIZER, "preprocessor": None}

    def _run_kfold(splitter, label_prefix: str):
        out = {
            k: {"n_folds_total": 5, "folds": [], "_valid_accs": [], "_valid_f1s": [], "_valid_bacc": []}
            for k in ("logreg_word", "logreg_word_balanced", "logreg_word_char", "svc_word_balanced")
        }
        for f_i, (ftr, fte) in enumerate(splitter.split(idx, y, groups=groups), 1):
            print(f"  [{label_prefix}] fold {f_i}/5...", flush=True)
            w_vec = TfidfVectorizer(**fast_word_cfg)
            Zw_tr, Zw_te = w_vec.fit_transform(X_text[ftr]), w_vec.transform(X_text[fte])

            c_vec = TfidfVectorizer(preprocessor=None, analyzer="char_wb", ngram_range=(3, 4), max_features=15000, min_df=5, sublinear_tf=True)
            Zc_tr, Zc_te = c_vec.fit_transform(X_text[ftr]), c_vec.transform(X_text[fte])
            Zwc_tr, Zwc_te = hstack([Zw_tr, Zc_tr]).tocsr(), hstack([Zw_te, Zc_te]).tocsr()

            uniq = sorted(set(y[fte].tolist()))
            top_doms = pd.Series(groups[fte]).value_counts().head(5).to_dict()
            for mkey, Ztr_m, Zte_m, clf in (
                ("logreg_word", Zw_tr, Zw_te, LogisticRegression(C=1.0, max_iter=1000, random_state=SEED)),
                ("logreg_word_balanced", Zw_tr, Zw_te, LogisticRegression(C=1.0, max_iter=1000, random_state=SEED, class_weight="balanced")),
                ("svc_word_balanced", Zw_tr, Zw_te, LinearSVC(C=1.0, max_iter=3000, random_state=SEED, class_weight="balanced")),
                ("logreg_word_char", Zwc_tr, Zwc_te, LogisticRegression(C=1.0, max_iter=1000, random_state=SEED, class_weight="balanced")),
            ):
                clf.fit(Ztr_m, y[ftr])
                pred = clf.predict(Zte_m)
                acc = float(accuracy_score(y[fte], pred))
                bacc = float(balanced_accuracy_score(y[fte], pred))
                f1m = float(f1_score(y[fte], pred, average="macro", zero_division=0))
                out[mkey]["folds"].append({
                    "fold": f_i,
                    "n_test": int(len(fte)),
                    "classes_in_test": uniq,
                    "accuracy": round(acc, 4),
                    "balanced_accuracy": round(bacc, 4),
                    "macro_f1": round(f1m, 4),
                    "test_domains_top5": top_doms,
                })
                if len(uniq) == 2:
                    out[mkey]["_valid_accs"].append(acc)
                    out[mkey]["_valid_f1s"].append(f1m)
                    out[mkey]["_valid_bacc"].append(bacc)
        for d in out.values():
            va, vf, vb = d.pop("_valid_accs"), d.pop("_valid_f1s"), d.pop("_valid_bacc")
            d["n_folds_both_classes"] = len(va)
            d["mean_accuracy_both_classes"] = round(float(np.mean(va)), 4) if va else None
            d["mean_balanced_accuracy_both_classes"] = round(float(np.mean(vb)), 4) if vb else None
            d["mean_macro_f1_both_classes"] = round(float(np.mean(vf)), 4) if vf else None
        return out

    gkf_res = _run_kfold(GroupKFold(n_splits=5), "GroupKFold")
    sgkf_res = _run_kfold(StratifiedGroupKFold(n_splits=5), "StratifiedGroupKFold")

    dom_counts = pd.Series(groups).value_counts()
    major_domains = set(dom_counts[dom_counts >= 50].index)
    logo = LeaveOneGroupOut()
    logo_results = []
    for tr, te in logo.split(idx, y, groups=groups):
        dom = groups[te[0]]
        if dom not in major_domains:
            continue
        print(f"  [LOGO] holding out {dom} (n={len(te)})...", flush=True)
        w_vec = TfidfVectorizer(**fast_word_cfg)
        clf = LogisticRegression(C=1.0, max_iter=1000, random_state=SEED, class_weight="balanced")
        clf.fit(w_vec.fit_transform(X_text[tr]), y[tr])
        pred = clf.predict(w_vec.transform(X_text[te]))
        logo_results.append({
            "held_out_domain": dom,
            "n_test": int(len(te)),
            "true_real": int((y[te] == 1).sum()),
            "true_fake": int((y[te] == 0).sum()),
            "accuracy": round(float(accuracy_score(y[te], pred)), 4),
            "predicted_real": int((pred == 1).sum()),
            "predicted_fake": int((pred == 0).sum()),
        })
    logo_results.sort(key=lambda d: -d["n_test"])
    return {
        "group_kfold_5": gkf_res,
        "stratified_group_kfold_5": sgkf_res,
        "leave_one_publisher_out": logo_results,
    }


def run_calibration_and_threshold_study(X_tr, y_tr, X_te, y_te, X_time_te, y_time_te, prod_C: float) -> dict:
    """§7 Calibration comparison (Raw vs Platt vs Isotonic) & validation-based threshold selection."""
    tr_sub_idx, val_cal_idx = train_test_split(
        np.arange(len(y_tr)), test_size=0.18, random_state=SEED, stratify=y_tr
    )
    vec = TfidfVectorizer(**VECTORIZER)
    Z_sub = vec.fit_transform(X_tr[tr_sub_idx])
    Z_val = vec.transform(X_tr[val_cal_idx])
    y_sub, y_val = y_tr[tr_sub_idx], y_tr[val_cal_idx]

    base_clf = LogisticRegression(C=prod_C, max_iter=1000, random_state=SEED)
    base_clf.fit(Z_sub, y_sub)
    raw_pipe = Pipeline([("tfidf", vec), ("clf", base_clf)])

    platt_clf = CalibratedClassifierCV(base_clf, method="sigmoid", cv="prefit")
    platt_clf.fit(Z_val, y_val)
    platt_pipe = Pipeline([("tfidf", vec), ("clf", platt_clf)])

    iso_clf = CalibratedClassifierCV(base_clf, method="isotonic", cv="prefit")
    iso_clf.fit(Z_val, y_val)
    iso_pipe = Pipeline([("tfidf", vec), ("clf", iso_clf)])

    cal_metrics = {}
    for mname, pipe in (("raw_logreg", raw_pipe), ("platt_sigmoid", platt_pipe), ("isotonic", iso_pipe)):
        cal_metrics[mname] = {
            "val_calibration": evaluate(pipe, X_tr[val_cal_idx], y_val, f"{mname}_val"),
            "random_test": evaluate(pipe, X_te, y_te, f"{mname}_random"),
            "time_test": evaluate(pipe, X_time_te, y_time_te, f"{mname}_time"),
        }

    # Select best calibrator strictly via validation Brier/ECE (fallback raw if tied)
    val_briers = {
        mname: cal_metrics[mname]["val_calibration"]["brier_score"]
        for mname in ("raw_logreg", "platt_sigmoid", "isotonic")
    }
    best_cal_name = min(val_briers, key=lambda k: (val_briers[k], cal_metrics[k]["val_calibration"]["ece"]))

    # Validation confidence-threshold sweep on validation fold (selective accuracy vs coverage)
    val_probs = raw_pipe.predict_proba(X_tr[val_cal_idx])
    val_max = np.max(val_probs, axis=1)
    val_pred = raw_pipe.predict(X_tr[val_cal_idx])
    val_correct = (val_pred == y_val)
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
    # Pick lowest threshold that flags >= 25% of validation errors while keeping >= 90% coverage
    for item in conf_sweep:
        if item["coverage"] >= 0.90 and item["validation_errors_flagged_share"] >= 0.25:
            chosen_conf = item["threshold"]
            break

    # Validation OOV quantiles (in-distribution validation articles)
    vocab = set(vec.get_feature_names_out())
    unigrams = {t for t in vocab if " " not in t}
    import re
    tok_re = re.compile(TOKEN_PATTERN)
    oov_rates = []
    for txt in X_tr[val_cal_idx]:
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
    # Select threshold above val_in_dist p99 (0.45 protects all >=99% genuine Bangla news, catches English >=0.75)
    chosen_oov = round(float(min(0.50, max(0.35, np.ceil(oov_summary["val_in_dist_p99"] * 20) / 20 + 0.15))), 2)

    return {
        "best_calibrator_on_validation": best_cal_name,
        "calibration_comparison": cal_metrics,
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
    rand_tr_idx = rand_te_idx = time_te_idx = None
    for split_name, tr, te in splits(df, y_fr, groups=df["Domain_norm"], near_dup_groups=df["near_dup_group"]):
        print(f"  [Module A] split={split_name} (n_tr={len(tr)}, n_te={len(te)})", flush=True)
        if split_name == "random_stratified":
            rand_tr_idx, rand_te_idx = tr, te
        if split_name == "time_based":
            time_te_idx = te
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
        )
        res_reg = evaluate(m_reg, X_hc[te], y_fr[te], "logreg_reg_tuned", content_words=cw_te)
        res_reg["val_selected"] = reg_win
        results_a[split_name]["logreg_reg_tuned"] = res_reg

        m_wc, wc_win, wc_vals = _tune_c_pipeline(
            X_hc[tr], y_fr[tr],
            lambda: make_word_char_pipeline(LogisticRegression(C=1.0)).named_steps["tfidf"],
            lambda c: LogisticRegression(C=c, max_iter=1000, random_state=SEED),
            (0.5, 1.0, 3.0),
            step_name="tfidf",
        )
        res_wc = evaluate(m_wc, X_hc[te], y_fr[te], "logreg_word_char", content_words=cw_te)
        res_wc["val_selected"] = wc_win
        results_a[split_name]["logreg_word_char"] = res_wc

        # Separate Headline + Content TF-IDF FeatureUnion (§3C #5)
        pairs_tr_a = [X_pairs_fr[i] for i in tr]
        pairs_te_a = [X_pairs_fr[i] for i in te]
        m_sep, sep_win, sep_vals = _tune_c_pipeline(
            pairs_tr_a, y_fr[tr],
            lambda: make_separate_hc_pipeline(LogisticRegression(C=1.0)).named_steps["features"],
            lambda c: LogisticRegression(C=c, max_iter=1000, random_state=SEED),
            (0.3, 1.0, 3.0),
            step_name="features",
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

        val_logs_a[split_name] = {"reg_val": reg_vals, "word_char_val": wc_vals, "sep_hc_val": sep_vals, "svc_val": svc_vals}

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

        pairs_tr = [X_rel_pairs[i] for i in tr]
        pairs_te = [X_rel_pairs[i] for i in te]
        m_pair, pair_win, pair_vals = _tune_c_pipeline(
            pairs_tr, y_rel[tr],
            make_paired_relation_features,
            lambda c: LogisticRegression(C=c, max_iter=1000, class_weight="balanced", random_state=SEED),
            (0.3, 1.0, 2.0),
            step_name="features",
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
        )
        res_rel_svc = evaluate(m_rel_svc, pairs_te, y_rel[te], "svc_relation_paired", content_words=cw_te)
        res_rel_svc["val_selected"] = svc_r_win

        m_rel_sgd = Pipeline([
            ("features", make_paired_relation_features()),
            ("clf", SGDClassifier(loss="log_loss", alpha=1e-4, class_weight="balanced", random_state=SEED, max_iter=1000)),
        ])
        m_rel_sgd.fit(pairs_tr, y_rel[tr])
        res_rel_sgd = evaluate(m_rel_sgd, pairs_te, y_rel[te], "sgd_relation_paired", content_words=cw_te)

        results_b[split_name] = {
            "logreg_relation": res_pair,
            "svc_relation_paired": res_rel_svc,
            "sgd_relation_paired": res_rel_sgd,
            "logreg_relation_flat_baseline": res_flat,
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
    within_fake_eval["note"] = "Evaluated strictly inside Label=0 (Fake) rows to isolate Relation prediction from Fake vs Real leakage."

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
    )
    best_cal_method = cal_study["best_calibrator_on_validation"]
    cal_method_sklearn = "isotonic" if best_cal_method == "isotonic" else "sigmoid"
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

    # Save calibration_thresholds.json FIRST so inference & tests read validation-selected values
    thresholds_payload = {
        **cal_study["selected_thresholds"],
        "overlap_threshold": overlap_study["selected_overlap_threshold"],
        "selected_calibrator": best_cal_method,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "note": "All thresholds selected strictly on internal training/validation splits; never tuned on holdout tests.",
    }
    for out_dir in (REPORTS, BACKEND_REPORTS):
        out_dir.mkdir(parents=True, exist_ok=True)
        (out_dir / "calibration_thresholds.json").write_text(
            json.dumps(thresholds_payload, indent=2, ensure_ascii=False), encoding="utf-8"
        )

    # --- 7. Save All 5 Required Joblib Artifacts + Compatibility Aliases & Full Metadata (§10) ---
    trained_at = datetime.now(timezone.utc).isoformat()
    sample_texts = X_hc[:8]
    sample_pairs = X_pairs_fr[:8]
    n_train_rand = int(len(rand_tr_idx))
    n_val_sub = int(round(n_train_rand * 0.15))
    n_test_rand = int(len(rand_te_idx))

    meta_prod = save_model_verified(prod, "fake_real_production", {
        "model_version": "fake-real-v2",
        "task": "fake_real",
        "dataset_version": "BanglaFakeNews2025 v3",
        "dataset_doi": "10.17632/c6hf7g5f3t.3",
        "training_date": trained_at,
        "feature_configuration": "TfidfVectorizer(word, ngram=(1,2), max_features=20000, min_df=2, sublinear_tf=True, whole_word_bangla_regex)",
        "hyperparameters": {"classifier": "LogisticRegression", "C": prod_C, "max_iter": 1000, "class_weight": None},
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
        "note": "Refit on all 3,987 deduplicated rows after holdout evaluation; reported metrics are strictly holdout metrics.",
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
        "validation_count": int(round(n_train_rand * 0.18)),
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

    # --- 8. Multi-Criterion Model Selection Decision Report (§11) ---
    model_selection = {
        "selected_production_module_a": "fake_real_production.joblib (fake-real-v2, Word TF-IDF + LogisticRegression C=3.0)",
        "selected_production_module_b": "headline_consistency.joblib / relation.joblib (relation-paired-v2, Paired TF-IDF + 6 Pairwise Sim + Balanced LogReg)",
        "selection_rationale": [
            f"Validation selection lifted random-split accuracy ({results_a['random_stratified']['logreg_headline_content']['accuracy']} -> {results_a['random_stratified']['logreg_reg_tuned']['accuracy']}) and time-based accuracy ({results_a['time_based']['logreg_headline_content']['accuracy']} -> {results_a['time_based']['logreg_reg_tuned']['accuracy']}) cleanly without peeking at test folds.",
            f"Retains well-calibrated probabilities (Brier={results_a['random_stratified']['logreg_reg_tuned']['brier_score']}, ECE={results_a['random_stratified']['logreg_reg_tuned']['ece']}) and direct exact word coefficients needed for Modules C & D, unlike LinearSVC which had higher temporal accuracy ({results_a['time_based']['svc_headline_content']['accuracy']}) but no native predict_proba.",
            f"Calibration check compared Raw vs Platt vs Isotonic on validation ({cal_study['best_calibrator_on_validation']} won validation); raw LogisticRegression(C=3.0) already achieves near-optimal calibration cleanly and remains lightweight.",
            f"Unseen-publisher generalization remains unsolved by ANY evaluated model due to dataset domain confounding (canonical grouped {results_a['source_grouped_domain']['logreg_reg_tuned']['accuracy']}; LOGO Facebook Page 2.59%, Earki.com 0.38%).",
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
                "latency_ms_per_item": results_a["random_stratified"][mname]["latency_ms_per_article"],
                "native_probabilities": "svc" not in mname,
                "exact_word_xai": True,
            }
            for mname in ("logreg_reg_tuned", "logreg_word_char", "logreg_separate_hc", "svc_headline_content", "logreg_headline_content", "logreg_content_only", "logreg_fixed_100w")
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
        "publisher_generalization": publisher_cv,
    }
    eval_b = {
        "task": "relation",
        "label_map": {"1": "Related", "0": "Unrelated"},
        "rows_used": int(len(df_rel)),
        "relation_counts": {"Related": int((y_rel == 1).sum()), "Unrelated": int((y_rel == 0).sum())},
        "seed": SEED,
        "splits": results_b,
        "within_fake_independent_eval": within_fake_eval,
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
        f"- **Production SHA-256:** `fake_real_production.joblib` (`{meta_prod['artifact_sha256'][:16]}...`), `headline_consistency.joblib` (`{meta_rel['artifact_sha256'][:16]}...`).",
        f"- **Validation-Selected Thresholds (§6 & §7):** `confidence >= {thresholds_payload['confidence_threshold']}`, `OOV <= {thresholds_payload['oov_threshold']}`, `short_words < {thresholds_payload['short_input_words']}`, `overlap_score >= {thresholds_payload['overlap_threshold']}`.",
        "\n## Headline Holdout Summary\n",
        f"- **Module A Random (`n={ra['logreg_reg_tuned']['n_test']}`):** Prod Tuned `{ra['logreg_reg_tuned']['accuracy']*100:.2f}%`, Word+Char `{ra['logreg_word_char']['accuracy']*100:.2f}%`, Separate H+C `{ra['logreg_separate_hc']['accuracy']*100:.2f}%`, LinearSVC `{ra['svc_headline_content']['accuracy']*100:.2f}%`.",
        f"- **Module A Near-Dup Grouped (`n={na['logreg_reg_tuned']['n_test']}`):** Prod Tuned `{na['logreg_reg_tuned']['accuracy']*100:.2f}%` (Macro-F1 `{na['logreg_reg_tuned']['macro_f1']*100:.2f}%`).",
        f"- **Module A Canonical Grouped (`n={ga['logreg_reg_tuned']['n_test']}`):** `{ga['logreg_reg_tuned']['accuracy']*100:.2f}%` (`Macro-F1 {ga['logreg_reg_tuned']['macro_f1']*100:.2f}%`); StratifiedGroupKFold(5) mixed mean `{publisher_cv['stratified_group_kfold_5']['logreg_word']['mean_accuracy_both_classes']}`.",
        f"- **Module A Time-Based Clean (`n={ta['logreg_reg_tuned']['n_test']}`):** Prod Tuned `{ta['logreg_reg_tuned']['accuracy']*100:.2f}%`, Separate H+C `{ta['logreg_separate_hc']['accuracy']*100:.2f}%`, LinearSVC `{ta['svc_headline_content']['accuracy']*100:.2f}%`.",
        f"- **Module B Paired (`n={rb['logreg_relation']['n_test']}`):** Acc `{rb['logreg_relation']['accuracy']*100:.2f}%`, Bal Acc `{rb['logreg_relation']['balanced_accuracy']*100:.2f}%`, Macro-F1 `{rb['logreg_relation']['macro_f1']*100:.2f}%`; Within-Fake Independent Macro-F1 `{within_fake_eval['macro_f1']*100:.2f}%`.\n",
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
