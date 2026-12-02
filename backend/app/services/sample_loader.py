"""Dataset-backed automatic sample loader for BanglaNewsGuard.

Loads original Fake and Real Bangla news datasets from ``data/raw/`` (supporting
both ``.csv`` and ``.xlsx`` natively with Python stdlib — zero extra runtime
dependencies required) while keeping Fake and Real pools strictly separated and
original files untouched.

Never exposes full OS directory paths in any API payload.
"""
from __future__ import annotations

import csv
import datetime as dt
import logging
import random
import re
import threading
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from typing import Any, Literal

logger = logging.getLogger("banglanewsguard.sample_loader")

PROJECT_ROOT = Path(__file__).resolve().parents[3]
RAW_DATA_DIR = PROJECT_ROOT / "data" / "raw"
CSV_DATA_DIR = PROJECT_ROOT / "data" / "csv"

_COL_REF_RE = re.compile(r"([A-Za-z]+)")
_EXCEL_EPOCH = dt.datetime(1899, 12, 30)

# Built-in Excel numFmtIds that represent dates/times.
_BUILTIN_DATE_FMT_IDS = {14, 15, 16, 17, 18, 19, 20, 21, 22, 45, 46, 47}


class EmptyDatasetError(RuntimeError):
    """Raised when both Fake and Real dataset pools are empty or unavailable."""


def _clean_scalar(val: Any) -> Any:
    if val is None:
        return ""
    if isinstance(val, str):
        return val.strip("\ufeff")
    return val


def _clean_text_field(val: Any) -> str:
    if val is None:
        return ""
    return str(val).strip("\ufeff")


def _col_letters_to_index(ref: str) -> int:
    match = _COL_REF_RE.match(ref or "")
    if not match:
        return 0
    idx = 0
    for ch in match.group(1).upper():
        idx = idx * 26 + (ord(ch) - ord("A") + 1)
    return max(0, idx - 1)


def _excel_serial_to_str(raw_val: str) -> str:
    try:
        serial = float(raw_val)
    except (TypeError, ValueError):
        return str(raw_val)
    days = int(serial)
    frac = serial - days
    secs = round(frac * 86400)
    stamp = _EXCEL_EPOCH + dt.timedelta(days=days, seconds=secs)
    return stamp.strftime("%Y-%m-%d %H:%M:%S")


def _parse_xlsx_date_styles(zf: zipfile.ZipFile) -> set[int]:
    """Identify cellXf indices in xl/styles.xml corresponding to Excel date formats."""
    date_styles: set[int] = set()
    if "xl/styles.xml" not in zf.namelist():
        return date_styles
    try:
        root = ET.fromstring(zf.read("xl/styles.xml"))
    except Exception:
        return date_styles
    ns = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    custom_date_ids: set[int] = set()
    for nf in root.findall(".//s:numFmts/s:numFmt", ns):
        try:
            nf_id = int(nf.attrib.get("numFmtId", "-1"))
        except ValueError:
            continue
        code = (nf.attrib.get("formatCode") or "").lower()
        if any(tok in code for tok in ("yy", "mm", "dd", "hh")) and "0.00" not in code:
            custom_date_ids.add(nf_id)

    for idx, xf in enumerate(root.findall(".//s:cellXfs/s:xf", ns)):
        try:
            nf_id = int(xf.attrib.get("numFmtId", "-1"))
        except ValueError:
            continue
        if nf_id in _BUILTIN_DATE_FMT_IDS or nf_id in custom_date_ids:
            date_styles.add(idx)
    return date_styles


def _read_shared_strings(zf: zipfile.ZipFile) -> list[str]:
    if "xl/sharedStrings.xml" not in zf.namelist():
        return []
    strings: list[str] = []
    with zf.open("xl/sharedStrings.xml") as handle:
        for event, elem in ET.iterparse(handle, events=("end",)):
            if elem.tag.endswith("}si") or elem.tag == "si":
                parts: list[str] = []
                for node in elem.iter():
                    if node.tag.endswith("}t") or node.tag == "t":
                        if node.text:
                            parts.append(node.text)
                strings.append("".join(parts))
                elem.clear()
    return strings


def _parse_numeric(raw: str, is_date_col: bool, is_date_style: bool) -> Any:
    if is_date_style or is_date_col:
        return _excel_serial_to_str(raw)
    try:
        if "." not in raw and "e" not in raw.lower():
            return int(raw)
        num = float(raw)
        return int(num) if num.is_integer() else num
    except ValueError:
        return raw


