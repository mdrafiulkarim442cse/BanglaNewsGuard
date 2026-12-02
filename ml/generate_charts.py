"""Generate reproducible dataset audit and ML evaluation figures & tables.

Reads ONLY the real BanglaFakeNews2025 v3 dataset in data/raw/, the
real holdout evaluation JSON reports in ml/reports/, and the saved
production models in ml/artifacts/. Never invents numbers.

Outputs:
  docs/figures/dataset_overview.png
  docs/figures/model_comparison_splits.png
  docs/figures/confusion_matrices.png
  docs/figures/calibration_reliability.png
  docs/figures/top_tfidf_features.png
  docs/figures/publisher_confounding.png
  docs/figures/length_diagnostics.png
  docs/results/experiment_summary.csv
  docs/results/EXPERIMENTS.md

Run:  python -m ml.generate_charts
"""
from __future__ import annotations

import csv
import json
import shutil
from pathlib import Path

import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns

from ml.features import canonicalize_domain

PROJECT_ROOT = Path(__file__).resolve().parents[1]
RAW = PROJECT_ROOT / "data" / "raw"
REPORTS = PROJECT_ROOT / "ml" / "reports"
ARTIFACTS = PROJECT_ROOT / "ml" / "artifacts"
FIGURES = PROJECT_ROOT / "docs" / "figures"
RESULTS = PROJECT_ROOT / "docs" / "results"

sns.set_theme(style="whitegrid", context="notebook")
plt.rcParams["font.sans-serif"] = ["Nirmala UI", "DejaVu Sans"]
plt.rcParams["axes.unicode_minus"] = False


def load_raw_df() -> pd.DataFrame:
    real = pd.read_excel(RAW / "Bangla_Real_News_Dataset.xlsx")
    fake = pd.read_excel(RAW / "Bangla_Fake_News_Dataset.xlsx")
    df = pd.concat([real, fake], ignore_index=True)
    df["ClassLabel"] = df["Label"].map({1: "Real (1)", 0: "Fake (0)"})
    df["ContentWords"] = df["Content"].fillna("").astype(str).str.split().str.len()
    df["DomainCanonical"] = df["Domain"].fillna("").astype(str).map(canonicalize_domain)
    return df


def plot_dataset_overview(df: pd.DataFrame, audit: dict) -> None:
    fig, axes = plt.subplots(2, 2, figsize=(14, 10), dpi=200)
    fig.suptitle(
        "BanglaFakeNews2025 v3 — Verified Dataset Audit Overview (N = 4,000)",
        fontsize=15, fontweight="bold", y=0.98,
    )

    # Panel 1: Relation by Class
    ax = axes[0, 0]
    ct = pd.crosstab(df["ClassLabel"], df["Relation"])
    ct.plot(kind="bar", stacked=True, ax=ax, color=["#4f46e5", "#f59e0b"], width=0.55)
    ax.set_title("Class Balance & Relation Coverage", fontweight="bold")
    ax.set_xlabel("")
    ax.set_ylabel("Article Count")
    ax.tick_params(axis="x", rotation=0)
    ax.legend(title="Relation")
    for container in ax.containers:
        labels = [f"{int(v)}" if v > 0 else "" for v in container.datavalues]
        ax.bar_label(container, labels=labels, label_type="center", color="white", fontweight="bold", fontsize=10)

    # Panel 2: F-Type in Fake Class
    ax = axes[0, 1]
    fake_ft = df[df["Label"] == 0]["F-Type"].value_counts()
    colors_ft = ["#e11d48", "#f97316", "#8b5cf6", "#0ea5e9"]
    bars = ax.barh(fake_ft.index[::-1], fake_ft.values[::-1], color=colors_ft[: len(fake_ft)][::-1])
    ax.set_title("Fake-News Subcategories (F-Type, n = 2,000)", fontweight="bold")
    ax.set_xlabel("Article Count")
    ax.bar_label(bars, padding=4, fontweight="bold")
    ax.set_xlim(0, fake_ft.max() * 1.18)

    # Panel 3: Top 10 Canonical Domains by Label
    ax = axes[1, 0]
    top_domains = df["DomainCanonical"].value_counts().head(10).index
    sub = df[df["DomainCanonical"].isin(top_domains)]
    dom_ct = pd.crosstab(sub["DomainCanonical"], sub["ClassLabel"]).loc[top_domains[::-1]]
    dom_ct.plot(kind="barh", stacked=True, ax=ax, color=["#e11d48", "#10b981"])
    cv = audit.get("domain_cramers_v", 0.0)
    n_canon = audit.get("domain_canonical_unique", 22)
    ax.set_title(
        f"Top 10 Canonical Domains ({n_canon} total, Cramer's V = {cv:.4f})",
        fontweight="bold",
    )
    ax.set_xlabel("Article Count")
    ax.set_ylabel("")
    ax.legend(title="Class", loc="lower right")

    # Panel 4: Article Content Word Count Distribution (Clipped)
    ax = axes[1, 1]
    real_med = int(df[df["Label"] == 1]["ContentWords"].median())
    fake_med = int(df[df["Label"] == 0]["ContentWords"].median())
    real_w = df[df["Label"] == 1]["ContentWords"].clip(upper=1000)
    fake_w = df[df["Label"] == 0]["ContentWords"].clip(upper=1000)
    ax.hist(real_w, bins=35, alpha=0.65, color="#10b981", label=f"Real (median = {real_med} words)")
    ax.hist(fake_w, bins=35, alpha=0.65, color="#e11d48", label=f"Fake (median = {fake_med} words)")
    ax.axvline(real_med, color="#047857", linestyle="--", linewidth=1.8)
    ax.axvline(fake_med, color="#be123c", linestyle="--", linewidth=1.8)
    ax.set_title("Article Length Distribution (clipped at 1,000 words)", fontweight="bold")
    ax.set_xlabel("Words per Article")
    ax.set_ylabel("Frequency")
    ax.legend()

    plt.tight_layout(rect=[0, 0, 1, 0.95])
    fig.savefig(FIGURES / "dataset_overview.png", dpi=200)
    plt.close(fig)


