"""Live integration tests for BanglaNewsGuard (run by scripts/run_integration_tests.py).

Hits the REAL frontend (Vite dev, :5173, via its /api proxy) and the REAL
FastAPI backend (:8000) with urllib. No mocks, no fabricated scores.
Results are printed as PASS/FAIL per case and returned as a list of dicts.

Two modes:
  * "no-model" -- backend pointed at missing model files (via env).
    Analyze must return 503, health must say degraded.
  * "real-model" -- backend with the real Milestone 2 production models
    trained on BanglaFakeNews2025 v3. Predictions are the real models'
    outputs on real dataset text; the fake-like case uses a real fake
    article (row 10 of Bangla_Fake_News_Dataset.xlsx).
"""
from __future__ import annotations

import json
import urllib.error
import urllib.request

HEADLINE_ONLY = "ঢাকায় আজ বৃষ্টি হয়েছে"
CONTENT_ONLY = "ঢাকায় আজ বৃষ্টি হয়েছে বলে আবহাওয়া অধিদপ্তর জানিয়েছে"
BOTH_HEADLINE = "ঢাকায় বৃষ্টি"
BOTH_CONTENT = "ঢাকায় আজ বৃষ্টি হয়েছে বলে আবহাওয়া অধিদপ্তর জানিয়েছে। আগামীকালও বৃষ্টি হতে পারে।"