def _read_xlsx_rows(path: Path) -> tuple[list[str], list[dict[str, Any]]]:
    """Read rows from the first sheet of an .xlsx file using pure Python stdlib."""
    with zipfile.ZipFile(path, "r") as zf:
        shared = _read_shared_strings(zf)
        date_styles = _parse_xlsx_date_styles(zf)
        sheet_names = sorted(
            n for n in zf.namelist()
            if n.startswith("xl/worksheets/sheet") and n.endswith(".xml")
        )
        if not sheet_names:
            return [], []
        sheet_name = "xl/worksheets/sheet1.xml" if "xl/worksheets/sheet1.xml" in sheet_names else sheet_names[0]

        headers: list[str] = []
        rows: list[dict[str, Any]] = []
        with zf.open(sheet_name) as handle:
            for _, elem in ET.iterparse(handle, events=("end",)):
                if not (elem.tag.endswith("}row") or elem.tag == "row"):
                    continue
                row_vals: dict[int, Any] = {}
                max_col = -1
                for cell in elem:
                    if not (cell.tag.endswith("}c") or cell.tag == "c"):
                        continue
                    c_idx = _col_letters_to_index(cell.attrib.get("r", ""))
                    max_col = max(max_col, c_idx)
                    c_type = cell.attrib.get("t", "")
                    s_attr = cell.attrib.get("s", "")
                    is_date_style = s_attr.isdigit() and int(s_attr) in date_styles

                    val: Any = ""
                    if c_type == "inlineStr":
                        parts = [n.text for n in cell.iter() if (n.tag.endswith("}t") or n.tag == "t") and n.text]
                        val = "".join(parts)
                    else:
                        v_node = next((ch for ch in cell if ch.tag.endswith("}v") or ch.tag == "v"), None)
                        raw = v_node.text if v_node is not None and v_node.text is not None else ""
                        if c_type == "s" and raw.isdigit():
                            idx_s = int(raw)
                            val = shared[idx_s] if 0 <= idx_s < len(shared) else ""
                        elif c_type in ("str", "b", "e"):
                            val = raw
                        elif raw != "":
                            col_hdr = headers[c_idx].strip().lower() if c_idx < len(headers) else ""
                            val = _parse_numeric(raw, col_hdr == "date", is_date_style)
                    row_vals[c_idx] = val

                if not headers:
                    headers = [str(row_vals.get(i, f"col_{i}")).strip() for i in range(max_col + 1)]
                else:
                    if row_vals:
                        record = {
                            headers[i]: _clean_scalar(row_vals.get(i, ""))
                            for i in range(len(headers))
                            if headers[i]
                        }
                        if any(str(v).strip() != "" for v in record.values()):
                            rows.append(record)
                elem.clear()
        return [h for h in headers if h], rows


def _read_csv_rows(path: Path) -> tuple[list[str], list[dict[str, Any]]]:
    for encoding in ("utf-8-sig", "utf-8", "cp1252"):
        try:
            with path.open("r", encoding=encoding, newline="") as handle:
                reader = csv.DictReader(handle)
                if not reader.fieldnames:
                    return [], []
                headers = [str(h).strip() for h in reader.fieldnames if h and str(h).strip()]
                rows: list[dict[str, Any]] = []
                for raw in reader:
                    rec = {h: _clean_scalar(raw.get(h, "")) for h in headers}
                    if any(str(v).strip() != "" for v in rec.values()):
                        rows.append(rec)
                return headers, rows
        except UnicodeDecodeError:
            continue
    raise ValueError(f"Unable to decode CSV dataset file: {path.name}")


def _read_dataset_file(path: Path) -> tuple[list[str], list[dict[str, Any]]]:
    suffix = path.suffix.lower()
    if suffix == ".csv":
        return _read_csv_rows(path)
    if suffix == ".xlsx":
        return _read_xlsx_rows(path)
    raise ValueError(f"Unsupported dataset format: {path.suffix}")


def _token_match(path: Path, target_token: str) -> bool:
    stem = path.stem.lower()
    tokens = [t for t in re.split(r"[^a-z0-9]+", stem) if t]
    return target_token in tokens