def plot_model_comparison(eval_a: dict, eval_b: dict) -> None:
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(16.0, 6.2), dpi=200)
    fig.suptitle(
        "BanglaNewsGuard — Holdout Evaluation Across Splits (Deduplicated N = 3,987, Seed = 42)",
        fontsize=14, fontweight="bold",
    )

    splits_order = ["random_stratified", "near_duplicate_grouped", "time_based", "source_grouped_domain"]
    split_labels = [
        f"Random\n(n={eval_a['splits']['random_stratified']['logreg_reg_tuned']['n_test']})",
        f"Near-Dup Grouped\n(n={eval_a['splits']['near_duplicate_grouped']['logreg_reg_tuned']['n_test']})",
        f"Time-Based Clean\n(n={eval_a['splits']['time_based']['logreg_reg_tuned']['n_test']:,})",
        f"Canonical Grouped\n(n={eval_a['splits']['source_grouped_domain']['logreg_reg_tuned']['n_test']:,})",
    ]
    models = [
        ("logreg_content_only", "Content-Only", "#64748b"),
        ("logreg_reg_tuned", "Prod v2 (C=3.0)", "#4f46e5"),
        ("logreg_separate_hc", "Separate H+C", "#8b5cf6"),
        ("logreg_word_char", "Word+Char", "#0ea5e9"),
        ("svc_headline_content", "Linear SVM", "#0f766e"),
    ]

    x = np.arange(len(splits_order))
    width = 0.155
    offsets = np.linspace(-2 * width, 2 * width, len(models))
    for idx, (mkey, mlabel, col) in enumerate(models):
        vals = [eval_a["splits"][s][mkey]["macro_f1"] * 100 for s in splits_order]
        bars = ax1.bar(x + offsets[idx], vals, width, label=mlabel, color=col)
        ax1.bar_label(bars, fmt="%.1f", fontsize=7.0, padding=2)

    ax1.set_title("Module A (Fake / Real) — Macro-F1 (%)", fontweight="bold")
    ax1.set_xticks(x)
    ax1.set_xticklabels(split_labels, fontsize=9)
    ax1.set_ylim(0, 118)
    ax1.set_ylabel("Macro-F1 (%)")
    ax1.legend(loc="upper right", ncol=2, fontsize=8.0)

    # Module B panel: Random Paired, Time Paired, Flat Concat, and Independent Within-Fake
    b_cats = [
        f"Random\n(n={eval_b['splits']['random_stratified']['logreg_relation']['n_test']})",
        f"Time-Based Clean\n(n={eval_b['splits']['time_based']['logreg_relation']['n_test']:,})",
        f"Within-Fake Only\n(Zero Label Leak, n={eval_b['within_fake_independent_eval']['n_test']})",
    ]
    xb = np.arange(len(b_cats))
    paired_acc = [
        eval_b["splits"]["random_stratified"]["logreg_relation"]["accuracy"] * 100,
        eval_b["splits"]["time_based"]["logreg_relation"]["accuracy"] * 100,
        eval_b["within_fake_independent_eval"]["accuracy"] * 100,
    ]
    paired_bal = [
        eval_b["splits"]["random_stratified"]["logreg_relation"]["balanced_accuracy"] * 100,
        eval_b["splits"]["time_based"]["logreg_relation"]["balanced_accuracy"] * 100,
        eval_b["within_fake_independent_eval"]["balanced_accuracy"] * 100,
    ]
    paired_f1 = [
        eval_b["splits"]["random_stratified"]["logreg_relation"]["macro_f1"] * 100,
        eval_b["splits"]["time_based"]["logreg_relation"]["macro_f1"] * 100,
        eval_b["within_fake_independent_eval"]["macro_f1"] * 100,
    ]
    wb = 0.23
    b1 = ax2.bar(xb - wb, paired_acc, wb, label="Paired v2 Accuracy (%)", color="#10b981")
    b2 = ax2.bar(xb, paired_bal, wb, label="Paired v2 Balanced Acc (%)", color="#f59e0b")
    b3 = ax2.bar(xb + wb, paired_f1, wb, label="Paired v2 Macro-F1 (%)", color="#7c3aed")
    for b in (b1, b2, b3):
        ax2.bar_label(b, fmt="%.1f", fontsize=8.0, padding=2)

    sg_unrel_n = eval_b["splits"]["source_grouped_domain"]["logreg_relation"]["per_class"].get("0", {}).get("support", 0)
    ax2.set_title("Module B (Paired Relation-v2 & Within-Fake Evaluation)", fontweight="bold")
    ax2.set_xticks(xb)
    ax2.set_xticklabels(b_cats, fontsize=9)
    ax2.set_ylim(0, 120)
    ax2.set_ylabel("Score (%)")
    ax2.set_xlabel(
        f"Note: Source-grouped Module B had only {sg_unrel_n} Unrelated test rows (Earki.com = 98.3% of Unrelated class).",
        fontsize=8.2, style="italic", labelpad=8,
    )
    ax2.legend(loc="upper center", ncol=3, fontsize=8.0)

    plt.tight_layout(rect=[0, 0, 1, 0.93])
    fig.savefig(FIGURES / "model_comparison_splits.png", dpi=200)
    plt.close(fig)


