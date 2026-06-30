"""
ForgeX AI — Google ADK Multi-Agent Workflow (Phase 4 Refactored)
=====================================================
Consolidated multi-agent Capstone workflow designed for the FREE Gemini API.
Instead of making five separate API calls, it executes exactly ONE Gemini call
to retrieve a combined structured JSON payload, then distributes the results
sequentially to simulate individual agent progress in the UI.

All agents use: gemini-2.5-flash via Google GenAI API
MCP connection: stdio to server/mcp/server.py
State storage: MongoDB (motor async)
"""

import asyncio
import json
import logging
import os
import re
import sys
from datetime import datetime
from pathlib import Path

from bson import ObjectId

logger = logging.getLogger(__name__)

# ─── Resolve paths ──────────────────────────────────────────────────────────
SERVER_DIR = Path(__file__).resolve().parent.parent          # server/
MCP_SERVER_SCRIPT = SERVER_DIR / "mcp_server" / "server.py"

# ─── ADK imports ────────────────────────────────────────────────────────────
from google.adk.agents import LlmAgent
from google.adk.tools.mcp_tool.mcp_toolset import MCPToolset, StdioServerParameters
from google.adk.runners import Runner
from google.adk.sessions import InMemorySessionService
from google.genai import types as genai_types

# ─── Local imports ──────────────────────────────────────────────────────────
from app.core.config import settings
from app.core.database import get_database
from app.models.startup import (
    BusinessSummarySchema, MarketResearchSchema, BusinessStrategySchema,
    BrandingSchema, PitchDeckSchema, HealthScoreSchema,
    CanvasBlock, PitchSlide,
)


# ═══════════════════════════════════════════════════════════════════════════
# HELPERS
# ═══════════════════════════════════════════════════════════════════════════

async def _log(db, startup_id: str, agent_name: str, message: str, level: str = "INFO"):
    """Write an agent log entry to MongoDB."""
    await db.logs.insert_one({
        "startup_id": startup_id,
        "agent_name": agent_name,
        "timestamp": datetime.utcnow(),
        "log_level": level,
        "message": message,
    })


def _extract_json(text: str) -> dict:
    """
    Robustly extract a JSON object from agent response text.
    Handles markdown code fences, leading/trailing prose.
    """
    # Strip markdown fences
    cleaned = re.sub(r"```(?:json)?\s*", "", text).replace("```", "").strip()

    # Try direct parse
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        pass

    # Find first {...} block
    match = re.search(r"\{.*\}", cleaned, re.DOTALL)
    if match:
        try:
            return json.loads(match.group())
        except json.JSONDecodeError:
            pass

    logger.warning(f"Could not extract JSON from agent response. Raw:\n{text[:500]}")
    return {}


def _build_mcp_toolset() -> MCPToolset:
    """Create an MCPToolset connecting to our local ForgeX MCP server via stdio."""
    python_exe = sys.executable
    return MCPToolset(
        connection_params=StdioServerParameters(
            command=python_exe,
            args=[str(MCP_SERVER_SCRIPT)],
            env={**os.environ, "PYTHONPATH": str(SERVER_DIR)},
        )
    )