def _discover_file(target: Literal["fake", "real"], explicit: Path | None, root: Path) -> Path | None:
    if explicit is not None:
        return explicit if explicit.exists() else None

    search_dirs = [root / "data" / "raw", root / "data" / "csv"]
    exact_csv = f"Bangla_{'Fake' if target == 'fake' else 'Real'}_News_Dataset.csv"
    exact_xlsx = f"Bangla_{'Fake' if target == 'fake' else 'Real'}_News_Dataset.xlsx"

    # Priority 1: exact CSV, then any matching CSV in non-english dirs
    for d in search_dirs:
        if not d.exists():
            continue
        if (d / exact_csv).exists():
            return d / exact_csv
        for cand in sorted(d.glob("*.csv")):
            if _token_match(cand, target) and "translated" not in cand.name.lower():
                return cand

    # Priority 2: exact XLSX, then any matching XLSX in non-english dirs
    for d in search_dirs:
        if not d.exists():
            continue
        if (d / exact_xlsx).exists():
            return d / exact_xlsx
        for cand in sorted(d.glob("*.xlsx")):
            if _token_match(cand, target) and "translated" not in cand.name.lower():
                return cand
    return None


def _normalize_sample_record(
    raw: dict[str, Any],
    *,
    idx: int,
    dataset_type: Literal["fake", "real"],
    source_file: str,
) -> dict[str, Any]:
    col_lookup = {str(k).strip().lower(): k for k in raw}

    def _get(*names: str, default: Any = "") -> Any:
        for nm in names:
            actual = col_lookup.get(nm.lower())
            if actual is not None:
                val = raw.get(actual)
                if val is not None and str(val) != "":
                    return val
        return default

    preserved = {str(k): _clean_scalar(v) for k, v in raw.items()}
    is_fake = dataset_type == "fake"
    return {
        "record_index": idx,
        "dataset_type": dataset_type,
        "dataset_source": "Fake News Dataset" if is_fake else "Real News Dataset",
        "ground_truth_label": "Fake" if is_fake else "Real",
        "ground_truth_value": 0 if is_fake else 1,
        "source_file": source_file,
        "article_id": _get("Article ID", "article_id", "id", default=idx + 1),
        "domain": _clean_text_field(_get("Domain", "domain", default="")),
        "date": _clean_text_field(_get("Date", "date", default="")),
        "category": _clean_text_field(_get("Category", "category", default="")),
        "headline": _clean_text_field(_get("Headline", "headline", "title", default="")),
        "content": _clean_text_field(_get("Content", "content", "article", "body", "text", default="")),
        "label": _get("Label", "label", default=(0 if is_fake else 1)),
        "source": _clean_text_field(_get("Source", "source", default="")),
        "relation": _clean_text_field(_get("Relation", "relation", default="")),
        "f_type": _clean_text_field(_get("F-Type", "f_type", "f-type", default="")),
        "fields": preserved,
    }


