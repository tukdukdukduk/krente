"""Extract public business contact signals from a small, curated URL list.

This is deliberately a helper, not an indiscriminate directory harvester.
Keep the input list curated and review every generated profile before outreach.
"""

from __future__ import annotations

import json
import re
import sys
from datetime import date
from urllib.parse import urljoin, urlparse

from scrapling.fetchers import Fetcher


EMAIL_RE = re.compile(r"[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}", re.I)
CONTACT_WORDS = ("contact", "hello", "inquire", "get in touch", "book a call")


def clean(value: str) -> str:
    return re.sub(r"\s+", " ", value or "").strip()


def extract(url: str) -> dict[str, object]:
    page = Fetcher.get(url, timeout=20)
    source = page.url or url
    html = page.body.decode("utf-8", errors="ignore")
    links: list[dict[str, str]] = []
    for anchor in page.css("a"):
        href = anchor.attrib.get("href", "")
        label = clean(anchor.text)
        if not href:
            continue
        absolute = urljoin(source, href)
        if urlparse(absolute).netloc != urlparse(source).netloc:
            continue
        if any(word in f"{label} {absolute}".lower() for word in CONTACT_WORDS):
            links.append({"label": label, "url": absolute})

    emails = sorted(set(EMAIL_RE.findall(html)))
    title = clean(page.css("title").first.text if page.css("title") else "")
    description = ""
    meta = page.css('meta[name="description"]')
    if meta:
        description = clean(meta.first.attrib.get("content", ""))

    return {
        "url": source,
        "retrieved_on": date.today().isoformat(),
        "title": title,
        "description": description,
        "public_business_emails": emails,
        "contact_routes": links[:10],
    }


if __name__ == "__main__":
    if len(sys.argv) < 2:
        raise SystemExit("usage: collect_public_profiles.py URL [URL ...]")
    for target in sys.argv[1:]:
        try:
            print(json.dumps(extract(target), ensure_ascii=False))
        except Exception as exc:  # keep a batch running when one site fails
            print(json.dumps({"url": target, "error": str(exc)}))
