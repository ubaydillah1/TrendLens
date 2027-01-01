"""Tool for fetching trending technical news, engineering debates, and community discussions."""

from datetime import UTC, datetime, timedelta
import re
from typing import Any

import httpx

HACKER_NEWS_API_URL = "https://hn.algolia.com/api/v1/search"
LOBSTERS_HOTTEST_URL = "https://lobste.rs/hottest.json"

_STOPWORDS = {"and", "or", "the", "for", "with", "tutorial", "engineering", "software", "development", "dev"}


def _extract_niche_keywords(niche: str) -> list[str]:
    tokens = [t.strip().lower() for t in re.split(r"[,&/|]+|\s+", niche) if t.strip()]
    keywords = [t for t in tokens if len(t) >= 2 and t not in _STOPWORDS]
    return keywords


def _matches_niche(text: str, tags: list[str], keywords: list[str]) -> bool:
    if not keywords:
        return True
    haystack = f"{text} {' '.join(tags)}".lower()
    return any(kw in haystack for kw in keywords)


def _append_hn_hits(
    hits: list[dict[str, Any]],
    news_items: list[dict[str, Any]],
    seen_urls: set[str],
    min_points: int,
) -> None:
    for hit in hits:
        points = hit.get("points") or 0
        if points < min_points:
            continue
        title = hit.get("title")
        if not title:
            continue

        object_id = hit.get("objectID")
        discussion_url = f"https://news.ycombinator.com/item?id={object_id}"
        article_url = hit.get("url") or discussion_url
        if discussion_url in seen_urls:
            continue
        seen_urls.add(discussion_url)

        news_items.append(
            {
                "source": "HackerNews",
                "topic": title,
                "article_url": article_url,
                "discussion_url": discussion_url,
                "engagement_score": points,
                "comments_count": hit.get("num_comments") or 0,
            }
        )


def fetch_top_tech_news(
    limit: int = 25,
    min_points: int = 15,
    niche: str = "",
) -> list[dict[str, Any]]:
    """Fetches high-engagement engineering discussions from Hacker News and Lobste.rs.

    When a target niche is provided, prioritizes fresh, niche-relevant stories via
    Hacker News Algolia search and tag/keyword-filtered Lobste.rs stories before
    falling back to general front-page tech news.

    Args:
        limit: Maximum total news stories to return.
        min_points: Minimum upvotes/points threshold for inclusion.
        niche: Optional creator niche to focus the search (e.g., 'Linux', 'Rust').

    Returns:
        List of structured dictionaries containing topic titles, source URLs,
        discussion URLs, and engagement metrics.
    """
    niche_clean = niche.strip()
    keywords = _extract_niche_keywords(niche_clean)
    niche_items: list[dict[str, Any]] = []
    general_items: list[dict[str, Any]] = []
    seen_urls: set[str] = set()

    # 1. If a niche is specified, search Hacker News specifically for fresh niche stories (last 30 days)
    if niche_clean:
        cutoff_30d = int((datetime.now(UTC) - timedelta(days=30)).timestamp())
        queries = [niche_clean]
        if len(keywords) > 1:
            queries.extend(keywords[:2])

        for q in queries:
            try:
                hn_niche_params = {
                    "query": q,
                    "tags": "story",
                    "hitsPerPage": 25,
                    "numericFilters": f"points>={min_points},created_at_i>={cutoff_30d}",
                }
                resp = httpx.get(HACKER_NEWS_API_URL, params=hn_niche_params, timeout=10.0)
                if resp.status_code == 200:
                    _append_hn_hits(
                        resp.json().get("hits", []),
                        niche_items,
                        seen_urls,
                        min_points,
                    )
            except Exception:
                pass

    # 2. Fetch Hacker News front-page debates (filtered into niche vs general)
    try:
        hn_params = {
            "tags": "front_page",
            "hitsPerPage": 25,
        }
        hn_resp = httpx.get(HACKER_NEWS_API_URL, params=hn_params, timeout=10.0)
        if hn_resp.status_code == 200:
            for hit in hn_resp.json().get("hits", []):
                title = hit.get("title") or ""
                target_bucket = (
                    niche_items
                    if keywords and _matches_niche(title, [], keywords)
                    else general_items
                )
                _append_hn_hits([hit], target_bucket, seen_urls, min_points)
    except Exception:
        pass

    # 3. Fetch Lobste.rs senior engineering discussions (filtered into niche vs general)
    try:
        lob_resp = httpx.get(
            LOBSTERS_HOTTEST_URL,
            timeout=10.0,
            headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"},
        )
        if lob_resp.status_code == 200:
            lob_stories = lob_resp.json()
            for story in lob_stories[:20]:
                score = story.get("score") or 0
                title = story.get("title")
                if not title:
                    continue
                discussion_url = story.get("comments_url") or ""
                if discussion_url in seen_urls:
                    continue
                seen_urls.add(discussion_url)

                tags = [str(t) for t in (story.get("tags") or [])]
                item = {
                    "source": "Lobsters",
                    "topic": title,
                    "article_url": story.get("url") or discussion_url,
                    "discussion_url": discussion_url,
                    "engagement_score": score,
                    "comments_count": story.get("comment_count") or 0,
                }
                if keywords and _matches_niche(title, tags, keywords):
                    niche_items.append(item)
                else:
                    general_items.append(item)
    except Exception:
        pass

    niche_items.sort(key=lambda x: x.get("engagement_score", 0), reverse=True)
    general_items.sort(key=lambda x: x.get("engagement_score", 0), reverse=True)

    # Prioritize niche-matched stories; only pad with general stories if niche results are scarce
    if niche_items:
        combined = niche_items[:limit]
        if len(combined) < 10:
            combined.extend(general_items[: limit - len(combined)])
        return combined

    return general_items[:limit]
