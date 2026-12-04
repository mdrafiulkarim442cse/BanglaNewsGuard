"""BanglaNewsGuard FastAPI application.

Run from the project root (in the project venv):
    uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
or:
    python -m backend.app.main

Startup loads the trained models once (lifespan): the Fake/Real
production model and the headline-content Relation model (both
trained in Milestone 2 on BanglaFakeNews2025 v3). If a model file is
missing the app still starts, /health reports "degraded" /
model_loaded=false, and /analyze returns 503. It never fabricates
a prediction.
"""
from __future__ import annotations

import logging
import mimetypes
import sys
from contextlib import asynccontextmanager
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

# Ensure standard web MIME types even if Windows registry maps .js to text/plain.
mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("application/javascript", ".mjs")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("image/svg+xml", ".svg")
mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("font/woff", ".woff")

from fastapi import FastAPI, HTTPException, Request  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
from fastapi.responses import FileResponse, JSONResponse  # noqa: E402
from fastapi.staticfiles import StaticFiles  # noqa: E402
from starlette.middleware.base import BaseHTTPMiddleware  # noqa: E402

from .api.routes import router  # noqa: E402
from .config import APP_VERSION, BRANDING, DISPLAY_VERSION, Settings  # noqa: E402
from .db import init_db, make_engine, make_session_factory  # noqa: E402
from .services.predictor import Predictor  # noqa: E402
from .services.sample_loader import DatasetSampleLoader  # noqa: E402

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("banglanewsguard")


class AnalyzeRateLimitMiddleware(BaseHTTPMiddleware):
    """Basic in-memory rate limit for POST /api/analyze only.

    Local single-process use: a plain dict of client IP -> request
    timestamps within the last 60 seconds. Health/metrics/history
    are not throttled. Returns 429 with a plain message, no internals.
    """

    def __init__(self, app, per_minute: int = 30):
        super().__init__(app)
        self.per_minute = per_minute
        self._hits: dict[str, list[float]] = {}

    async def dispatch(self, request: Request, call_next):
        if request.url.path != "/api/analyze" or request.method != "POST":
            return await call_next(request)
        import time

        now = time.monotonic()
        if len(self._hits) > 256:
            stale = [ip for ip, ts in self._hits.items() if not any(now - t < 60 for t in ts)]
            for ip in stale:
                self._hits.pop(ip, None)
        key = request.client.host if request.client else "unknown"
        window = [t for t in self._hits.get(key, []) if now - t < 60]
        if len(window) >= self.per_minute:
            self._hits[key] = window
            return JSONResponse(
                status_code=429,
                content={"detail": "Too many requests. Please wait a minute and try again."},
            )
        window.append(now)
        self._hits[key] = window
        return await call_next(request)


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()
    predictor = Predictor(
        settings.production_path, settings.relation_path, settings.model_path
    )
    sample_loader = DatasetSampleLoader(
        settings.fake_dataset_path, settings.real_dataset_path
    )
    engine = make_engine(settings.db_path)
    session_factory = make_session_factory(engine)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        init_db(engine)
        sample_loader.load()
        if predictor.load():
            logger.info("Model loaded at startup.")
        else:
            logger.warning(
                "Starting without a trained model. "
                "Train it with: python -m ml.train (needs the dataset in data/raw/).")
        yield

    app = FastAPI(
        title=BRANDING["projectName"],
        description=f"{BRANDING['projectDescription']}. {BRANDING['developerCredit']}. "
                    "Provides ML-based predictions with word-level explanations and uncertainty warnings "
                    "— automated predictions do not independently verify factual truth.",
        version=APP_VERSION,
        lifespan=lifespan,
    )
    app.state.settings = settings
    app.state.predictor = predictor
    app.state.sample_loader = sample_loader
    app.state.engine = engine
    app.state.session_factory = session_factory

    # CORS: only configured frontend origins, explicitly. No wildcard.
    allowed_origins = [o.strip() for o in settings.frontend_origin.split(",") if o.strip()]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "DELETE"],
        allow_headers=["Content-Type", "Authorization"],
    )
    app.add_middleware(AnalyzeRateLimitMiddleware, per_minute=settings.rate_limit_per_minute)

    @app.exception_handler(Exception)
    async def _unhandled(request: Request, exc: Exception):
        # Never leak tracebacks or local paths to the client; log
        # server-side without the submitted text.
        logger.exception("Unhandled error on %s %s: %s", request.method, request.url.path, type(exc).__name__)
        return JSONResponse(status_code=500, content={"detail": "Internal server error."})

    app.include_router(router, prefix="/api")

    dist_dir = Path(settings.frontend_dist_dir)
    index_html = dist_dir / "index.html"
    if dist_dir.is_dir() and index_html.is_file():
        dist_resolved = dist_dir.resolve()
        assets_dir = dist_dir / "assets"
        if assets_dir.is_dir():
            app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="frontend-assets")

        @app.get("/", include_in_schema=False)
        def serve_spa_root():
            return FileResponse(index_html, media_type="text/html")

        @app.get("/{full_path:path}", include_in_schema=False)
        def serve_spa_or_static(full_path: str):
            # Missing /api/* routes return JSON 404 rather than HTML.
            if full_path == "api" or full_path.startswith("api/"):
                raise HTTPException(status_code=404, detail="Not found.")

            if full_path:
                try:
                    candidate = (dist_dir / full_path).resolve()
                except (OSError, RuntimeError):
                    raise HTTPException(status_code=404, detail="Not found.")
                if candidate.is_relative_to(dist_resolved) and candidate.is_file():
                    return FileResponse(candidate)
                if Path(full_path).suffix:
                    raise HTTPException(status_code=404, detail="Asset not found.")

            return FileResponse(index_html, media_type="text/html")
    else:
        @app.get("/")
        def root():
            return {
                "service": BRANDING["projectName"],
                "description": BRANDING["projectDescription"],
                "version": DISPLAY_VERSION,
                "developer": BRANDING["developerName"],
                "copyright": BRANDING["copyrightNotice"],
                "status": "ok" if predictor.loaded else "degraded",
                "model_loaded": predictor.loaded,
                "note": "Frontend build not found at frontend/dist. Run 'npm --prefix frontend run build' to serve the web UI.",
            }

    return app


app = create_app()

if __name__ == "__main__":
    import uvicorn

    settings = Settings()
    uvicorn.run(app, host=settings.host, port=settings.port)