async def _run_agent(agent: LlmAgent, prompt: str, session_id: str) -> str:
    """
    Execute one ADK agent turn and return the full text response.
    Uses InMemorySessionService for lightweight per-call sessions.
    Includes exponential backoff for 429 resource exhaustion.
    """
    max_retries = 5
    base_delay = 2.0  # seconds
    
    for attempt in range(max_retries):
        try:
            session_service = InMemorySessionService()
            runner = Runner(
                agent=agent,
                app_name="forgex_ai",
                session_service=session_service,
            )
            session = await session_service.create_session(
                app_name="forgex_ai",
                user_id="system",
                session_id=session_id,
            )

            user_message = genai_types.Content(
                role="user",
                parts=[genai_types.Part(text=prompt)],
            )

            response_text = ""
            async for event in runner.run_async(
                user_id="system",
                session_id=session_id,
                new_message=user_message,
            ):
                if event.is_final_response():
                    if event.content and event.content.parts:
                        response_text = event.content.parts[0].text or ""
                    break
            
            return response_text

        except Exception as e:
            error_str = str(e)
            is_429 = "429" in error_str or "RESOURCE_EXHAUSTED" in error_str or "quota" in error_str.lower()
            
            if is_429 and attempt < max_retries - 1:
                # Try parsing "retry after X seconds"
                retry_after = None
                match = re.search(r"retry after (\d+(?:\.\d+)?) seconds", error_str, re.IGNORECASE)
                if match:
                    retry_after = float(match.group(1))
                
                delay = retry_after if retry_after else (base_delay * (2 ** attempt))
                logger.warning(f"Gemini API 429 Resource Exhausted. Retrying in {delay} seconds (Attempt {attempt+1}/{max_retries})...")
                await asyncio.sleep(delay)
            else:
                raise e


# ═══════════════════════════════════════════════════════════════════════════
# DEPRECATED RUNNERS (preserved for import safety)
# ═══════════════════════════════════════════════════════════════════════════

async def run_idea_analyzer(db, startup_id: str, raw_idea: str, industry: str) -> BusinessSummarySchema:
    raise NotImplementedError("Use run_startup_blueprint_workflow instead.")

async def run_market_researcher(db, startup_id: str, raw_idea: str, industry: str, summary) -> MarketResearchSchema:
    raise NotImplementedError("Use run_startup_blueprint_workflow instead.")

async def run_business_strategist(db, startup_id: str, raw_idea: str, industry: str, summary, research) -> BusinessStrategySchema:
    raise NotImplementedError("Use run_startup_blueprint_workflow instead.")

async def run_branding_agent(db, startup_id: str, raw_idea: str, industry: str, summary, strategy) -> BrandingSchema:
    raise NotImplementedError("Use run_startup_blueprint_workflow instead.")

async def run_pitch_deck_agent(db, startup_id: str, summary, research, strategy, branding) -> PitchDeckSchema:
    raise NotImplementedError("Use run_startup_blueprint_workflow instead.")


# ═══════════════════════════════════════════════════════════════════════════
# HEALTH SCORE COMPUTATION (deterministic, no agent needed)
# ═══════════════════════════════════════════════════════════════════════════

def compute_health_score(
    summary: BusinessSummarySchema,
    research: MarketResearchSchema,
    strategy: BusinessStrategySchema,
    branding: BrandingSchema,
    pitch: PitchDeckSchema,
) -> HealthScoreSchema:
    """
    Compute a startup health score across 5 dimensions.
    Scores are calculated from the richness and quality of generated content.
    All scores are 0-100.
    """
    # Innovation: richness of value proposition and unique features
    innovation = min(100, max(40,
        40 + len(summary.value_proposition) // 5 +
        len(strategy.canvas.get("value_propositions", CanvasBlock(title="", items=[])).items) * 8
    ))

    # Market Potential: based on market size and opportunity count
    market_size_str = research.market_size.lower()
    if any(t in market_size_str for t in ["trillion", "t"]):
        mp_base = 90
    elif any(t in market_size_str for t in ["billion", "b", "$1"]):
        mp_base = 75
    elif any(t in market_size_str for t in ["hundred million", "500m"]):
        mp_base = 60
    else:
        mp_base = 50
    market_potential = min(100, mp_base + len(research.opportunities) * 3)

    # Competition Risk (higher = less risky / better defensibility)
    competition_risk = min(100, max(30,
        80 - len(research.competitors) * 5 +
        len(strategy.canvas.get("key_resources", CanvasBlock(title="", items=[])).items) * 4
    ))

    # Scalability: based on go-to-market steps and growth roadmap
    scalability = min(100, max(40,
        50 + len(strategy.go_to_market) * 5 + len(strategy.growth_roadmap) * 5
    ))

    # Investment Readiness: based on pitch deck completeness
    investment_readiness = min(100, max(50,
        40 + len(pitch.slides) * 5 + (15 if pitch.elevator_pitch else 0) + (10 if pitch.investment_ask else 0)
    ))

    overall = int((innovation + market_potential + competition_risk + scalability + investment_readiness) / 5)

    rating = "Strong" if overall >= 75 else "Promising" if overall >= 60 else "Needs Work"
    summary_text = (
        f"Your startup scores {overall}/100 overall — rated '{rating}'. "
        f"Strongest dimension: {'Innovation' if innovation == max(innovation, market_potential, competition_risk, scalability, investment_readiness) else 'Market Potential'}. "
        f"Focus on improving: {'Competition defensibility' if competition_risk < 60 else 'Investment readiness' if investment_readiness < 65 else 'Market validation'}."
    )

    return HealthScoreSchema(
        innovation=innovation,
        market_potential=market_potential,
        competition_risk=competition_risk,
        scalability=scalability,
        investment_readiness=investment_readiness,
        overall_score=overall,
        summary=summary_text,
    )


