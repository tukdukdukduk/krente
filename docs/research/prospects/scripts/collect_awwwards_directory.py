"""Collect a review queue from Awwwards' public directory.

The result is a candidate queue only. It is not an endorsement and must be
validated against the prospect's own site before a profile or message is used.
"""

from __future__ import annotations

import json
import sys
from contextlib import redirect_stdout
from io import StringIO
from urllib.parse import urljoin, urlparse

from scrapling.fetchers import DynamicFetcher


SKIP = {
    "/directory/", "/academy/", "/jobs/", "/market/", "/pro",
    "/websites/", "/collections/", "/elements/", "/about-us/",
    "/contact-us/", "/faqs/", "/cookies-policy/", "/terms/",
    "/privacy-policy/", "/directory/search/", "/jobs/search/",
}


def collect(pages: int) -> list[dict[str, str]]:
    seen: set[str] = set()
    candidates: list[dict[str, str]] = []
    for page_no in range(1, pages + 1):
        url = f"https://www.awwwards.com/directory/?page={page_no}&text=Full-Service%20Agency"
        # Scrapling's progress logger writes to stdout; keep the JSON stream
        # machine-readable for downstream processing.
        try:
            with redirect_stdout(StringIO()):
                page = DynamicFetcher.fetch(url, headless=True, network_idle=True)
        except Exception as exc:
            print(f"warning: page {page_no} failed: {exc}", file=sys.stderr)
            continue
        anchors = page.css("a")
        for index, anchor in enumerate(anchors):
            href = anchor.attrib.get("href", "")
            name = " ".join(anchor.text.split())
            if not href.startswith("/") or href in SKIP or not name:
                continue
            profile = urljoin(url, href)
            if urlparse(profile).path.rstrip("/") in {"", "/directory"}:
                continue
            profile_path = urlparse(profile).path.rstrip("/")
            if any(profile_path == path.rstrip("/") or profile_path.startswith(path.rstrip("/") + "/") for path in SKIP):
                continue
            if profile in seen or index + 1 >= len(anchors):
                continue
            next_anchor = anchors[index + 1]
            next_href = next_anchor.attrib.get("href", "")
            if not next_href.startswith(("http://", "https://")):
                continue
            seen.add(profile)
            candidates.append({
                "name": name,
                "awwwards_profile": profile,
                "website": next_href,
                "directory_page": str(page_no),
            })
            if len(candidates) >= 200:
                return candidates
    return candidates


if __name__ == "__main__":
    pages = int(sys.argv[1]) if len(sys.argv) > 1 else 10
    print(json.dumps(collect(pages), ensure_ascii=False, indent=2))
