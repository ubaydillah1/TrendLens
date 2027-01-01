from typing import Any, NotRequired, TypedDict


class ResearchAgentState(TypedDict):
    niche: str
    user_positioning: str
    language: str
    search_queries: list[str]
    viral_trends_raw: list[dict[str, Any]]
    tech_news_raw: list[dict[str, Any]]
    token_usage: NotRequired[dict[str, int]]
    final_report: dict[str, Any]
