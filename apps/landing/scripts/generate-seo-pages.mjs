import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, "../public");
const siteUrl = "https://centralee.com";
const signupUrl = "https://app.centralee.com/signup";

const pageGroups = [
  {
    key: "product",
    title: "Product",
    description: "Core product and feature pages for serious freelancers.",
    pages: [
      page("/product", "Freelance Business Management Software", "Run your CRM, projects, invoices, contracts, meetings, and client operations from one calm freelancer workspace.", "product", ["freelance business management software", "freelance operating system", "all-in-one freelancer platform"]),
      page("/product/crm", "Freelance CRM Software", "Track leads, active clients, pipeline stages, notes, balances, and next steps without scattered spreadsheets.", "product"),
      page("/product/lead-capture", "Lead Capture for Freelancers", "Capture inquiries, tag sources, qualify demand, and move serious prospects into a clean sales pipeline.", "product"),
      page("/product/invoices", "Invoice Software for Freelancers", "Create invoices, track due dates, log payment status, and reduce revenue leakage across client work.", "product"),
      page("/product/contracts", "Contract Software for Freelancers", "Keep proposals, service agreements, signatures, and client approvals close to the work they govern.", "product"),
      page("/product/project-tracking", "Project Management for Freelancers", "Manage project stages, deadlines, tasks, and delivery details without switching across five tools.", "product"),
      page("/product/money-tracking", "Freelance Income Tracking", "Monitor expected revenue, paid invoices, overdue balances, and business health in one operating layer.", "product"),
      page("/product/payments", "Payment Tracking for Freelancers", "Give clients clear payment methods, document paid states, and keep collections visible without awkward follow-up.", "product"),
      page("/product/meetings", "Meeting Management for Freelancers", "Accept meeting requests, keep scheduling connected to projects, and centralize client communication context.", "product"),
      page("/product/client-links", "Client Portal Links for Freelancers", "Share one clean place for project links, documents, updates, and approvals instead of hunting through old messages.", "product"),
      page("/product/email-communication", "Email Communication for Freelancers", "Keep important client conversations tied to delivery and billing workflows instead of losing context in inbox sprawl.", "product"),
      page("/product/proposals", "Proposal Software for Freelancers", "Draft proposals that move cleanly into contracts, project setup, and billing when the client says yes.", "product"),
      page("/product/retainers", "Retainer Management Software", "Handle monthly retainers, recurring scopes, and ongoing client delivery with less admin overhead.", "product")
    ]
  },
  {
    key: "solutions",
    title: "Solutions",
    description: "Persona pages for high-value solo professionals and solo agencies.",
    pages: [
      page("/solutions", "Freelancer Solutions", "See how Centralee fits consultants, developers, designers, marketers, copywriters, fractional operators, and solo agencies.", "solutions"),
      page("/solutions/consultants", "Client Management Software for Consultants", "Run discovery, onboarding, retainers, invoices, and client delivery in one operating system for consultants.", "solutions"),
      page("/solutions/freelance-developers", "Freelance Developer CRM and Operations", "Manage software projects, change requests, scope, invoices, and client updates without chaos.", "solutions"),
      page("/solutions/designers", "Design Business Software for Freelancers", "Keep client approvals, proposals, retainers, and asset requests organized across active design work.", "solutions"),
      page("/solutions/marketers", "Marketing Consultant Workflow Software", "Centralize campaign work, retainers, reporting touchpoints, and client communication for marketing freelancers.", "solutions"),
      page("/solutions/copywriters", "Copywriter Client Management Software", "Organize briefs, revisions, approvals, retainers, and invoices from one quiet workspace.", "solutions"),
      page("/solutions/fractional-operators", "Business Management for Fractional Operators", "A clean system for fractional CMOs, COOs, and strategic operators juggling multiple client accounts.", "solutions"),
      page("/solutions/solo-agencies", "Solo Agency Management Software", "Move from freelancer mode to solo agency operations with cleaner systems for delivery and revenue.", "solutions")
    ]
  },
  {
    key: "use-cases",
    title: "Use Cases",
    description: "Operational pages around high-intent workflows.",
    pages: [
      page("/use-cases", "Freelancer Use Cases", "Explore how Centralee supports onboarding, retainers, invoicing, payments, portals, and client workflow automation.", "use-cases"),
      page("/use-cases/retainer-management", "Retainer Management for Freelancers", "Track ongoing scopes, monthly delivery, hours, and recurring invoices for retainer clients.", "use-cases"),
      page("/use-cases/client-onboarding", "Client Onboarding Software for Consultants", "Standardize onboarding, collect assets, define communication rules, and start projects professionally.", "use-cases"),
      page("/use-cases/proposal-to-payment", "Proposal to Payment Workflow", "Connect proposal approval, contracts, project setup, invoicing, and payment tracking without re-entering data.", "use-cases"),
      page("/use-cases/freelance-agency-ops", "Freelance Agency Operating System", "Run a lean solo agency with clearer systems for leads, retainers, delivery, and cash flow.", "use-cases"),
      page("/use-cases/consultant-workflow-automation", "Consultant Client Workflow Automation", "Reduce admin overhead across sales, delivery, and billing for B2B consulting work.", "use-cases"),
      page("/use-cases/global-freelancer-ops", "Global Freelancer Business Management", "Operate across markets with one workspace for leads, projects, contracts, and invoices.", "use-cases"),
      page("/use-cases/high-ticket-client-management", "High-Ticket Client Management Software", "Support larger retainers and higher-stakes client work with cleaner internal controls.", "use-cases")
    ]
  },
  {
    key: "compare",
    title: "Comparisons",
    description: "Commercial comparison pages for active tool evaluators.",
    pages: [
      page("/compare", "Centralee Comparisons", "Compare Centralee against popular freelancer business tools and see where a calmer operating system wins.", "compare"),
      page("/compare/honeybook-alternatives", "HoneyBook Alternatives", "Evaluate quieter, workflow-first alternatives for serious freelancers and solo agencies.", "compare"),
      page("/compare/moxie-alternatives", "Moxie Alternatives", "Compare Centralee with other all-in-one freelancer tools for high-ticket B2B work.", "compare"),
      page("/compare/bonsai-alternatives", "Bonsai Alternatives", "See how Centralee differs from broader business management suites built for larger team motion.", "compare"),
      page("/compare/plutio-alternatives", "Plutio Alternatives", "Compare all-in-one freelancer platforms with an eye on simplicity, control, and client operations.", "compare"),
      page("/compare/indy-alternatives", "Indy Alternatives", "A comparison for freelancers who want more operational depth as client complexity grows.", "compare"),
      page("/compare/dubsado-alternatives", "Dubsado Alternatives", "Explore a more B2B-oriented alternative for consultants, developers, and solo operators.", "compare"),
      page("/compare/freelancer-crm-software", "Best CRM Software for Freelancers", "A practical comparison framework for evaluating freelancer CRM and business management tools.", "compare"),
      page("/compare/bonsai-vs-honeybook-vs-dubsado", "Bonsai vs HoneyBook vs Dubsado", "A side-by-side comparison of major freelancer business platforms and where Centralee fits.", "compare")
    ]
  },
  {
    key: "resources",
    title: "Resources",
    description: "Top-of-funnel educational pages and evergreen content.",
    pages: [
      page("/resources", "Freelancer Resources", "Guides, calculators, templates, and operational content for serious freelancers and consultants.", "resources"),
      page("/resources/billable-hours-calculator", "Billable Hours Calculator", "Estimate required billable output, client capacity, and workload targets for your freelance business.", "resources"),
      page("/resources/freelance-business-workflow-template", "Freelance Business Workflow Template", "A simple operating workflow for moving leads to invoices without losing context.", "resources"),
      page("/resources/client-onboarding-checklist", "Freelance Client Onboarding Checklist", "Use a proven checklist to collect assets, align scope, and start client projects cleanly.", "resources"),
      page("/resources/track-income-and-expenses", "How to Track Freelance Income and Expenses", "A practical guide to managing freelance cash flow, invoice status, and operating visibility.", "resources"),
      page("/resources/manage-freelance-clients", "How to Manage Freelance Clients", "A better system for active clients, communication rules, project visibility, and billing.", "resources"),
      page("/resources/run-freelance-business-like-agency", "How to Run a Freelance Business Like an Agency", "Operational habits and tooling for freelancers growing into an agency-style delivery model.", "resources"),
      page("/resources/consultant-client-workflow", "Consultant Client Workflow Guide", "Build a repeatable workflow for sales, onboarding, delivery, and payment collection.", "resources"),
      page("/resources/retainer-pricing-guide", "Retainer Pricing Guide", "Set up retainers that support recurring revenue and healthier client boundaries.", "resources")
    ]
  },
  {
    key: "templates",
    title: "Templates",
    description: "Template-style pages mapped to SEO demand and product fit.",
    pages: [
      page("/templates", "Freelance Templates", "Template pages for contracts, proposals, invoices, onboarding, scopes, and retainers.", "templates"),
      page("/templates/freelance-contract-template", "Freelance Contract Template", "A contract template structure covering scope, payment terms, IP, revisions, and termination.", "templates"),
      page("/templates/freelance-proposal-template", "Freelance Proposal Template", "A proposal template built for serious B2B freelancers and consultants.", "templates"),
      page("/templates/freelance-invoice-template", "Freelance Invoice Template", "A clean invoice template with due dates, payment instructions, and service clarity.", "templates"),
      page("/templates/client-onboarding-template", "Client Onboarding Template", "A reusable onboarding structure for collecting assets, access, contacts, and kickoff details.", "templates"),
      page("/templates/change-order-template", "Change Order Template", "Protect margins with a simple process for out-of-scope work and approval.", "templates"),
      page("/templates/retainer-agreement-template", "Retainer Agreement Template", "A template for monthly service retainers with scope, cadence, and rollover rules.", "templates"),
      page("/templates/statement-of-work-template", "Statement of Work Template", "A statement of work outline for consulting, delivery, timeline, and responsibilities.", "templates"),
      page("/templates/project-kickoff-template", "Project Kickoff Template", "Align scope, owners, timelines, and communication before active delivery begins.", "templates"),
      page("/templates/client-portal-template", "Client Portal Template", "A suggested structure for project links, milestones, files, and approvals.", "templates")
    ]
  },
  {
    key: "guides",
    title: "Guides",
    description: "Longer-form evergreen pages for operational education.",
    pages: [
      page("/guides", "Freelancer Guides", "Long-form operational guides for high-value freelancers and solo service businesses.", "guides"),
      page("/guides/freelance-crm-guide", "Freelance CRM Guide", "What a freelancer CRM should track, why spreadsheets fail, and how to centralize client data.", "guides"),
      page("/guides/client-management-guide", "Client Management Guide for Freelancers", "A guide to clean client operations from first inquiry to final payment.", "guides"),
      page("/guides/consulting-retainer-guide", "B2B Consulting Retainer Guide", "Structure retainers, delivery rules, payment cadence, and client boundaries for consulting work.", "guides"),
      page("/guides/fractional-operator-systems", "Systems for Fractional Operators", "An operating model for managing several executive-style client relationships at once.", "guides"),
      page("/guides/freelance-agency-systems", "Solo Agency Systems Guide", "What changes operationally when a freelancer begins selling like a small agency.", "guides"),
      page("/guides/scope-creep-prevention", "Scope Creep Prevention Guide", "Use agreements, workflows, and change orders to protect margin in project work.", "guides")
    ]
  },
  {
    key: "company",
    title: "Company",
    description: "Core utility and trust pages linked in the landing footer.",
    pages: [
      page("/pricing", "Centralee Pricing", "Simple pricing language for a freelancer operating system built around serious solo work.", "company"),
      page("/privacy", "Centralee Privacy", "Privacy information for visitors using the public Centralee marketing site.", "company"),
      page("/terms", "Centralee Terms", "General terms for accessing the Centralee public website and related materials.", "company"),
      page("/security", "Centralee Security", "Security overview for the Centralee public marketing presence and application boundaries.", "company")
    ]
  }
];

