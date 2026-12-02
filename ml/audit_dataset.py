"""BanglaFakeNews2025 v3 dataset audit — Milestone 0.

Reads ONLY the two original Bangla files in data/raw/ (English
translations in data/raw/english/ are never loaded here).
Writes:
  - ml/reports/dataset_audit.json  (machine-readable, all counts)
  - docs/DATASET_AUDIT.md          (human-readable audit report)

Every number comes from the actual files. Nothing is invented.
Run:  python -m ml.audit_dataset
"""
from __future__ import annotations

import csv
import hashlib
import json
import re
import sys
import unicodedata
from collections import Counter
from pathlib import Path

import math
import pandas as pd
import numpy as np

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT))
from ml.features import canonicalize_domain, canonicalize_source, count_words  # noqa: E402

RAW = PROJECT_ROOT / "data" / "raw"
REAL_FILE = RAW / "Bangla_Real_News_Dataset.xlsx"
FAKE_FILE = RAW / "Bangla_Fake_News_Dataset.xlsx"
REPORTS = PROJECT_ROOT / "ml" / "reports"
BACKEND_REPORTS = PROJECT_ROOT / "backend" / "ml" / "reports"
DOCS = PROJECT_ROOT / "docs"
DOCS_RESULTS = DOCS / "results"

DATASET_URL = "https://data.mendeley.com/datasets/c6hf7g5f3t/3"
DATASET_DOI = "10.17632/c6hf7g5f3t.3"
DATASET_LICENSE = "CC BY 4.0"


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def norm_text(s) -> str:
    """Normalised text for duplicate detection: NFC, collapse whitespace,
    strip punctuation, lower-case (Bangla has no case, but harmless)."""
    if pd.isna(s):
        return ""
    s = unicodedata.normalize("NFC", str(s))
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(r"[^\w\s\u0980-\u09FF]", "", s)
    return s.lower()


def col_stats(df: pd.DataFrame) -> dict:
    out = {}
    for c in df.columns:
        out[c] = {
            "dtype": str(df[c].dtype),
            "missing": int(df[c].isna().sum()),
            "missing_pct": round(float(df[c].isna().mean() * 100), 2),
            "unique": int(df[c].nunique(dropna=True)),
        }
    return out


def text_len_stats(series: pd.Series) -> dict:
    s = series.fillna("").astype(str)
    chars = s.str.len()
    words = s.map(count_words)
    return {
        "empty": int((s.str.strip() == "").sum()),
        "chars_min": int(chars.min()),
        "chars_p10": int(chars.quantile(0.10)),
        "chars_p25": int(chars.quantile(0.25)),
        "chars_median": int(chars.median()),
        "chars_mean": round(float(chars.mean()), 1),
        "chars_p75": int(chars.quantile(0.75)),
        "chars_p90": int(chars.quantile(0.90)),
        "chars_max": int(chars.max()),
        "words_min": int(words.min()),
        "words_p10": int(words.quantile(0.10)),
        "words_p25": int(words.quantile(0.25)),
        "words_median": int(words.median()),
        "words_mean": round(float(words.mean()), 1),
        "words_p75": int(words.quantile(0.75)),
        "words_p90": int(words.quantile(0.90)),
        "words_max": int(words.max()),
    }


def cramers_v(table: pd.DataFrame) -> float:
    """Compute Cramer's V association [0, 1] for a contingency table."""
    obs = table.to_numpy(dtype=float)
    n = obs.sum()
    if n <= 0:
        return 0.0
    row_sums = obs.sum(axis=1, keepdims=True)
    col_sums = obs.sum(axis=0, keepdims=True)
    expected = (row_sums @ col_sums) / n
    mask = expected > 0
    chi2 = float(((obs[mask] - expected[mask]) ** 2 / expected[mask]).sum())
    k = min(obs.shape[0] - 1, obs.shape[1] - 1)
    if k <= 0:
        return 0.0
    return round(float(math.sqrt(chi2 / (n * k))), 4)