class DatasetSampleLoader:
    """Thread-safe random alternating sampler backed by Fake & Real datasets."""

    def __init__(
        self,
        fake_path: Path | None = None,
        real_path: Path | None = None,
        *,
        project_root: Path = PROJECT_ROOT,
        seed: int | None = None,
    ):
        self.explicit_fake_path = Path(fake_path) if fake_path else None
        self.explicit_real_path = Path(real_path) if real_path else None
        self.project_root = Path(project_root)
        self._rng = random.Random(seed) if seed is not None else random.SystemRandom()
        self._lock = threading.Lock()

        self.fake_records: list[dict[str, Any]] = []
        self.real_records: list[dict[str, Any]] = []
        self.fake_source_name: str = ""
        self.real_source_name: str = ""
        self.columns: list[str] = []
        self.loaded: bool = False

        # Fallback server-level tracking for stateless HTTP GET /api/samples/random calls
        self._server_last_type: Literal["fake", "real"] | None = None
        self._server_seen_fake: set[int] = set()
        self._server_seen_real: set[int] = set()

    def load(self) -> bool:
        """Load both datasets into separate in-memory lists without modifying files."""
        fake_file = _discover_file("fake", self.explicit_fake_path, self.project_root)
        real_file = _discover_file("real", self.explicit_real_path, self.project_root)

        fake_recs: list[dict[str, Any]] = []
        real_recs: list[dict[str, Any]] = []
        cols: list[str] = []

        if fake_file is not None and fake_file.exists():
            try:
                f_hdrs, f_rows = _read_dataset_file(fake_file)
                if f_hdrs and not cols:
                    cols = f_hdrs
                for idx, row in enumerate(f_rows):
                    fake_recs.append(
                        _normalize_sample_record(
                            row, idx=idx, dataset_type="fake", source_file=fake_file.name
                        )
                    )
                self.fake_source_name = fake_file.name
            except Exception as exc:
                logger.warning("Failed reading fake dataset %s: %s", fake_file.name, type(exc).__name__)

        if real_file is not None and real_file.exists():
            try:
                r_hdrs, r_rows = _read_dataset_file(real_file)
                for h in r_hdrs:
                    if h not in cols:
                        cols.append(h)
                for idx, row in enumerate(r_rows):
                    real_recs.append(
                        _normalize_sample_record(
                            row, idx=idx, dataset_type="real", source_file=real_file.name
                        )
                    )
                self.real_source_name = real_file.name
            except Exception as exc:
                logger.warning("Failed reading real dataset %s: %s", real_file.name, type(exc).__name__)

        with self._lock:
            self.fake_records = fake_recs
            self.real_records = real_recs
            self.columns = cols
            self.loaded = bool(fake_recs or real_recs)
            self._server_last_type = None
            self._server_seen_fake.clear()
            self._server_seen_real.clear()

        logger.info(
            "DatasetSampleLoader ready: fake=%d (%s), real=%d (%s)",
            len(fake_recs),
            self.fake_source_name or "missing",
            len(real_recs),
            self.real_source_name or "missing",
        )
        return self.loaded

    def status(self) -> dict[str, Any]:
        with self._lock:
            fake_n = len(self.fake_records)
            real_n = len(self.real_records)
            return {
                "fake_count": fake_n,
                "real_count": real_n,
                "total_count": fake_n + real_n,
                "fake_available": fake_n > 0,
                "real_available": real_n > 0,
                "fake_source": self.fake_source_name or None,
                "real_source": self.real_source_name or None,
                "columns": list(self.columns),
                "default_first_dataset": "fake",
                "message": (
                    f"Loaded {fake_n} Fake and {real_n} Real articles."
                    if (fake_n or real_n)
                    else "No dataset samples available."
                ),
            }

    def reset_server_cycle(self) -> None:
        with self._lock:
            self._server_last_type = None
            self._server_seen_fake.clear()
            self._server_seen_real.clear()

    def select_sample(
        self,
        *,
        dataset_type: Literal["fake", "real"] | None = None,
        last_type: Literal["fake", "real"] | None = None,
        seen_fake_indices: list[int] | set[int] | None = None,
        seen_real_indices: list[int] | set[int] | None = None,
        use_server_state: bool = False,
    ) -> dict[str, Any]:
        """Select one non-repeating random record while preserving Fake/Real alternation."""
        with self._lock:
            if not self.fake_records and not self.real_records:
                raise EmptyDatasetError("Both Fake and Real sample datasets are empty or unavailable.")

            if dataset_type in ("fake", "real"):
                target: Literal["fake", "real"] = dataset_type
            else:
                effective_last = self._server_last_type if (use_server_state and last_type is None) else last_type
                target = "real" if effective_last == "fake" else "fake"

            fallback_used = False
            pool = self.fake_records if target == "fake" else self.real_records
            if not pool:
                other: Literal["fake", "real"] = "real" if target == "fake" else "fake"
                other_pool = self.fake_records if other == "fake" else self.real_records
                if not other_pool:
                    raise EmptyDatasetError("Both Fake and Real sample datasets are empty.")
                target = other
                pool = other_pool
                fallback_used = True

            if use_server_state and seen_fake_indices is None and seen_real_indices is None:
                seen_set = self._server_seen_fake if target == "fake" else self._server_seen_real
            else:
                raw_seen = seen_fake_indices if target == "fake" else seen_real_indices
                seen_set = set(int(i) for i in (raw_seen or []) if 0 <= int(i) < len(pool))

            available = [i for i in range(len(pool)) if i not in seen_set]
            cycle_reset = False
            if not available:
                cycle_reset = True
                seen_set.clear()
                available = list(range(len(pool)))

            chosen_idx = self._rng.choice(available)
            record = dict(pool[chosen_idx])
            remaining_after = max(0, len(available) - 1)

            if use_server_state and seen_fake_indices is None and seen_real_indices is None:
                seen_set.add(chosen_idx)
                self._server_last_type = target

            other_available = (len(self.real_records) > 0) if target == "fake" else (len(self.fake_records) > 0)
            next_type: Literal["fake", "real"] = (
                ("real" if target == "fake" else "fake") if other_available else target
            )
            record.update(
                {
                    "fake_pool_total": len(self.fake_records),
                    "real_pool_total": len(self.real_records),
                    "remaining_in_pool": remaining_after,
                    "cycle_reset": cycle_reset,
                    "fallback_used": fallback_used,
                    "next_dataset_type": next_type,
                    "next_dataset_source": "Real News Dataset" if next_type == "real" else "Fake News Dataset",
                    "next_ground_truth_label": "Real" if next_type == "real" else "Fake",
                }
            )
            return record