def plot_confusion_matrices(eval_a: dict, eval_b: dict) -> None:
    fig, axes = plt.subplots(2, 2, figsize=(12.0, 9.5), dpi=200)
    fig.suptitle(
        "Confusion Matrices — Production Models (fake-real-v2 & relation-paired-v2, Seed = 42)",
        fontsize=14, fontweight="bold",
    )

    ra = eval_a["splits"]["random_stratified"]["logreg_reg_tuned"]
    ga = eval_a["splits"]["source_grouped_domain"]["logreg_reg_tuned"]
    ta = eval_a["splits"]["time_based"]["logreg_reg_tuned"]
    rb = eval_b["splits"]["random_stratified"]["logreg_relation"]

    specs = [
        (axes[0, 0], ra["confusion_matrix"], ["Fake (0)", "Real (1)"],
         f"Module A (Prod v2 C=3.0) — Random (n={ra['n_test']})"),
        (axes[0, 1], ga["confusion_matrix"], ["Fake (0)", "Real (1)"],
         f"Module A (Prod v2 C=3.0) — Canonical Grouped (n={ga['n_test']:,})"),
        (axes[1, 0], ta["confusion_matrix"], ["Fake (0)", "Real (1)"],
         f"Module A (Prod v2 C=3.0) — Time-Based (n={ta['n_test']:,})"),
        (axes[1, 1], rb["confusion_matrix"], ["Unrelated (0)", "Related (1)"],
         f"Module B (Paired v2) — Random (n={rb['n_test']})"),
    ]

    for ax, cm, labels, title in specs:
        cm_arr = np.array(cm)
        sns.heatmap(
            cm_arr, annot=True, fmt="d", cmap="Blues", cbar=False, ax=ax,
            xticklabels=labels, yticklabels=labels, annot_kws={"size": 13, "weight": "bold"},
        )
        ax.set_title(title, fontweight="bold", fontsize=11)
        ax.set_xlabel("Predicted Label")
        ax.set_ylabel("True Label")

    plt.tight_layout(rect=[0, 0, 1, 0.94])
    fig.savefig(FIGURES / "confusion_matrices.png", dpi=200)
    plt.close(fig)


