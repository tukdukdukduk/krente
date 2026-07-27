"""Discover agency sites with Agent Reach and collect public business emails with Scrapling."""

from __future__ import annotations

import argparse
import csv
import json
import re
import shutil
import sqlite3
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import date
from pathlib import Path
from urllib.parse import unquote, urljoin, urlparse, urlunparse
from urllib.robotparser import RobotFileParser
from urllib.request import urlopen

from scrapling.fetchers import Fetcher


EMAIL_RE = re.compile(r"[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}", re.I)
PHONE_RE = re.compile(r"(?<!\w)(?:\+?\d[\d .()\-]{6,}\d)(?!\w)")
RESULT_RE = re.compile(r"(?:^|\n)Title: (.*?)\nURL: (https?://\S+)", re.S)
CONTACT_WORDS = ("contact", "about", "team", "studio", "imprint", "hello", "get in touch")
SKIP_HOSTS = {
    "awwwards.com", "clutch.co", "designrush.com", "dribbble.com", "facebook.com",
    "instagram.com", "linkedin.com", "themanifest.com", "x.com",
}
BAD_EMAIL_DOMAINS = {"example.com", "example.org", "sentry.io", "wixpress.com"}
BAD_EMAIL_LABELS = {"acme", "brand", "company", "domain", "email", "ejemplo", "goat", "sunrise", "su-marca"}
BAD_EMAIL_SUFFIXES = (".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp", ".js", ".css")
AGENCY_TYPES = {
    "E-commerce / Shopify": ("e-commerce", "ecommerce", "shopify", "commerce"),
    "Creative technology": ("creative technology", "immersive", "interactive", "3d", "motion design"),
    "Digital product / UX": ("digital product", "product design", "ux", "ui/ux", "user experience"),
    "Branding / creative": ("branding", "brand identity", "creative agency", "brand strategy"),
    "Marketing / growth": ("digital marketing", "seo", "performance marketing", "growth marketing"),
    "Web design / development": ("web design", "website design", "web development", "webflow", "wordpress"),
}
CHANNELS = {
    "LinkedIn": ("linkedin.com",),
    "Instagram": ("instagram.com",),
    "Facebook": ("facebook.com", "m.me"),
    "WhatsApp": ("whatsapp.com", "wa.me"),
    "X": ("x.com", "twitter.com"),
    "Telegram": ("t.me", "telegram.me"),
    "Calendly": ("calendly.com",),
}


def host(url: str) -> str:
    return urlparse(url).netloc.lower().removeprefix("www.")


def canonical(url: str) -> str:
    parsed = urlparse(url if "://" in url else f"https://{url}")
    return urlunparse((parsed.scheme or "https", parsed.netloc.lower(), parsed.path or "/", "", "", ""))


def valid_email(value: str) -> bool:
    value = value.lower().strip(".,;:()[]<>{}\\\"'")
    domain = value.rsplit("@", 1)[-1]
    return (
        domain not in BAD_EMAIL_DOMAINS
        and domain.split(".", 1)[0] not in BAD_EMAIL_LABELS
        and not value.endswith(BAD_EMAIL_SUFFIXES)
        and "u003" not in value
        and "%" not in value
        and ".." not in value
    )


def classify(text: str) -> str:
    labels = [label for label, keywords in AGENCY_TYPES.items() if any(word in text.lower() for word in keywords)]
    return ";".join(labels[:3]) or "Digital agency"


def public_phones(text: str) -> set[str]:
    phones = set()
    for value in PHONE_RE.findall(text):
        value = " ".join(value.split()).strip(".-")
        if 7 <= sum(character.isdigit() for character in value) <= 15:
            phones.add(value)
    return phones


def discover(query: str, limit: int) -> list[dict[str, str]]:
    if not shutil.which("mcporter"):
        raise RuntimeError("Agent Reach search is unavailable: install it and run `agent-reach doctor`")
    args = json.dumps({"query": query, "numResults": limit})
    for attempt in range(3):
        result = subprocess.run(
            ["mcporter", "call", "https://mcp.exa.ai/mcp.web_search_exa",
             "--args", args, "--output", "json"],
            capture_output=True, text=True, timeout=90,
        )
        if result.returncode == 0:
            break
    else:
        raise RuntimeError(f"Agent Reach search failed after 3 attempts: {result.stderr.strip()}")
    payload = json.loads(result.stdout)
    text = "\n".join(item.get("text", "") for item in payload.get("content", []))
    return [
        {"name": name.strip(), "website": canonical(url), "source": f"Agent Reach: {query}"}
        for name, url in RESULT_RE.findall(text)
        if host(url) and host(url) not in SKIP_HOSTS
    ]