const allPages = pageGroups.flatMap((group) => group.pages);
const pageMap = new Map(allPages.map((pageItem) => [pageItem.slug, pageItem]));

const featuredHomeLinks = [
  "/product",
  "/product/crm",
  "/solutions/consultants",
  "/solutions/freelance-developers",
  "/use-cases/retainer-management",
  "/compare/honeybook-alternatives",
  "/templates/freelance-contract-template",
  "/resources/billable-hours-calculator"
].map((slug) => pageMap.get(slug));

await mkdir(publicDir, { recursive: true });
await writeFile(path.join(publicDir, "seo.css"), buildCss(), "utf8");
await writeFile(path.join(publicDir, "robots.txt"), buildRobots(), "utf8");
await writeFile(path.join(publicDir, "sitemap.xml"), buildSitemap(allPages), "utf8");
await writeFile(
  path.join(publicDir, "seo-catalog.json"),
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      groups: pageGroups.map((group) => ({
        key: group.key,
        title: group.title,
        description: group.description,
        pages: group.pages.map(({ slug, title, description }) => ({ slug, title, description }))
      })),
      featuredHomeLinks: featuredHomeLinks.filter(Boolean)
    },
    null,
    2
  ),
  "utf8"
);

for (const group of pageGroups) {
  for (const pageItem of group.pages) {
    const outputDir = path.join(publicDir, pageItem.slug.replace(/^\//, ""));
    await mkdir(outputDir, { recursive: true });
    await writeFile(path.join(outputDir, "index.html"), renderPage(pageItem, group), "utf8");
  }
}

function page(slug, title, summary, group, keywords = []) {
  return {
    slug,
    title,
    summary,
    group,
    keywords,
    bullets: buildBullets(title),
    faqs: buildFaqs(title),
    body: buildBody(title, summary)
  };
}

function buildBullets(title) {
  return [
    `${title} should reduce admin time, not create another dashboard to babysit.`,
    "Serious freelancers need one place for lead context, delivery details, approvals, and billing visibility.",
    "Centralee is positioned for B2B solo professionals who want dependable systems without enterprise bloat."
  ];
}

function buildFaqs(title) {
  return [
    {
      question: `Who should care about ${title.toLowerCase()}?`,
      answer: "Consultants, developers, designers, marketers, fractional operators, and solo agencies managing multiple active client relationships."
    },
    {
      question: "Why not just keep using spreadsheets and inbox search?",
      answer: "Those tools break once you are handling several retainers, multiple stages of work, overdue invoices, approvals, and recurring project communication."
    },
    {
      question: "How does Centralee fit in?",
      answer: "Centralee is meant to centralize operational context so your sales, client, delivery, and money workflows stay connected."
    }
  ];
}

function buildBody(title, summary) {
  return [
    `Serious freelancers do not need more scattered tools. They need ${title.toLowerCase()} that keeps the real operational chain intact from inquiry to payment.`,
    `${summary} This matters most when a solo operator is juggling several clients, recurring retainers, and fast-moving delivery work at the same time.`,
    "The best operating systems remove re-entry, reduce follow-up friction, and make the current state of a client relationship obvious within seconds."
  ];
}

function renderPage(pageItem, group) {
  const related = pickRelated(pageItem);
  const title = `${pageItem.title} | Centralee`;
  const canonical = `${siteUrl}${pageItem.slug}`;
  const description = pageItem.summary;
  const keywords = pageItem.keywords.length ? pageItem.keywords.join(", ") : "freelancer operating system, freelancer business management software";
  const schema = JSON.stringify(
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "Centralee",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: canonical,
      description,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD"
      }
    },
    null,
    0
  );

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta name="keywords" content="${escapeHtml(keywords)}" />
    <meta name="robots" content="index,follow" />
    <link rel="canonical" href="${canonical}" />
    <link rel="stylesheet" href="/seo.css" />
    <link rel="icon" type="image/png" href="/favicon.png" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:image" content="${siteUrl}/logo.png" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <script type="application/ld+json">${schema}</script>
  </head>
  <body>
    <header class="site-shell">
      <div class="topbar">
        <a class="brand" href="/">
          <img src="/logo.png" alt="" />
          <span>Centralee</span>
        </a>
        <nav class="topnav" aria-label="Primary">
          <a href="/product/">Product</a>
          <a href="/solutions/">Solutions</a>
          <a href="/use-cases/">Use Cases</a>
          <a href="/compare/">Comparisons</a>
          <a href="/resources/">Resources</a>
        </nav>
        <a class="cta" href="${signupUrl}">Get started</a>
      </div>
    </header>
    <main class="site-shell">
      <section class="hero">
        <p class="eyebrow">${escapeHtml(group.title)}</p>
        <h1>${escapeHtml(pageItem.title)}</h1>
        <p class="lede">${escapeHtml(pageItem.summary)}</p>
        <div class="hero-actions">
          <a class="cta" href="${signupUrl}">Start free trial</a>
          <a class="ghost" href="/product/">See product pages</a>
        </div>
      </section>
      <section class="content-grid">
        <article class="card card-feature">
          <h2>Why this page matters</h2>
          ${pageItem.body.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}
          <ul class="tick-list">
            ${pageItem.bullets.map((bullet) => `<li>${escapeHtml(bullet)}</li>`).join("")}
          </ul>
        </article>
        <aside class="card sidebar">
          <h2>Best fit</h2>
          <p>Built for consultants, developers, designers, marketers, fractional operators, and solo agencies doing serious client work.</p>
          <h3>Cluster</h3>
          <p>${escapeHtml(group.description)}</p>
          <h3>Next step</h3>
          <p>Use Centralee when the cost of context switching is higher than the cost of one dependable system.</p>
        </aside>
      </section>
      <section class="card">
        <h2>Related pages</h2>
        <div class="link-grid">
          ${related
            .map(
              (relatedPage) => `<a class="link-card" href="${relatedPage.slug}/">
            <strong>${escapeHtml(relatedPage.title)}</strong>
            <span>${escapeHtml(relatedPage.summary)}</span>
          </a>`
            )
            .join("")}
        </div>
      </section>
      <section class="card faq">
        <h2>Frequently asked questions</h2>
        ${pageItem.faqs
          .map(
            (faq) => `<details>
          <summary>${escapeHtml(faq.question)}</summary>
          <p>${escapeHtml(faq.answer)}</p>
        </details>`
          )
          .join("")}
      </section>
    </main>
  </body>
</html>`;
}

function pickRelated(pageItem) {
  const sameGroup = allPages.filter((item) => item.group === pageItem.group && item.slug !== pageItem.slug).slice(0, 3);
  const fromOtherGroups = allPages.filter((item) => item.group !== pageItem.group).slice(0, 3);
  return [...sameGroup, ...fromOtherGroups];
}

function buildSitemap(pages) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages
  .map(
    (pageItem) => `  <url>
    <loc>${siteUrl}${pageItem.slug}</loc>
    <changefreq>weekly</changefreq>
    <priority>${pageItem.slug === "/product" ? "0.9" : "0.7"}</priority>
  </url>`
  )
  .join("\n")}
</urlset>
`;
}

