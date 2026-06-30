from typing import Annotated, Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field
from pydantic.functional_validators import BeforeValidator

PyObjectId = Annotated[str, BeforeValidator(str)]


class BusinessSummarySchema(BaseModel):
    summary: str = ""
    target_audience: List[str] = []
    problem_statement: str = ""
    value_proposition: str = ""


class MarketResearchSchema(BaseModel):
    trends: List[str] = []
    pain_points: List[str] = []
    opportunities: List[str] = []
    insights: str = ""
    market_size: str = ""
    competitors: List[str] = []


class CanvasBlock(BaseModel):
    title: str
    items: List[str] = []


class BusinessStrategySchema(BaseModel):
    canvas: Dict[str, CanvasBlock] = {}
    revenue_model: str = ""
    pricing_strategy: str = ""
    go_to_market: List[str] = []
    growth_roadmap: List[str] = []
    marketing_strategy: List[str] = []


class BrandingSchema(BaseModel):
    startup_name: str = ""
    tagline: str = ""
    brand_personality: str = ""
    brand_colors: List[str] = []
    logo_prompt: str = ""
    landing_page_copy: Dict[str, str] = {}


class PitchSlide(BaseModel):
    title: str
    content: List[str] = []


class PitchDeckSchema(BaseModel):
    slides: List[PitchSlide] = []
    elevator_pitch: str = ""
    investment_ask: str = ""


class HealthScoreSchema(BaseModel):
    innovation: int = 0          # 0-100
    market_potential: int = 0    # 0-100
    competition_risk: int = 0    # 0-100  (lower=more risky, higher=less risky)
    scalability: int = 0         # 0-100
    investment_readiness: int = 0  # 0-100
    overall_score: int = 0       # weighted average
    summary: str = ""


class StartupCreate(BaseModel):
    raw_idea: str
    industry: str


class StartupResponse(BaseModel):
    id: Optional[PyObjectId] = Field(default=None, alias="_id")
    user_id: Optional[PyObjectId] = None
    raw_idea: str
    industry: str
    status: str = "pending"
    business_summary: Optional[BusinessSummarySchema] = None
    market_research: Optional[MarketResearchSchema] = None
    business_strategy: Optional[BusinessStrategySchema] = None
    branding: Optional[BrandingSchema] = None
    pitch_deck: Optional[PitchDeckSchema] = None
    health_score: Optional[HealthScoreSchema] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        json_encoders = {datetime: lambda v: v.isoformat()}


class AgentLogSchema(BaseModel):
    id: Optional[PyObjectId] = Field(default=None, alias="_id")
    startup_id: PyObjectId
    agent_name: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    log_level: str = "INFO"
    message: str
    details: Optional[Dict[str, Any]] = None

    class Config:
        populate_by_name = True
        json_encoders = {datetime: lambda v: v.isoformat()}
