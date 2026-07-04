import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, "../public");
const siteUrl = "https://centralee.com";
const signupUrl = "https://app.centralee.com/signup";

const compareRowsByTool = {
  HoneyBook: ["Strong client experience tooling", "Popular with creative and event businesses", "More region-limited than a global-first positioning"],
  Bonsai: ["Broad business suite", "Well known in freelancer search", "Leans wider toward service businesses and teams"],
  Moxie: ["Clear freelancer-first messaging", "Solid feature surface", "Less differentiated around high-ticket B2B operational positioning"],
  Dubsado: ["Strong creative-business audience", "Good onboarding story", "Less naturally aligned to consultants and developers"],
  Plutio: ["All-in-one positioning", "Useful for generalists", "Messaging is less focused on serious B2B solo operations"],
  Indy: ["Simple and affordable", "Good for earlier-stage freelancers", "Less depth for complex retainers and multi-client operations"],
  Centralee: ["Quiet operating-system positioning", "Built around connected client workflows", "Better fit for consultants, developers, and solo agencies"]
};

const contentOverrides = {
  "/product": {
    keywords: [
      "freelance business management software",
      "all-in-one freelancer platform",
      "freelancer operating system",
      "client management software for freelancers"
    ],
    audience: "Serious B2B freelancers who sell retainers, projects, and ongoing advisory work.",
    intent: "Bottom-of-funnel product page for people comparing freelancer business software.",
    sections: [
      section(
        "What serious freelancers actually need from business management software",
        [
          "The best freelance business management software is not just a bundle of disconnected modules. It should connect lead capture, pipeline movement, client records, project delivery, invoices, agreements, and meeting context so the same information does not need to be copied from tool to tool.",
          "That matters most for consultants, developers, marketers, designers, and fractional operators who work on higher-ticket client engagements. Once a solo operator is juggling retainers, payment follow-up, delivery milestones, and multiple buyers inside one client account, fragmented admin starts to cost real money."
        ]
      ),
      section(
        "Where Centralee fits",
        [
          "Centralee is positioned as freelance business management software for serious solo professionals, not a general productivity app. The emphasis is on one quiet operating layer for active client work rather than a stack of templates and separate utilities.",
          "Instead of forcing users to jump between CRM records, invoice status, project updates, contract files, and scheduling messages, Centralee keeps those workflows close together. That creates a clearer operating picture and reduces context switching."
        ]
      ),
      section(
        "Why this keyword is competitive",
        [
          "Freelance business management software is a hard term because the search results are crowded with strong brands like Bonsai, HoneyBook, Dubsado, Plutio, Moxie, and Indy. To compete, a page must do more than repeat the keyword. It has to explain the buying problem, define the type of user it serves, and clarify how the product is meaningfully different.",
          "This page exists to make that distinction clear: Centralee is aimed at B2B freelancers and solo agencies who want dependable operations without enterprise complexity or a stitched-together stack."
        ]
      )
    ],
    bullets: [
      "Connected workflows from inquiry to payment instead of separate tools that only pretend to be all-in-one.",
      "A better fit for consultants, developers, marketers, and fractional operators handling high-value client work.",
      "Operational visibility across CRM, projects, contracts, invoices, payments, and meetings."
    ],
    faqs: [
      faq("What is freelance business management software?", "It is software that helps freelancers run the commercial side of their business, including leads, clients, projects, proposals, contracts, invoices, payments, and scheduling."),
      faq("Who needs a freelancer operating system instead of simple tools?", "Freelancers with several active clients, ongoing retainers, and complex delivery work benefit the most because fragmented admin becomes expensive very quickly."),
      faq("How is Centralee different from generic productivity tools?", "Generic tools can store information, but they usually do not connect the commercial chain from lead to payment. Centralee is positioned around that operational chain.")
    ],
    checklistTitle: "What buyers usually compare on this keyword",
    checklist: [
      "How well the CRM, projects, contracts, invoices, and meetings stay connected",
      "Whether the product is really built for freelancers or stretched from a team-first tool",
      "How clearly the software supports retainers, client onboarding, and payment follow-up",
      "Whether the system reduces admin work instead of adding setup overhead"
    ]
  },
  "/product/crm": {
    keywords: [
      "freelance crm software",
      "b2b freelancer crm",
      "client management software for freelancers"
    ],
    audience: "Freelancers who need a real CRM tied to delivery and billing, not just a contact list.",
    intent: "Commercial page for users evaluating freelancer CRM software.",
    sections: [
      section(
        "A freelancer CRM should do more than store contacts",
        [
          "Many tools call themselves a freelancer CRM when they really offer little more than contact records and a few notes. Serious freelancers need a CRM that keeps deal stage, lead source, buyer context, next actions, client status, and revenue risk visible in one place.",
          "That becomes especially important for consultants and developers managing long sales cycles, proposal revisions, active delivery, and ongoing retainers. A disconnected CRM breaks once the same client spans pipeline, project work, invoice status, and renewal conversations."
        ]
      ),
      section(
        "What Centralee emphasizes in CRM",
        [
          "Centralee treats CRM as the front half of the client operating chain. A lead should not disappear into a spreadsheet and then reappear later as a project, invoice, or meeting thread. The handoff should stay connected.",
          "That means the best-fit user is someone who wants pipeline clarity and client context without maintaining a sales tool on one side and a delivery stack on the other."
        ]
      ),
      section(
        "Why this matters for higher-value client work",
        [
          "High-ticket freelancers often manage multiple stakeholders, moving scopes, renewal signals, and overdue approvals. In that environment, a clean freelance CRM software page has to speak to operational reality, not just promise better organization.",
          "The goal is simple: know which work is serious, which clients need follow-up, which opportunities are active, and what commercial risk exists across the book of business."
        ]
      )
    ],
    bullets: [
      "Lead capture, qualification, and next-step visibility in one place",
      "Client context connected to delivery, agreements, and invoice reality",
      "Better aligned to B2B freelance work than a generic small-business contact manager"
    ],
    checklistTitle: "What a strong freelancer CRM should cover",
    checklist: [
      "Lead source and qualification notes",
      "Pipeline movement and next actions",
      "Client records with active work context",
      "Balance visibility and commercial health signals"
    ]
  },
  "/solutions/consultants": {
    keywords: [
      "client management software for consultants",
      "consultant client workflow automation",
      "business management for consultants"
    ],
    audience: "Independent consultants and advisory operators selling strategy, delivery, and retainers.",
    intent: "Persona page for consultants evaluating operations software.",
    sections: [
      section(
        "Why consultants need a different operating model",
        [
          "Consultants usually sell a mix of diagnosis, advisory work, implementation guidance, and recurring support. That means the system behind the work has to manage more than tasks. It needs to track client context, stakeholder communication, proposal status, invoices, recurring scopes, and the handoff between discovery and delivery.",
          "Generic freelancer messaging often focuses on creators, portfolios, or simple project-based work. This page targets consultants who run several client relationships at once and need a cleaner business operating system."
        ]
      ),
      section(
        "Consultant workflow pain points that make software worth paying for",
        [
          "The common failure points are consistent: leads fall through the cracks, onboarding is improvised, retainers are hard to track, approvals live in email, and invoice follow-up gets delayed because nobody wants to reopen every thread.",
          "Client management software for consultants should make that chain visible from first call to renewal. Otherwise the consultant ends up spending senior-level time on administrative stitching."
        ]
      ),
      section(
        "How Centralee is positioned for consultants",
        [
          "Centralee is built around the idea that a solo consultant or fractional operator needs one calm place for the commercial side of delivery. The ideal outcome is less re-entry, fewer missed follow-ups, and a clearer picture of each account.",
          "That makes it a strong fit for consultants who have outgrown documents, spreadsheets, inbox search, and loose client portals but still do not want a heavyweight enterprise stack."
        ]
      )
    ],
    bullets: [
      "Useful for discovery, onboarding, retainers, delivery, invoicing, and renewals",
      "Better fit for B2B consultant workflows than tools built around creative events or simple portfolios",
      "Designed to make account state obvious without opening ten separate systems"
    ]
  },
  "/solutions/freelance-developers": {
    keywords: [
      "freelance developer crm",
      "software project management for freelancers",
      "freelance developer client management"
    ],
    audience: "Developers who manage software projects, change requests, client communication, and recurring work.",
    intent: "Persona page for commercial developer-tool search intent.",
    sections: [
      section(
        "Freelance developers have both delivery complexity and client complexity",
        [
          "Freelance developers rarely struggle because they cannot ship code. They struggle because software work creates moving scope, technical dependencies, feedback loops, stakeholder approvals, and invoice risk at the same time.",
          "A strong operating system for freelance developers has to support pipeline clarity, project status, change order thinking, invoice follow-up, and a reliable client record. Otherwise the developer is forced to build an operations stack around the actual work."
        ]
      ),
      section(
        "What a better developer workflow looks like",
        [
          "The commercial chain should be obvious: inquiry, qualification, proposal, agreement, kickoff, delivery, milestone communication, invoicing, and follow-up. When those pieces are fragmented, scope creep becomes easier, context gets lost, and overdue payments take longer to resolve.",
          "The more a developer works on fixed-fee builds, retainers, or ongoing product work, the more that operational clarity matters."
        ]
      ),
      section(
        "Why Centralee is relevant here",
        [
          "Centralee aims to give freelance developers one workspace for that chain instead of asking them to improvise it across docs, task apps, spreadsheets, inbox search, and payment reminders.",
          "That is particularly useful for developers selling higher-value B2B work where client coordination matters almost as much as implementation quality."
        ]
      )
    ]
  },
  "/compare/honeybook-alternatives": {
    keywords: [
      "HoneyBook alternatives",
      "best HoneyBook alternative for freelancers",
      "HoneyBook alternative for consultants"
    ],
    audience: "Searchers actively comparing alternatives to HoneyBook.",
    intent: "Commercial comparison page for competitor search traffic.",
    sections: [
      section(
        "Why people search for HoneyBook alternatives",
        [
          "HoneyBook is one of the strongest brands in this category, so anyone searching for HoneyBook alternatives is already high intent. They are not casually browsing. They are usually trying to solve one of three problems: market fit, workflow fit, or operating complexity.",
          "Some buyers want a better fit for consultants and developers instead of event-driven or creative-service positioning. Others want a calmer workflow with less emphasis on broad small-business messaging and more emphasis on connected freelancer operations."
        ]
      ),
      section(
        "Where Centralee can compete",
        [
          "Centralee should not try to win by claiming bigger brand reach. It should win by speaking more directly to serious B2B freelancers: consultants, marketers, developers, solo agencies, and fractional operators who want CRM, projects, agreements, invoices, and meetings tied together.",
          "That gives this page a clear angle. Instead of being another generic roundup, it can explain when HoneyBook is a strong fit and when a quieter freelancer operating system may be better."
        ]
      ),
      section(
        "What to compare before switching",
        [
          "The important questions are practical. Does the tool match your kind of freelance business? Does it support multi-client B2B operations well? Does it keep lead, project, and invoice context connected? Can you see account health quickly without manual stitching?",
          "Those are stronger decision factors than a simple feature checklist because they map to real operating friction."
        ]
      )
    ],
    bullets: [
      "High-intent alternative keyword with buyers already in evaluation mode",
      "Clear angle for consultants, developers, and solo agencies",
      "Strong opportunity to compete on positioning, not just brand size"
    ],
    compareTable: buildCompareTable(["HoneyBook", "Centralee", "Bonsai", "Moxie"]),
    checklistTitle: "When to keep HoneyBook and when to look elsewhere",
    checklist: [
      "Stay with HoneyBook if your workflow already fits its client experience model and market focus",
      "Compare alternatives if you want a stronger B2B freelancer angle",
      "Compare alternatives if your project, CRM, and invoice context still feels fragmented",
      "Compare alternatives if you need calmer operational visibility across several active accounts"
    ]
  },
  "/compare/bonsai-alternatives": {
    keywords: [
      "Bonsai alternatives",
      "best Bonsai alternative for freelancers"
    ],
    audience: "People evaluating alternatives to Bonsai.",
    intent: "Commercial comparison page.",
    sections: [
      section(
        "Why people look for alternatives to Bonsai",
        [
          "Bonsai is a major player in freelancer and service-business software, so alternative searches usually come from buyers who already understand the category and want a better fit. They may want calmer operations, stronger B2B positioning, or a product that feels less stretched across wider team use cases.",
          "That makes this a valuable term if the page clearly explains how tools differ by audience, workflow style, and operational depth."
        ]
      ),
      section(
        "The differentiation opportunity for Centralee",
        [
          "Centralee can compete here by positioning itself as a freelancer operating system for serious solo professionals rather than a broad business-management suite. The page should speak to consultants, developers, marketers, and solo agencies who care about connected workflows and account visibility.",
          "The right comparison is not just feature count. It is whether the product makes the day-to-day commercial chain easier to run."
        ]
      )
    ],
    compareTable: buildCompareTable(["Bonsai", "Centralee", "HoneyBook", "Indy"])
  },
  "/compare/freelancer-crm-software": {
    keywords: [
      "best crm software for freelancers",
      "freelancer crm software",
      "crm for consultants"
    ],
    audience: "People comparing freelancer CRM tools and researching the category.",
    intent: "Commercial round-up style page.",
    sections: [
      section(
        "What separates good freelancer CRM software from generic small-business CRMs",
        [
          "Freelancers do not need a bloated enterprise CRM. They need a system that understands active client work, proposal flow, project visibility, invoice reality, and next-step follow-up without demanding a sales-ops department to maintain it.",
          "That is why the best CRM software for freelancers often sits closer to business management and client operations than a pure sales database."
        ]
      ),
      section(
        "How to evaluate CRM tools in this category",
        [
          "The right tool should help you qualify leads, understand which work is active, track client value, and keep commercial context close to delivery. For B2B freelancers, a CRM that cannot see agreements, invoices, or project state quickly becomes half a system.",
          "This page gives Centralee a way to compete by explaining why connected operations matter more than simply storing more records."
        ]
      )
    ],
    compareTable: buildCompareTable(["Centralee", "HoneyBook", "Bonsai", "Moxie", "Indy"])
  },
  "/templates/freelance-contract-template": {
    keywords: [
      "freelance contract template",
      "freelancer contract template",
      "consulting contract template"
    ],
    audience: "Top-of-funnel searchers looking for a contract template with commercial intent.",
    intent: "Template page that can attract links and feed product signups.",
    sections: [
      section(
        "What a strong freelance contract template should include",
        [
          "A useful freelance contract template needs more than a generic shell. It should help the freelancer define scope, payment schedule, revision boundaries, timeline assumptions, intellectual property terms, confidentiality, liability limits, and termination conditions.",
          "That is especially important for consultants, developers, marketers, and designers doing B2B work. A lightweight one-size-fits-all document tends to fail exactly where expensive client work gets risky."
        ]
      ),
      section(
        "Why contract templates are commercially valuable search terms",
        [
          "People searching for a freelance contract template are often earlier in the funnel than software buyers, but they still represent meaningful intent. They are trying to professionalize how they sell work, protect margin, and avoid ambiguity with clients.",
          "That creates a strong bridge into software that manages proposals, contracts, onboarding, invoices, and client records as one workflow."
        ]
      ),
      section(
        "How Centralee fits around the template",
        [
          "The template is useful on its own, but the bigger operational value comes from connecting agreements to proposal status, project setup, and invoice follow-up. That is the real reason a freelancer eventually looks for an operating system instead of just another document.",
          "This page therefore works best when it teaches the structure of a strong agreement and then points to the larger workflow around it."
        ]
      )
    ],
    checklistTitle: "Clauses most freelancers forget",
    checklist: [
      "Exactly what is in scope and what is not",
      "Payment schedule, deposit terms, and late-payment expectations",
      "Revision policy or change-order process",
      "IP transfer timing and ownership language",
      "Termination rights and final-deliverable handling"
    ]
  },
  "/resources/billable-hours-calculator": {
    keywords: [
      "billable hours calculator",
      "freelance billable hours calculator",
      "consulting utilization calculator"
    ],
    audience: "Freelancers researching utilization, capacity, and pricing decisions.",
    intent: "Tool-style informational page with link potential.",
    sections: [
      section(
        "Why billable hours matter even for value-based freelancers",
        [
          "A billable hours calculator is useful because freelancers still need to understand capacity, margin, and how much of the week can actually be sold. Even when pricing is value-based or retainer-based, utilization reality matters.",
          "The highest-performing solo operators do not just price work well. They also know how much client load they can support before delivery quality, responsiveness, or operational discipline starts to slip."
        ]
      ),
      section(
        "What this page should help people estimate",
        [
          "A good calculator page should help users think through annual income targets, admin time, non-billable work, average client load, and realistic utilization. Those inputs are much more useful than a simplistic hourly-rate formula.",
          "That logic also creates a natural link to operational software, because once utilization and delivery constraints are visible, the value of cleaner systems becomes obvious."
        ]
      )
    ],
    checklistTitle: "Inputs worth thinking through",
    checklist: [
      "Income goal and target margin",
      "Realistic weekly billable capacity",
      "Retainer versus project mix",
      "Admin load and unpaid coordination time"
    ]
  },
  "/pricing": {
    sections: [
      section(
        "Pricing should reflect operating value, not feature clutter",
        [
          "Freelancers looking at pricing pages are usually trying to answer a simple question: will this tool remove enough administrative drag to justify its cost? The answer depends less on a giant feature matrix and more on whether the product makes active client work easier to run.",
          "For Centralee, the positioning is straightforward. The software is meant to earn its keep by reducing context switching, improving client visibility, and tightening the workflow from lead to payment."
        ]
      )
    ],
    bullets: [
      "A pricing page should speak to operating value, not vanity features.",
      "Buyers care most about saved time, reduced leakage, and clearer client control.",
      "The strongest pricing message is usually fit, not volume."
    ]
  },
  "/about": {
    keywords: [
      "Centralee",
      "about Centralee",
      "Centralee freelancer software"
    ],
    audience: "Brand-query searchers and evaluators validating what Centralee is.",
    intent: "Entity and brand understanding page.",
    sections: [
      section(
        "What Centralee is",
        [
          "Centralee is freelance business management software built around one central idea: serious solo professionals need one operating layer for demand, delivery, agreements, billing, and follow-through.",
          "The brand is aimed at consultants, developers, marketers, designers, fractional operators, and lean solo agencies that have outgrown scattered admin tools."
        ]
      ),
      section(
        "Why the brand position matters",
        [
          "The category is crowded with generic all-in-one claims. Centralee is trying to own a narrower and clearer position: the freelancer operating system for high-value B2B client work.",
          "That positioning helps both users and search engines understand what kind of problem the site is meant to solve."
        ]
      )
    ],
    checklistTitle: "What this brand page should clarify",
    checklist: [
      "Who the product is for",
      "What operational problems it solves",
      "How the public site differs from the app host",
      "Why the brand is distinct inside the freelancer software category"
    ]
  },
  "/contact": {
    keywords: [
      "contact Centralee",
      "Centralee support",
      "Centralee contact"
    ],
    audience: "Users and searchers looking for a clear support or contact destination.",
    intent: "Support and contact discovery page.",
    sections: [
      section(
        "How to reach Centralee",
        [
          "For product questions, account questions, and general support, the primary contact route is support@centralee.com.",
          "This page exists as a stable public destination for brand searches, user trust, and support discovery."
        ]
      ),
      section(
        "When people usually visit this page",
        [
          "Contact pages matter for more than direct support. They help search engines understand that the brand has a real support destination and they give users a reliable path when they want to validate legitimacy.",
          "That makes contact information part of brand SERP ownership, not just customer service."
        ]
      )
    ],
    checklistTitle: "Best ways to use this page",
    checklist: [
      "Use it for support and general questions",
      "Link to it from footer, homepage, and structured data",
      "Keep contact details stable and public",
      "Use the same support email consistently across the site"
    ],
    faqs: [
      faq("How do I contact Centralee?", "Email support@centralee.com for product and account questions."),
      faq("Where do I sign up?", "Signup happens at https://app.centralee.com/signup while the marketing site stays on centralee.com."),
      faq("Why have a separate contact page?", "A dedicated contact page helps users and search engines find a stable support destination for the brand.")
    ]
  }
};

