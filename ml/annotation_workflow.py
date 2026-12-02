"""Supplementary Publisher & Paired Relation Human Annotation Workflow.

Implements §3D & §5C cleanly without fabricating records or merging
unverified data into production training:
  - Schema definitions & empty ready-to-use templates in ``data/annotations/``
  - Validation of provenance (URL, publisher, license/rights, date, evidence)
  - Dual-annotator agreement via Cohen's Kappa (κ)
  - Documented disagreement adjudication enforcement

Run:
  python -m ml.annotation_workflow --init
  python -m ml.annotation_workflow --validate-publisher data/annotations/supplementary_publisher_template.csv
  python -m ml.annotation_workflow --validate-relation data/annotations/relation_annotation_template.csv
"""
from __future__ import annotations

import argparse
import csv
import json
from collections import Counter
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
ANNOTATIONS_DIR = PROJECT_ROOT / "data" / "annotations"

ALLOWED_NEWS_LABELS = {"Real", "Fake", "Uncertain"}
ALLOWED_RELATION_LABELS = {"Related", "Unrelated", "Uncertain / insufficient context"}

PUBLISHER_FIELDS = [
    "record_id",
    "headline",
    "content",
    "published_date",
    "publisher_domain",
    "publisher_name",
    "source_url",
    "license_or_rights",
    "evidence_url_or_basis",
    "annotator_1_id",
    "annotator_1_label",
    "annotator_2_id",
    "annotator_2_label",
    "adjudicated_label",
    "adjudicator_id",
    "adjudication_notes",
    "verified_timestamp",
]

RELATION_FIELDS = [
    "pair_id",
    "headline",
    "content",
    "published_date",
    "publisher_domain",
    "source_url",
    "license_or_rights",
    "annotator_1_id",
    "annotator_1_relation",
    "annotator_2_id",
    "annotator_2_relation",
    "adjudicated_relation",
    "adjudicator_id",
    "adjudication_notes",
    "verified_timestamp",
]


def cohens_kappa(labels_a: list[str], labels_b: list[str]) -> float | None:
    """Compute exact inter-annotator Cohen's kappa across paired labels."""
    if len(labels_a) != len(labels_b) or len(labels_a) == 0:
        return None
    n = len(labels_a)
    observed = sum(1 for a, b in zip(labels_a, labels_b) if a == b) / n
    ca = Counter(labels_a)
    cb = Counter(labels_b)
    cats = set(ca) | set(cb)
    expected = sum((ca[k] / n) * (cb[k] / n) for k in cats)
    if expected >= 1.0:
        return 1.0 if observed >= 1.0 else 0.0
    return round(float((observed - expected) / (1.0 - expected)), 4)


def validate_annotation_csv(csv_path: Path, kind: str) -> dict:
    """Validate supplementary annotations for provenance, independence, and adjudication."""
    expected_fields = PUBLISHER_FIELDS if kind == "publisher" else RELATION_FIELDS
    allowed_values = ALLOWED_NEWS_LABELS if kind == "publisher" else ALLOWED_RELATION_LABELS
    a1_col = "annotator_1_label" if kind == "publisher" else "annotator_1_relation"
    a2_col = "annotator_2_label" if kind == "publisher" else "annotator_2_relation"
    adj_col = "adjudicated_label" if kind == "publisher" else "adjudicated_relation"
    required_meta = (
        "headline",
        "content",
        "published_date",
        "publisher_domain",
        "source_url",
        "license_or_rights",
    )

    if not csv_path.exists():
        return {"exists": False, "valid": False, "rows": 0, "errors": [f"File not found: {csv_path}"]}

    with csv_path.open("r", encoding="utf-8", newline="") as fh:
        reader = csv.DictReader(fh)
        header = reader.fieldnames or []
        if header != expected_fields:
            return {
                "exists": True,
                "valid": False,
                "rows": 0,
                "errors": [f"Header mismatch: expected {expected_fields}, got {header}"],
            }
        rows = list(reader)

    if not rows:
        return {
            "exists": True,
            "valid": True,
            "rows": 0,
            "status": "awaiting_human_annotation",
            "cohens_kappa": None,
            "disagreements": 0,
            "adjudicated": 0,
            "errors": [],
            "note": "Template verified cleanly with 0 rows (no fabricated annotations added).",
        }

    errors = []
    l1, l2 = [], []
    disagreements = 0
    adjudicated = 0
    publishers = set()
    for idx, row in enumerate(rows, 1):
        for col in required_meta:
            if not (row.get(col) or "").strip():
                errors.append(f"Row {idx}: missing provenance/text column '{col}'")
        if kind == "publisher" and not (row.get("evidence_url_or_basis") or "").strip():
            errors.append(f"Row {idx}: missing 'evidence_url_or_basis' (do not label Fake solely by publisher/satire domain)")
        v1 = (row.get(a1_col) or "").strip()
        v2 = (row.get(a2_col) or "").strip()
        va = (row.get(adj_col) or "").strip()
        if v1 not in allowed_values:
            errors.append(f"Row {idx}: invalid {a1_col}={v1!r}")
        if v2 not in allowed_values:
            errors.append(f"Row {idx}: invalid {a2_col}={v2!r}")
        if v1 and v2 and v1 != v2:
            disagreements += 1
            if va not in allowed_values or not (row.get("adjudication_notes") or "").strip():
                errors.append(f"Row {idx}: annotator disagreement requires valid '{adj_col}' and 'adjudication_notes'")
            else:
                adjudicated += 1
        elif va and va not in allowed_values:
            errors.append(f"Row {idx}: invalid '{adj_col}'={va!r}")
        l1.append(v1)
        l2.append(v2)
        if row.get("publisher_domain"):
            publishers.add(row["publisher_domain"].strip())

    return {
        "exists": True,
        "valid": len(errors) == 0,
        "rows": len(rows),
        "unique_publishers": len(publishers),
        "cohens_kappa": cohens_kappa(l1, l2),
        "disagreements": disagreements,
        "adjudicated": adjudicated,
        "errors": errors,
    }


