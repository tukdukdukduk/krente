# International web-design prospect research

This directory is for source-backed Centralee outreach research.

## Scope

- International prospects only; India is excluded from the initial list.
- Prospects are selected using public evidence of senior practice: notable
  client work, awards, published case studies, or an established studio.
- The list may include independent designers and boutique studios. A studio is
  represented by its public business contact, not by scraped personal data.
- Contact fields contain only publicly listed professional channels: business
  email, contact form, website, or public professional profile.
- Age, wealth, family background, and other sensitive traits are not inferred.
  Age is omitted unless the person has explicitly published it and it matters
  to the research.

Each profile should contain:

1. identity and country, with the source used for the location;
2. craft/specialism and evidence of seniority or quality;
3. notable projects and project sources;
4. public professional contact route;
5. a concise Centralee-specific outreach draft;
6. a collection date and confidence notes.

## Collection rules

The collector uses Scrapling's ordinary HTTP fetcher and respects the target
site's access rules. It does not attempt to defeat login walls, paywalls, or
CAPTCHAs. The collector records URLs rather than copying large portions of
source pages.

See `scripts/collect_public_profiles.py` for the reusable extraction helper.

## Agency database

Agent Reach supplies search seeds; Scrapling visits each agency's public site
and same-domain contact/about pages. Results are deduplicated by domain and
upserted into SQLite before CSV export. `agency_type` is a transparent
keyword-based classification from each site's public title and description;
`description` preserves the source text used for it.

Prerequisites: install [Agent Reach](https://github.com/Panniantong/agent-reach),
confirm its Exa channel with `agent-reach doctor`, and install
`scrapling[fetchers]`.

```bash
python scripts/collect_agencies.py \
  --input awwwards-candidates.json \
  --discover "independent award-winning web design agencies official websites" \
  --database agencies.sqlite --output agencies.csv
```

Repeat `--input` or `--discover` to add sources. Re-running refreshes existing
domains instead of creating duplicates. Only public business contact data is
collected; login walls, CAPTCHA bypass, and personal-email guessing are out of
scope.
