# Unit Economics

Date: 2026-07-05

This document defines the first unit economics model for Centralee. Numbers are
working assumptions and should be updated after real usage and payment data.

## Economic Model

Centralee is a subscription SaaS product.

Primary revenue:

- monthly subscriptions
- annual subscriptions

Possible later revenue:

- payment processing markup
- paid templates
- AI usage add-ons
- team seats
- premium support

Do not depend on payment processing markup at launch.

## Target Metrics

| Metric | Target | Notes |
|---|---:|---|
| Main ARPA | $24-$29/month | Annual Pro should land around this range. |
| Starter ARPA | $12-$15/month | Must stay self-serve. |
| Studio ARPA | $49-$59/month | Later tier. |
| Gross margin | 80%+ | Possible if support and infrastructure stay controlled. |
| Monthly logo churn | Under 5% | Solo freelancers churn; annual plans help. |
| CAC payback | Under 6 months early | Organic/content/community should carry early acquisition. |
| LTV:CAC | 3:1+ | Useful once paid acquisition begins. |

## Cost Categories

Fixed costs:

- domain and DNS
- Cloudflare platform plan
- Firebase project
- email provider account
- monitoring/logging
- design/development tools

Variable costs:

- subscription payment processing
- transactional email
- file/image storage and bandwidth
- Firestore reads/writes/storage
- Worker/API usage
- support time
- AI usage if added later

Pass-through costs:

- Stripe/Razorpay invoice payment processing fees
- client payment method fees
- bank transfer fees

## Per-Account Cost Model

Working estimate for one active Pro workspace:

| Cost Item | Low | High | Notes |
|---|---:|---:|---|
| Subscription payment processing | $1.00 | $1.50 | Depends on billing provider and region. |
| Cloudflare/API allocation | $0.05 | $0.50 | Low for normal SaaS usage. |
| Firestore reads/writes/storage | $0.05 | $1.00 | Depends on dashboard polling and list usage. |
| Transactional email | $0.01 | $0.25 | Low unless reminders become heavy. |
| Image/file storage | $0.01 | $0.50 | Low if only avatars and light document assets. |
| Support time allocation | $1.00 | $5.00 | Biggest controllable cost. |
| Total estimated COGS | $2.12 | $8.75 | Excludes founder engineering time. |

At $29/month Pro, target 80%+ gross margin. Starter must be limited and
self-serve because support can destroy margin quickly.

## Acquisition Economics

Early acquisition should rely on low-CAC channels:

- SEO pages
- comparison pages
- templates
- freelancer communities
- founder outreach
- customer interviews
- product-led referrals through client-facing links

Avoid paid ads until onboarding converts, activation is measurable, churn is
understood, and pricing is validated.

## LTV Model

```txt
LTV = ARPA x Gross Margin / Monthly Churn
```

| ARPA | Gross Margin | Monthly Churn | LTV |
|---:|---:|---:|---:|
| $15 | 75% | 8% | $141 |
| $29 | 80% | 5% | $464 |
| $29 | 85% | 3% | $822 |
| $49 | 85% | 3% | $1,388 |

Low ARPA plus high churn cannot support paid acquisition. Annual plans matter
because they improve cash flow and retention.

## Decisions

- Price around Pro economics.
- Keep Starter limited.
- Use annual plans to improve cash flow.
- Pass payment processing fees through.
- Delay AI and heavy storage features until usage limits are clear.
- Treat support time as a real COGS line, even when founder-led.

## Sources

- [Cloudflare Workers Pricing](https://developers.cloudflare.com/workers/platform/pricing/)
- [Cloudflare Pages Pricing](https://pages.cloudflare.com/)
- [Firebase Pricing](https://firebase.google.com/pricing)
- [ImageKit Pricing](https://imagekit.io/pricing/)
- [ZeptoMail Pricing](https://www.zoho.com/zeptomail/pricing.html)
- [Brevo Pricing](https://www.brevo.com/pricing/)
- [Stripe Pricing](https://stripe.com/pricing)