def plot_calibration(eval_a: dict, eval_b: dict, cal_report: dict) -> None:
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(14.5, 5.8), dpi=200)
    fig.suptitle(
        "Probability Calibration Curves (Raw vs. Platt Sigmoid vs. Isotonic) & ECE/Brier",
        fontsize=13.8, fontweight="bold",
    )

    ax1.plot([0, 1], [0, 1], "k--", linewidth=1.2, label="Perfect calibration")
    comp = cal_report["calibration_comparison"]
    curves = [
        (comp["raw_logreg"]["random_test"], "Raw LogReg (Brier={b:.4f}, ECE={e:.4f})", "#4f46e5", "o"),
        (comp["platt_sigmoid"]["random_test"], "Platt Sigmoid (Brier={b:.4f}, ECE={e:.4f})", "#10b981", "s"),
        (comp["isotonic"]["random_test"], "Isotonic (Brier={b:.4f}, ECE={e:.4f})", "#f59e0b", "^"),
        (eval_b["splits"]["random_stratified"]["logreg_relation"], "Module B Paired (Brier={b:.4f}, ECE={e:.4f})", "#7c3aed", "D"),
    ]
    for data, fmt_lbl, col, mk in curves:
        bins = data["reliability_bins"]
        xs = [b["mean_predicted"] for b in bins]
        ys = [b["actual_rate"] for b in bins]
        ax1.plot(xs, ys, marker=mk, linewidth=2, color=col, label=fmt_lbl.format(b=data["brier_score"], e=data["ece"]))
    ax1.set_title("Reliability Diagram on Random Holdout (n = 798)", fontweight="bold")
    ax1.set_xlabel("Mean Predicted Probability (Positive Class)")
    ax1.set_ylabel("Empirical Positive Rate")
    ax1.legend(fontsize=8.3)

    methods = ["raw_logreg", "platt_sigmoid", "isotonic"]
    m_lbls = ["Raw LogReg\n(Prod)", "Platt Sigmoid\n(Calibrated)", "Isotonic\n(Calibrated)"]
    x = np.arange(len(methods))
    w = 0.2
    rand_brier = [comp[m]["random_test"]["brier_score"] for m in methods]
    rand_ece = [comp[m]["random_test"]["ece"] for m in methods]
    time_brier = [comp[m]["time_test"]["brier_score"] for m in methods]
    time_ece = [comp[m]["time_test"]["ece"] for m in methods]

    b1 = ax2.bar(x - 1.5 * w, rand_brier, w, color="#4f46e5", label="Random Brier")
    b2 = ax2.bar(x - 0.5 * w, rand_ece, w, color="#818cf8", label="Random ECE")
    b3 = ax2.bar(x + 0.5 * w, time_brier, w, color="#10b981", label="Time Brier")
    b4 = ax2.bar(x + 1.5 * w, time_ece, w, color="#34d399", label="Time ECE")
    for b in (b1, b2, b3, b4):
        ax2.bar_label(b, fmt="%.3f", fontsize=7.6, padding=2)
    ax2.set_xticks(x)
    ax2.set_xticklabels(m_lbls)
    ax2.set_ylim(0, max(rand_brier + rand_ece + time_brier + time_ece) * 1.35 + 0.01)
    ax2.set_ylabel("Calibration Error (lower = better)")
    ax2.set_title("Brier Score & ECE Across Calibration Methods", fontweight="bold")
    ax2.legend(loc="upper right", ncol=2, fontsize=8.2)

    plt.tight_layout(rect=[0, 0, 1, 0.93])
    fig.savefig(FIGURES / "calibration_reliability.png", dpi=200)
    plt.close(fig)


def plot_relation_distribution(audit: dict, eval_b: dict, stress: dict) -> None:
    """Visualize §5 & §6 Relation confounding (Publisher, Length) & Paired vs Stress eval."""
    fig, axes = plt.subplots(2, 2, figsize=(15.0, 10.2), dpi=200)
    cv = audit.get("relation_confounding", {}).get("cramers_v", 0.0)
    fig.suptitle(
        f"Limitation C & D Audit — Relation Confounding (Cramer's V = {cv:.4f}), Paired Module B & Stress Suite",
        fontsize=14, fontweight="bold", y=0.98,
    )

    # Panel 1: Publisher x Relation (Earki.com vs Facebook Page vs Mainstream)
    ax = axes[0, 0]
    pubs = [p for p in audit["publisher_distribution"] if p["unrelated_count"] > 0 or p["total"] >= 150][:8][::-1]
    p_names = [p["canonical_domain"] for p in pubs]
    rel_c = np.array([p["related_count"] for p in pubs])
    unrel_c = np.array([p["unrelated_count"] for p in pubs])
    y = np.arange(len(p_names))
    ax.barh(y, rel_c, color="#4f46e5", label="Related")
    ax.barh(y, unrel_c, left=rel_c, color="#f59e0b", label="Unrelated")
    for i, p in enumerate(pubs):
        lbl = f" {p['unrelated_count']} Unrel" if p["unrelated_count"] > 0 else f" {p['related_count']}"
        ax.text(p["total"] + 15, i, lbl, va="center", fontsize=8.5, fontweight="bold")
    ax.set_yticks(y)
    ax.set_yticklabels(p_names)
    ax.set_xlim(0, max(p["total"] for p in pubs) * 1.2)
    ax.set_title("Publisher × Relation (Earki.com = 527/536 Unrelated)", fontweight="bold")
    ax.legend(loc="lower right")

    # Panel 2: Relation by Length Bin
    ax = axes[0, 1]
    lb = audit["relation_confounding"]["relation_by_length_bin"]
    bins_order = ["short_lt_60w", "medium_60_149w", "long_ge_150w"]
    bin_lbls = ["Short (<60w)\nn=1,063", "Medium (60-149w)\nn=730", "Long (>=150w)\nn=2,207"]
    unrel_pcts = [lb[b]["unrelated_pct"] for b in bins_order]
    bars = ax.bar(bin_lbls, unrel_pcts, color=["#64748b", "#f59e0b", "#e11d48"], width=0.52)
    ax.bar_label(bars, fmt="%.2f%%", padding=4, fontweight="bold")
    ax.set_ylim(0, max(unrel_pcts) * 1.25)
    ax.set_ylabel("Unrelated Share (%)")
    ax.set_title("Unrelated Headline Concentration by Article Length", fontweight="bold")

    # Panel 3: Within-Fake Independent Module B vs Full Split
    ax = axes[1, 0]
    rand_b = eval_b["splits"]["random_stratified"]
    wf = eval_b["within_fake_independent_eval"]
    m_cats = ["Paired LogReg\n(Full Random)", "Paired LinearSVC\n(Full Random)", "Flat Concat BOW\n(Full Random)", "Within-Fake Only\n(Zero Real Leak)"]
    m_vals = [
        rand_b["logreg_relation"]["macro_f1"] * 100,
        rand_b["svc_relation_paired"]["macro_f1"] * 100,
        rand_b["logreg_relation_flat_baseline"]["macro_f1"] * 100,
        wf["macro_f1"] * 100,
    ]
    bars = ax.bar(m_cats, m_vals, color=["#4f46e5", "#0ea5e9", "#94a3b8", "#10b981"], width=0.55)
    ax.bar_label(bars, fmt="%.2f%%", padding=4, fontweight="bold")
    ax.set_ylim(80, 104)
    ax.set_ylabel("Macro-F1 (%)")
    ax.set_title("Module B Architecture & Label-Leakage Control", fontweight="bold")

    # Panel 4: Isolated Synthetic Swapped-Headline Stress Suite (§4C/§6)
    ax = axes[1, 1]
    s_cats = [
        "Matched Real\nKept Related (%)",
        "Matched Real\nFalse Warn (%)",
        "Swapped Headline\nModel Only (%)",
        "Swapped Headline\nNon-Overwriting Warn (%)",
    ]
    s_vals = [
        stress["matched_real_kept_related_by_model_pct"],
        stress["matched_real_false_overlap_warning_pct"],
        stress["swapped_unrelated_caught_by_model_pct"],
        stress["swapped_unrelated_flagged_by_overlap_warning_pct"],
    ]
    bars = ax.bar(s_cats, s_vals, color=["#10b981", "#f59e0b", "#e11d48", "#7c3aed"], width=0.55)
    ax.bar_label(bars, fmt="%.1f%%", padding=4, fontweight="bold")
    ax.set_ylim(0, 114)
    ax.set_ylabel("Rate (%) on 50 Held-Out Swaps")
    ax.set_title("Isolated Synthetic Stress Test (Validation Cutoff = 0.42)", fontweight="bold")

    plt.tight_layout(rect=[0, 0, 1, 0.94])
    fig.savefig(FIGURES / "relation_distribution.png", dpi=200)
    plt.close(fig)


