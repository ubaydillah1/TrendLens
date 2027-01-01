import json
import os
from datetime import UTC, datetime
from typing import Any

from langchain_core.prompts import ChatPromptTemplate
from langchain_openai import ChatOpenAI

from app.agents.states.research_state import ResearchAgentState
from app.core.config import settings
from app.schemas.research import DailyResearchReport, SourceNewsItem, TokenUsage

INDONESIAN_LANGUAGE_INSTRUCTIONS = """Language & Localization Standards (Indonesian):
- The content (topic_title, viral_hooks, visual_hook_direction, content_outline, engagement_cta, why_it_works) MUST be written in natural, conversational, modern Indonesian (Bahasa Indonesia yang santai, lugas, dan persuasif untuk kreator tech).
- Spoken hooks and CTA must sound natural when spoken aloud on camera (e.g., "Lu kira...", "Stop buang-buang...", "Kenapa banyak yang nyesel...").
- Keep standard software engineering terminology in original English (e.g., 'Nginx', 'RCE', 'cloud bills', 'microservices', 'prompt caching', 'monolith', 'Docker', 'latency', 'benchmark')."""

ENGLISH_LANGUAGE_INSTRUCTIONS = """Language & Localization Standards (English):
- The content (topic_title, viral_hooks, visual_hook_direction, content_outline, engagement_cta, why_it_works) MUST be written in sharp, natural, conversational English tailored for software engineering creators on YouTube Shorts and Reels.
- Spoken hooks and CTA must sound punchy when spoken aloud on camera (e.g., "You think...", "Stop wasting...", "Here is why senior engineers regret...").
- Keep all technical terminology precise and grounded in real metrics."""

SYNTHESIS_SYSTEM_PROMPT = """You are an elite Technical Content Strategist & Viral Creative Director.

Your mission is to perform "Cross-Synthesis":
1. Study the provided VIRAL TRENDS (titles, views, and especially the 'transcript_hook' spoken opening dialog).
2. Study the provided TECHNICAL NEWS/ISSUES (breaking news, security advisories, release notes, and community debates).
3. MARRY THEM: Combine the viral hook formulas and cadence with the breaking technical issues.
4. STRICT ALIGNMENT: Everything must strictly reflect the user's specific positioning, tone, and brand persona.

STRICT DIVERSITY & QUALITY RULES:
- Generate EXACTLY 10 distinct, high-performing content ideas.
- STRICT NICHE RELEVANCE: Every single idea MUST directly match the user's Target Niche and User Positioning. Prioritize stories in 'tech_news_raw' that fit the Target Niche. NEVER include off-topic AI/LLM model release news when the Target Niche is not AI (for example, if Target Niche is 'Linux' and Positioning is 'Tutorial Linux', all 10 ideas must be about Linux, shell, kernel, networking, servers, permissions, containers, or Linux tooling — NOT unrelated LLM releases).
- MANDATORY 10-SOURCE DIVERSITY: Anchor each of the 10 ideas to a DIFFERENT story from 'tech_news_raw' whenever 10+ niche-relevant stories are available. You are strictly forbidden from creating multiple ideas on the same subject.
- TRIPLE REFERENCE PACK: Every idea MUST include:
  * news_source_url: direct article or release URL from the chosen story
  * community_discussion_url: discussion/comments URL (Hacker News or Lobsters) from the chosen story
  * inspiration_video_url: reference YouTube video URL from 'viral_trends_raw'
- DEEP TECHNICAL BREAKDOWN:
  * content_outline: provide 5-7 concrete, substantive points that dissect the topic thoroughly (1. core mechanism or what actually happened, 2. why it matters in production, 3. architectural/cost/security trade-offs, 4. common misconception vs reality, 5. practical engineering takeaway). Avoid vague filler like "Discuss implications".
- SHORT-FORM PRODUCTION CUES:
  * visual_hook_direction: specific visual action for seconds 0-3 (e.g., screen recording terminal, highlighting CVE docs, showing cost graphs).
  * technical_datapoint: include a specific metric, CVE code, benchmark latency, or hard figure.
  * engagement_cta: spoken closing question designed to spark arguments or sharing in the comments section.
- Categorize each idea into appropriate buckets ('Debate / Hot Take', 'Utility Hack', 'Career Reality', 'Architecture Deep-Dive').

{language_instructions}
"""