def load_seeds(paths: list[Path]) -> list[dict[str, str]]:
    seeds: list[dict[str, str]] = []
    for path in paths:
        if path.suffix == ".csv":
            rows = list(csv.DictReader(path.open(encoding="utf-8")))
        elif path.suffix == ".jsonl":
            rows = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
        else:
            rows = json.loads(path.read_text(encoding="utf-8"))
        for row in rows:
            website = row.get("website") or row.get("url")
            if website:
                seeds.append({
                    "name": row.get("name", ""),
                    "website": canonical(website),
                    "source": row.get("source") or row.get("awwwards_profile") or str(path),
                })
    return seeds


def allowed(url: str) -> bool:
    robots = RobotFileParser()
    try:
        with urlopen(urljoin(url, "/robots.txt"), timeout=10) as response:
            robots.parse(line.decode("utf-8", errors="ignore") for line in response.readlines())
        return robots.can_fetch("*", url)
    except Exception:
        return True


def page_signals(url: str) -> tuple[str, str, set[str], set[str], list[str], set[str]]:
    page = Fetcher.get(url, timeout=10, retries=1)
    source = canonical(str(page.url or url))
    text = page.get_all_text()
    emails = {email.lower() for email in EMAIL_RE.findall(text) if valid_email(email)}
    phones = public_phones(text)
    links: list[str] = []
    channels: set[str] = set()
    for anchor in page.css("a"):
        href = unquote(anchor.attrib.get("href", ""))
        label = " ".join(anchor.text.split())
        if href.lower().startswith("mailto:"):
            email = href[7:].split("?", 1)[0]
            if EMAIL_RE.fullmatch(email) and valid_email(email):
                emails.add(email.lower())
        if href.lower().startswith("tel:"):
            phones.update(public_phones(href[4:]))
        absolute = canonical(urljoin(source, href)) if href else ""
        link_host = host(absolute)
        for channel, domains in CHANNELS.items():
            if any(domain in link_host for domain in domains):
                channels.add(f"{channel}: {absolute}")
        if absolute and host(absolute) == host(source) and any(
            word in f"{label} {absolute}".lower() for word in CONTACT_WORDS
        ):
            links.append(absolute)
            if "contact" in f"{label} {absolute}".lower():
                channels.add(f"Contact form: {absolute}")
    title = " ".join(page.css("title").first.text.split()) if page.css("title") else ""
    meta = page.css('meta[name="description"], meta[property="og:description"]')
    description = " ".join(meta.first.attrib.get("content", "").split()) if meta else ""
    return title, description, emails, phones, list(dict.fromkeys(links)), channels


def crawl(seed: dict[str, str], max_pages: int) -> dict[str, str]:
    website = canonical(seed["website"])
    if not allowed(website):
        return {
            **seed, "website": website, "emails": "", "phones": "", "communication": "", "contact_pages": "",
            "agency_type": classify(seed.get("name", "")), "description": "", "status": "robots_denied", "error": "",
            "retrieved_on": date.today().isoformat(),
        }
    queue = [website]
    seen: set[str] = set()
    emails: set[str] = set()
    phones: set[str] = set()
    contact_pages: list[str] = []
    channels: set[str] = set()
    title = seed.get("name", "")
    description = ""
    errors: list[str] = []
    while queue and len(seen) < max_pages:
        url = queue.pop(0)
        if url in seen:
            continue
        seen.add(url)
        try:
            page_title, page_description, found, found_phones, links, found_channels = page_signals(url)
            title = title or page_title
            description = description or page_description
            emails.update(found)
            phones.update(found_phones)
            channels.update(found_channels)
            if url != website:
                contact_pages.append(url)
            queue.extend(link for link in links if link not in seen)
        except Exception as exc:
            errors.append(f"{url}: {exc}")
    return {
        **seed,
        "name": title,
        "website": website,
        "agency_type": classify(f"{title} {description}"),
        "description": description,
        "emails": ";".join(sorted(emails)),
        "phones": ";".join(sorted(phones)),
        "communication": " | ".join(sorted(channels)),
        "contact_pages": ";".join(contact_pages),
        "status": "ok" if not errors or emails else "error",
        "error": " | ".join(errors),
        "retrieved_on": date.today().isoformat(),
    }