const pageGroups = [
  {
    key: "product",
    title: "Product",
    description: "Core product and feature pages for serious freelancers.",
    pages: [
      page("/product", "Freelance Business Management Software", "Run your CRM, projects, invoices, contracts, meetings, and client operations from one calm freelancer workspace.", "product"),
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
      page("/compare/bonsai-vs-honeybook-vs-dubsado", "Bonsai vs HoneyBook vs Dubsado", "A side-by-side comparison of major freelancer business platforms and where Centralee fits.", "compare", {
        compareTable: buildCompareTable(["Bonsai", "HoneyBook", "Dubsado", "Centralee"])
      })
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
      page("/about", "About Centralee", "Learn what Centralee is, who it serves, and how it positions itself in freelancer operations software.", "company"),
      page("/contact", "Contact Centralee", "Reach Centralee support for product, account, and general questions.", "company"),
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
        pages: group.pages.map(({ slug, title, summary }) => ({ slug, title, summary }))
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

function page(slug, title, summary, group, inlineOverrides = {}) {
  const override = contentOverrides[slug] ?? {};
  const details = {
    slug,
    title,
    summary,
    group,
    keywords: [],
    audience: defaultAudience(group),
    intent: defaultIntent(group),
    sections: defaultSections(title, summary, group),
    bullets: defaultBullets(title, group),
    faqs: defaultFaqs(title, group),
    checklistTitle: defaultChecklistTitle(group),
    checklist: defaultChecklist(group),
    compareTable: null,
    ...override,
    ...inlineOverrides
  };

  if (!details.keywords.length) {
    details.keywords = defaultKeywords(title, group);
  }

  return details;
}

function defaultAudience(group) {
  const map = {
    product: "Freelancers comparing software for real client operations.",
    solutions: "A specific freelancer persona looking for a better operating system.",
    "use-cases": "Buyers trying to solve one operational problem well.",
    compare: "Searchers already evaluating alternatives and competitors.",
    resources: "Freelancers researching workflow, pricing, and business operations.",
    templates: "Users who need an asset now and may become software buyers later.",
    guides: "Top and mid-funnel readers trying to improve operational maturity.",
    company: "Visitors validating pricing, trust, and company details."
  };
  return map[group] ?? "Freelancers looking for better operations.";
}

function defaultIntent(group) {
  const map = {
    product: "Bottom-funnel commercial search intent.",
    solutions: "Persona-based commercial intent.",
    "use-cases": "Workflow-specific commercial intent.",
    compare: "Competitor and comparison intent.",
    resources: "Informational intent with conversion potential.",
    templates: "Template intent with strong product adjacency.",
    guides: "Educational intent for higher-consideration readers.",
    company: "Validation and trust intent."
  };
  return map[group] ?? "Search intent around freelance operations.";
}

function defaultKeywords(title, group) {
  const seed = title.toLowerCase();
  const base = [`${seed}`, "freelancer operating system", "freelance business software"];
  if (group === "compare") {
    base.push("freelancer software comparison");
  }
  if (group === "templates") {
    base.push("freelancer template");
  }
  return base;
}

function defaultSections(title, summary, group) {
  const groupIntro = {
    product: "A product page should explain the buying problem clearly and show why connected operations matter.",
    solutions: "A solution page should describe the exact workflow pressures of that persona.",
    "use-cases": "A use-case page should map one operational pain point to one clear system.",
    compare: "A comparison page should help a buyer understand fit, tradeoffs, and alternatives.",
    resources: "A resource page should teach something useful enough to earn attention and links.",
    templates: "A template page should be specific enough to feel practically useful, not generic filler.",
    guides: "A guide page should explain how mature freelancers structure systems and decisions.",
    company: "A company page should answer trust and validation questions directly."
  };

  return [
    section(
      `Why ${title.toLowerCase()} matters`,
      [
        `Searchers looking for ${title.toLowerCase()} are usually trying to solve a real operational problem, not just browse features. ${summary}`,
        `${groupIntro[group] ?? "This page should make the problem, audience, and solution fit obvious."} For Centralee, the angle is serious freelancer operations rather than generic productivity.`
      ]
    ),
    section(
      "How Centralee approaches the problem",
      [
        "The strongest pages in this category do not just list capabilities. They explain how work moves from lead to agreement, delivery, and payment with less context switching.",
        "Centralee is positioned around that connected chain so a solo professional can see commercial reality faster and spend less time stitching tools together manually."
      ]
    )
  ];
}

function defaultBullets(title, group) {
  const bullets = [
    `${title} should reduce manual admin and keep key client context easier to find.`,
    "Serious freelancers need connected workflows, not another isolated tool.",
    "Centralee is positioned for high-value solo professionals and solo agencies."
  ];

  if (group === "compare") {
    bullets[0] = `${title} pages should help buyers understand fit, not just throw feature lists at them.`;
  }

  return bullets;
}

function defaultFaqs(title) {
  return [
    faq(`Who is ${title.toLowerCase()} usually for?`, "Usually for freelancers, consultants, developers, designers, marketers, and solo agencies that need more operational control."),
    faq("Why do these searches have buying intent?", "Because people searching these terms are usually trying to replace fragmented workflows or choose a better-fit software stack."),
    faq("How does Centralee position itself?", "As a quiet operating system for serious freelancer client work, especially in B2B service contexts.")
  ];
}

function defaultChecklistTitle(group) {
  const map = {
    product: "What buyers usually compare",
    solutions: "What this persona usually needs",
    "use-cases": "What a good workflow should include",
    compare: "What to compare before switching",
    resources: "What to think through",
    templates: "What a strong template should cover",
    guides: "What experienced freelancers usually systemize",
    company: "What visitors usually validate"
  };
  return map[group] ?? "What to review";
}

function defaultChecklist(group) {
  const map = {
    product: [
      "Connected CRM, delivery, and billing context",
      "Clear fit for freelancers instead of teams-first organizations",
      "Less manual follow-up and re-entry",
      "Support for ongoing client work and retainers"
    ],
    solutions: [
      "A workflow that matches how the persona actually sells and delivers work",
      "Better control of client communication and follow-up",
      "Visibility across several active accounts",
      "A setup that scales beyond one or two clients"
    ],
    "use-cases": [
      "A defined start-to-finish workflow",
      "Reduced re-entry between steps",
      "Clear ownership and visibility",
      "Better financial and client control"
    ],
    compare: [
      "Audience fit",
      "Workflow fit",
      "Operational clarity",
      "Commercial visibility"
    ],
    resources: [
      "Real-world assumptions",
      "Useful practical framing",
      "Commercial relevance",
      "A clear path into the larger workflow"
    ],
    templates: [
      "Clear boundaries",
      "Commercial protection",
      "Operational realism",
      "Usefulness without unnecessary fluff"
    ],
    guides: [
      "System clarity",
      "Repeatable workflows",
      "Commercial discipline",
      "Reduced admin drag"
    ],
    company: [
      "What the product is for",
      "What the company claims honestly",
      "How public and app properties are separated",
      "Whether the positioning feels credible"
    ]
  };
  return map[group] ?? ["Fit", "Clarity", "Workflow", "Value"];
}

function section(title, paragraphs) {
  return { title, paragraphs };
}

function faq(question, answer) {
  return { question, answer };
}

function buildCompareTable(tools) {
  return tools.map((tool) => ({
    tool,
    notes: compareRowsByTool[tool] ?? ["General-purpose fit", "Check workflow coverage", "Evaluate audience match"]
  }));
}

function renderPage(pageItem, group) {
  const related = pickRelated(pageItem);
  const title = `${pageItem.title} | Centralee`;
  const canonical = `${siteUrl}${pageItem.slug}`;
  const description = pageItem.summary;
  const keywords = pageItem.keywords.join(", ");
  const breadcrumb = buildBreadcrumb(pageItem, group);
  const schema = buildSchema(pageItem, canonical);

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
    <script type="application/ld+json">${safeJsonForHtml(schema)}</script>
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
          <a href="/templates/">Templates</a>
          <a href="/pricing/">Pricing</a>
          <a href="/about/">About</a>
          <a href="/contact/">Contact</a>
        </nav>
        <a class="cta" href="${signupUrl}">Get started</a>
      </div>
    </header>
    <main class="site-shell">
      <nav class="breadcrumbs" aria-label="Breadcrumb">
        ${breadcrumb}
      </nav>
      <section class="hero">
        <p class="eyebrow">${escapeHtml(group.title)}</p>
        <h1>${escapeHtml(pageItem.title)}</h1>
        <p class="lede">${escapeHtml(pageItem.summary)}</p>
        <div class="hero-actions">
          <a class="cta" href="${signupUrl}">Start free trial</a>
          <a class="ghost" href="/product/">See product pages</a>
        </div>
        <div class="meta-grid">
          <div class="meta-card">
            <span class="meta-label">Audience</span>
            <p>${escapeHtml(pageItem.audience)}</p>
          </div>
          <div class="meta-card">
            <span class="meta-label">Intent</span>
            <p>${escapeHtml(pageItem.intent)}</p>
          </div>
          <div class="meta-card">
            <span class="meta-label">Primary keyword set</span>
            <p>${escapeHtml(pageItem.keywords.slice(0, 3).join(", "))}</p>
          </div>
        </div>
      </section>
      <section class="content-grid">
        <article class="card card-feature">
          <h2>${escapeHtml(pageItem.checklistTitle)}</h2>
          <ul class="tick-list">
            ${pageItem.checklist.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
          </ul>
        </article>
        <aside class="card sidebar">
          <h2>Why Centralee can compete</h2>
          <p>${escapeHtml(group.description)}</p>
          <p>Strong pages do not win by stuffing keywords. They win by matching the real buyer problem with clear positioning and better workflow logic.</p>
        </aside>
      </section>
      ${pageItem.sections
        .map(
          (contentSection) => `<section class="card prose-card">
        <h2>${escapeHtml(contentSection.title)}</h2>
        ${contentSection.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}
      </section>`
        )
        .join("")}
      <section class="card">
        <h2>Why this angle is competitive</h2>
        <ul class="tick-list">
          ${pageItem.bullets.map((bullet) => `<li>${escapeHtml(bullet)}</li>`).join("")}
        </ul>
      </section>
      ${pageItem.compareTable ? renderCompareTable(pageItem.compareTable) : ""}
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
            (item) => `<details>
          <summary>${escapeHtml(item.question)}</summary>
          <p>${escapeHtml(item.answer)}</p>
        </details>`
          )
          .join("")}
      </section>
    </main>
  </body>
</html>`;
}

function buildSchema(pageItem, canonical) {
  const graph = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "Centralee",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: canonical,
      description: pageItem.summary,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD"
      }
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "Centralee",
      alternateName: "Centralee Freelancer",
      url: "https://centralee.com/",
      logo: "https://centralee.com/logo.png",
      contactPoint: [
        {
          "@type": "ContactPoint",
          contactType: "customer support",
          email: "support@centralee.com",
          url: "https://centralee.com/contact/"
        }
      ]
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      url: "https://centralee.com/",
      name: "Centralee",
      alternateName: "Centralee Freelancer"
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbItems(pageItem).map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        item: item.url
      }))
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: pageItem.faqs.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer
        }
      }))
    }
  ];

  return JSON.stringify(graph);
}

function renderCompareTable(rows) {
  return `<section class="card">
    <h2>Competitive view</h2>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Tool</th>
            <th>Positioning notes</th>
          </tr>
        </thead>
        <tbody>
          ${rows
            .map(
              (row) => `<tr>
            <td>${escapeHtml(row.tool)}</td>
            <td>
              <ul class="table-list">
                ${row.notes.map((note) => `<li>${escapeHtml(note)}</li>`).join("")}
              </ul>
            </td>
          </tr>`
            )
            .join("")}
        </tbody>
      </table>
    </div>
  </section>`;
}

function buildBreadcrumb(pageItem, group) {
  return breadcrumbItems(pageItem, group)
    .map((item, index, array) => {
      const isLast = index === array.length - 1;
      return isLast
        ? `<span aria-current="page">${escapeHtml(item.name)}</span>`
        : `<a href="${item.path}">${escapeHtml(item.name)}</a>`;
    })
    .join(`<span class="crumb-sep">/</span>`);
}

function breadcrumbItems(pageItem, group = null) {
  const parentGroup = group ?? pageGroups.find((entry) => entry.key === pageItem.group);
  const root = [{ name: "Home", path: "/", url: `${siteUrl}/` }];

  if (!parentGroup) {
    return [...root, { name: pageItem.title, path: `${pageItem.slug}/`, url: `${siteUrl}${pageItem.slug}` }];
  }

  const parts = pageItem.slug.split("/").filter(Boolean);
  if (parts.length === 1) {
    return [...root, { name: pageItem.title, path: `${pageItem.slug}/`, url: `${siteUrl}${pageItem.slug}` }];
  }

  return [
    ...root,
    {
      name: parentGroup.title,
      path: `/${parts[0]}/`,
      url: `${siteUrl}/${parts[0]}/`
    },
    {
      name: pageItem.title,
      path: `${pageItem.slug}/`,
      url: `${siteUrl}${pageItem.slug}`
    }
  ];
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
    <priority>${pageItem.slug === "/product" || pageItem.slug === "/product/crm" ? "0.9" : "0.7"}</priority>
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

.breadcrumbs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem;
  padding-top: 1.5rem;
  color: var(--muted);
  font-size: 0.92rem;
}

.crumb-sep {
  opacity: 0.5;
}

.hero {
  padding: 2.25rem 0 2rem;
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
summary,
th {
  line-height: 1.08;
}

h1 {
  margin: 0;
  max-width: 12ch;
  font-size: clamp(2.75rem, 6vw, 4.75rem);
}

.lede,
p,
li,
td,
th {
  color: var(--muted);
  line-height: 1.75;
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

.meta-grid,
.content-grid {
  display: grid;
  gap: 1rem;
}

.meta-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-top: 1.5rem;
}

.content-grid {
  grid-template-columns: minmax(0, 1.6fr) minmax(18rem, 0.8fr);
  margin: 2rem 0 1rem;
}

.meta-card,
.card {
  border: 1px solid var(--line);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.03), rgba(255, 255, 255, 0.02));
  border-radius: 1.25rem;
  padding: 1.25rem 1.5rem;
}

.meta-label {
  display: inline-block;
  margin-bottom: 0.5rem;
  color: var(--accent);
  font-size: 0.78rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-weight: 700;
}

.card {
  margin-bottom: 1rem;
}

.card h2 {
  margin-top: 0;
  margin-bottom: 1rem;
  font-size: 1.5rem;
}

.prose-card p + p {
  margin-top: 1rem;
}

.sidebar h3 {
  margin-bottom: 0.5rem;
}

.tick-list,
.table-list {
  padding-left: 1.15rem;
}

.tick-list li + li,
.table-list li + li {
  margin-top: 0.6rem;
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

.table-wrap {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  border-top: 1px solid var(--line);
  vertical-align: top;
  padding: 1rem 0.75rem 1rem 0;
  text-align: left;
}

th {
  color: var(--text);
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
  color: var(--text);
}

@media (max-width: 900px) {
  .topbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .meta-grid,
  .content-grid {
    grid-template-columns: 1fr;
  }
}
`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function safeJsonForHtml(value) {
  return String(value)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026");
}