def plot_publisher_confounding(audit: dict, eval_a: dict) -> None:
    """Visualize canonical publisher purity and Leave-One-Publisher-Out generalization."""
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15.5, 6.4), dpi=200)
    cv = audit.get("domain_cramers_v", 0.0)
    fig.suptitle(
        f"Priority 1 Audit — Canonical Publisher Confounding (22 Domains, Cramer's V = {cv:.4f}) & LOGO Evaluation",
        fontsize=13.8, fontweight="bold",
    )

    # Left: Top 12 canonical publishers sorted by total count
    pubs = list(audit.get("publisher_distribution", []))[:12][::-1]
    names = [p["canonical_domain"] for p in pubs]
    real_cnts = np.array([p["real_count"] for p in pubs])
    fake_cnts = np.array([p["fake_count"] for p in pubs])
    y = np.arange(len(names))
    ax1.barh(y, real_cnts, color="#10b981", label="Real (1)")
    ax1.barh(y, fake_cnts, left=real_cnts, color="#e11d48", label="Fake (0)")
    for idx, p in enumerate(pubs):
        extra = f"  ({p['unrelated_count']} Unrelated)" if p["unrelated_count"] >= 50 else ""
        ax1.text(
            p["total"] + 15, idx,
            f"{p['total']:,}{extra}", va="center", fontsize=8.5, fontweight="bold", color="#1e293b",
        )
    ax1.set_yticks(y)
    ax1.set_yticklabels(names, fontsize=9.5)
    ax1.set_xlim(0, max(p["total"] for p in pubs) * 1.24)
    ax1.set_xlabel("Article Count")
    ax1.set_title("Top 12 Canonical Publishers (Class Separation)", fontweight="bold")
    ax1.legend(loc="lower right", fontsize=9)

    # Right: Leave-One-Publisher-Out Accuracy (all major domains >= 50 rows)
    logo_rows = sorted(
        eval_a["publisher_generalization"]["leave_one_publisher_out"],
        key=lambda r: r["accuracy"],
    )
    l_names = [f"{r['held_out_domain']} (n={r['n_test']})" for r in logo_rows]
    l_accs = [r["accuracy"] * 100 for r in logo_rows]
    cols = ["#e11d48" if a < 20 else "#f59e0b" if a < 80 else "#4f46e5" for a in l_accs]
    yl = np.arange(len(l_names))
    bars = ax2.barh(yl, l_accs, color=cols)
    ax2.bar_label(bars, fmt="%.2f%%", padding=4, fontsize=8.8, fontweight="bold")
    ax2.set_yticks(yl)
    ax2.set_yticklabels(l_names, fontsize=9.5)
    ax2.set_xlim(0, 114)
    ax2.set_xlabel("Holdout Accuracy When Publisher Is Completely Withheld (%)")
    ax2.set_title("Leave-One-Publisher-Out (LOGO) Accuracy (>= 50 articles)", fontweight="bold")
    ax2.axvline(50, color="#64748b", linestyle=":", linewidth=1.2)

    plt.tight_layout(rect=[0, 0, 1, 0.93])
    fig.savefig(FIGURES / "publisher_confounding.png", dpi=200)
    plt.close(fig)