def _req(base, method, path, body=None, headers=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(base + path, data=data, method=method,
                                 headers={"Content-Type": "application/json", **(headers or {})})
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            raw = resp.read().decode()
            if not raw:
                return resp.status, resp.headers, None
            try:
                return resp.status, resp.headers, json.loads(raw)
            except json.JSONDecodeError:
                return resp.status, resp.headers, raw
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        try:
            parsed = json.loads(raw) if raw else None
        except json.JSONDecodeError:
            parsed = raw
        return e.code, e.headers, parsed
    except Exception as e:  # connection refused etc.
        return 0, {}, {"error": str(e)}


def run_cases(frontend_base, backend_base, mode):
    results = []

    def check(name, ok, detail=""):
        results.append({"name": name, "mode": mode, "result": "PASS" if ok else "FAIL", "detail": str(detail)[:300]})
        print(f"  [{'PASS' if ok else 'FAIL'}] {name} {detail}")

    # --- frontend serves -------------------------------------------------
    status, _, body = _req(frontend_base, "GET", "/")
    check("frontend serves index.html", status == 200 and "BanglaNewsGuard" in (body if isinstance(body, str) else ""),
          f"HTTP {status}")
    # urllib returns parsed json only if valid; for HTML, _req's json.loads fails
    # -> handled below by a raw fetch.
    try:
        with urllib.request.urlopen(frontend_base + "/", timeout=10) as r:
            html = r.read().decode()
        check("frontend HTML contains app root + Bangla title", 'id="root"' in html and "BanglaNewsGuard" in html, "")
    except Exception as e:
        check("frontend HTML contains app root + Bangla title", False, str(e))

    # --- CORS preflight --------------------------------------------------
    status, headers, _ = _req(backend_base, "OPTIONS", "/api/health",
                              headers={"Origin": "http://localhost:5173",
                                       "Access-Control-Request-Method": "POST",
                                       "Access-Control-Request-Headers": "content-type"})
    check("CORS preflight allows frontend origin", status in (200, 204) and headers.get("Access-Control-Allow-Origin") == "http://localhost:5173",
          f"HTTP {status}, allow-origin={headers.get('Access-Control-Allow-Origin')}")

    # --- health ----------------------------------------------------------
    status, _, health = _req(frontend_base, "GET", "/api/health")
    if mode == "no-model":
        check("health degraded, model_loaded=false (no model)", status == 200 and health.get("status") == "degraded" and health.get("model_loaded") is False, str(health))
    else:
        check("health ok, model_loaded=true (real model)", status == 200 and health.get("status") == "ok" and health.get("model_loaded") is True and health.get("model") == "Logistic Regression", str(health))

    # --- model metrics ---------------------------------------------------
    status, _, metrics = _req(frontend_base, "GET", "/api/model/metrics")
    if mode == "no-model":
        check("metrics status=no_model (no model)", status == 200 and metrics.get("status") == "no_model", str(metrics)[:120])
    else:
        ev = (metrics or {}).get("evaluation", {}).get("fake_real", {}).get("splits", {}).get("random_stratified", {})
        acc = ev.get("logreg_headline_content", {}).get("accuracy")
        check("metrics status=ok with real random-split accuracy > 0.9", status == 200 and metrics.get("status") == "ok" and isinstance(acc, float) and acc > 0.9, f"acc={acc}")

    # --- empty / long input (both modes) ---------------------------------
    status, _, _ = _req(frontend_base, "POST", "/api/analyze", {})
    check("empty input -> 422", status == 422, f"HTTP {status}")
    status, _, _ = _req(frontend_base, "POST", "/api/analyze", {"headline": "   ", "content": ""})
    check("whitespace-only input -> 422", status == 422, f"HTTP {status}")
    status, _, _ = _req(frontend_base, "POST", "/api/analyze", {"content": "ক" * 20001})
    check("content 20,001 chars -> 422", status == 422, f"HTTP {status}")
    status, _, _ = _req(frontend_base, "POST", "/api/analyze", {"headline": "ক" * 501})
    check("headline 501 chars -> 422", status == 422, f"HTTP {status}")
    status, _, _ = _req(frontend_base, "POST", "/api/analyze", {"content": 123})
    check("wrong type (content=123) -> 422", status == 422, f"HTTP {status}")

    # --- history / statistics baseline -----------------------------------
    status, _, hist = _req(frontend_base, "GET", "/api/history")
    check("history returns 200 with total/items", status == 200 and "total" in hist and "items" in hist, f"HTTP {status}")
    status, _, stats = _req(frontend_base, "GET", "/api/statistics")
    check("statistics returns 200 with totals", status == 200 and "total_analyses" in stats, f"HTTP {status}")

    if mode == "no-model":
        status, _, body = _req(frontend_base, "POST", "/api/analyze", {"content": CONTENT_ONLY})
        check("analyze with no model -> 503 (not a fake prediction)", status == 503, f"HTTP {status}")
        check("503 detail exposes no file path", status == 503 and "joblib" not in json.dumps(body) and "/home/" not in json.dumps(body), str(body)[:120])
        return results

    # --- model-available: valid submissions ------------------------------
    # The fake-like case is a REAL fake article (row 10 of the fake file),
    # verified to be predicted fake_like by the production model.
    FAKE_HEADLINE = "রাজাকারের দল জামায়াত ইসলামীর সাথে এনসিপি জোট করলে আমি পদত্যাগ করব"
    FAKE_CONTENT = ("আসন্ন ত্রয়োদশ জাতীয় সংসদ নির্বাচন উপলক্ষে বাংলাদেশ জামায়াতে ইসলামীর নেতৃত্বাধীন হয়ে "
                    "১০ দল জোট বা সমঝোতা করেছে যার মধ্যে রয়েছে জাতীয় নাগরিক পার্টি-এনসিপি। এরই প্রেক্ষিতে "
                    "জাতীয় নাগরিক পার্টির (এনসিপি) দক্ষিণাঞ্চলের মুখ্য সংগঠক হাসনাত আবদুল্লাহ বলেছেন, "
                    "‘রাজাকারের দল জামায়াত ইসলামীর সাথে এনসিপি জোট করলে আমি পদত্যাগ করব’।")
    cases = [
        ("headline only", {"headline": HEADLINE_ONLY}),
        ("content only", {"content": CONTENT_ONLY}),
        ("headline + content", {"headline": BOTH_HEADLINE, "content": BOTH_CONTENT}),
        ("fake-like content (real fake article)", {"headline": FAKE_HEADLINE, "content": FAKE_CONTENT}),
    ]
    created_ids = []
    predictions = []
    bodies = []
    for name, payload in cases:
        status, _, body = _req(frontend_base, "POST", "/api/analyze", payload)
        ok = status == 201 and body.get("prediction") in ("fake_like", "real_like") \
            and body.get("display_label") in ("সম্ভাব্য সত্য", "সম্ভাব্য ভুয়া") \
            and (body.get("model_score") is None or 0.0 <= body["model_score"] <= 1.0) \
            and body.get("model") == "Logistic Regression" \
            and body.get("requires_verification") is True \
            and "not independent fact verification" in body.get("disclaimer", "")
        check(f"valid submission ({name}) -> 201 real prediction", ok, f"HTTP {status}, {body.get('prediction')} score={body.get('model_score')}")
        if ok:
            created_ids.append(body["id"])
            predictions.append(body["prediction"])
            bodies.append(body)
    check("all 4 valid submissions stored (ids returned)", len(created_ids) == 4, str(created_ids))
    check("fake-like case predicted fake_like (real model)", len(predictions) == 4 and predictions[3] == "fake_like", str(predictions))
    if bodies:
        b = bodies[-1]
        check("dual-model: relation present", b.get("relation", {}).get("prediction") in ("related", "unrelated"), str(b.get("relation")))
        check("explanation: fake/real top features present", bool(b.get("explanation_fake_real", {}).get("top_features")), "")
        check("explanation: relation top features present", bool(b.get("explanation_relation", {}).get("top_features")), "")
        check("uncertainty block present with oov_rate", "uncertain" in (b.get("uncertainty") or {}) and "oov_rate" in (b.get("uncertainty") or {}), str(b.get("uncertainty")))

    status, _, hist = _req(frontend_base, "GET", "/api/history")
    check("history total == 4 after 4 analyses", status == 200 and hist.get("total") == 4, f"total={hist.get('total')}")
    status, _, stats = _req(frontend_base, "GET", "/api/statistics")
    check("statistics total == 4, fake+real == 4", status == 200 and stats.get("total_analyses") == 4
          and stats.get("fake_like", 0) + stats.get("real_like", 0) == 4, str(stats))
    if created_ids:
        # v1.0 gap §11: headline and content are stored in separate
        # columns. created_ids[0] is the headline-only case, so its
        # stored content is "" (not the headline concatenated into it);
        # created_ids[2] is headline+content and must round-trip both.
        status, _, item = _req(frontend_base, "GET", f"/api/history/{created_ids[0]}")
        check("history item detail stores headline/content separately (headline-only)",
              status == 200 and item.get("headline") == HEADLINE_ONLY and item.get("content") == "",
              f"HTTP {status}")
        status, _, item2 = _req(frontend_base, "GET", f"/api/history/{created_ids[2]}")
        check("history item detail returns full content (headline + content)",
              status == 200 and item2.get("headline") == BOTH_HEADLINE and item2.get("content") == BOTH_CONTENT,
              f"HTTP {status}")
        status, _, _ = _req(frontend_base, "DELETE", f"/api/history/{created_ids[0]}")
        check("delete history item -> 204", status == 204, f"HTTP {status}")
        status, _, hist = _req(frontend_base, "GET", "/api/history")
        check("history total == 3 after delete", status == 200 and hist.get("total") == 3, f"total={hist.get('total')}")

    # --- Automatic alternating dataset sample loader + analyze roundtrip ---
    status, _, s_info = _req(frontend_base, "GET", "/api/samples/status")
    check("samples status loads 2000 Fake + 2000 Real", status == 200 and (s_info or {}).get("fake_count") == 2000 and (s_info or {}).get("real_count") == 2000, str(s_info))
    last_t = None
    seen_f, seen_r = [], []
    seq_types = []
    sample_for_analyze = None
    for idx in range(4):
        st_s, _, smp = _req(
            frontend_base,
            "POST",
            "/api/samples/next",
            {"last_type": last_t, "seen_fake_indices": seen_f, "seen_real_indices": seen_r},
        )
        if st_s == 200 and smp:
            seq_types.append((smp.get("dataset_type"), smp.get("ground_truth_label")))
            last_t = smp.get("dataset_type")
            if last_t == "fake":
                seen_f.append(smp.get("record_index"))
            else:
                seen_r.append(smp.get("record_index"))
            if idx == 0 and len(smp.get("content") or "") <= 20000:
                sample_for_analyze = smp
    check(
        "4 sample clicks alternate Fake -> Real -> Fake -> Real with non-duplicate IDs",
        seq_types == [("fake", "Fake"), ("real", "Real"), ("fake", "Fake"), ("real", "Real")]
        and len(set(seen_f)) == 2
        and len(set(seen_r)) == 2,
        str(seq_types),
    )
    if sample_for_analyze:
        st_p, _, pred_b = _req(
            frontend_base,
            "POST",
            "/api/analyze",
            {"headline": sample_for_analyze.get("headline"), "content": sample_for_analyze.get("content")},
        )
        check("loaded dataset sample submits cleanly to /api/analyze", st_p == 201 and pred_b.get("prediction") in ("fake_like", "real_like"), f"HTTP {st_p}")
    return results
