"""Enrich an Awwwards candidate queue with public profile project links."""

from __future__ import annotations

import json
import sys
from contextlib import redirect_stdout
from io import StringIO
from urllib.parse import urljoin

from scrapling.fetchers import Fetcher


def enrich(candidate: dict[str, str]) -> dict[str, object]:
    page = Fetcher.get(candidate["awwwards_profile"], timeout=20)
    projects = []
    seen = set()
    for anchor in page.css('a[href*="/sites/"]'):
        href = anchor.attrib.get("href", "")
        absolute = urljoin(candidate["awwwards_profile"], href)
        if absolute in seen:
            continue
        seen.add(absolute)
        label = " ".join(anchor.text.split())
        if label or len(projects) < 12:
            projects.append({"name": label, "url": absolute})
        if len(projects) >= 12:
            break
    return {**candidate, "public_project_sources": projects}


if __name__ == "__main__":
    candidates = json.load(open(sys.argv[1], encoding="utf-8"))
    for candidate in candidates:
        try:
            print(json.dumps(enrich(candidate), ensure_ascii=False))
        except Exception as exc:
            print(json.dumps({**candidate, "error": str(exc)}, ensure_ascii=False))