def plot_length_diagnostics(eval_len: dict) -> None:
    """Visualize Priority 2 article-length diagnostics, truncation, and subgroup stability."""
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15.5, 6.0), dpi=200)
    fig.suptitle(
        "Priority 2 Diagnostics — Article Length Shortcut vs. Controlled Truncation & Subgroups",
        fontsize=13.8, fontweight="bold",
    )

    splits = ["random_stratified", "time_based", "source_grouped_domain"]
    split_lbls = ["Random Split", "Time-Based Split", "Canonical Grouped"]
    models = [
        ("length_only_diagnostic", "Length-Only Diagnostic (NEVER Prod)", "#f97316"),
        ("headline_first_50w", "Headline + First 50w", "#a855f7"),
        ("headline_fixed_75w", "Headline + Fixed 75w", "#6366f1"),
        ("headline_first_100w", "Headline + First 100w", "#0ea5e9"),
        ("headline_full_content", "Headline + Full Content", "#10b981"),
    ]
    x = np.arange(len(splits))
    w = 0.165
    offsets = np.linspace(-2 * w, 2 * w, len(models))
    for i, (mkey, mlbl, col) in enumerate(models):
        vals = [eval_len["splits"][s][mkey]["macro_f1"] * 100 for s in splits]
        bars = ax1.bar(x + offsets[i], vals, w, label=mlbl, color=col)
        ax1.bar_label(bars, fmt="%.1f", fontsize=7.6, padding=2)

    ax1.set_xticks(x)
    ax1.set_xticklabels(split_lbls)
    ax1.set_ylim(0, 114)
    ax1.set_ylabel("Macro-F1 (%)")
    ax1.set_title("Length-Only Baseline vs. Controlled Truncation", fontweight="bold")
    ax1.legend(loc="upper right", fontsize=8.0)

    # Right: Subgroup Macro-F1 across Short (<60w), Medium (60-149w), Long (>=150w) on Random Split
    subgroups = ["short_lt_60w", "medium_60_149w", "long_ge_150w"]
    rs = eval_len["splits"]["random_stratified"]
    sub_lbls = [
        f"Short (<60w)\nn={rs['headline_full_content']['length_subgroups']['short_lt_60w']['n']}",
        f"Medium (60-149w)\nn={rs['headline_full_content']['length_subgroups']['medium_60_149w']['n']}",
        f"Long (>=150w)\nn={rs['headline_full_content']['length_subgroups']['long_ge_150w']['n']}",
    ]
    sub_models = [
        ("length_only_diagnostic", "Length-Only Diagnostic", "#f97316"),
        ("headline_first_100w", "Headline + First 100w", "#0ea5e9"),
        ("content_only", "Content-Only", "#64748b"),
        ("headline_full_content", "Headline + Full Content", "#10b981"),
    ]
    xs = np.arange(len(subgroups))
    ws = 0.2
    offs = np.linspace(-1.5 * ws, 1.5 * ws, len(sub_models))
    for i, (mkey, mlbl, col) in enumerate(sub_models):
        s_dict = rs[mkey].get("length_subgroups", {})
        vals = [(s_dict.get(sg, {}).get("macro_f1") or 0.0) * 100 for sg in subgroups]
        bars = ax2.bar(xs + offs[i], vals, ws, label=mlbl, color=col)
        ax2.bar_label(bars, fmt="%.1f", fontsize=8.0, padding=2)

    ax2.set_xticks(xs)
    ax2.set_xticklabels(sub_lbls)
    ax2.set_ylim(0, 114)
    ax2.set_ylabel("Subgroup Macro-F1 (%)")
    ax2.set_title("Random Split Performance by Article Word-Length Group", fontweight="bold")
    ax2.legend(loc="lower right", fontsize=8.3)

    plt.tight_layout(rect=[0, 0, 1, 0.93])
    fig.savefig(FIGURES / "length_diagnostics.png", dpi=200)
    plt.close(fig)


def _clean_feature_label(raw_name: str) -> str:
    if raw_name.startswith("headline_tfidf__"):
        return "[H] " + raw_name.removeprefix("headline_tfidf__")
    if raw_name.startswith("content_tfidf__"):
        return "[C] " + raw_name.removeprefix("content_tfidf__")
    if raw_name.startswith("pairwise_similarity__"):
        return "[Sim] " + raw_name.removeprefix("pairwise_similarity__")
    return raw_name