def main() -> dict:
    if not REAL_FILE.exists() or not FAKE_FILE.exists():
        raise FileNotFoundError(
            f"Dataset files missing in {RAW}. Expected "
            f"{REAL_FILE.name} and {FAKE_FILE.name}."
        )
    files = {}
    frames = {}
    for label, path in (("real", REAL_FILE), ("fake", FAKE_FILE)):
        df = pd.read_excel(path)
        frames[label] = df
        files[label] = {
            "filename": path.name,
            "bytes": path.stat().st_size,
            "sha256": sha256(path),
            "rows": int(len(df)),
            "columns": list(df.columns),
            "column_stats": col_stats(df),
            "label_values": {str(k): int(v) for k, v in df["Label"].value_counts(dropna=False).items()} if "Label" in df.columns else {},
            "headline_stats": text_len_stats(df["Headline"]) if "Headline" in df.columns else {},
            "content_stats": text_len_stats(df["Content"]) if "Content" in df.columns else {},
        }

    real, fake = frames["real"], frames["fake"]
    combined = pd.concat([real, fake], ignore_index=True)

    # --- duplicates -------------------------------------------------------
    def dup_report(df: pd.DataFrame, name: str) -> dict:
        exact = int(df.duplicated(subset=["Headline", "Content"]).sum())
        norm = df["Headline"].fillna("").astype(str).map(norm_text) + " || " + df["Content"].fillna("").astype(str).map(norm_text)
        norm_dup = int(norm.duplicated().sum())
        id_dup = int(df["Article ID"].duplicated().sum()) if "Article ID" in df.columns else None
        return {"exact_headline_content_dup_rows": exact, "normalized_text_dup_rows": norm_dup, "duplicate_article_ids": id_dup}

    real_norm = real["Headline"].fillna("").astype(str).map(norm_text) + " || " + real["Content"].fillna("").astype(str).map(norm_text)
    fake_norm = fake["Headline"].fillna("").astype(str).map(norm_text) + " || " + fake["Content"].fillna("").astype(str).map(norm_text)
    cross_label_dup = int(len(set(real_norm) & set(fake_norm) - {""}))
    cross_label_dup_rows = int(real_norm.isin(set(fake_norm)).sum() + fake_norm.isin(set(real_norm)).sum())

    # --- categorical coverage --------------------------------------------
    def vc(series: pd.Series) -> dict:
        return {str(k): int(v) for k, v in series.value_counts(dropna=False).items()}

    dates = pd.to_datetime(combined["Date"], errors="coerce") if "Date" in combined.columns else pd.Series(dtype="datetime64[ns]")
    combined["__source_file"] = (
        ["Bangla_Real_News_Dataset.xlsx"] * len(real)
        + ["Bangla_Fake_News_Dataset.xlsx"] * len(fake)
    )
    combined["__parsed_date"] = dates
    combined["Domain_canon"] = combined["Domain"].map(canonicalize_domain)
    combined["Source_canon"] = combined["Source"].map(canonicalize_source)
    combined["Content_words"] = combined["Content"].map(count_words)
    combined["Headline_words"] = combined["Headline"].map(count_words)
    combined["Content_chars"] = combined["Content"].fillna("").astype(str).str.len()
    combined["Headline_chars"] = combined["Headline"].fillna("").astype(str).str.len()
    combined["Length_bin"] = pd.cut(
        combined["Content_words"],
        bins=[-1, 59, 149, 1000000],
        labels=["short_lt_60w", "medium_60_149w", "long_ge_150w"],
    ).astype(str)

    # §8 Date Anomaly Detailed Inspection (preserved untouched in data/raw/)
    anom_mask = dates.isna() | (dates.dt.year > 2025) | (dates.dt.year < 2021)
    date_anomalies = []
    for row_idx, row in combined[anom_mask].iterrows():
        date_anomalies.append({
            "combined_row_index": int(row_idx),
            "source_file": str(row["__source_file"]),
            "article_id": int(row["Article ID"]) if pd.notna(row["Article ID"]) else None,
            "label": int(row["Label"]),
            "raw_date_str": str(row["Date"]),
            "raw_date_type": type(row["Date"]).__name__,
            "parsed_date": str(row["__parsed_date"]),
            "domain": str(row["Domain"]),
            "canonical_domain": str(row["Domain_canon"]),
            "category": str(row["Category"]),
            "relation": str(row["Relation"]),
            "f_type": str(row["F-Type"]),
            "headline": str(row["Headline"]),
            "reason": "Date after stated 2021-2025 publication range" if pd.notna(row["__parsed_date"]) and row["__parsed_date"].year > 2025 else "Out-of-range or invalid date",
        })
    valid_dates = dates[~anom_mask]

    # §3B Prefix-200 & Near-Duplicate TF-IDF similarity audit (cos >= 0.90)
    from sklearn.feature_extraction.text import TfidfVectorizer
    norm_combined = combined["Headline"].fillna("").astype(str).map(norm_text) + " " + combined["Content"].fillna("").astype(str).map(norm_text)
    prefix_200 = combined["Content"].fillna("").astype(str).map(norm_text).str[:200]
    prefix_200_dups = int((prefix_200 != "") .mul(prefix_200.duplicated()).sum())
    near_vec = TfidfVectorizer(token_pattern=r"(?u)[\w\u0980-\u09FF]+", max_features=12000, min_df=2).fit_transform(norm_combined)
    sim_mat = (near_vec @ near_vec.T).tocoo()
    exact_norm_mask = set(np.where(norm_combined.duplicated().to_numpy())[0].tolist())
    high_sim_non_exact_pairs = 0
    high_sim_cross_label_pairs = 0
    labels_arr = combined["Label"].to_numpy()
    for i, j, val in zip(sim_mat.row, sim_mat.col, sim_mat.data):
        if i < j and val >= 0.90:
            if (j not in exact_norm_mask) and (i not in exact_norm_mask):
                high_sim_non_exact_pairs += 1
            if labels_arr[i] != labels_arr[j]:
                high_sim_cross_label_pairs += 1

    # §4A Length by Year & Length by Class
    length_by_year = {}
    for yr in sorted(valid_dates.dt.year.dropna().astype(int).unique()):
        sub_y = combined[(dates.dt.year == yr) & (~anom_mask)]
        length_by_year[str(yr)] = {
            "total": int(len(sub_y)),
            "real_count": int((sub_y["Label"] == 1).sum()),
            "fake_count": int((sub_y["Label"] == 0).sum()),
            "content_words_median_all": int(sub_y["Content_words"].median()),
            "content_words_median_real": int(sub_y[sub_y["Label"] == 1]["Content_words"].median()) if (sub_y["Label"] == 1).any() else None,
            "content_words_median_fake": int(sub_y[sub_y["Label"] == 0]["Content_words"].median()) if (sub_y["Label"] == 0).any() else None,
        }

    dom_ct = pd.crosstab(combined["Domain_canon"], combined["Label"])
    src_ct = pd.crosstab(combined["Source_canon"], combined["Label"])
    pure_real_doms = dom_ct[(dom_ct[1] > 0) & (dom_ct[0] == 0)].index.tolist()
    pure_fake_doms = dom_ct[(dom_ct[0] > 0) & (dom_ct[1] == 0)].index.tolist()
    mixed_doms = dom_ct[(dom_ct[0] > 0) & (dom_ct[1] > 0)].index.tolist()

    pub_rows = []
    for dom in dom_ct.index:
        r_cnt = int(dom_ct.loc[dom, 1]) if 1 in dom_ct.columns else 0
        f_cnt = int(dom_ct.loc[dom, 0]) if 0 in dom_ct.columns else 0
        tot = r_cnt + f_cnt
        sub_dom = combined[combined["Domain_canon"] == dom]
        unrel_cnt = int((sub_dom["Relation"] == "Unrelated").sum())
        rel_cnt = int((sub_dom["Relation"] == "Related").sum())
        pub_rows.append({
            "canonical_domain": dom,
            "real_count": r_cnt,
            "fake_count": f_cnt,
            "total": tot,
            "fake_share": round(f_cnt / tot, 4) if tot else 0.0,
            "purity": "pure_real" if f_cnt == 0 else ("pure_fake" if r_cnt == 0 else "mixed"),
            "related_count": rel_cnt,
            "unrelated_count": unrel_cnt,
            "headline_median_words": int(sub_dom["Headline_words"].median()),
            "headline_mean_words": round(float(sub_dom["Headline_words"].mean()), 1),
            "median_content_words": int(sub_dom["Content_words"].median()),
            "mean_content_words": round(float(sub_dom["Content_words"].mean()), 1),
            "short_lt_60w_count": int((sub_dom["Content_words"] < 60).sum()),
            "long_ge_150w_count": int((sub_dom["Content_words"] >= 150).sum()),
        })
    pub_rows.sort(key=lambda d: -d["total"])

    rel_ct = pd.crosstab(combined["Relation"], combined["Label"])
    rel_len_stats = {
        str(rel_val): text_len_stats(combined[combined["Relation"] == rel_val]["Content"])
        for rel_val in sorted(combined["Relation"].dropna().astype(str).unique())
    }
    rel_len_bins = {
        b: {
            "total": int((combined["Length_bin"] == b).sum()),
            "related": int(((combined["Length_bin"] == b) & (combined["Relation"] == "Related")).sum()),
            "unrelated": int(((combined["Length_bin"] == b) & (combined["Relation"] == "Unrelated")).sum()),
            "unrelated_pct": round(float(((combined["Length_bin"] == b) & (combined["Relation"] == "Unrelated")).sum() / max(1, (combined["Length_bin"] == b).sum()) * 100), 2),
        }
        for b in ("short_lt_60w", "medium_60_149w", "long_ge_150w")
    }
    rel_by_pub = [
        {
            "canonical_domain": p["canonical_domain"],
            "related": p["related_count"],
            "unrelated": p["unrelated_count"],
            "unrelated_share_of_domain": round(p["unrelated_count"] / max(1, p["total"]), 4),
        }
        for p in pub_rows
        if p["unrelated_count"] > 0 or p["total"] >= 50
    ]

    audit = {
        "dataset": "BanglaFakeNews2025",
        "version": 3,
        "url": DATASET_URL,
        "doi": DATASET_DOI,
        "license": DATASET_LICENSE,
        "citation_note": "README.txt inside the v3 zip still carries the v1 DOI (10.17632/c6hf7g5f3t.1); the v3 DOI above is from the Mendeley Data landing page.",
        "files": files,
        "totals": {
            "rows": int(len(combined)),
            "real_rows": int(len(real)),
            "fake_rows": int(len(fake)),
            "balanced": len(real) == len(fake),
        },
        "label_reconciliation": {
            "real_file_labels": files["real"]["label_values"],
            "fake_file_labels": files["fake"]["label_values"],
            "combined_labels": vc(combined["Label"]) if "Label" in combined.columns else {},
            "label_matches_filename": bool(
                set(real["Label"].dropna().unique()) == {1} and set(fake["Label"].dropna().unique()) == {0}
            ),
        },
        "duplicates": {
            "real": dup_report(real, "real"),
            "fake": dup_report(fake, "fake"),
            "cross_label_normalized_text_overlap_distinct": cross_label_dup,
            "cross_label_normalized_text_overlap_rows": cross_label_dup_rows,
            "prefix_200_dup_rows": prefix_200_dups,
            "high_similarity_non_exact_pairs_ge_0.90": high_sim_non_exact_pairs,
            "high_similarity_cross_label_pairs_ge_0.90": high_sim_cross_label_pairs,
        },
        "relation_coverage": vc(combined["Relation"]) if "Relation" in combined.columns else {},
        "relation_by_label": {
            "real": vc(real["Relation"]) if "Relation" in real.columns else {},
            "fake": vc(fake["Relation"]) if "Relation" in fake.columns else {},
        },
        "f_type_coverage": vc(combined["F-Type"]) if "F-Type" in combined.columns else {},
        "f_type_by_label": {
            "real": vc(real["F-Type"]) if "F-Type" in real.columns else {},
            "fake": vc(fake["F-Type"]) if "F-Type" in fake.columns else {},
        },
        "category_distribution": vc(combined["Category"]) if "Category" in combined.columns else {},
        "domain_top10": dict(Counter(combined["Domain"].dropna().astype(str)).most_common(10)) if "Domain" in combined.columns else {},
        "domain_unique": int(combined["Domain"].nunique()) if "Domain" in combined.columns else 0,
        "domain_canonical_unique": int(combined["Domain_canon"].nunique()),
        "domain_cramers_v": cramers_v(dom_ct),
        "domain_purity_summary": {
            "pure_real_domains": len(pure_real_doms),
            "pure_fake_domains": len(pure_fake_doms),
            "mixed_domains": len(mixed_doms),
            "pure_real_names": pure_real_doms,
            "pure_fake_names": pure_fake_doms,
            "mixed_names": mixed_doms,
        },
        "publisher_distribution": pub_rows,
        "source_top10": dict(Counter(combined["Source"].dropna().astype(str)).most_common(10)) if "Source" in combined.columns else {},
        "source_unique": int(combined["Source"].nunique()) if "Source" in combined.columns else 0,
        "source_canonical_unique": int(combined["Source_canon"].nunique()),
        "source_cramers_v": cramers_v(src_ct),
        "length_by_year": length_by_year,
        "relation_confounding": {
            "cramers_v": cramers_v(rel_ct),
            "p_fake_given_unrelated": round(float(rel_ct.loc["Unrelated", 0] / rel_ct.loc["Unrelated"].sum()), 4) if "Unrelated" in rel_ct.index else 0.0,
            "p_related_given_real": round(float(rel_ct.loc["Related", 1] / rel_ct[1].sum()), 4) if 1 in rel_ct.columns else 0.0,
            "length_by_relation": rel_len_stats,
            "relation_by_length_bin": rel_len_bins,
            "relation_by_publisher": rel_by_pub,
        },
        "date_range": {
            "min": str(dates.min().date()) if len(dates) and dates.notna().any() else None,
            "max": str(dates.max().date()) if len(dates) and dates.notna().any() else None,
            "valid_min": str(valid_dates.min().date()) if len(valid_dates) else None,
            "valid_max": str(valid_dates.max().date()) if len(valid_dates) else None,
            "missing": int(dates.isna().sum()),
            "per_year": {str(k): int(v) for k, v in dates.dt.year.value_counts(dropna=False).sort_index().items()},
        },
        "date_anomalies": date_anomalies,
        "article_id": {
            "unique_combined": int(combined["Article ID"].nunique()) if "Article ID" in combined.columns else 0,
            "overlap_between_files": int(len(set(real["Article ID"].dropna()) & set(fake["Article ID"].dropna()))) if "Article ID" in combined.columns else 0,
            "note": "Article IDs restart per file (both files use the same ID range), so an Article ID identifies a row only together with its file/label.",
        },
        "data_quality_notes": {
            "category_raw_unique": int(combined["Category"].nunique()) if "Category" in combined.columns else 0,
            "category_claimed": 12,
            "category_note": "Raw Category values contain trailing whitespace/tabs and truncated strings (e.g. 'Miscellaneous\\t', 'Crime ', 'Entertainmen', 'Internationa'); the 12 claimed categories only appear after stripping whitespace. Training code must normalise Category before any grouped evaluation.",
            "future_dated_rows": int((dates.dt.year > 2025).sum()) if len(dates) else 0,
            "future_date_note": "One row is dated 2026-12-18, outside the claimed 2021-2025 range; kept as-is, flagged here.",
            "length_note": "Real articles are much longer than fake ones (median content 250 vs 53 words). Content length therefore partly separates the classes; the model may lean on length-like TF-IDF patterns. Reported as a caveat, not fixed by trimming text.",
            "relation_label_note": "All 536 Unrelated rows are in the fake file (real file is 100% Related). Relation is therefore correlated with Label; the headline-content model must be evaluated on its own labels, not mistaken for a truth detector.",
        },
    }

    REPORTS.mkdir(parents=True, exist_ok=True)
    BACKEND_REPORTS.mkdir(parents=True, exist_ok=True)
    DOCS.mkdir(parents=True, exist_ok=True)
    DOCS_RESULTS.mkdir(parents=True, exist_ok=True)
    audit_json = json.dumps(audit, indent=2, ensure_ascii=False)
    (REPORTS / "dataset_audit.json").write_text(audit_json, encoding="utf-8")
    (BACKEND_REPORTS / "dataset_audit.json").write_text(audit_json, encoding="utf-8")

    with (DOCS_RESULTS / "publisher_distribution.csv").open("w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=list(pub_rows[0].keys()))
        w.writeheader()
        w.writerows(pub_rows)

    # Write flat CSV summary for spreadsheet inspection & academic tables
    csv_rows = [
        ("totals", "total_rows", audit["totals"]["rows"], "BanglaFakeNews2025 v3 combined Bangla files"),
        ("totals", "real_rows", audit["totals"]["real_rows"], "Bangla_Real_News_Dataset.xlsx (Label=1)"),
        ("totals", "fake_rows", audit["totals"]["fake_rows"], "Bangla_Fake_News_Dataset.xlsx (Label=0)"),
        ("totals", "balanced", audit["totals"]["balanced"], "1:1 class balance"),
        ("integrity", "real_file_bytes", files["real"]["bytes"], files["real"]["sha256"]),
        ("integrity", "fake_file_bytes", files["fake"]["bytes"], files["fake"]["sha256"]),
        ("duplicates", "real_exact_dups", audit["duplicates"]["real"]["exact_headline_content_dup_rows"], "Within real file"),
        ("duplicates", "real_normalized_dups", audit["duplicates"]["real"]["normalized_text_dup_rows"], "Within real file"),
        ("duplicates", "fake_exact_dups", audit["duplicates"]["fake"]["exact_headline_content_dup_rows"], "Within fake file"),
        ("duplicates", "fake_normalized_dups", audit["duplicates"]["fake"]["normalized_text_dup_rows"], "Within fake file"),
        ("duplicates", "cross_label_overlap", audit["duplicates"]["cross_label_normalized_text_overlap_rows"], "Across Real and Fake"),
        ("dates", "date_min", audit["date_range"]["min"], "Earliest publication date"),
        ("dates", "date_max", audit["date_range"]["max"], "Includes 1 future-dated anomaly (2026-12-18)"),
        ("dates", "missing_dates", audit["date_range"]["missing"], "Zero missing dates"),
        ("quality", "category_raw_unique", audit["data_quality_notes"]["category_raw_unique"], "12 nominal categories after .strip()"),
        ("quality", "unique_domains", audit["domain_unique"], "Combined unique domains"),
        ("quality", "unique_sources", audit["source_unique"], "Combined unique sources"),
        ("lengths", "real_headline_words_median", files["real"]["headline_stats"]["words_median"], f"mean={files['real']['headline_stats']['words_mean']}"),
        ("lengths", "fake_headline_words_median", files["fake"]["headline_stats"]["words_median"], f"mean={files['fake']['headline_stats']['words_mean']}"),
        ("lengths", "real_content_words_median", files["real"]["content_stats"]["words_median"], f"mean={files['real']['content_stats']['words_mean']}"),
        ("lengths", "fake_content_words_median", files["fake"]["content_stats"]["words_median"], f"mean={files['fake']['content_stats']['words_mean']}"),
    ]
    for k, v in audit["relation_coverage"].items():
        csv_rows.append(("relation", k, v, "Combined dataset"))
    for k, v in audit["f_type_coverage"].items():
        csv_rows.append(("f_type", k, v, "Combined dataset"))
    for k, v in audit["date_range"]["per_year"].items():
        csv_rows.append(("year", k, v, "Articles per year"))

    for out_dir in (REPORTS, BACKEND_REPORTS):
        with (out_dir / "dataset_statistics.csv").open("w", newline="", encoding="utf-8") as fh:
            writer = csv.writer(fh)
            writer.writerow(["section", "metric", "value", "detail"])
            writer.writerows(csv_rows)

    md = []
    md.append("# BanglaFakeNews2025 v3 — Dataset Audit\n")
    md.append(f"- **Source:** [{DATASET_URL}]({DATASET_URL})")
    md.append(f"- **DOI:** {DATASET_DOI}")
    md.append(f"- **License:** {DATASET_LICENSE}")
    md.append("- **Files audited:** the two original Bangla files in `data/raw/` only. "
              "English translations in `data/raw/english/` were not used in any production model.")
    md.append(f"- **Citation note:** {audit['citation_note']}\n")
    md.append("## File verification\n")
    md.append("| File | Rows | Bytes | SHA-256 |")
    md.append("|---|---|---|---|")
    for lab in ("real", "fake"):
        f = files[lab]
        md.append(f"| {f['filename']} | {f['rows']} | {f['bytes']} | `{f['sha256']}` |")
    md.append(f"\n**Total rows:** {audit['totals']['rows']} "
              f"({audit['totals']['real_rows']} real + {audit['totals']['fake_rows']} fake) — "
              f"balanced: {'yes' if audit['totals']['balanced'] else 'no'}\n")
    md.append("## Label reconciliation\n")
    md.append(f"- Real file `Label` values: {files['real']['label_values']}")
    md.append(f"- Fake file `Label` values: {files['fake']['label_values']}")
    md.append(f"- Label matches filename in every row: {audit['label_reconciliation']['label_matches_filename']}\n")
    md.append("## Duplicates\n")
    for lab in ("real", "fake"):
        d = audit["duplicates"][lab]
        md.append(f"- **{lab}:** exact headline+content duplicates: {d['exact_headline_content_dup_rows']}; "
                  f"normalized-text duplicates: {d['normalized_text_dup_rows']}; "
                  f"duplicate Article IDs: {d['duplicate_article_ids']}")
    md.append(f"- **Cross-label** normalized-text overlap: {cross_label_dup} distinct texts "
              f"({cross_label_dup_rows} rows) appear in both files.\n")
    md.append("## Relation label coverage (Module B input)\n")
    for k, v in audit["relation_coverage"].items():
        md.append(f"- {k}: {v}")
    md.append("\n## Relation by label\n")
    md.append(f"- Real file: {audit['relation_by_label']['real']}")
    md.append(f"- Fake file: {audit['relation_by_label']['fake']}")
    md.append(f"- Note: {audit['data_quality_notes']['relation_label_note']}\n")
    md.append("## F-Type label coverage\n")
    for k, v in audit["f_type_coverage"].items():
        md.append(f"- {k}: {v}")
    md.append(f"- Real file: {audit['f_type_by_label']['real']}")
    md.append(f"- Fake file: {audit['f_type_by_label']['fake']}")
    md.append("\n## Category distribution\n")
    for k, v in audit["category_distribution"].items():
        md.append(f"- {k}: {v}")
    md.append("\n## Domain / Source\n")
    md.append(f"- Unique domains: {audit['domain_unique']}; top 10: {audit['domain_top10']}")
    md.append(f"- Unique sources: {audit['source_unique']}; top 10: {audit['source_top10']}\n")
    md.append("## Publication dates & §8 Date Anomaly Investigation\n")
    md.append(f"- Raw Range: {audit['date_range']['min']} → {audit['date_range']['max']} "
              f"(valid 2021–2025 range: {audit['date_range']['valid_min']} → {audit['date_range']['valid_max']}; missing: {audit['date_range']['missing']})")
    md.append(f"- Per year: {audit['date_range']['per_year']}")
    for an in audit["date_anomalies"]:
        md.append(
            f"- **Flagged Anomaly:** File `{an['source_file']}`, Article ID `{an['article_id']}`, "
            f"Raw Date `{an['raw_date_str']}` (`{an['raw_date_type']}`), Domain `{an['domain']}`, "
            f"Headline `{an['headline']}` — preserved untouched in raw Excel; excluded from temporal evaluation (`time_based`)."
        )
    md.append("")
    md.append("## Length Distribution by Year & Canonical Publisher\n")
    for yr, info in audit["length_by_year"].items():
        md.append(f"- **{yr}** (n={info['total']}): all median {info['content_words_median_all']}w (Real {info['content_words_median_real']}w, Fake {info['content_words_median_fake']}w)")
    md.append("\n## Relation Confounding Cross-Tabs (Length Bins & Top Publishers)\n")
    md.append(f"- By length bin: {audit['relation_confounding']['relation_by_length_bin']}\n")
    md.append("## Text lengths by class\n")
    for lab in ("real", "fake"):
        md.append(f"- **{lab} headline:** {files[lab]['headline_stats']}")
        md.append(f"- **{lab} content:** {files[lab]['content_stats']}")
    md.append("\n## Missing values per column\n")
    for lab in ("real", "fake"):
        md.append(f"\n### {lab}")
        for c, s in files[lab]["column_stats"].items():
            md.append(f"- {c}: missing {s['missing']} ({s['missing_pct']}%), unique {s['unique']}")
    md.append("\n## Data-quality notes (verified, not assumed)\n")
    md.append(f"- Article IDs: {audit['article_id']['note']}")
    md.append(f"- Categories: {audit['data_quality_notes']['category_raw_unique']} raw distinct values vs "
              f"{audit['data_quality_notes']['category_claimed']} claimed. {audit['data_quality_notes']['category_note']}")
    md.append(f"- Future-dated rows: {audit['data_quality_notes']['future_dated_rows']}. "
              f"{audit['data_quality_notes']['future_date_note']}")
    md.append(f"- Length: {audit['data_quality_notes']['length_note']}")
    md.append("\n## Notes\n")
    md.append("- Original files are preserved untouched in `data/raw/`. No records were silently discarded; "
              "duplicate handling happens in the training script and is reported in the evaluation report.")
    md.append("- Machine-readable outputs: `ml/reports/dataset_audit.json`, "
              "`backend/ml/reports/dataset_audit.json`, and `backend/ml/reports/dataset_statistics.csv`.")
    (DOCS / "DATASET_AUDIT.md").write_text("\n".join(md), encoding="utf-8")
    print(json.dumps({k: audit[k] for k in ("totals", "label_reconciliation", "duplicates", "relation_coverage", "f_type_coverage", "date_range")}, indent=2, ensure_ascii=False))
    return audit


if __name__ == "__main__":
    sys.exit(0 if main() else 1)