def save(rows: list[dict[str, str]], database: Path, output: Path) -> None:
    database.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(database) as connection:
        connection.execute("""CREATE TABLE IF NOT EXISTS agencies (
            website TEXT PRIMARY KEY, name TEXT, agency_type TEXT, description TEXT, emails TEXT, phones TEXT, communication TEXT, contact_pages TEXT,
            source TEXT, status TEXT, error TEXT, retrieved_on TEXT
        )""")
        columns = {row[1] for row in connection.execute("PRAGMA table_info(agencies)")}
        for column in ("agency_type", "description", "phones", "communication"):
            if column not in columns:
                connection.execute(f"ALTER TABLE agencies ADD COLUMN {column} TEXT NOT NULL DEFAULT ''")
        connection.executemany("""INSERT INTO agencies
            (website, name, agency_type, description, emails, phones, communication, contact_pages, source, status, error, retrieved_on)
            VALUES (:website, :name, :agency_type, :description, :emails, :phones, :communication, :contact_pages, :source, :status, :error, :retrieved_on)
            ON CONFLICT(website) DO UPDATE SET name=excluded.name, agency_type=excluded.agency_type,
            description=excluded.description, emails=excluded.emails, phones=excluded.phones,
            communication=excluded.communication,
            contact_pages=excluded.contact_pages, source=excluded.source, status=excluded.status,
            error=excluded.error, retrieved_on=excluded.retrieved_on""", rows)
        exported = connection.execute(
            "SELECT website,name,agency_type,description,emails,phones,communication,contact_pages,source,status,error,retrieved_on FROM agencies ORDER BY name"
        ).fetchall()
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("w", newline="", encoding="utf-8") as file:
        writer = csv.writer(file)
        writer.writerow(("website", "name", "agency_type", "description", "emails", "phones", "communication", "contact_pages", "source", "status", "error", "retrieved_on"))
        writer.writerows(exported)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", type=Path, action="append", default=[])
    parser.add_argument("--discover", action="append", default=[])
    parser.add_argument("--limit", type=int, default=20)
    parser.add_argument("--max-pages", type=int, default=5)
    parser.add_argument("--workers", type=int, default=5)
    parser.add_argument("--max-agencies", type=int, default=0, help="stop after this many unique domains")
    parser.add_argument("--skip-existing", action="store_true", help="only crawl domains not already in --database")
    parser.add_argument("--target-total", type=int, default=0, help="stop after the database reaches this many rows")
    parser.add_argument("--checkpoint", type=int, default=25, help="save completed rows this often")
    parser.add_argument("--database", type=Path, default=Path("agencies.sqlite"))
    parser.add_argument("--output", type=Path, default=Path("agencies.csv"))
    args = parser.parse_args()
    seeds = load_seeds(args.input)
    for query in args.discover:
        seeds.extend(discover(query, args.limit))
    unique = {host(seed["website"]): seed for seed in seeds if host(seed["website"])}
    if not unique:
        raise SystemExit("provide --input FILE and/or --discover QUERY")
    selected = list(unique.values())[:args.max_agencies or None]
    existing_count = 0
    if args.skip_existing or args.target_total:
        with sqlite3.connect(args.database) as connection:
            try:
                existing = {host(row[0]) for row in connection.execute("SELECT website FROM agencies")}
                existing_count = connection.execute("SELECT count(*) FROM agencies").fetchone()[0]
            except sqlite3.OperationalError:
                existing = set()
        selected = [seed for seed in selected if host(seed["website"]) not in existing]
    if args.target_total:
        selected = selected[:max(args.target_total - existing_count, 0)]
    rows = []
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        jobs = {pool.submit(crawl, seed, args.max_pages): seed for seed in selected}
        for index, job in enumerate(as_completed(jobs), 1):
            seed = jobs[job]
            try:
                rows.append(job.result())
            except Exception as exc:
                rows.append({**seed, "emails": "", "phones": "", "communication": "", "contact_pages": "", "status": "error",
                             "agency_type": classify(seed.get("name", "")), "description": "", "error": str(exc),
                             "retrieved_on": date.today().isoformat()})
            print(f"[{index}/{len(jobs)}] {seed['website']}", file=sys.stderr)
            if index % args.checkpoint == 0:
                save(rows, args.database, args.output)
                rows.clear()
    save(rows, args.database, args.output)
    print(json.dumps({"agencies": len(rows), "with_email": sum(bool(row["emails"]) for row in rows),
                      "database": str(args.database), "csv": str(args.output)}))


if __name__ == "__main__":
    main()