def _extract_top_features(pipe, n: int = 10):
    from ml.explain import _pipeline_feature_step, _unwrap_linear_estimator

    vec = _pipeline_feature_step(pipe)
    coefs, _classes, _is_svm = _unwrap_linear_estimator(pipe)
    names = vec.get_feature_names_out()
    top_pos_idx = np.argsort(coefs)[-n:][::-1]
    top_neg_idx = np.argsort(coefs)[:n]
    pos = [(_clean_feature_label(str(names[i])), float(coefs[i])) for i in top_pos_idx]
    neg = [(_clean_feature_label(str(names[i])), float(coefs[i])) for i in top_neg_idx]
    return pos, neg


def plot_top_tfidf_features() -> None:
    import html
    import subprocess
    import tempfile

    prod = joblib.load(ARTIFACTS / "fake_real_production.joblib")
    rel = joblib.load(ARTIFACTS / "relation.joblib")

    a_pos, a_neg = _extract_top_features(prod, 10)
    b_pos, b_neg = _extract_top_features(rel, 10)

    def _panel_html(title: str, pos_label: str, neg_label: str, pos_items, neg_items) -> str:
        items = pos_items + list(reversed(neg_items))
        max_abs = max(abs(v) for _, v in items) or 1.0
        rows = []
        for tok, val in items:
            pct = min(100.0, (abs(val) / max_abs) * 46.0)
            is_pos = val >= 0
            bar_style = (
                f"left:50%;width:{pct:.1f}%;background:#10b981;border-radius:0 4px 4px 0;"
                if is_pos
                else f"right:50%;width:{pct:.1f}%;background:#e11d48;border-radius:4px 0 0 4px;"
            )
            val_str = f"{val:+.3f}"
            rows.append(
                f"<div class='row'>"
                f"<div class='tok'>{html.escape(tok)}</div>"
                f"<div class='track'><div class='zero'></div><div class='bar' style='{bar_style}'></div></div>"
                f"<div class='val'>{val_str}</div>"
                f"</div>"
            )
        return (
            f"<div class='panel'>"
            f"<h2>{html.escape(title)}</h2>"
            f"<div class='legend'><span class='neg'>&larr; {html.escape(neg_label)}</span>"
            f"<span class='pos'>{html.escape(pos_label)} &rarr;</span></div>"
            + "".join(rows)
            + "</div>"
        )

    doc_html = f"""<!doctype html>
<html lang="bn">
<head>
<meta charset="utf-8" />
<style>
  * {{ box-sizing: border-box; font-family: "Nirmala UI", "Noto Sans Bengali", "Segoe UI", sans-serif; }}
  body {{ margin: 0; padding: 24px 28px; background: #ffffff; color: #0f172a; width: 1400px; }}
  h1 {{ margin: 0 0 6px; font-size: 20px; text-align: center; font-weight: 700; }}
  .sub {{ margin: 0 0 18px; font-size: 12.5px; text-align: center; color: #475569; }}
  .grid {{ display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }}
  .panel {{ border: 1px solid #cbd5e1; border-radius: 12px; padding: 14px 16px; background: #f8fafc; }}
  h2 {{ margin: 0 0 8px; font-size: 14.5px; text-align: center; color: #1e293b; }}
  .legend {{ display: flex; justify-content: space-between; font-size: 11.5px; font-weight: 600; margin-bottom: 10px; padding: 0 60px; }}
  .neg {{ color: #be123c; }}
  .pos {{ color: #047857; }}
  .row {{ display: grid; grid-template-columns: 170px 1fr 62px; align-items: center; gap: 8px; margin-bottom: 5px; }}
  .tok {{ text-align: right; font-size: 12.5px; font-weight: 600; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }}
  .track {{ position: relative; height: 17px; background: #e2e8f0; border-radius: 4px; overflow: hidden; }}
  .zero {{ position: absolute; left: 50%; top: 0; bottom: 0; width: 1.5px; background: #334155; z-index: 2; }}
  .bar {{ position: absolute; top: 1px; bottom: 1px; }}
  .val {{ font-size: 11.5px; font-family: Consolas, monospace; color: #334155; text-align: right; }}
</style>
</head>
<body>
  <h1>Learned Linear Model Coefficients (Explainability Signals &mdash; Not Proof of Truth)</h1>
  <p class="sub">Top 10 positive and negative weights from fake-real-v2 (C=3.0) and paired relation-paired-v2 (C=2.0)</p>
  <div class="grid">
    {_panel_html("Module A (fake-real-v2): Top TF-IDF Weights", "Real-leaning (+)", "Fake-leaning (-)", a_pos, a_neg)}
    {_panel_html("Module B (relation-paired-v2): Top Paired Weights", "Related-leaning (+)", "Unrelated-leaning (-)", b_pos, b_neg)}
  </div>
</body>
</html>"""

    edge_candidates = [
        Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"),
        Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe"),
    ]
    browser = next((p for p in edge_candidates if p.exists()), None)
    if browser is not None:
        with tempfile.TemporaryDirectory() as tmpdir:
            html_path = Path(tmpdir) / "tfidf_chart.html"
            html_path.write_text(doc_html, encoding="utf-8")
            out_png = (FIGURES / "top_tfidf_features.png").resolve()
            subprocess.run(
                [
                    str(browser),
                    "--headless=new",
                    "--disable-gpu",
                    "--hide-scrollbars",
                    "--window-size=1400,695",
                    f"--screenshot={out_png}",
                    html_path.as_uri(),
                ],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            return

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(14, 6.5), dpi=200)
    fig.suptitle(
        "Learned Linear Model Coefficients (Explainability Signals - Not Proof of Truth)",
        fontsize=14, fontweight="bold",
    )
    for ax, pos_items, neg_items, pos_lbl, neg_lbl, title in [
        (ax1, a_pos, a_neg, "Real-leaning (+)", "Fake-leaning (-)", "Module A (fake-real-v2): Top TF-IDF Coefficients"),
        (ax2, b_pos, b_neg, "Related-leaning (+)", "Unrelated-leaning (-)", "Module B (relation-paired-v2): Top Paired Coefficients"),
    ]:
        items = list(reversed(neg_items)) + list(reversed(pos_items))
        sel_names = [t for t, _ in items]
        sel_vals = [v for _, v in items]
        cols = ["#e11d48" if v < 0 else "#10b981" for v in sel_vals]
        y = np.arange(len(sel_names))
        ax.barh(y, sel_vals, color=cols)
        ax.set_yticks(y)
        ax.set_yticklabels(sel_names, fontsize=9.5)
        ax.axvline(0, color="#334155", linewidth=1.0)
        ax.set_title(title, fontweight="bold", fontsize=11)
        ax.set_xlabel(f"<- {neg_lbl}   |   Logistic Regression Weight   |   {pos_lbl} ->")
    plt.tight_layout(rect=[0, 0, 1, 0.93])
    fig.savefig(FIGURES / "top_tfidf_features.png", dpi=200)
    plt.close(fig)