def init_templates(out_dir: Path = ANNOTATIONS_DIR) -> dict:
    """Create empty ready-to-fill human annotation templates and schema spec."""
    out_dir.mkdir(parents=True, exist_ok=True)
    pub_csv = out_dir / "supplementary_publisher_template.csv"
    rel_csv = out_dir / "relation_annotation_template.csv"
    schema_json = out_dir / "annotation_workflow_spec.json"

    for path, fields in ((pub_csv, PUBLISHER_FIELDS), (rel_csv, RELATION_FIELDS)):
        if not path.exists():
            with path.open("w", encoding="utf-8", newline="") as fh:
                csv.writer(fh).writerow(fields)

    spec = {
        "status": "workflow_ready_zero_synthetic_records",
        "strict_rules": [
            "Never merge supplementary records automatically into BanglaFakeNews2025 v3 or production joblib models.",
            "Do not scrape or auto-label Fake solely because an article originates from a satire or fact-checking domain.",
            "Every record requires verifiable source_url, published_date, publisher_domain, license_or_rights, and dual independent annotations.",
            "All disagreements between annotator_1 and annotator_2 require explicit adjudicated decision + adjudication_notes.",
        ],
        "publisher_allowed_labels": sorted(ALLOWED_NEWS_LABELS),
        "relation_allowed_labels": sorted(ALLOWED_RELATION_LABELS),
        "minimum_target_kappa": 0.75,
    }
    schema_json.write_text(json.dumps(spec, indent=2, ensure_ascii=False), encoding="utf-8")
    return {
        "publisher_template": str(pub_csv),
        "relation_template": str(rel_csv),
        "spec": str(schema_json),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="BanglaNewsGuard Human Annotation Workflow")
    parser.add_argument("--init", action="store_true", help="Create empty templates in data/annotations/")
    parser.add_argument("--validate-publisher", type=Path, help="Validate publisher CSV")
    parser.add_argument("--validate-relation", type=Path, help="Validate relation CSV")
    args = parser.parse_args()

    if args.init:
        info = init_templates()
        print(json.dumps(info, indent=2))
    if args.validate_publisher:
        print(json.dumps(validate_annotation_csv(args.validate_publisher, "publisher"), indent=2))
    if args.validate_relation:
        print(json.dumps(validate_annotation_csv(args.validate_relation, "relation"), indent=2))
    if not (args.init or args.validate_publisher or args.validate_relation):
        init_templates()
        p_res = validate_annotation_csv(ANNOTATIONS_DIR / "supplementary_publisher_template.csv", "publisher")
        r_res = validate_annotation_csv(ANNOTATIONS_DIR / "relation_annotation_template.csv", "relation")
        print(json.dumps({"publisher_template": p_res, "relation_template": r_res}, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