function buildRobots() {
  return `User-agent: *
Allow: /

Sitemap: ${siteUrl}/sitemap.xml
`;
}

function buildCss() {
  return `:root {
  color-scheme: dark;
  --bg: #0c1117;
  --panel: #111923;
  --panel-2: #0f1620;
  --text: #edf2f7;
  --muted: #9fb0c3;
  --line: #223142;
  --accent: #5dd0a5;
  --accent-2: #84c7ff;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: "Geist Variable", ui-sans-serif, system-ui, sans-serif;
  background:
    radial-gradient(circle at top right, rgba(93, 208, 165, 0.18), transparent 24rem),
    radial-gradient(circle at top left, rgba(132, 199, 255, 0.16), transparent 26rem),
    var(--bg);
  color: var(--text);
}

a {
  color: inherit;
  text-decoration: none;
}

.site-shell {
  width: min(1120px, calc(100% - 2rem));
  margin: 0 auto;
}

.topbar {
  min-height: 4.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 0;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  font-weight: 700;
}

.brand img {
  width: 2rem;
  height: 2rem;
}

.topnav {
  display: flex;
  gap: 1.25rem;
  flex-wrap: wrap;
  color: var(--muted);
}

.hero {
  padding: 4rem 0 2rem;
}

.eyebrow {
  margin: 0 0 1rem;
  color: var(--accent);
  font-size: 0.82rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  font-weight: 700;
}

h1,
h2,
h3,
strong,
summary {
  line-height: 1.05;
}

h1 {
  margin: 0;
  max-width: 12ch;
  font-size: clamp(2.75rem, 6vw, 4.75rem);
}

.lede,
p,
li {
  color: var(--muted);
  line-height: 1.7;
}

.lede {
  max-width: 60ch;
  font-size: 1.08rem;
  margin: 1.25rem 0 0;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.875rem;
  margin-top: 1.5rem;
}

.cta,
.ghost {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 2.9rem;
  padding: 0 1rem;
  border-radius: 999px;
  font-weight: 700;
}

.cta {
  background: linear-gradient(135deg, var(--accent), var(--accent-2));
  color: #071018;
}

.ghost {
  border: 1px solid var(--line);
  background: rgba(255, 255, 255, 0.02);
}

.content-grid {
  display: grid;
  gap: 1rem;
  grid-template-columns: minmax(0, 1.6fr) minmax(18rem, 0.8fr);
  margin: 2rem 0 1rem;
}

.card {
  border: 1px solid var(--line);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.03), rgba(255, 255, 255, 0.02));
  border-radius: 1.25rem;
  padding: 1.5rem;
  margin-bottom: 1rem;
}

.card h2 {
  margin-top: 0;
  margin-bottom: 1rem;
  font-size: 1.5rem;
}

.sidebar h3 {
  margin-bottom: 0.5rem;
}

.tick-list {
  padding-left: 1.1rem;
}

.link-grid {
  display: grid;
  gap: 0.875rem;
  grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
}

.link-card {
  border: 1px solid var(--line);
  border-radius: 1rem;
  padding: 1rem;
  background: var(--panel-2);
  display: grid;
  gap: 0.5rem;
}

.link-card span {
  color: var(--muted);
  line-height: 1.5;
}

.faq details {
  border-top: 1px solid var(--line);
  padding: 1rem 0;
}

.faq details:first-of-type {
  border-top: 0;
  padding-top: 0;
}

summary {
  cursor: pointer;
  font-weight: 700;
}

@media (max-width: 900px) {
  .content-grid {
    grid-template-columns: 1fr;
  }

  .topbar {
    align-items: flex-start;
    flex-direction: column;
  }
}
`;
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