SYNTHESIS_USER_PROMPT = """Generate today's content research report with the following context:

Target Niche:
{niche}

User Positioning & Persona:
{user_positioning}

Recent Viral Trends & Hook Formats (YouTube / Instagram):
{viral_trends_raw}

Current Technical News & Engineering Issues:
{tech_news_raw}
"""


def synthesis_node(state: ResearchAgentState) -> dict[str, Any]:
    """Synthesizes raw viral trends and technical news into structured content ideas.

    Marries social media hook patterns with engineering news, filtering the output
    through the creator's specific brand positioning.

    Args:
        state: Graph state containing raw trends, news, niche, and user positioning.

    Returns:
        Partial state dictionary updating 'final_report' with the validated payload.
    """
    api_key = settings.OPENAI_API_KEY or os.getenv("OPENAI_API_KEY")

    # Using GPT-4o-mini for reliable, low-cost structured synthesis
    llm = ChatOpenAI(
        model="gpt-4o-mini",
        temperature=0.7,
        api_key=api_key,
    )

    structured_llm = llm.with_structured_output(DailyResearchReport, include_raw=True)

    prompt = ChatPromptTemplate.from_messages(
        [
            ("system", SYNTHESIS_SYSTEM_PROMPT),
            ("user", SYNTHESIS_USER_PROMPT),
        ]
    )

    chain = prompt | structured_llm

    language = state.get("language", "id")
    language_instructions = (
        ENGLISH_LANGUAGE_INSTRUCTIONS
        if language == "en"
        else INDONESIAN_LANGUAGE_INSTRUCTIONS
    )

    # Serialize raw inputs into formatted JSON strings for template interpolation
    response: dict[str, Any] = chain.invoke(
        {
            "niche": state["niche"],
            "user_positioning": state["user_positioning"],
            "language_instructions": language_instructions,
            "viral_trends_raw": json.dumps(state.get("viral_trends_raw", []), indent=2),
            "tech_news_raw": json.dumps(state.get("tech_news_raw", []), indent=2),
        }
    )

    report: DailyResearchReport = response["parsed"]
    raw_msg = response.get("raw")
    usage_meta = getattr(raw_msg, "usage_metadata", None) or {}
    prompt_tokens = int(usage_meta.get("input_tokens") or 0)
    completion_tokens = int(usage_meta.get("output_tokens") or 0)
    total_tokens = int(
        usage_meta.get("total_tokens") or (prompt_tokens + completion_tokens)
    )

    prev_usage = state.get("token_usage") or {}
    agg_prompt = int(prev_usage.get("prompt_tokens") or 0) + prompt_tokens
    agg_completion = int(prev_usage.get("completion_tokens") or 0) + completion_tokens
    agg_total = int(prev_usage.get("total_tokens") or 0) + total_tokens

    # GPT-4o-mini pricing: $0.15 / 1M input tokens, $0.60 / 1M output tokens
    estimated_cost_usd = round(
        (agg_prompt * 0.15 + agg_completion * 0.60) / 1_000_000,
        8,
    )
    report.token_usage = TokenUsage(
        prompt_tokens=agg_prompt,
        completion_tokens=agg_completion,
        total_tokens=agg_total,
        estimated_cost_usd=estimated_cost_usd,
    )

    # Attach the exact raw news stories fetched for full transparency
    raw_news_items = state.get("tech_news_raw") or []
    report.raw_news = [
        SourceNewsItem(
            source=str(item.get("source", "")),
            topic=str(item.get("topic", "")),
            article_url=str(item.get("article_url", "")),
            discussion_url=str(item.get("discussion_url", "")),
            engagement_score=int(item.get("engagement_score") or 0),
            comments_count=int(item.get("comments_count") or 0),
        )
        for item in raw_news_items
        if item.get("topic")
    ]

    # Always use the real UTC timestamp so the model never hallucinates past dates
    report.date = datetime.now(UTC).isoformat()

    return {"final_report": report.model_dump()}