def write_results_summary(eval_a: dict, eval_b: dict, eval_len: dict) -> None:
    RESULTS.mkdir(parents=True, exist_ok=True)
    rows = []
    sources = (
        ("Module A (Fake/Real)", eval_a),
        ("Module B (Relation)", eval_b),
        ("Length Diagnostics", eval_len),
    )
    for task_name, data in sources:
        for split_name, models in data["splits"].items():
            for model_name, m in models.items():
                p1 = m["per_class"].get("1", {})
                p0 = m["per_class"].get("0", {})
                rows.append([
                    task_name, split_name, model_name, m["n_test"],
                    m["accuracy"], m.get("balanced_accuracy", ""), m["macro_f1"],
                    p1.get("precision", ""), p1.get("recall", ""), p1.get("f1", ""),
                    p0.get("precision", ""), p0.get("recall", ""), p0.get("f1", ""),
                    m.get("brier_score", ""), m.get("ece", ""), m.get("low_confidence_rate_lt_0.60", ""),
                ])
    with (RESULTS / "experiment_summary.csv").open("w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow([
            "task", "split", "model", "n_test", "accuracy", "balanced_accuracy", "macro_f1",
            "class1_precision", "class1_recall", "class1_f1",
            "class0_precision", "class0_recall", "class0_f1",
            "brier_score", "ece", "low_confidence_rate",
        ])
        w.writerows(rows)
    shutil.copy2(REPORTS / "EXPERIMENTS.md", RESULTS / "EXPERIMENTS.md")


def main() -> int:
    FIGURES.mkdir(parents=True, exist_ok=True)
    RESULTS.mkdir(parents=True, exist_ok=True)
    audit = json.loads((REPORTS / "dataset_audit.json").read_text(encoding="utf-8"))
    eval_a = json.loads((REPORTS / "fake_real_evaluation.json").read_text(encoding="utf-8"))
    eval_b = json.loads((REPORTS / "relation_evaluation.json").read_text(encoding="utf-8"))
    eval_len = json.loads((REPORTS / "length_bias_evaluation.json").read_text(encoding="utf-8"))
    cal_report = json.loads((REPORTS / "calibration_report.json").read_text(encoding="utf-8"))
    stress = json.loads((REPORTS / "synthetic_stress_report.json").read_text(encoding="utf-8"))
    df = load_raw_df()

    plot_dataset_overview(df, audit)
    plot_model_comparison(eval_a, eval_b)
    plot_confusion_matrices(eval_a, eval_b)
    plot_calibration(eval_a, eval_b, cal_report)
    plot_publisher_confounding(audit, eval_a)
    plot_length_diagnostics(eval_len)
    plot_relation_distribution(audit, eval_b, stress)
    plot_top_tfidf_features()
    write_results_summary(eval_a, eval_b, eval_len)
    print("Generated 8 charts in docs/figures/ and updated summary in docs/results/.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