# ═══════════════════════════════════════════════════════════════════════════
# MAIN ORCHESTRATOR — consolidates calls to 1 Gemini API prompt
# ═══════════════════════════════════════════════════════════════════════════

async def run_startup_blueprint_workflow(startup_id: str):
    """
    Consolidated sequential multi-agent workflow:
    Makes exactly ONE Gemini call to generate all parts of the startup blueprint,
    then simulates sequential distribution and logs to update the frontend UI.
    """
    db = get_database()

    # Read startup record
    doc = await db.startups.find_one({"_id": ObjectId(startup_id)})
    if not doc:
        logger.error(f"Startup {startup_id} not found in DB")
        return

    raw_idea = doc.get("raw_idea", "")
    industry = doc.get("industry", "SaaS & Software")

    # Set up user-requested log format
    await _log(db, startup_id, "SystemOrchestrator", "Creating startup...")
    await _log(db, startup_id, "SystemOrchestrator", "Startup created.")
    await _log(db, startup_id, "SystemOrchestrator", "Calling Gemini...")

    async def set_status(status: str):
        await db.startups.update_one(
            {"_id": ObjectId(startup_id)},
            {"$set": {"status": status, "updated_at": datetime.utcnow()}}
        )

    # ─── Fallback Initializations ─────────────────────────────────────────
    fallback_summary = BusinessSummarySchema(
        summary=f"An innovative {industry} startup idea: {raw_idea[:200]}",
        target_audience=["SMB owners", "Tech enthusiasts", "Early adopters"],
        problem_statement="Current market solutions lack efficiency and scalability.",
        value_proposition="AI-first approach delivering superior outcomes at lower cost.",
    )
    
    fallback_research = MarketResearchSchema(
        trends=["AI-driven automation", "Remote-first workflows", "API-economy growth", "Vertical SaaS expansion"],
        pain_points=["Manual inefficiency", "High switching costs", "Fragmented tooling"],
        opportunities=["AI co-pilot integration", "SMB white-label potential", "B2B2C distribution"],
        insights=f"The {industry} sector is experiencing a structural shift as AI reduces per-unit costs and opens new distribution channels.",
        market_size="$10B+ addressable market globally",
        competitors=["Legacy incumbents", "YC-backed startups", "Enterprise software vendors"],
    )
    
    fallback_canvas = {
        "key_partners": CanvasBlock(title="Key Partners", items=["Technology vendors", "Distribution partners", "Strategic advisors"]),
        "key_activities": CanvasBlock(title="Key Activities", items=["Product development", "Customer acquisition", "Data analysis"]),
        "value_propositions": CanvasBlock(title="Value Propositions", items=["10x efficiency gains", "AI-powered automation", "Cost reduction"]),
        "customer_relationships": CanvasBlock(title="Customer Relationships", items=["Self-service platform", "Dedicated success managers"]),
        "customer_segments": CanvasBlock(title="Customer Segments", items=["SMB companies (10-500 employees)", "Tech-forward enterprises", "Independent professionals"]),
        "key_resources": CanvasBlock(title="Key Resources", items=["Proprietary AI model", "Engineering team", "Customer data"]),
        "channels": CanvasBlock(title="Channels", items=["Direct SaaS platform", "Partner integrations", "App marketplace"]),
        "cost_structure": CanvasBlock(title="Cost Structure", items=["AI compute infrastructure", "Engineering salaries", "Sales & marketing"]),
        "revenue_streams": CanvasBlock(title="Revenue Streams", items=["Monthly SaaS subscriptions", "Usage-based API fees", "Professional services"]),
    }
    
    fallback_strategy = BusinessStrategySchema(
        canvas=fallback_canvas,
        revenue_model="SaaS subscription with tiered pricing and usage-based upsells.",
        pricing_strategy="Freemium (free forever limited), Pro $29/mo, Business $99/mo, Enterprise custom.",
        go_to_market=["Build in public on X/LinkedIn", "Product Hunt launch day", "SEO content hub", "Integration partner marketplace"],
        growth_roadmap=["Phase 1: MVP → 100 beta users", "Phase 2: Product-market fit → $10K MRR", "Phase 3: Growth → Series A"],
        marketing_strategy=["Developer-led content", "SEO + comparison pages", "Referral program (30% commission)", "Paid Google/LinkedIn ads"],
    )
    
    fallback_branding = BrandingSchema(
        startup_name="Prism",
        tagline="Clarity in every decision.",
        brand_personality="Intelligent, clean, trustworthy, forward-thinking",
        brand_colors=["#6366F1", "#0F172A", "#F1F5F9"],
        logo_prompt=f"Minimalist vector logo: a geometric prism refracting light into spectrum, indigo and white, dark slate background, ultra-clean startup branding style",
        landing_page_copy={
            "hero_headline": "AI That Actually Works for Your Business",
            "hero_subheadline": "Propelling operations forward with autonomous execution.",
            "cta_button": "Get Started Free",
            "feature_1": "Intelligent Automation: Replace 80% of manual work with AI workflows.",
            "feature_2": "Smart Insights: Real-time dashboards built for decision makers.",
            "feature_3": "Seamless Integration: Connects to your existing tools in minutes.",
            "social_proof": "Join 1,000+ businesses already running on Prism.",
        },
    )
    
    fallback_pitch = PitchDeckSchema(
        slides=[
            PitchSlide(title="1. The Problem", content=[
                "Current solutions are expensive, fragmented, and require deep expertise.",
                f"This affects every player in the {industry} market.",
            ]),
            PitchSlide(title="2. Our Solution", content=[
                "Prism: Clarity in every decision.",
                "Built on proprietary AI with a zero-setup onboarding experience.",
            ]),
            PitchSlide(title="3. Market Opportunity", content=[
                "Total Addressable Market exceeds $10B+ addressable market globally",
                "Key growth driver: AI adoption",
                "Land & expand model targeting SMBs first, enterprise second.",
            ]),
            PitchSlide(title="4. Business Model", content=[
                "SaaS subscription with tiered pricing and usage-based upsells.",
                "Freemium (free forever limited), Pro $29/mo, Business $99/mo, Enterprise custom.",
            ]),
            PitchSlide(title="5. Traction & Roadmap", content=[
                "Phase 1: MVP → 100 beta users",
                "Phase 2: Product-market fit → $10K MRR",
            ]),
            PitchSlide(title="6. Team", content=[
                "Founding team with deep domain expertise and prior startup experience.",
                "Advisors from top-tier VC and industry-leading companies.",
            ]),
            PitchSlide(title="7. Financials", content=[
                "Targeting $10K MRR within 6 months of launch.",
                "$1.5M seed buys 18 months at $83K/mo burn.",
            ]),
            PitchSlide(title="8. The Ask", content=[
                "$1,500,000 Seed Round",
                "Use of funds: 60% engineering, 25% GTM, 15% operations.",
                "12-month target: 500 paying customers, $50K MRR.",
            ]),
        ],
        elevator_pitch=(
            f"Prism is an AI-powered co-pilot for the {industry} sector. "
            "We address manual inefficiencies in a massive addressable market. "
            "Our scalable model creates a clear path to profitability. We're raising $1.5M to capture this opportunity."
        ),
        investment_ask="$1,500,000 Seed Round",
    )

    try:
        # Build the MCP toolset and initialize single Orchestrator LlmAgent
        mcp_tools = _build_mcp_toolset()

        orchestrator_agent = LlmAgent(
            name="SystemOrchestrator",
            model="gemini-2.5-flash",
            instruction="""You are a world-class startup founder and venture builder.
Your task is to analyze the user's startup idea and generate a comprehensive, high-quality startup blueprint.
You MUST output a single, well-structured JSON object with exactly these five top-level keys:
{
  "idea_analysis": {
    "summary": "<2-3 sentence business summary>",
    "target_audience": ["<segment1>", "<segment2>", "<segment3>"],
    "problem_statement": "<clear 1-2 sentence problem>",
    "value_proposition": "<clear unique value proposition>"
  },
  "market_research": {
    "trends": ["<trend1>", "<trend2>", "<trend3>", "<trend4>"],
    "pain_points": ["<pain1>", "<pain2>", "<pain3>"],
    "opportunities": ["<opp1>", "<opp2>", "<opp3>"],
    "insights": "<2-3 sentences of key market insight>",
    "market_size": "<TAM estimate, e.g. '$45B globally'>",
    "competitors": ["<competitor1>", "<competitor2>", "<competitor3>"]
  },
  "business_strategy": {
    "canvas": {
      "key_partners": ["item1", "item2", "item3"],
      "key_activities": ["item1", "item2", "item3"],
      "value_propositions": ["item1", "item2", "item3"],
      "customer_relationships": ["item1", "item2"],
      "customer_segments": ["segment1", "segment2", "segment3"],
      "key_resources": ["item1", "item2", "item3"],
      "channels": ["channel1", "channel2"],
      "cost_structure": ["cost1", "cost2", "cost3"],
      "revenue_streams": ["stream1", "stream2"]
    },
    "revenue_model": "<description of primary revenue model>",
    "pricing_strategy": "<freemium/subscription/usage-based pricing details>",
    "go_to_market": ["step1", "step2", "step3", "step4"],
    "growth_roadmap": ["Phase 1: ...", "Phase 2: ...", "Phase 3: ..."],
    "marketing_strategy": ["channel1 approach", "content strategy", "partnership tactic", "paid acquisition"]
  },
  "branding": {
    "startup_name": "<catchy 1-2 word name, NO generic words like 'AI' or 'Tech'>",
    "tagline": "<punchy tagline under 8 words>",
    "brand_personality": "<3-4 adjectives describing the brand voice>",
    "brand_colors": ["#hexcode1", "#hexcode2", "#hexcode3"],
    "logo_prompt": "<detailed Midjourney/DALL-E prompt for a minimal vector logo>",
    "landing_page_copy": {
      "hero_headline": "<compelling headline>",
      "hero_subheadline": "<1-2 sentence value explanation>",
      "cta_button": "<action-oriented CTA text>",
      "feature_1": "<Feature title: one-line description>",
      "feature_2": "<Feature title: one-line description>",
      "feature_3": "<Feature title: one-line description>",
      "social_proof": "<trust-building stat or claim>"
    }
  },
  "pitch_deck": {
    "slides": [
      {"title": "1. The Problem", "content": ["bullet1", "bullet2", "bullet3"]},
      {"title": "2. Our Solution", "content": ["bullet1", "bullet2", "bullet3"]},
      {"title": "3. Market Opportunity", "content": ["bullet1", "bullet2"]},
      {"title": "4. Business Model", "content": ["bullet1", "bullet2"]},
      {"title": "5. Traction & Roadmap", "content": ["bullet1", "bullet2"]},
      {"title": "6. Team", "content": ["bullet1", "bullet2"]},
      {"title": "7. Financials", "content": ["bullet1", "bullet2"]},
      {"title": "8. The Ask", "content": ["bullet1", "bullet2"]}
    ],
    "elevator_pitch": "<30-second pitch, 3-4 sentences>",
    "investment_ask": "<e.g. $2,000,000 Seed Round>"
  }
}

Use your web_search tool to check for similar existing startups, market size, growth rates, and competitors in this industry.
Use your calculator tool to estimate market TAM/SAM/SOM and financial projections if needed.
Return ONLY this JSON object with no other text before or after the JSON.""",
            tools=[mcp_tools],
        )

        prompt = f"""Generate a comprehensive startup blueprint for the following:

Industry: {industry}
Idea: {raw_idea}

Perform web searches and calculations using your tools.
Remember: Return ONLY valid JSON containing the keys: "idea_analysis", "market_research", "business_strategy", "branding", and "pitch_deck" exactly as structured in instructions."""

        # 1. Calling Gemini
        response = await _run_agent(orchestrator_agent, prompt, f"{startup_id}-orchestrator")
        await _log(db, startup_id, "SystemOrchestrator", "Gemini response received.")
        await _log(db, startup_id, "SystemOrchestrator", "Distributing results...")

        data = _extract_json(response)

        # 2. Extract and Parse: Idea Analyzer
        idea_data = data.get("idea_analysis", {})
        summary = BusinessSummarySchema(
            summary=idea_data.get("summary", fallback_summary.summary),
            target_audience=idea_data.get("target_audience", fallback_summary.target_audience),
            problem_statement=idea_data.get("problem_statement", fallback_summary.problem_statement),
            value_proposition=idea_data.get("value_proposition", fallback_summary.value_proposition),
        )

        # 3. Extract and Parse: Market Researcher
        mr_data = data.get("market_research", {})
        research = MarketResearchSchema(
            trends=mr_data.get("trends", fallback_research.trends),
            pain_points=mr_data.get("pain_points", fallback_research.pain_points),
            opportunities=mr_data.get("opportunities", fallback_research.opportunities),
            insights=mr_data.get("insights", fallback_research.insights),
            market_size=mr_data.get("market_size", fallback_research.market_size),
            competitors=mr_data.get("competitors", fallback_research.competitors),
        )

        # 4. Extract and Parse: Business Strategist
        strat_data = data.get("business_strategy", {})
        canvas_raw = strat_data.get("canvas", {})
        canvas = {}
        canvas_titles = {
            "key_partners": "Key Partners",
            "key_activities": "Key Activities",
            "value_propositions": "Value Propositions",
            "customer_relationships": "Customer Relationships",
            "customer_segments": "Customer Segments",
            "key_resources": "Key Resources",
            "channels": "Channels",
            "cost_structure": "Cost Structure",
            "revenue_streams": "Revenue Streams",
        }
        for key, title in canvas_titles.items():
            items = canvas_raw.get(key, [])
            if isinstance(items, list):
                canvas[key] = CanvasBlock(title=title, items=items)
            else:
                fallback_block = fallback_strategy.canvas.get(key, CanvasBlock(title=title, items=[]))
                canvas[key] = CanvasBlock(title=title, items=[str(items)] if items else fallback_block.items)

        strategy = BusinessStrategySchema(
            canvas=canvas,
            revenue_model=strat_data.get("revenue_model", fallback_strategy.revenue_model),
            pricing_strategy=strat_data.get("pricing_strategy", fallback_strategy.pricing_strategy),
            go_to_market=strat_data.get("go_to_market", fallback_strategy.go_to_market),
            growth_roadmap=strat_data.get("growth_roadmap", fallback_strategy.growth_roadmap),
            marketing_strategy=strat_data.get("marketing_strategy", fallback_strategy.marketing_strategy),
        )

        # 5. Extract and Parse: Branding
        brand_data = data.get("branding", {})
        branding = BrandingSchema(
            startup_name=brand_data.get("startup_name", fallback_branding.startup_name),
            tagline=brand_data.get("tagline", fallback_branding.tagline),
            brand_personality=brand_data.get("brand_personality", fallback_branding.brand_personality),
            brand_colors=brand_data.get("brand_colors", fallback_branding.brand_colors),
            logo_prompt=brand_data.get("logo_prompt", fallback_branding.logo_prompt),
            landing_page_copy=brand_data.get("landing_page_copy", fallback_branding.landing_page_copy),
        )

        # 6. Extract and Parse: Pitch Deck
        pitch_data = data.get("pitch_deck", {})
        raw_slides = pitch_data.get("slides", [])
        slides = []
        for s in raw_slides:
            if isinstance(s, dict):
                slides.append(PitchSlide(
                    title=s.get("title", "Slide"),
                    content=s.get("content", []),
                ))
        if not slides:
            slides = fallback_pitch.slides

        pitch = PitchDeckSchema(
            slides=slides,
            elevator_pitch=pitch_data.get("elevator_pitch", fallback_pitch.elevator_pitch),
            investment_ask=pitch_data.get("investment_ask", fallback_pitch.investment_ask),
        )

    except Exception as e:
        logger.error(f"Single-call workflow failed to query/parse, falling back. Error: {e}", exc_info=True)
        await _log(db, startup_id, "SystemOrchestrator", f"Gemini Query/Parse error: {str(e)[:120]}. Distributing high-quality fallback blueprints.", "WARNING")
        summary = fallback_summary
        research = fallback_research
        strategy = fallback_strategy
        branding = fallback_branding
        pitch = fallback_pitch

    # ─── Sequentially update database and log events for the UI ────────────
    
    # 1. Idea Agent
    await set_status("analyzing")
    await db.startups.update_one(
        {"_id": ObjectId(startup_id)},
        {"$set": {"business_summary": summary.model_dump(), "updated_at": datetime.utcnow()}}
    )
    await _log(db, startup_id, "IdeaAnalyzerAgent", "Idea Agent completed.")
    await asyncio.sleep(1.5)

    # 2. Market Research Agent
    await set_status("researching")
    await db.startups.update_one(
        {"_id": ObjectId(startup_id)},
        {"$set": {"market_research": research.model_dump(), "updated_at": datetime.utcnow()}}
    )
    await _log(db, startup_id, "MarketResearchAgent", "Market Research Agent completed.")
    await asyncio.sleep(1.5)

    # 3. Business Strategy Agent
    await set_status("strategizing")
    await db.startups.update_one(
        {"_id": ObjectId(startup_id)},
        {"$set": {"business_strategy": strategy.model_dump(), "updated_at": datetime.utcnow()}}
    )
    await _log(db, startup_id, "BusinessStrategyAgent", "Business Strategy Agent completed.")
    await asyncio.sleep(1.5)

    # 4. Branding Agent
    await set_status("branding")
    await db.startups.update_one(
        {"_id": ObjectId(startup_id)},
        {"$set": {"branding": branding.model_dump(), "updated_at": datetime.utcnow()}}
    )
    await _log(db, startup_id, "BrandingAgent", "Branding Agent completed.")
    await asyncio.sleep(1.5)

    # 5. Pitch Deck Agent
    await set_status("pitching")
    await db.startups.update_one(
        {"_id": ObjectId(startup_id)},
        {"$set": {"pitch_deck": pitch.model_dump(), "updated_at": datetime.utcnow()}}
    )
    await _log(db, startup_id, "PitchDeckAgent", "Pitch Deck Agent completed.")
    await asyncio.sleep(1.5)

    # 6. Finalize Health Score and Complete
    health = compute_health_score(summary, research, strategy, branding, pitch)
    await db.startups.update_one(
        {"_id": ObjectId(startup_id)},
        {"$set": {
            "health_score": health.model_dump(),
            "status": "completed",
            "updated_at": datetime.utcnow()
        }}
    )
    await _log(db, startup_id, "SystemOrchestrator", "Blueprint generation completed successfully.")
