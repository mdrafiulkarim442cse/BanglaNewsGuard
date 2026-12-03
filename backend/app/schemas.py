"""Pydantic request/response schemas for the BanglaNewsGuard API."""
from __future__ import annotations

from datetime import datetime
from typing import Any, Literal, Optional

from pydantic import BaseModel, Field, field_validator, model_validator


class AnalyzeRequest(BaseModel):
    headline: Optional[str] = Field(default=None, max_length=500)
    content: Optional[str] = Field(default=None, max_length=20000)

    @field_validator("headline", "content", mode="before")
    @classmethod
    def _strip(cls, value):
        return value.strip() if isinstance(value, str) else value

    @model_validator(mode="after")
    def _at_least_one_non_empty(self):
        if not self.headline and not self.content:
            raise ValueError(
                "Provide a headline or article content (or both). "
                "Empty headline and content are not accepted."
            )
        return self


class RelationResult(BaseModel):
    prediction: Literal["related", "unrelated"]
    display_label: str
    model_score: Optional[float] = None
    probabilities: Optional[dict] = None
    relation_model_prediction: Optional[str] = None
    lexical_overlap_score: Optional[float] = None
    possible_mismatch_warning: bool = False
    overlap: Optional[dict] = None
    mismatch_guard_triggered: bool = False
    relation_assessment: Optional[Literal["Related", "Possibly Unrelated", "Insufficient Evidence"]] = None
    relation_assessment_bn: Optional[str] = None
    assessment_reason: Optional[str] = None
    assessment_reason_bn: Optional[str] = None
    matched_terms: list[str] = []
    missing_terms: list[str] = []
    matched_digits: list[str] = []
    missing_digits: list[str] = []


class MismatchWarning(BaseModel):
    triggered: bool = False
    lexical_overlap_score: Optional[float] = None
    overlap_threshold: Optional[float] = None
    word_overlap: Optional[float] = None
    stem_overlap: Optional[float] = None
    char3_overlap: Optional[float] = None
    matched_terms: list[str] = []
    missing_terms: list[str] = []
    matched_digits: list[str] = []
    missing_digits: list[str] = []
    message: str = ""
    message_bn: str = ""


class ExplanationFeature(BaseModel):
    token: str
    contribution: float
    direction: str


class Explanation(BaseModel):
    predicted_label: Optional[int] = None
    top_features: list[ExplanationFeature] = []
    decision_margin: Optional[float] = None
    explanation_method: Optional[str] = None
    note: Optional[str] = None


class Uncertainty(BaseModel):
    max_probability: float
    oov_rate: Optional[float] = None
    bangla_char_ratio: Optional[float] = None
    low_confidence: bool
    outside_distribution: bool
    short_input: bool = False
    unusual_input: bool = False
    token_count: Optional[int] = None
    thresholds_applied: Optional[dict] = None
    prediction_status: str = "Normal prediction"
    prediction_statuses: list[str] = ["Normal prediction"]
    uncertain: bool
    reasons: list[str] = []
    reasons_bn: list[str] = []


class AnalyzeResponse(BaseModel):
    id: int
    prediction: Literal["fake_like", "real_like"]
    display_label: str
    model_score: Optional[float] = None
    probabilities: dict
    model: str
    model_version: Optional[str] = None
    model_calibration_method: Optional[str] = None
    prediction_status: str = "Normal prediction"
    prediction_statuses: list[str] = ["Normal prediction"]
    requires_verification: bool = True
    disclaimer: str
    headline: Optional[str] = None
    created_at: datetime
    # Milestone 3 & Priority 3 §4D: second model, explanations, non-overwriting warnings.
    relation: Optional[RelationResult] = None
    relation_model: Optional[str] = None
    relation_model_version: Optional[str] = None
    relation_model_prediction: Optional[str] = None
    lexical_overlap_score: Optional[float] = None
    possible_mismatch_warning: Optional[MismatchWarning] = None
    explanation_fake_real: Optional[Explanation] = None
    explanation_relation: Optional[Explanation] = None
    explanation_summary_en: Optional[str] = None
    explanation_summary_bn: Optional[str] = None
    uncertainty: Optional[Uncertainty] = None
    uncertainty_warning: Optional[Uncertainty] = None


class RelationResponse(BaseModel):
    """Standalone relation-analysis result (POST /api/relation).

    Mirrors the relation block of AnalyzeResponse; no Fake/Real
    prediction and no history record are produced here.
    """
    relation: RelationResult
    relation_model: Optional[str] = None
    relation_model_version: Optional[str] = None
    relation_model_prediction: Optional[str] = None
    lexical_overlap_score: Optional[float] = None
    possible_mismatch_warning: Optional[MismatchWarning] = None
    explanation_relation: Optional[Explanation] = None
    requires_verification: bool = True
    disclaimer: str
    headline: Optional[str] = None


class ModelMetricsResponse(BaseModel):
    status: Literal["ok", "no_model"]
    models: dict
    evaluation: dict
    notes: list[str] = []


class HistoryItem(BaseModel):
    id: int
    headline: Optional[str] = None
    text_excerpt: str
    prediction: str
    display_label: str
    model_score: Optional[float] = None
    model_version: Optional[str] = None
    created_at: datetime

    # Stored since the v1.0 gap-closing (§11). Rows written before these
    # columns existed read back as None / [] — never fabricated.
    prediction_status: Optional[str] = None
    prediction_statuses: list[str] = []
    relation_model_version: Optional[str] = None
    explanation_summary_en: Optional[str] = None
    explanation_summary_bn: Optional[str] = None
    explanation: Optional[dict] = None


class HistoryResponse(BaseModel):
    total: int
    items: list[HistoryItem]


class StatisticsResponse(BaseModel):
    total_analyses: int
    fake_like: int
    real_like: int
    average_model_score: Optional[float] = None
    last_analyzed_at: Optional[datetime] = None


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    app_version: Optional[str] = None
    model_loaded: bool
    model: Optional[str] = None
    model_version: Optional[str] = None
    database: Literal["ok", "error"] = "ok"


class SampleStatusResponse(BaseModel):
    fake_count: int
    real_count: int
    total_count: int
    fake_available: bool
    real_available: bool
    fake_source: Optional[str] = None
    real_source: Optional[str] = None
    columns: list[str] = []
    default_first_dataset: Literal["fake", "real"] = "fake"
    message: str


class NextSampleRequest(BaseModel):
    last_type: Optional[Literal["fake", "real"]] = None
    dataset_type: Optional[Literal["fake", "real"]] = None
    seen_fake_indices: list[int] = Field(default_factory=list, max_length=10000)
    seen_real_indices: list[int] = Field(default_factory=list, max_length=10000)


class DatasetSampleResponse(BaseModel):
    record_index: int
    dataset_type: Literal["fake", "real"]
    dataset_source: str
    ground_truth_label: Literal["Fake", "Real"]
    ground_truth_value: Literal[0, 1]
    source_file: str
    article_id: Optional[Any] = None
    domain: str = ""
    date: str = ""
    category: str = ""
    headline: str = ""
    content: str = ""
    label: Optional[Any] = None
    source: str = ""
    relation: str = ""
    f_type: str = ""
    fields: dict[str, Any] = {}
    fake_pool_total: int
    real_pool_total: int
    remaining_in_pool: int
    cycle_reset: bool = False
    fallback_used: bool = False
    next_dataset_type: Literal["fake", "real"]
    next_dataset_source: str
    next_ground_truth_label: Literal["Fake", "Real"]
