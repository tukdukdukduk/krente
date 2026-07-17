import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, "../public");
const siteUrl = "https://centralee.com";
const signupUrl = "https://app.centralee.com/signup";

const compareRowsByTool = {
  HoneyBook: ["Strong client experience tooling", "2025 pricing increase created visible switching intent", "Better known in creative and event businesses than in B2B consulting workflows"],
  Bonsai: ["Broad service-business suite", "Per-seat pricing and payment reliability complaints show up in buyer research", "Leans wider toward teams and service businesses than serious solo specialists"],
  Moxie: ["Budget-friendly freelancer tool", "Good starter option for cost-sensitive buyers", "Feels less premium and less differentiated for higher-value B2B client work"],
  Dubsado: ["Deep automation and workflow power", "Commonly associated with long setup time and configuration overhead", "Stronger in creative-service setups than consultant and developer positioning"],
  Plutio: ["Flexible and highly customizable", "Useful for white-label and power-user workflows", "Steeper learning curve than buyers who want coherence over control"],
  Indy: ["Simple and affordable", "Good for earlier-stage freelancers", "Less depth for complex retainers, portals, and multi-client commercial chains"],
  "17hats": ["Broad SMB audience", "Flat-rate appeal for all-inclusive buyers", "Less specific positioning for serious solo consultants and developers"],
  SuiteDash: ["Agency-grade white-label platform", "Unlimited-user economics can suit larger setups", "Overbuilt for the solo professional use case"],
  Centralee: ["Calm operating-layer positioning", "Built around the connected commercial chain", "Better fit for consultants, developers, fractional operators, and solo agencies"]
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
      "best Bonsai alternative for freelancers",
      "bonsai alternative for consultants"
    ],
    audience: "People evaluating alternatives to Bonsai.",
    intent: "Commercial comparison page.",
    sections: [
      section(
        "Why people look for alternatives to Bonsai",
        [
          "Bonsai is a major player in freelancer and service-business software, so alternative searches usually come from buyers who already understand the category and want a better fit. The most common triggers are per-seat pricing, payment reliability worries, and a product direction that increasingly feels broader than what a serious solo consultant or developer actually needs.",
          "That makes this keyword valuable because current search results are often generic listicles. A sharper page can win by speaking directly to the switching moment and the exact kind of buyer behind it."
        ]
      ),
      section(
        "What to look for in a Bonsai alternative",
        [
          "A strong Bonsai alternative should keep the full commercial chain connected without charging a solo operator like a growing team. It should handle CRM, proposals, contracts, invoices, projects, and client visibility without forcing buyers into a pricing model that punishes them the moment they add a collaborator.",
          "The right comparison is not just feature count. It is whether the tool feels more dependable, more coherent, and more clearly designed for serious solo professionals."
        ]
      ),
      section(
        "Where Centralee differentiates",
        [
          "Centralee can compete here by positioning itself around a calm, connected operating layer for serious client work. Instead of mirroring broad service-business language, the product can speak directly to consultants, developers, marketers, and solo agencies that want less workflow friction and more commercial clarity.",
          "That makes the page strongest when it ties every comparison back to one promise: fewer stitched-together steps between lead, proposal, contract, invoice, project, and client portal."
        ]
      )
    ],
    compareTable: buildCompareTable(["Bonsai", "Centralee", "HoneyBook", "Indy"]),
    checklistTitle: "What to compare before leaving Bonsai",
    checklist: [
      "Whether core features are usable without moving up multiple pricing tiers",
      "Whether the pricing model still fits a solo operator adding light support",
      "Whether the proposal, contract, invoice, and project chain actually stays connected",
      "Whether the product feels calmer and more dependable for day-to-day client work"
    ]
  },
  "/compare/dubsado-alternatives": {
    keywords: [
      "Dubsado alternatives",
      "best Dubsado alternative that works out of the box",
      "simpler than Dubsado"
    ],
    audience: "Freelancers leaving Dubsado because the setup cost feels too high.",
    intent: "Commercial comparison page for complexity-driven switching intent.",
    sections: [
      section(
        "Why people search for Dubsado alternatives",
        [
          "Dubsado alternative searches usually come from people who believe in the value of automation but do not want to spend weeks configuring their operating system. The repeated pain point is setup tax: too much time spent becoming an expert in the tool before the tool becomes useful.",
          "That makes this term attractive for Centralee because the comparison can be framed around usability, coherence, and operational readiness rather than raw power alone."
        ]
      ),
      section(
        "What a better alternative looks like",
        [
          "A better Dubsado alternative should still support proposals, contracts, invoices, projects, and client visibility, but it should do so in a way that feels understandable on day one. Serious freelancers want fewer moving parts, not a second career as their own systems administrator.",
          "Centralee can position itself here as the calmer route to the same commercial chain."
        ]
      )
    ],
    compareTable: buildCompareTable(["Dubsado", "Centralee", "HoneyBook", "Bonsai"])
  },
  "/compare/bonsai-vs-honeybook": {
    keywords: [
      "Bonsai vs HoneyBook",
      "HoneyBook vs Bonsai",
      "Bonsai or HoneyBook for freelancers"
    ],
    audience: "Freelancers comparing two popular category leaders.",
    intent: "Direct comparison query with high commercial intent.",
    sections: [
      section(
        "Why people compare Bonsai and HoneyBook",
        [
          "This comparison usually comes down to fit. Buyers are weighing Bonsai's broader service-business positioning against HoneyBook's stronger client experience reputation and creative-business popularity.",
          "Centralee fits into this query by clarifying the trade-off both tools leave unresolved for serious solo consultants and developers: a calm, connected operating layer built around B2B client work."
        ]
      )
    ],
    compareTable: buildCompareTable(["Bonsai", "HoneyBook", "Centralee"])
  },
  "/compare/bonsai-vs-dubsado": {
    keywords: [
      "Bonsai vs Dubsado",
      "Dubsado vs Bonsai"
    ],
    audience: "Freelancers balancing simplicity against automation depth.",
    intent: "Mid-to-bottom-funnel comparison search.",
    sections: [
      section(
        "Where the trade-off sits",
        [
          "Bonsai is usually the simpler path and Dubsado is usually the more configurable path. The decision often becomes simplicity versus depth rather than which product actually keeps the whole commercial chain coherent.",
          "Centralee can insert itself here as the third option for buyers who want connection without weeks of setup."
        ]
      )
    ],
    compareTable: buildCompareTable(["Bonsai", "Dubsado", "Centralee"])
  },
  "/compare/honeybook-vs-dubsado": {
    keywords: [
      "HoneyBook vs Dubsado",
      "Dubsado vs HoneyBook"
    ],
    audience: "Creative-service and freelancer buyers comparing ease of use against automation.",
    intent: "Commercial comparison query.",
    sections: [
      section(
        "What buyers are really choosing",
        [
          "This comparison usually sits between ease of use and automation depth. But for consultants, developers, and broader B2B service operators, the bigger issue is whether either tool was built with their workflow in mind in the first place.",
          "That is how Centralee can enter the conversation: not as another generic option, but as the product built around a different professional profile."
        ]
      )
    ],
    compareTable: buildCompareTable(["HoneyBook", "Dubsado", "Centralee"])
  },
  "/compare/bonsai-vs-moxie": {
    keywords: [
      "Bonsai vs Moxie",
      "Moxie vs Bonsai"
    ],
    audience: "Budget-aware buyers comparing brand trust and price.",
    intent: "Commercial comparison query.",
    sections: [
      section(
        "What this comparison usually means",
        [
          "This search often comes from buyers who want a lower-cost tool than Bonsai but still want more than a basic stack. It is a price-versus-polish comparison as much as a feature comparison.",
          "Centralee can sit above both by speaking to the freelancer who is not optimizing for cheapest entry price, but for the quality of the operating system behind serious client work."
        ]
      )
    ],
    compareTable: buildCompareTable(["Bonsai", "Moxie", "Centralee"])
  },
  "/compare/plutio-vs-bonsai": {
    keywords: [
      "Plutio vs Bonsai",
      "Bonsai vs Plutio"
    ],
    audience: "Power users comparing customization against simplicity.",
    intent: "Commercial comparison query.",
    sections: [
      section(
        "Control versus coherence",
        [
          "Plutio appeals to buyers who want heavy customization and white-label control. Bonsai appeals to buyers who want a more guided product. Neither comparison point fully addresses the solo professional who simply wants a calmer and more coherent system.",
          "That is where Centralee can enter: less about maximum control, more about cleaner day-to-day operations."
        ]
      )
    ],
    compareTable: buildCompareTable(["Plutio", "Bonsai", "Centralee"])
  },
  "/compare/indy-vs-bonsai": {
    keywords: [
      "Indy vs Bonsai",
      "Bonsai vs Indy"
    ],
    audience: "Buyers comparing entry-level affordability against broader functionality.",
    intent: "Commercial comparison query.",
    sections: [
      section(
        "Starter tool versus broader suite",
        [
          "This comparison usually comes from freelancers trying to decide whether a lower-cost simpler tool is enough or whether they need something more complete. The bigger question is what happens when the business outgrows the starter setup.",
          "Centralee can frame itself as the move for professionals who have already outgrown that stage."
        ]
      )
    ],
    compareTable: buildCompareTable(["Indy", "Bonsai", "Centralee"])
  },
  "/compare/17hats-vs-honeybook": {
    keywords: [
      "17hats vs HoneyBook",
      "HoneyBook vs 17hats"
    ],
    audience: "Small-business buyers comparing two established SMB platforms.",
    intent: "Commercial comparison query.",
    sections: [
      section(
        "Broad SMB comparison, narrow solo-professional opportunity",
        [
          "This query often compares two broad SMB-oriented platforms. That is useful context, but it also leaves an opening for a product that speaks more directly to serious solo consultants, developers, and lean agencies.",
          "Centralee can position itself by narrowing the audience and sharpening the workflow promise."
        ]
      )
    ],
    compareTable: buildCompareTable(["17hats", "HoneyBook", "Centralee"])
  },
  "/compare/suitedash-vs-dubsado": {
    keywords: [
      "SuiteDash vs Dubsado",
      "Dubsado vs SuiteDash"
    ],
    audience: "Agency and power-user buyers comparing complex systems.",
    intent: "Commercial comparison query.",
    sections: [
      section(
        "When the category gets too heavy",
        [
          "SuiteDash and Dubsado both attract buyers willing to tolerate more setup for more control. That makes the comparison useful for buyers deciding whether they actually need that level of complexity at all.",
          "Centralee can position itself for the user who wants the commercial chain connected without stepping into agency-grade software administration."
        ]
      )
    ],
    compareTable: buildCompareTable(["SuiteDash", "Dubsado", "Centralee"])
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
  "/product/freelance-operating-system": {
    keywords: [
      "freelance operating system",
      "operating system for freelancers",
      "freelancer operating layer"
    ],
    audience: "Freelancers thinking about their workflow as a whole system instead of isolated features.",
    intent: "Category-defining awareness and research page.",
    sections: [
      section(
        "Why the category needs a different frame",
        [
          "Every competitor says all-in-one. Very few explain why the experience still feels fragmented after you pay for another so-called unified suite. The real issue is not whether proposals, invoices, projects, and portals exist somewhere in the product. It is whether they operate like one connected system.",
          "That is what a freelance operating system should mean: one commercial chain from lead capture to paid delivery without re-entering the same context at every step."
        ]
      ),
      section(
        "What Centralee means by operating system",
        [
          "Centralee uses the operating-system frame to talk about coherence, calm, and professional control. The goal is to make the business side of freelancing feel less like stack management and more like one dependable environment.",
          "That framing is especially relevant for consultants, developers, marketers, and solo agencies whose work gets more valuable as context and follow-through get cleaner."
        ]
      )
    ],
    checklistTitle: "What a freelance operating system should do",
    checklist: [
      "Connect lead, proposal, contract, invoice, project, and client portal records",
      "Reduce cognitive load from scattered tools and duplicate setup",
      "Make client status and commercial risk obvious quickly",
      "Support serious solo professionals without team-scale overhead"
    ]
  },
  "/solutions/consultant-crm": {
    keywords: [
      "CRM for consultants",
      "consultant CRM software",
      "best CRM for independent consultants"
    ],
    audience: "Independent consultants who need a CRM that reflects retainer and project work.",
    intent: "Commercial persona page for consultant CRM demand.",
    sections: [
      section(
        "Why consultants need a different CRM",
        [
          "A consultant CRM needs to handle long cycles, retained relationships, proposal revisions, stakeholder visibility, and the handoff from selling to delivery. A generic sales CRM rarely understands that workflow well.",
          "That is why this page matters: consultants are not just tracking leads. They are managing commercial relationships that often continue through delivery, invoicing, renewal, and advisory follow-through."
        ]
      ),
      section(
        "How Centralee fits the consultant workflow",
        [
          "Centralee connects pipeline, client records, agreements, invoices, and delivery context so the CRM is not stranded from the rest of the account.",
          "That makes it a stronger fit for independent consultants who care about commercial continuity, not just contact storage."
        ]
      )
    ]
  },
  "/use-cases/client-portal-for-freelancers": {
    keywords: [
      "client portal for freelancers",
      "best client portal for freelancers",
      "secure client portal for freelancers"
    ],
    audience: "Freelancers who want a more professional client-facing experience.",
    intent: "Use-case search with commercial intent.",
    sections: [
      section(
        "Why client portals matter",
        [
          "A good client portal does more than store files. It shapes how professional the entire engagement feels. When approvals, project status, agreements, and invoice visibility live in one place, the freelancer appears more organized and more credible.",
          "That matters most in B2B work where trust, responsiveness, and clarity are part of the product."
        ]
      ),
      section(
        "What makes a portal actually useful",
        [
          "The best client portal for freelancers is not bolted on after the fact. It should reflect the same connected commercial chain as the rest of the product so clients can see what matters without getting pushed through a stitched stack of links.",
          "That is how Centralee can differentiate this use case."
        ]
      )
    ]
  },
  "/use-cases/proposal-software-for-consultants": {
    keywords: [
      "proposal software for consultants",
      "consulting proposal software",
      "proposal to invoice software"
    ],
    audience: "Consultants who want proposals tied directly to downstream workflow.",
    intent: "Use-case search with conversion intent.",
    sections: [
      section(
        "Why standalone proposal tools are not enough",
        [
          "A proposal that does not connect to a contract, invoice, project, and client record is just another document in another tool. Serious consultants need the proposal to live inside a larger commercial chain.",
          "That makes proposal software for consultants a stronger keyword than it looks because it sits close to a real operating problem."
        ]
      ),
      section(
        "Where Centralee fits",
        [
          "Centralee can position its proposal flow around continuity: accepted work should move cleanly into agreements, invoicing, and project setup without duplicate entry and scattered context.",
          "That is the promise buyers on this keyword actually want."
        ]
      )
    ]
  },
  "/use-cases/invoice-contract-software-for-freelancers": {
    keywords: [
      "invoice and contract software for freelancers",
      "freelance invoice and contract software",
      "contract and invoice software"
    ],
    audience: "Freelancers who are tired of contracts and invoices living in separate systems.",
    intent: "Bottom-funnel use-case page.",
    sections: [
      section(
        "Why contracts and invoices should not be separate islands",
        [
          "When contracts and invoices live in separate tools, commercial follow-through gets weaker. It becomes easier to lose context, re-enter client details, and introduce friction into payment collection.",
          "That makes this a high-intent use-case page because the buyer is already thinking about workflow connection, not just feature presence."
        ]
      ),
      section(
        "What a connected flow looks like",
        [
          "A stronger system lets agreements and billing support each other rather than forcing the freelancer to manually rebuild context at every step. That is the practical promise Centralee can make here.",
          "It is a simple message with real buying weight: fewer stitched-together steps between signed work and getting paid."
        ]
      )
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
  "/founder": {
    keywords: [
      "Apoorv Sandilya",
      "founder of Centralee",
      "Centralee founder"
    ],
    audience: "People who want to understand the founder story behind Centralee.",
    intent: "Founder bio and origin story page.",
    sections: [
      section(
        "Why I built Centralee",
        [
          "I started freelancing young and spent a lot of time living inside the same messy reality most serious freelancers know well: leads in one place, projects in another, invoices somewhere else, and the commercial context of a client relationship constantly getting lost between tools.",
          "That experience made the problem feel obvious. Freelance work is not hard because the work itself is unclear. It is hard because the operating system around the work is fragmented."
        ]
      ),
      section(
        "The insight behind the product",
        [
          "Over time, I realized that the best freelancers do not just need another task app or a prettier CRM. They need one calm system that keeps demand, delivery, agreements, billing, and follow-through connected.",
          "That is the idea behind Centralee: not more software noise, but a dependable operating layer for serious client work."
        ]
      ),
      section(
        "What Centralee stands for",
        [
          "Centralee is meant to feel practical, calm, and professional. It should help people keep the business side of freelancing visible without turning the experience into a noisy dashboard or a bloated all-in-one suite.",
          "The product is shaped for consultants, developers, designers, marketers, fractional operators, and solo agencies because those are the kinds of businesses where context loss turns into real money loss."
        ]
      )
    ],
    bullets: [
      "A founder story about seeing freelance fragmentation from the inside.",
      "A product built to reduce admin sprawl and keep the business chain connected.",
      "A brand that values clarity, restraint, and professional judgment."
    ],
    checklistTitle: "What readers should learn from this page",
    checklist: [
      "Who founded Centralee",
      "Why the product exists",
      "What frustration led to the idea",
      "What values shape the brand"
    ],
    faqs: [
      faq("Who is the founder of Centralee?", "Centralee was founded by Apoorv Sandilya."),
      faq("How old is Apoorv Sandilya?", "Apoorv Sandilya is 19."),
      faq("What did the founder learn from freelancing?", "That the hardest part of freelance work is often the fragmented operating system around the work, not the work itself.")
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
  },
  "/tools": {
    keywords: ["freelancer tools", "freelance business tools", "client management tools for freelancers"],
    audience: "Independent professionals looking for a connected way to manage client work.",
    sections: [
      section("The tools behind a professional freelance business", [
        "Freelancers often begin with separate documents, spreadsheets, inbox threads, and payment reminders. That works until one client relationship stretches across a lead, a proposal, an agreement, delivery, an invoice, and a public client link.",
        "Centralee brings those jobs into one workspace so each step can carry useful context forward. The tools are designed to work together, rather than becoming another set of disconnected tabs."
      ]),
      section("Choose the workflow you need", [
        "Create an invoice from client and project context, prepare a contract from a reusable template, keep lead follow-ups visible, or give a client a clear project portal. Each tool starts with the immediate job and stays connected to the wider client record.",
        "Centralee is built for independent consultants, developers, designers, marketers, and other service professionals who want reliable operations without a heavyweight agency suite."
      ])
    ],
    checklistTitle: "What the Centralee toolset connects",
    checklist: ["Leads, pipeline stages, and client records", "Proposals, contracts, and signing", "Project delivery, tasks, and client portals", "Invoices, payment status, and business visibility"],
    faqs: [
      faq("Are these standalone tools?", "They are connected parts of the Centralee workspace. Client, project, agreement, and invoice context can move through the workflow instead of being entered again."),
      faq("Which tools are available in Centralee?", "Current product areas include leads and CRM, proposals, contracts, invoices, payment tracking, projects, public client portals, meetings, and reminders."),
      faq("Who are Centralee tools for?", "They are designed for independent service professionals managing client work, especially consultants, developers, designers, marketers, writers, and solo agencies.")
    ]
  },
  "/tools/invoice-generator": {
    keywords: ["invoice generator for freelancers", "freelance invoice maker", "professional invoice software"],
    audience: "Freelancers who need to create clear client invoices and keep payment status visible.",
    sections: [
      section("Create an invoice from the work you already know", [
        "An invoice should not require rebuilding the client name, scope, line items, payment instructions, and due date from scratch. In Centralee, invoices can be created on their own or linked to the project and contract they belong to.",
        "Each invoice supports line items, tax and discount totals, payment instructions, status tracking, split payment schedules, and a PDF view. That makes it easier to issue a professional document and see what still needs attention."
      ]),
      section("Keep billing connected to the client relationship", [
        "When payment is recorded, the invoice, client revenue, and money records stay aligned. The point is not just to make a document; it is to make the commercial state of the client relationship easier to understand.",
        "For ongoing work, Centralee also supports recurring invoice draft generation on eligible plans, while due and overdue reminders help keep follow-up from slipping through the cracks."
      ])
    ],
    checklistTitle: "What a freelancer invoice needs",
    checklist: ["Clear client and sender billing details", "Line items, taxes, discounts, and payment instructions", "Due dates and draft, sent, paid, or overdue status", "A link to the related contract or project when relevant"],
    faqs: [
      faq("Can I download an invoice from Centralee?", "Centralee includes an invoice PDF view for sharing or downloading a professional invoice document."),
      faq("Can an invoice be linked to a project or contract?", "Yes. Invoices can be standalone or connected to a project, a contract, or both."),
      faq("Does Centralee track whether an invoice is paid?", "Yes. Invoice status can be tracked as draft, sent, paid, overdue, or void, with payment information reflected in connected money records.")
    ]
  },
  "/tools/contract-maker": {
    keywords: ["contract maker for freelancers", "freelance contract generator", "online contract signing for freelancers"],
    audience: "Freelancers and consultants who need to prepare agreements and collect client signatures.",
    sections: [
      section("Turn agreed work into a clear agreement", [
        "A contract maker is most useful when the agreement can use the same client, scope, and commercial context that was already discussed in the proposal. Centralee's contract studio creates agreements from reusable templates and linked workspace data.",
        "The current templates cover general services, statements of work, retainers, and NDAs. Contracts can move through draft, ready to send, sent, viewed, signed, and voided states so the next action is visible."
      ]),
      section("Give signing a reliable record", [
        "Centralee can send a secure public signing link with an expiry and record signature events. The contract record keeps an audit trail and signature certificate with the signing details captured by the product.",
        "A template is a starting point, not legal advice. Review every agreement for the client, jurisdiction, and service you are actually providing."
      ])
    ],
    checklistTitle: "What a freelance contract workflow should cover",
    checklist: ["A template that matches the service being sold", "Scope, commercial terms, and client context", "A clear send and signing status", "An accessible record of the agreement and signing activity"],
    faqs: [
      faq("Can clients sign Centralee contracts online?", "Yes. Centralee provides a public signing link and records contract signing activity in the contract record."),
      faq("Which contract templates are available?", "The current contract templates include general service, statement of work, retainer, and NDA structures."),
      faq("Is a Centralee contract template legal advice?", "No. Templates are starting points. You are responsible for reviewing the final agreement and obtaining professional advice when needed.")
    ]
  },
  "/tools/lead-manager": {
    keywords: ["lead manager for freelancers", "freelance lead tracking", "freelancer lead management software"],
    audience: "Freelancers who want to keep prospects, follow-ups, and deal context out of a scattered spreadsheet.",
    sections: [
      section("Keep every serious inquiry accountable", [
        "A lead manager should make it easy to capture who enquired, where they came from, what the work may be worth, and when to follow up. Centralee records contact details, source, notes, expected value, status, and a next follow-up date in the same workspace as the rest of the client workflow.",
        "Leads can be marked new, contacted, qualified, proposal sent, closed, lost, or archived. Once the opportunity becomes real, it can move into the pipeline or become a client relationship without rebuilding the record."
      ]),
      section("See the commercial story, not just a contact list", [
        "Lead source and acquisition cost information helps a freelancer understand where work is coming from. Pipeline stages and lost reasons keep the funnel useful for decisions, not just for storing names.",
        "The value comes from continuity: the context from the first inquiry can stay available when the work becomes a proposal, contract, project, or invoice."
      ])
    ],
    checklistTitle: "What to track for every lead",
    checklist: ["Contact and source information", "Expected value, notes, and next follow-up", "Qualification and pipeline progress", "The outcome, including a lost reason when relevant"],
    faqs: [
      faq("What can I track for a lead in Centralee?", "You can record contact information, source, expected value, notes, status, follow-up date, acquisition cost, and pipeline context."),
      faq("Can I turn a lead into a client?", "Yes. Centralee supports promoting a lead into the pipeline and converting a lead into a client relationship."),
      faq("Does Centralee include public lead capture forms?", "Public lead capture forms are planned; the current product supports lead creation and management inside the workspace.")
    ]
  },
  "/tools/client-portal": {
    keywords: ["client portal for freelancers", "freelance client portal", "client project portal"],
    audience: "Freelancers who want a professional place to share project information with clients.",
    sections: [
      section("Give each client one calm place to review the work", [
        "A client portal reduces the need to resend project links, documents, milestones, and updates across email threads. Centralee provides public project portals for client-linked delivery work.",
        "The portal keeps the client-facing experience focused while the freelancer still manages projects, tasks, contracts, invoices, and communication from the workspace."
      ]),
      section("Keep delivery close to the agreement and billing", [
        "A portal works best when it is not isolated from the rest of the relationship. Centralee links projects with their client context and can show connected contract and invoice information inside the operating workflow.",
        "Use public links carefully and share them only with intended recipients. Replace or disable a link promptly if it has been exposed."
      ])
    ],
    checklistTitle: "What clients need from a project portal",
    checklist: ["A simple project status and delivery view", "Easy access to agreed links and documents", "Clear review and communication context", "A professional experience that does not expose the internal workspace"],
    faqs: [
      faq("Does Centralee include a client portal?", "Yes. Centralee includes public project portals for client-linked delivery projects."),
      faq("Can a project be connected to a contract and invoice?", "Yes. Projects can keep linked contract and invoice context available inside the freelancer workspace."),
      faq("Should I share a public portal link widely?", "No. Share public links only with intended recipients and replace or disable them if they are exposed.")
    ]
  }
};

const pageGroups = [
  {
    key: "tools",
    title: "Tools",
    description: "Connected tools for running the client side of an independent business.",
    pages: [
      page("/tools", "Freelancer Tools", "Explore connected tools for invoices, contracts, leads, and client project portals.", "tools"),
      page("/tools/invoice-generator", "Invoice Generator for Freelancers", "Create clear invoices from client and project context, then keep payment status visible.", "tools"),
      page("/tools/contract-maker", "Contract Maker for Freelancers", "Prepare contracts from reusable templates, send a secure signing link, and keep agreement status clear.", "tools"),
      page("/tools/lead-manager", "Lead Manager for Freelancers", "Capture prospect context, schedule follow-ups, and move qualified leads into the client workflow.", "tools"),
      page("/tools/client-portal", "Client Portal for Freelancers", "Give clients a professional public project portal for delivery context, links, and updates.", "tools")
    ]
  },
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
      ,page("/product/freelance-operating-system", "The Freelance Operating System for Serious Client Work", "Define a connected operating system for freelancers instead of another fragmented suite of modules.", "product")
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
      page("/solutions/solo-agencies", "Business Management Software for Solo Agencies", "Run a solo agency like a firm without enterprise-grade complexity or per-seat friction.", "solutions"),
      page("/solutions/consultant-crm", "CRM for Consultants", "Use a consultant CRM that connects pipeline, agreements, invoicing, and delivery context.", "solutions")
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
      ,page("/use-cases/client-portal-for-freelancers", "Best Client Portal for Freelancers", "Give clients one professional portal for status, approvals, documents, and payment visibility.", "use-cases"),
      page("/use-cases/proposal-software-for-consultants", "Proposal Software for Consultants", "Move consulting proposals cleanly into agreements, invoices, and project setup.", "use-cases"),
      page("/use-cases/invoice-contract-software-for-freelancers", "Invoice and Contract Software for Freelancers", "Keep contracts and invoices in one connected workflow instead of separate tools.", "use-cases")
    ]
  },
  {
    key: "compare",
    title: "Comparisons",
    description: "Commercial comparison pages for active tool evaluators.",
    pages: [
      page("/compare", "Centralee Comparisons", "Compare Centralee against popular freelancer business tools and see where a calmer operating system wins.", "compare"),
      page("/compare/honeybook-alternatives", "Best HoneyBook Alternative for Consultants and Freelancers (2026)", "HoneyBook's 2025 pricing changes pushed many freelancers to look elsewhere. See a calmer, more connected alternative.", "compare"),
      page("/compare/moxie-alternatives", "Moxie Alternatives", "Compare Centralee with other all-in-one freelancer tools for high-ticket B2B work.", "compare"),
      page("/compare/bonsai-alternatives", "The Best Bonsai Alternative for Solo Consultants and Freelancers (2026)", "Tired of Bonsai's per-seat pricing and workflow sprawl? See a calmer alternative built for serious solo professionals.", "compare"),
      page("/compare/plutio-alternatives", "Plutio Alternatives", "Compare all-in-one freelancer platforms with an eye on simplicity, control, and client operations.", "compare"),
      page("/compare/indy-alternatives", "Indy Alternatives", "A comparison for freelancers who want more operational depth as client complexity grows.", "compare"),
      page("/compare/dubsado-alternatives", "Best Dubsado Alternative That Works Out of the Box (2026)", "Dubsado is powerful, but many freelancers want less setup tax. See a calmer alternative built to work on day one.", "compare"),
      page("/compare/freelancer-crm-software", "Best CRM Software for Freelancers", "A practical comparison framework for evaluating freelancer CRM and business management tools.", "compare"),
      page("/compare/bonsai-vs-honeybook", "Bonsai vs HoneyBook", "Compare two category leaders and see where Centralee fits for serious solo professionals.", "compare"),
      page("/compare/bonsai-vs-dubsado", "Bonsai vs Dubsado", "See the simplicity-versus-setup trade-off and where Centralee fits as a calmer option.", "compare"),
      page("/compare/honeybook-vs-dubsado", "HoneyBook vs Dubsado", "Compare ease of use, automation, and audience fit, then see where Centralee fits.", "compare"),
      page("/compare/bonsai-vs-moxie", "Bonsai vs Moxie", "Compare budget and brand trade-offs, then see what Centralee offers serious solo professionals.", "compare"),
      page("/compare/plutio-vs-bonsai", "Plutio vs Bonsai", "Compare customization and simplicity, then evaluate Centralee as a coherence-first option.", "compare"),
      page("/compare/indy-vs-bonsai", "Indy vs Bonsai", "Compare starter affordability against broader workflow coverage and see where Centralee fits.", "compare"),
      page("/compare/17hats-vs-honeybook", "17hats vs HoneyBook", "Compare two SMB-oriented platforms and where Centralee fits for serious solo operators.", "compare"),
      page("/compare/suitedash-vs-dubsado", "SuiteDash vs Dubsado", "Compare two heavier systems and see why Centralee is the calmer route for solo professionals.", "compare"),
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
      page("/founder", "About the Founder | Centralee", "Read the founder story behind Centralee and the freelance experience that shaped the product.", "company"),
      page("/contact", "Contact Centralee", "Reach Centralee support for product, account, and general questions.", "company"),
      page("/privacy", "Privacy Policy", "How Centralee collects, uses, stores, and protects personal information.", "company"),
      page("/terms", "Terms and Conditions", "The terms governing access to and use of Centralee.", "company"),
      page("/shipping", "Shipping Policy", "Digital delivery information for Centralee subscriptions and services.", "company"),
      page("/cancellation-and-refunds", "Cancellation and Refunds", "How subscription cancellations, renewals, access periods, and refunds work at Centralee.", "company"),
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

async function generateSite() {
  await mkdir(publicDir, { recursive: true });
  await writeFile(path.join(publicDir, "seo.css"), buildCss(), "utf8");
  await writeFile(path.join(publicDir, "robots.txt"), buildRobots(), "utf8");
  await writeFile(path.join(publicDir, "sitemap.xml"), buildSitemap(allPages), "utf8");
  await writeFile(path.join(publicDir, "llms.txt"), buildLlms(), "utf8");
  await writeFile(path.join(publicDir, "llms-full.txt"), buildFullLlms(allPages), "utf8");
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
    tools: "Independent professionals looking for a connected client-workflow tool.",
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
    tools: "Tool-specific commercial intent.",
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
    tools: "What this tool should make easier",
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
    tools: [
      "A clear job to complete",
      "Context carried from the client record",
      "A visible next step",
      "A handoff into the wider workflow"
    ],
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

const policyUpdated = "13 July 2026";
const policyNavItems = [
  ["/terms/", "Terms"],
  ["/privacy/", "Privacy"],
  ["/shipping/", "Shipping"],
  ["/cancellation-and-refunds/", "Cancellation & refunds"],
  ["/contact/", "Contact"]
];

function termsFeatureSchedule() {
  const features = [
    ["Client and lead records", "names, contact details, commercial notes, stages, tags, and relationship history", "confirm that each record is relevant to a genuine business relationship and keep it accurate"],
    ["Proposals and estimates", "scope descriptions, prices, assumptions, validity periods, and acceptance choices", "review every commercial term and obtain professional advice where the engagement requires it"],
    ["Contracts and signatures", "contract text, signer details, signature events, and completion records", "choose suitable wording, identify authorised signers, and decide whether the method satisfies the law applicable to the transaction"],
    ["Projects and tasks", "deliverables, milestones, assignments, due dates, status, and internal working notes", "avoid placing unnecessary sensitive information in tasks and manage collaborator access"],
    ["Invoices and payment records", "invoice numbers, line items, taxes, due dates, payment status, and external transaction references", "verify calculations, statutory particulars, tax treatment, and payment instructions before issue"],
    ["Meetings and calendar tools", "meeting purpose, attendees, times, availability, links, and optional calendar events", "obtain any needed permission before inviting people and independently confirm important appointments"],
    ["Files and images", "documents, attachments, avatars, logos, evidence, and other uploaded material", "scan files where appropriate, respect intellectual property rights, and retain an independent copy of critical records"],
    ["Email and notifications", "transactional messages about authentication, documents, meetings, billing, and workspace activity", "use correct recipient addresses, avoid unsolicited marketing, and understand that delivery depends on external mail systems"],
    ["Public client pages", "recipient-facing proposals, contracts, invoices, project information, meeting pages, and shared links", "share each link only with intended recipients and promptly disable or replace a link that has been exposed"],
    ["Reporting and dashboards", "summaries calculated from workspace activity, amounts, stages, projects, and recorded payments", "treat reports as operational aids and reconcile them against authoritative accounting or banking records"],
    ["Workspace settings", "business identity, branding, currency, timezone, templates, preferences, and plan configuration", "keep settings current because they may affect documents, dates, amounts, and recipient experiences"],
    ["Collaborator access", "access granted to employees, contractors, advisers, or other authorised participants", "assign access only for a legitimate need, supervise each participant, and remove access promptly when no longer required"],
    ["Authentication", "email links, passwords where available, Google sign-in, verification, sessions, and recovery flows", "protect the connected email and Google accounts, use trusted devices, and report suspicious activity promptly"],
    ["Subscriptions", "plan selection, entitlements, usage allowances, renewal status, billing period, and cancellation state", "review the order summary and renewal date and maintain a valid payment method while renewal is desired"],
    ["Imports and manual entry", "information copied or entered from customer files, communications, or other systems", "ensure the import is permitted, validate mapping and accuracy, and avoid importing excessive or prohibited data"],
    ["Exports and downloads", "copies of workspace information made available through supported product functions", "store exported files securely because Centralee controls no copy after it reaches your device or chosen recipient"],
    ["Templates", "reusable structures for proposals, contracts, invoices, messages, and business workflows", "adapt templates to the facts and never treat sample language as legal, tax, accounting, or financial advice"],
    ["Audit and activity records", "timestamps and event information used to show significant workspace or recipient actions", "understand that an activity record supports administration but may not by itself prove every legal element of a dispute"],
    ["Support", "account assistance, troubleshooting, billing enquiries, and investigation of reported problems", "provide accurate context without sending passwords, card credentials, one-time passwords, UPI PINs, or unrelated personal data"],
    ["Beta or preview functions", "features identified as beta, preview, experimental, early access, or evaluation functionality", "use them for appropriate non-critical work and expect that their design, availability, limits, or data handling may change"]
  ];

  return features.map(([name, scope, responsibility]) => `${name}. This capability may store or process ${scope}. It is a configurable administration tool, not a substitute for your judgment or a regulated professional service. You remain responsible for the underlying transaction, communication, and record. You must ${responsibility}. We may apply plan limits, technical safeguards, and reasonable restrictions to protect the service. Check important outputs before taking an irreversible action.`);
}

function termsUseSchedule() {
  const restrictions = [
    ["Unlawful activity", "commit, facilitate, promote, or conceal conduct prohibited by applicable law"],
    ["Fraud and deception", "misrepresent identity, authority, goods, services, payment status, signatures, or material commercial facts"],
    ["Unauthorised access", "probe, scan, bypass, defeat, or attempt to defeat authentication, authorisation, rate limits, tenant boundaries, or security controls"],
    ["Malware", "upload, transmit, link to, or distribute malicious code, destructive instructions, ransomware, spyware, or credential-stealing material"],
    ["Service interference", "overload, flood, disrupt, disable, degrade, or impose an unreasonable burden on the service or its providers"],
    ["Automated extraction", "scrape, crawl, harvest, or systematically extract protected service data except through a documented function we expressly permit"],
    ["Reverse engineering", "derive source code, confidential logic, non-public interfaces, or security mechanisms except to the narrow extent a prohibition is not lawful"],
    ["Intellectual property abuse", "copy, distribute, display, or commercially exploit material without the rights, licences, or permissions needed to do so"],
    ["Privacy abuse", "collect, expose, sell, monitor, or otherwise process personal information without a lawful purpose and any required notice or permission"],
    ["Spam", "send bulk, repetitive, unsolicited, misleading, or unlawful email, invitations, public links, or other communications"],
    ["Harassment", "threaten, intimidate, defame, discriminate against, exploit, or target a person with abusive or harmful content"],
    ["Dangerous content", "publish or transmit content that meaningfully enables violence, exploitation, trafficking, or serious physical harm"],
    ["Payment abuse", "launder money, test stolen instruments, manipulate transaction records, evade provider rules, or misstate whether payment occurred"],
    ["Signature abuse", "request or apply a signature without authority, impersonate a signer, alter completed records deceptively, or falsely describe legal effect"],
    ["Public-link abuse", "use recipient pages for phishing, credential collection, malware delivery, impersonation, or publication to unintended audiences"],
    ["Account resale", "sell, rent, sublicense, or transfer account access except through a permitted business transfer or with our written agreement"],
    ["Plan circumvention", "create or coordinate accounts to evade usage allowances, fees, suspension, feature limits, or fair-use protections"],
    ["False affiliation", "suggest sponsorship, endorsement, employment, partnership, or association with Centralee or another person when none exists"],
    ["High-risk reliance", "use the service as the sole control for emergency response, life safety, critical infrastructure, or another activity where failure could cause serious harm"],
    ["Third-party violations", "cause Centralee, a provider, a recipient, or another user to breach law, contract, court order, professional duty, or binding platform rule"]
  ];

  return restrictions.map(([name, conduct]) => `${name}. You must not use or attempt to use Centralee to ${conduct}. This applies to manual conduct, software, another account, or a third party acting for you. You must not assist or knowingly permit the same conduct. We may use proportionate controls to detect risk, preserve evidence, limit a feature, remove unlawful material, suspend access, or report conduct where legally required. Enforcement may consider intent, severity, recurrence, impact, and cooperation.`);
}

function privacyDataSchedule() {
  const categories = [
    ["Identity and profile data", "name, profile image, business identity, role, and optional profile details", "create and personalise an account, identify workspace participants, and support recipient-facing business pages", "account settings, information you enter, and an authentication provider"],
    ["Contact data", "email address and contact details supplied for you, clients, prospects, collaborators, signers, or recipients", "deliver the requested service, address communications, authenticate users, and support legitimate business relationships", "you, another workspace user, a customer, or a recipient interaction"],
    ["Authentication data", "provider identifiers, verification state, sign-in method, session information, recovery events, and security signals", "authenticate access, maintain sessions, prevent account takeover, and investigate suspicious activity", "Firebase, Google sign-in where chosen, your browser, and our security systems"],
    ["Consent records", "accepted policy versions, acceptance time, signup method, account or email reference, and limited request metadata", "demonstrate agreement, administer policy changes, answer disputes, and meet accountability obligations", "the signup control and the request used to create an account"],
    ["Business and workspace data", "business name, branding, timezone, currency, preferences, templates, and workspace configuration", "configure the service and present consistent documents and pages", "account owners and authorised workspace users"],
    ["Client and lead data", "names, contact information, status, source, tags, notes, activity, preferences, and commercial context", "provide customer relationship and lead-management functions on the account holder's instructions", "workspace users, imports, and recipient interactions"],
    ["Proposal data", "scope, deliverables, prices, assumptions, validity, recipient details, viewing activity, choices, and acceptance status", "create, deliver, administer, and evidence proposal workflows", "workspace users and intended recipients"],
    ["Contract data", "contract terms, party details, signature information, timestamps, status, and related activity", "provide document, signature, completion, and recordkeeping functions", "workspace users, signers, and technical event records"],
    ["Project data", "projects, milestones, tasks, due dates, assignments, statuses, notes, and client-facing updates", "organise work and provide selected project information to authorised participants", "workspace users and invited recipients"],
    ["Meeting data", "availability, purpose, date, time, timezone, attendees, calendar references, and meeting links", "schedule meetings, prevent conflicts, send notices, and support optional calendar connections", "workspace users, attendees, and connected Google services when enabled"],
    ["Invoice data", "invoice identifiers, parties, addresses, line items, quantities, rates, tax fields, due dates, status, and notes", "create, present, track, and administer invoices", "workspace users, clients, and recorded transaction activity"],
    ["Subscription data", "plan, entitlement, price, currency, billing interval, renewal date, cancellation state, and provider customer references", "activate paid features, administer recurring access, prevent duplicate entitlements, and answer billing enquiries", "checkout selections, our systems, Razorpay, and Dodo Payments where applicable"],
    ["Transaction metadata", "provider order, payment, and subscription identifiers, amount, currency, status, timestamps, and verification outcome", "verify payment events, reconcile access, investigate failures or duplicates, and maintain financial records", "payment providers and verified webhooks"],
    ["Files and media", "documents, attachments, avatars, logos, images, and other content intentionally uploaded", "store, deliver, display, and secure user-requested content", "workspace users and authorised upload interfaces"],
    ["Communications data", "transactional email details, delivery events, support correspondence, notices, and recipient messages", "send requested communications, provide support, diagnose delivery, and maintain an appropriate business record", "users, recipients, ZeptoMail, Brevo, and support channels"],
    ["Public-page activity", "link identifier, viewed resource, action, timestamp, device or browser signals, and abuse-prevention state", "deliver intended public workflows, show relevant activity, enforce link controls, and deter repeated or fraudulent actions", "recipient browsers, request logs, and customer-directed pages"],
    ["Device and network data", "IP address, browser type, operating environment, language, request headers, approximate region, and identifiers used for protection", "deliver content, secure sessions, route traffic, prevent abuse, and diagnose compatibility", "your browser, network requests, Cloudflare, and application infrastructure"],
    ["Usage and diagnostics", "feature events, page and API activity, response status, error details, performance timing, and aggregated usage", "operate, troubleshoot, secure, understand, and improve the reliability of the service", "applications, infrastructure, logs, and support investigations"],
    ["Security and audit data", "login events, significant changes, signature or recipient events, webhook verification, fraud indicators, and investigation notes", "protect users, establish accountability, enforce terms, and respond to incidents or disputes", "service activity, providers, affected users, and our security review"],
    ["Support data", "the issue description, account context, attachments, troubleshooting details, and communications", "answer requests, reproduce problems, restore access, handle grievances, and improve support", "the person contacting us and relevant service records"],
    ["Feedback and research data", "product feedback, survey answers, interview notes, and voluntary suggestions", "understand user needs, prioritise improvements, and communicate about submitted feedback", "users who choose to participate"],
    ["Legal and compliance data", "complaints, rights requests, notices, dispute records, required verification, and official correspondence", "establish, exercise, or defend rights and comply with applicable obligations", "users, claimants, advisers, authorities, and our records"],
    ["Marketing preference data", "product communication choices and evidence of opt-in or opt-out where relevant", "respect communication choices and send permitted product information", "the preference control or direct request"],
    ["Derived and aggregate data", "summaries, counts, trends, risk indicators, and statistics produced from other service data", "provide dashboards, apply plan limits, detect abuse, and improve service performance", "calculation from the categories described above"]
  ];

  return categories.map(([name, examples, purpose, source]) => `${name}. This category may include ${examples}. We obtain it from ${source}. We process it to ${purpose}. We seek to limit processing to information reasonably connected to those purposes and restrict access where appropriate. Whether a field is mandatory depends on the feature. Missing or inaccurate information may make a function unavailable or incomplete. The account holder controls optional workspace content and should not submit excessive, unlawful, or irrelevant information.`);
}

function privacyRetentionSchedule() {
  const records = [
    ["Active account records", "while the account remains active and for a limited administrative period after closure", "operate the account, support reactivation where offered, resolve closure issues, and meet contractual obligations"],
    ["Workspace content", "while the customer maintains the workspace and through a reasonable deletion or export window following account closure", "provide customer-controlled workflows and allow orderly account administration"],
    ["Backups", "until the relevant protected backup cycles expire or are securely overwritten", "support resilience, disaster recovery, and service continuity"],
    ["Billing and transaction records", "for the period required by tax, accounting, payment, anti-fraud, and dispute obligations", "reconcile payments, demonstrate financial activity, address charge questions, and comply with recordkeeping law"],
    ["Consent and policy records", "for the life of the account and an appropriate period afterward", "demonstrate which terms were accepted and respond to legal or contractual questions"],
    ["Authentication and session records", "for short operational periods, with significant security events retained longer where justified", "maintain sessions, investigate account takeover, and protect users"],
    ["Security and abuse records", "for a risk-based period that may extend beyond account closure", "detect repeated attacks, enforce restrictions, protect other users, and establish or defend claims"],
    ["Public-page activity", "for the period needed to operate the workflow and maintain relevant document or abuse-prevention records", "show intended activity, support signatures or acceptance records, and investigate misuse"],
    ["Support records", "for a reasonable period after the request is resolved", "maintain continuity, measure support quality, and address recurring or disputed issues"],
    ["Privacy requests and grievances", "for an appropriate compliance and limitation period after completion", "demonstrate response, avoid repeated verification, and establish or defend legal rights"],
    ["Email delivery records", "for a limited diagnostic period, with important transactional notices retained where needed", "confirm sending, diagnose delivery, suppress invalid destinations, and maintain required notices"],
    ["Application logs", "for short, risk-based operational periods unless an event requires longer investigation", "diagnose errors, monitor reliability, prevent abuse, and investigate incidents"],
    ["Aggregated statistics", "for as long as they remain useful and no longer identify a person", "understand product performance, capacity, adoption, and reliability"],
    ["Files pending deletion", "until active copies and scheduled backup copies are removed through normal system cycles", "complete a reliable deletion without undermining backup integrity or security"],
    ["Records under legal hold", "until the relevant hold, investigation, proceeding, or binding preservation duty ends", "comply with law and preserve information needed for a dispute or official process"]
  ];

  return records.map(([name, period, reason]) => `${name}. We generally retain this information ${period}. The purpose is to ${reason}. We consider sensitivity, legal duties, expected disputes, security risk, provider dependencies, and whether aggregated information can serve the purpose. Expiry may not remove every protected backup immediately, but retained copies remain restricted from ordinary use. We may delete sooner when information is no longer needed or retain a limited record longer where law, fraud prevention, safety, or legal claims justify it.`);
}

const legalPages = {
  "/terms": {
    kicker: "Legal",
    intro: "These Terms and Conditions govern your access to and use of the Centralee website, applications, subscriptions, and related services.",
    note: "By creating an account, purchasing a subscription, or using Centralee, you agree to these Terms.",
    sections: [
      ["1. About Centralee", ["Centralee is a software-as-a-service platform for freelancers and independent businesses. It provides tools for client relationship management, leads, proposals, contracts, projects, meetings, invoices, payments records, reporting, and related business administration.", "In these Terms, “Centralee”, “we”, “us”, and “our” refer to the operator of the Centralee service. “You” and “your” refer to the person or business using the service."]],
      ["2. Eligibility and authority", ["You must be at least 18 years old and legally capable of entering into a binding agreement. If you use Centralee for an organisation, you confirm that you have authority to accept these Terms on its behalf."]],
      ["3. Accounts and security", ["You must provide accurate account information, keep your login credentials secure, and promptly notify us if you suspect unauthorised access. You are responsible for activity performed through your account unless caused by a failure of our systems.", "You may not share access beyond the collaborator allowance of your plan, impersonate another person, or create accounts using misleading information."]],
      ["4. The service", ["Features and limits depend on the selected plan. Current plan descriptions and prices are published on our Pricing page. We may improve, replace, or discontinue features where reasonably necessary, including for security, legal, provider, or product reasons.", "Centralee is an administrative software platform. It does not provide legal, tax, accounting, financial, or other professional advice. Templates and generated documents must be reviewed by you before use."]],
      ["5. Subscriptions, billing, and taxes", ["Paid subscriptions are billed in advance on a monthly or annual basis and automatically renew at the end of each billing period unless cancelled before the next renewal is processed. You authorise our payment provider to charge the applicable recurring amount and taxes using your selected payment method.", "Prices, billing intervals, included usage, and taxes are shown before checkout. We may change prices for a future billing period after giving reasonable notice. A price change does not alter an already-paid period.", "Founder or lifetime plans, when offered, are one-time purchases and do not renew. “Lifetime” refers to the commercial life of the applicable Centralee product offering, not the lifetime of any individual."]],
      ["6. Cancellation", ["You may cancel a recurring subscription from the billing section of your account. Cancellation prevents the next renewal charge and takes effect at the end of the billing period already paid for.", "For example, if your renewal date is the 17th and you cancel on the 16th before renewal is processed, you will not be charged on the 17th. If renewal is processed on the 17th and you cancel on the 19th, the completed charge is not refunded and paid features remain available until the end of that new paid period, normally the 17th of the following month for a monthly plan.", "More detail is available in our Cancellation and Refunds Policy, which forms part of these Terms."]],
      ["7. No-refund policy", ["Except where a refund is required by applicable law, all subscription, annual, lifetime, add-on, and other payments are final and non-refundable. We do not provide full or partial refunds or credits for unused time, plan downgrades, account inactivity, accidental renewal, or cancellation after a renewal has been processed."]],
      ["8. Your content and client data", ["You retain ownership of the information and content you submit to Centralee. You grant us a limited right to host, copy, transmit, process, and display that content only as needed to operate, secure, support, and improve the service.", "You are responsible for having a lawful basis and any necessary permissions to upload or process personal information belonging to clients, prospects, signers, collaborators, or other third parties. You are also responsible for the accuracy and legality of documents, invoices, contracts, messages, and payment instructions you create."]],
      ["9. Acceptable use", ["You must not use Centralee to break the law; infringe intellectual property or privacy rights; send spam or deceptive communications; distribute malware; attempt unauthorised access; interfere with service operation; scrape or reverse engineer protected parts of the service; process prohibited, fraudulent, or abusive transactions; or misuse public links and signatures.", "We may restrict or suspend access where reasonably necessary to investigate abuse, protect users, comply with law, or prevent harm."]],
      ["10. Third-party services", ["Centralee relies on third-party services for hosting, authentication, email, file delivery, calendars, and payments. Your use of optional integrations may also be subject to the provider’s terms. We are not responsible for third-party services outside our reasonable control, but we will take reasonable steps to manage integrations securely."]],
      ["11. Intellectual property", ["Centralee and its software, branding, designs, documentation, and original content are owned by or licensed to us. These Terms give you a limited, non-exclusive, non-transferable right to use the service during your permitted access period. They do not transfer ownership of Centralee intellectual property to you."]],
      ["12. Availability and disclaimers", ["We aim to provide a reliable service but do not promise uninterrupted or error-free operation. To the maximum extent permitted by law, the service is provided on an “as available” basis without implied warranties of merchantability, fitness for a particular purpose, or non-infringement.", "You are responsible for maintaining appropriate copies of critical business records and reviewing outputs before relying on them."]],
      ["13. Liability", ["To the maximum extent permitted by applicable law, Centralee will not be liable for indirect, incidental, special, consequential, or punitive loss, or for loss of profit, revenue, goodwill, data, or business opportunity. Our aggregate liability arising from the service will not exceed the amount you paid to Centralee during the six months immediately before the event giving rise to the claim.", "Nothing in these Terms excludes liability that cannot legally be excluded or limited."]],
      ["14. Termination", ["You may stop using the service at any time. We may suspend or terminate access for a material breach, fraud, security risk, unlawful use, non-payment, or where required by law. Where reasonably possible, we will provide notice and an opportunity to correct the issue.", "Sections that by their nature should continue, including payment obligations, intellectual property, disclaimers, liability limits, and dispute provisions, survive termination."]],
      ["15. Governing law and changes", ["These Terms are governed by the laws of India. Disputes are subject to the jurisdiction of competent courts in India, unless applicable consumer law requires otherwise.", "We may update these Terms to reflect changes in the service, law, or business operations. Material changes will be communicated through the service, website, or account email. Continued use after the effective date constitutes acceptance of the updated Terms."]],
      ["16. Detailed feature responsibilities", ["The following schedule explains the allocation of responsibility for significant parts of the service. It supplements, and does not narrow, the other provisions of these Terms.", ...termsFeatureSchedule()]],
      ["17. Detailed prohibited-use schedule", ["The following restrictions protect users, recipients, providers, and the integrity of the service. Examples are illustrative and do not limit a broader restriction stated elsewhere in these Terms.", ...termsUseSchedule()]],
      ["18. Orders, renewal, and payment administration", ["An order is an offer to purchase the plan shown at checkout. Access is confirmed only after the payment provider reports a successful transaction and our systems accept that result. A bank authorisation, pending debit, screenshot, or unverified message does not by itself establish payment. We may correct an entitlement when a payment is reversed, disputed, duplicated, fraudulent, refunded because law requires it, or never settled to us.", "Recurring billing is an instruction to seek payment at each renewal until cancellation takes effect. Processing time is controlled partly by banks and payment networks. You should cancel before the renewal date, not during or after processing, if you do not want another period. Removing an application, stopping use, allowing a card to expire, or asking a bank to reject payment is not a valid account cancellation.", "You are responsible for applicable taxes, duties, levies, and government charges unless the checkout expressly states that they are included. You must provide accurate billing information and any valid tax registration details before the relevant document is issued. We may issue invoices, receipts, credit documentation required by law, and provider records electronically.", "If payment fails, we may retry it where the provider and applicable rules permit, request a different payment method, limit paid features, or move the workspace to the free plan. We do not promise a grace period. You remain responsible for amounts properly incurred before access changes. A payment dispute should first be raised with support so records can be investigated promptly."]],
      ["19. Confidentiality and customer administration", ["Each party may receive non-public information that a reasonable person would understand to be confidential. The receiving party will use it only for the relationship, protect it with reasonable care, and disclose it only to people who need it and are bound to protect it. This obligation does not cover information independently developed, lawfully received without restriction, publicly available without breach, or required to be disclosed by law.", "You act as administrator for your workspace and determine who receives access, what they may see, and which public links are issued. Actions by an invited member, connected account, or person using valid credentials are treated as workspace activity. You must maintain an appropriate offboarding process and review recipient access whenever a commercial engagement or working relationship changes.", "If disclosure is legally compelled, the receiving party may disclose the required portion and, when law permits, provide notice so protective steps can be considered. Confidentiality obligations survive for as long as the information remains confidential. Trade secrets receive protection for as long as applicable law recognises them as trade secrets."]],
      ["20. Support, maintenance, and service changes", ["Support is supplied through the channels and service levels we publish. Unless a separate written agreement states otherwise, no guaranteed response or resolution time applies. We may request reasonable diagnostic information and may be unable to resolve an issue when access, reproduction steps, provider cooperation, or accurate context is unavailable.", "We may install updates, perform maintenance, change infrastructure, or temporarily restrict a feature to preserve security and reliability. Planned work will be scheduled and communicated where reasonably practicable. Urgent work may occur without advance notice. Internet, browser, device, identity, banking, email, and other provider failures can affect availability outside our direct control.", "We may change a feature where the change does not materially defeat the overall service purchased for the current period, or where security, law, provider requirements, abuse, or technical necessity requires it. If a paid service is permanently discontinued, we will address remaining access in a commercially reasonable manner subject to applicable law."]],
      ["21. Indemnity", ["To the extent permitted by law, you will defend, indemnify, and hold harmless Centralee and its personnel from third-party claims, losses, liabilities, penalties, and reasonable costs arising from your content, your client or recipient relationships, your breach of these Terms, your violation of law or another person's rights, or your misuse of the service. This obligation does not apply to the extent a claim was caused by Centralee's own breach or unlawful conduct.", "We will provide reasonable notice of a covered claim and allow you to control the defence and settlement, provided that no settlement admits fault by, imposes an obligation on, or restricts Centralee without our written consent. We may participate with counsel at our own cost. Failure to give prompt notice reduces the obligation only to the extent the delay causes material prejudice."]],
      ["22. General corporate provisions", ["Neither party is liable for delay or failure caused by events beyond reasonable control, including natural disaster, epidemic, war, civil disorder, labour disruption, government action, internet or utility failure, cyberattack by a third party, or widespread provider outage. This does not excuse payment already due, and the affected party must take reasonable steps to reduce the impact.", "You may not assign or transfer these Terms or an account without our written consent, except as part of a bona fide sale of substantially all relevant business assets if the recipient accepts these Terms and is legally eligible. We may assign these Terms in connection with a reorganisation, financing, merger, acquisition, or transfer of the service.", "If any provision is held unenforceable, it will be limited to the minimum necessary and the remainder will continue. A delay in enforcement is not a waiver. Headings aid reading but do not control interpretation. The words including and such as introduce examples and do not limit broader language.", "These Terms, the Privacy Policy, the Cancellation and Refunds Policy, the Shipping Policy, the order shown at checkout, and any expressly incorporated written addendum form the entire agreement about the service and replace earlier proposals or statements on that subject. A conflicting separately signed agreement controls only to the extent it expressly identifies the conflict.", "Notices to you may be delivered to the account email, displayed in the service, or posted on an applicable policy page. Legal notices to Centralee must be sent to support@centralee.com with sufficient detail to identify the sender, account, issue, and requested action. Electronic communications and records may satisfy writing requirements where applicable law permits."]],
      ["23. Contact", ["Questions about these Terms may be sent to support@centralee.com. Our Contact page provides the current support route."]]
    ]
  },
  "/privacy": {
    kicker: "Trust",
    intro: "This Privacy Policy explains what personal information Centralee processes, why we use it, and the choices available to you.",
    note: "It applies to centralee.com, the Centralee application, public client pages, support, and related services.",
    sections: [
      ["1. Who this policy covers", ["This policy covers visitors, account holders, collaborators, prospective users, and people who interact with public proposals, contracts, invoices, project portals, meetings, or other pages created through Centralee.", "When a Centralee customer enters information about their own clients or prospects, that customer is responsible for deciding why the information is used. Centralee processes it to provide the service on the customer’s instructions."]],
      ["2. Information we collect", ["Account information may include your name, email address, authentication provider, profile details, avatar, business details, and account preferences.", "Workspace content may include client and prospect details, notes, proposals, contracts, signatures, projects, tasks, meetings, invoices, financial records, files, communications, and other information you choose to enter.", "Billing information may include your plan, billing country, subscription or order identifiers, transaction amount, currency, status, and renewal dates. Payment-card, bank, UPI, or other payment instrument credentials are handled by the payment provider and are not stored by Centralee.", "Technical information may include IP and request information, browser and device characteristics, authentication and security events, device fingerprints used to protect public actions, application logs, usage data, and approximate country derived from network information.", "Support information includes messages, attachments, and account details you provide when contacting us."]],
      ["3. Our responsible processing commitments", ["We process personal information responsibly, fairly, transparently, and with respect for the people to whom it relates. In practical terms, we identify a legitimate purpose before processing, seek to collect only what is reasonably needed, take steps to keep important records accurate, limit access, apply proportionate security, retain information only for justified periods, and remain accountable for the providers and systems used to deliver Centralee.", "Responsible processing does not mean that every field or record is reviewed by a person. It means that product design, access controls, provider selection, retention decisions, incident response, and rights handling are governed by documented purposes and appropriate safeguards. We periodically reconsider whether a category remains necessary and whether the same outcome can reasonably be achieved with less information.", "We do not sell personal information. We do not use customer workspace content to advertise third-party products. We do not permit a provider to use workspace content for its independent advertising merely because it processes that content for Centralee. If an optional integration gives a provider an independent relationship with you, its own notice will govern that separate processing."]],
      ["4. How we use information", ["We use information to create and secure accounts; provide requested features; process subscriptions; deliver emails and notifications; operate public client workflows; provide support; prevent fraud and abuse; diagnose errors; enforce plan limits; maintain audit records; improve product reliability; and comply with legal obligations.", "We may combine related account, workspace, billing, and technical records when necessary to answer a request, diagnose an entitlement, detect abuse, or investigate an incident. Access is limited according to the task and the information should not be used for an unrelated purpose."]],
      ["5. Legal grounds", ["Depending on the context and applicable law, we process information to perform our contract with you, take requested steps before entering that contract, comply with legal obligations, pursue legitimate interests such as security and service improvement, and act on consent where consent is required. You may withdraw consent for consent-based processing, but this does not affect earlier lawful processing.", "Where we rely on legitimate interests, we consider the purpose, necessity, reasonable expectations, sensitivity, and potential effect on individuals. We apply safeguards and do not rely on that ground where the person's rights and interests should prevail. A customer may have its own legal ground for client data that Centralee processes on its instructions."]],
      ["6. Detailed data inventory", ["This inventory describes information that may be processed across Centralee. A particular account or visitor will not necessarily generate every category.", ...privacyDataSchedule()]],
      ["7. Roles and customer instructions", ["For account registration, subscription administration, direct support, security, policy acceptance, and Centralee's own operations, Centralee determines the relevant purposes and means of processing. For personal information placed in a workspace by a customer about its clients, prospects, signers, collaborators, or other contacts, the customer generally determines the business purpose and Centralee acts to provide the service on its instructions.", "Customer instructions include ordinary configuration and use of documented features, these contractual terms, and lawful support requests. We will not knowingly follow an instruction that requires unlawful processing. A customer is responsible for its own privacy notices, permissions, legal grounds, data accuracy, rights responses, and decisions about what is entered, shared, exported, or deleted.", "If a person asks us about customer-controlled workspace content, we may direct the request to the relevant customer because it is best positioned to identify the relationship and decide the response. We may assist the customer with available tools and reasonable technical information, subject to security, confidentiality, proportionality, and applicable law."]],
      ["8. Service providers", ["We share information only as needed with service providers that help operate Centralee, including Cloudflare for application delivery and security; Google Firebase and Google Cloud for authentication and data storage; Razorpay and Dodo Payments for billing; ZeptoMail or Brevo for transactional email; ImageKit for image and file delivery; and Google services for optional sign-in and calendar features.", "We assess providers according to the nature of their role, the information involved, security and reliability needs, contractual protections, location, and available alternatives. We seek commitments appropriate to the service and limit provider access to what is needed for its function. Providers may process information in India and other countries where they or their infrastructure operate.", "A provider can change its infrastructure, subprocessors, or legal terms. We monitor material operational changes through reasonable commercial processes and may replace a provider, modify a feature, or introduce additional safeguards when appropriate. A provider's independent services, such as a bank account, Google account, or payment instrument that you separately maintain, remain governed by that provider's direct relationship with you."]],
      ["9. International processing", ["Centralee is operated from India and uses service providers with infrastructure and personnel in multiple countries. Personal information may therefore be processed outside the country where a user or recipient is located. Privacy, government-access, and procedural laws can differ between locations.", "Where applicable law requires a transfer safeguard, we use a lawful mechanism and proportionate contractual, organisational, or technical measures. We also consider data location, access needs, encryption in transit, provider security, and the nature of the information. No transfer mechanism eliminates every risk, but international access is not authorised merely because it is technically possible."]],
      ["10. Public and customer-directed sharing", ["Information is shared with recipients when you intentionally send or publish a proposal, contract, invoice, project portal, meeting link, or other public link. You control the content and intended recipient of those pages. A person with a valid link may be able to view the associated content, so links should be treated as confidential where the underlying material is confidential.", "Workspace owners may share information with collaborators and configure recipient experiences. Recipients may provide information or take actions that become visible to the customer. Centralee does not decide the customer's underlying relationship with those people.", "We may disclose information when required by law, to respond to valid legal process, to protect rights and safety, or as part of a merger, financing, acquisition, reorganisation, insolvency, or transfer of the service subject to appropriate safeguards. We review demands for apparent validity and scope and may challenge or narrow a demand where lawful and appropriate."]],
      ["11. Cookies and local storage", ["Centralee uses browser storage and similar technologies for authentication, security, preferences, session continuity, and short-lived application caching. Payment and authentication providers may set their own essential technologies when their services are used.", "Some storage is essential for a requested login or application function. Clearing it may sign you out, remove a local preference, interrupt an email-link flow, or require data to be fetched again. Browser controls can manage local technologies, but disabling essential storage may prevent the service from working.", "We do not currently use third-party behavioural advertising cookies. If that changes, this policy and any required consent controls will be updated before such use."]],
      ["12. Retention framework", ["We keep personal information only for a period that is reasonably connected to service delivery, customer instructions, security, legitimate business records, or law. The schedule below describes the factors and typical approach rather than promising a single deletion date for every record.", ...privacyRetentionSchedule()]],
      ["13. Security governance", ["We use reasonable administrative, technical, and organisational safeguards designed to protect information, including authenticated access, provider security controls, encrypted network transport, access restrictions, webhook verification, and audit or abuse-prevention records. Safeguards are selected with regard to the nature of the system, sensitivity, credible threats, implementation cost, and available technology.", "Security is a shared responsibility. You should protect your email and Google accounts, use a strong unique password where applicable, secure devices, review collaborators, verify recipients, avoid exposing public links, and report suspected unauthorised access promptly. We will never ask for a password, card credential, one-time password, CVV, UPI PIN, or bank password through ordinary support.", "We investigate suspected incidents to determine scope, contain risk, restore safe operation, preserve relevant evidence, and make notifications where applicable law requires them. Not every unsuccessful attack, blocked request, service error, or provider alert is a personal-data breach. No online service can guarantee absolute security."]],
      ["14. Individual choices and rights", ["Subject to applicable law, you may request access to or information about your personal information, correction of inaccurate or incomplete information, deletion, restriction or objection, withdrawal of consent, portability where it applies, and review of certain automated decisions. You may also raise a grievance or complain to an appropriate authority. Rights vary by location and circumstances and may be subject to exemptions.", "Many account and workspace details can be reviewed or changed directly in the application. For other requests, email support@centralee.com with the subject Privacy Request and describe the information, account, relationship, and requested outcome. Do not send identity documents unless we ask for a proportionate verification method.", "We may verify identity and authority before disclosing or changing information. Verification protects the person concerned and may use the account email, an authenticated session, relevant transaction context, or other limited evidence. An agent must demonstrate authority where law permits an authorised agent.", "We will respond within the period required by applicable law. Complex, numerous, unclear, or third-party-dependent requests may require clarification or an extension where allowed. We may refuse or limit a request where an exemption applies, the request would adversely affect another person's rights, identity cannot be verified, retention is legally required, or the request is manifestly unfounded or excessive. We will explain the applicable reason when required.", "Withdrawing consent does not invalidate earlier lawful processing. Objecting to necessary contractual processing may mean the relevant service cannot continue. Deletion from active systems may not immediately remove protected backup copies, de-identified statistics, records needed for security, or information another customer independently controls."]],
      ["15. Automated processing and fairness", ["Centralee may use rules and automated signals to authenticate requests, prevent repeated actions, enforce plan limits, route traffic, identify suspicious behaviour, and calculate dashboard or billing states. These tools support service operation and security. We do not currently use customer workspace content to make decisions that produce legal or similarly significant effects about the subject on Centralee's own behalf.", "Automated controls can make mistakes. If a security or entitlement control materially affects access, contact support with relevant context so the matter can be reviewed. We assess signals in context and may ask for verification before restoring access or changing a protected record.", "We seek to avoid unjustified discrimination in our own processing. Customers remain responsible for decisions they make using their records, reports, proposals, contracts, invoices, or other workspace content and must not use Centralee to make unlawful discriminatory decisions."]],
      ["16. Accuracy, minimisation, and access", ["We design fields and workflows around identifiable product purposes and seek not to require information that is unnecessary for the requested function. Optional fields should be used with the same restraint. Customers should periodically review stored client information, remove obsolete details, and restrict sensitive notes to people with a legitimate need.", "People can correct many account details directly, while customers control most workspace content. We may correct system records when reliable evidence shows an error. We do not guarantee that customer-supplied information is accurate and ordinarily do not independently verify the facts in proposals, contracts, invoices, profiles, or notes.", "Access by Centralee personnel is limited to legitimate operational needs such as support, security, reliability, billing administration, or legal compliance. Access may be logged or controlled through provider and application systems. Confidentiality duties and role expectations apply to people authorised to handle information."]],
      ["17. Account closure and deletion", ["An account holder may request closure through available settings or support. Before closure, the customer should export any records it is required to keep and resolve active subscriptions, recipient workflows, collaborator access, and outstanding business obligations. Account closure does not cancel or rewrite the customer's external contracts, invoices, or legal duties.", "Following a valid closure request, active access is disabled and information enters applicable deletion and retention processes. Some records remain where needed for payment reconciliation, tax, consent evidence, fraud prevention, security, disputes, provider settlement, backup integrity, or other legal obligations. Retained information remains subject to this policy and is not used to continue ordinary workspace operations.", "Public links may stop working when their underlying record or workspace is disabled, but recipients may have downloaded, printed, forwarded, or independently retained information. Centralee cannot delete copies outside systems it controls."]],
      ["18. Children", ["Centralee is intended for business users aged 18 or older and is not directed to children. Customers must not knowingly use the service to build profiles about children or collect children's information unless they have a lawful, necessary, and appropriately safeguarded business purpose that is compatible with the service.", "If you believe a child has created an account or personal information about a child has been submitted inappropriately, contact us with sufficient context so we can review and take proportionate action. We may coordinate with the relevant customer where it controls the record."]],
      ["19. Changes and contact", ["We may update this policy when our services, providers, or legal obligations change. Material changes will be posted here and, where appropriate, communicated through the service or email. The last-updated date identifies the current version, and the signup record stores the version accepted when an account is created.", "For privacy questions, rights requests, or grievances, email support@centralee.com with the subject Privacy Request. Include the relevant account email and a clear description, but never include passwords, payment credentials, one-time passwords, CVV, UPI PINs, or bank passwords. We will acknowledge and address requests within a reasonable period consistent with applicable law.", "If a response does not resolve a concern, reply with the reasons and ask for grievance review. This internal route does not limit any right to contact a competent regulator, court, payment provider, or other authority available under applicable law."]]
    ]
  },
  "/shipping": {
    kicker: "Delivery",
    intro: "Centralee is a digital software service. We do not sell or ship physical goods.",
    note: "No courier, postal delivery, shipping fee, or physical delivery timeline applies to a Centralee subscription.",
    sections: [
      ["1. Digital delivery", ["Account access is delivered electronically through the Centralee web application. Free access begins after account creation. Paid features are enabled after the payment provider confirms a successful subscription or one-time purchase."]],
      ["2. Delivery timing", ["Digital access is normally available immediately or within a few minutes of successful payment confirmation. Payment-provider, banking, authentication, email, or network delays may occasionally postpone activation."]],
      ["3. Delivery destination", ["The service is delivered to the Centralee account associated with the email address and workspace used at checkout. Customers are responsible for providing a valid email address and maintaining access to their account."]],
      ["4. No shipping charges", ["Centralee does not charge shipping, handling, courier, or customs fees. Subscription prices and applicable taxes are displayed during checkout."]],
      ["5. Activation problems", ["If payment succeeds but paid access is not visible, sign out and back in, refresh the billing page, and then contact support@centralee.com with the account email, payment date, amount, and Razorpay payment or subscription identifier. Do not send card numbers, UPI PINs, OTPs, or bank credentials."]],
      ["6. Related policies", ["Digital delivery does not change the subscription cancellation or no-refund rules. Please review the Cancellation and Refunds Policy and Terms and Conditions before purchasing."]]
    ]
  },
  "/cancellation-and-refunds": {
    kicker: "Billing",
    intro: "Recurring subscriptions can be cancelled before the next renewal. Payments already processed are final and non-refundable.",
    note: "Cancellation ends future renewal; it does not remove access you already paid for.",
    sections: [
      ["1. Cancelling a subscription", ["You can cancel from the billing controls in your Centralee account. A valid cancellation is scheduled for the end of the current paid billing period and stops the next automatic renewal.", "To avoid the next charge, cancellation must be completed before the payment provider processes the renewal. The renewal date and current paid-period end are shown in your account where available."]],
      ["2. How the billing date works", ["If a monthly subscription renews on the 17th and you cancel on the 16th before renewal is processed, no new charge is made on the 17th and paid access ends when the current period expires.", "If the subscription renews on the 17th and you cancel on the 19th, the 17th charge has already purchased the next monthly period. The subscription will not renew again, and you may continue using paid features until that paid period ends, normally on the 17th of the following month.", "The same rule applies to annual subscriptions: cancellation after an annual renewal stops the following annual renewal, while access continues until the end of the annual period already paid for."]],
      ["3. No refunds or prorated credits", ["All payments are final and non-refundable except where applicable law requires otherwise. We do not issue refunds or credits for unused days or months, cancellation after renewal, accidental renewal, account inactivity, failure to use features, plan downgrades, or dissatisfaction after purchase.", "Cancelling does not reverse a completed charge. We therefore recommend reviewing the renewal date and cancelling before it if you do not want another billing period."]],
      ["4. One-time and lifetime purchases", ["Founder, lifetime, or other one-time purchases do not renew and cannot be cancelled as recurring subscriptions. These purchases are final and non-refundable except where applicable law requires otherwise."]],
      ["5. Failed and duplicate payments", ["A failed or declined payment does not create a right to paid access. If a bank or payment provider shows a temporary debit for a failed transaction, reversal timing is controlled by that provider and the relevant bank.", "If you believe the same purchase was charged more than once or a charge was unauthorised, contact support promptly. We will investigate provider records and take any action required by applicable law or payment-network rules. This review is not a general refund entitlement."]],
      ["6. Access after cancellation", ["Paid features remain available through the current paid-period end, subject to these Terms and any suspension required for fraud, abuse, security, or legal reasons. After the period ends, the workspace moves to the features and limits available on the free plan unless a new paid subscription is started."]],
      ["7. Plan changes", ["Upgrades may take effect immediately and may create a prorated charge determined at checkout. Downgrades may be scheduled for a future cycle. A completed plan-change charge is non-refundable."]],
      ["8. Billing support", ["For cancellation or billing questions, email support@centralee.com from the address associated with your account. Include the workspace email, payment date, amount, and payment or subscription identifier. Never send full payment-card details, passwords, UPI PINs, or OTPs."]]
    ]
  },
  "/contact": {
    kicker: "Support",
    intro: "Contact Centralee for account, subscription, billing, privacy, security, or product questions.",
    note: "The official support address is support@centralee.com.",
    contacts: [
      ["Customer support", "Product, account, access, and general questions", "support@centralee.com"],
      ["Billing and cancellation", "Subscription status, renewal, cancellation, and payment questions", "support@centralee.com"],
      ["Privacy and grievances", "Personal-information requests and privacy concerns", "support@centralee.com"],
      ["Security", "Suspected vulnerabilities or unauthorised account activity", "support@centralee.com"]
    ],
    sections: [
      ["Before contacting us", ["For account-specific help, write from the email address connected to your Centralee account. Include a clear description, relevant dates, and the workspace or public-link identifier where appropriate."]],
      ["Payment enquiries", ["For a payment issue, include the account email, payment date, amount, currency, and Razorpay payment or subscription identifier. Never send card numbers, CVV, bank passwords, UPI PINs, or OTPs."]],
      ["Response times", ["We aim to acknowledge support requests within two business days. Complex billing, privacy, security, or provider investigations may require additional time. Support is provided electronically."]],
      ["Business presence", ["Centralee is a digital software business operating from India and serving customers online. Products and subscriptions are delivered electronically; no walk-in or physical retail support is provided."]],
      ["Useful links", ["For subscription rules, review the Cancellation and Refunds Policy. For data questions, review the Privacy Policy. For service rules, review the Terms and Conditions."]]
    ]
  }
};

function renderLegalPage(pageItem, policy) {
  const canonical = `${siteUrl}${pageItem.slug}`;
  const title = `${pageItem.title} | Centralee`;
  const schema = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: pageItem.title,
    url: canonical,
    description: pageItem.summary,
    dateModified: "2026-07-13",
    publisher: { "@type": "Organization", name: "Centralee", url: `${siteUrl}/` }
  });
  const sectionLinks = policy.sections.map(([heading], index) => `<a href="#section-${index + 1}">${escapeHtml(heading)}</a>`).join("");
  const contactCards = policy.contacts ? `<div class="contact-grid">${policy.contacts.map(([title, description, email]) => `<article><h2>${escapeHtml(title)}</h2><p>${escapeHtml(description)}</p><a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></article>`).join("")}</div>` : "";
  const sections = policy.sections.map(([heading, paragraphs], index) => `<section class="policy-section" id="section-${index + 1}"><h2>${escapeHtml(heading)}</h2>${paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}</section>`).join("");
  const policyLinks = policyNavItems.map(([href, label]) => `<a href="${href}"${pageItem.slug === href.slice(0, -1) ? " aria-current=\"page\"" : ""}>${escapeHtml(label)}</a>`).join("");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(pageItem.summary)}" />
    <meta name="robots" content="index,follow" />
    <link rel="canonical" href="${canonical}" />
    <link rel="stylesheet" href="/seo.css" />
    <link rel="icon" type="image/png" href="/favicon.png" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(pageItem.summary)}" />
    <meta property="og:url" content="${canonical}" />
    <script type="application/ld+json">${safeJsonForHtml(schema)}</script>
  </head>
  <body class="policy-page">
    <header class="site-shell">
      <div class="topbar policy-topbar">
        <a class="brand" href="/"><img src="/logo.png" alt="" /><span>Centralee</span></a>
        <nav class="topnav" aria-label="Primary"><a href="/product/">Product</a><a href="/pricing/">Pricing</a><a href="/contact/">Contact</a></nav>
        <a class="cta" href="${signupUrl}">Get started</a>
      </div>
    </header>
    <main class="site-shell">
      <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span class="crumb-sep">/</span><span aria-current="page">${escapeHtml(pageItem.title)}</span></nav>
      <header class="policy-hero">
        <p class="eyebrow">${escapeHtml(policy.kicker)}</p>
        <h1>${escapeHtml(pageItem.title)}</h1>
        <p class="lede">${escapeHtml(policy.intro)}</p>
        <p class="policy-updated">Last updated ${policyUpdated}</p>
        <div class="policy-note"><strong>At a glance</strong><p>${escapeHtml(policy.note)}</p></div>
      </header>
      ${contactCards}
      <div class="policy-layout">
        <aside class="policy-index" aria-label="On this page"><strong>On this page</strong><nav>${sectionLinks}</nav></aside>
        <article class="policy-content">${sections}</article>
      </div>
    </main>
    <footer class="policy-footer">
      <div class="site-shell"><p>© ${new Date().getFullYear()} Centralee</p><nav aria-label="Policies">${policyLinks}</nav></div>
    </footer>
  </body>
</html>`;
}

function renderPage(pageItem, group) {
  if (legalPages[pageItem.slug]) return renderLegalPage(pageItem, legalPages[pageItem.slug]);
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
          <a href="/founder/">Founder</a>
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
            <span class="meta-label">Built for</span>
            <p>${escapeHtml(pageItem.audience)}</p>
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
          <h2>Why Centralee</h2>
          <p>${escapeHtml(group.description)}</p>
          <p>Each part of the workflow stays close to the client context it needs, reducing manual re-entry and missed follow-up.</p>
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
        <h2>What this helps you do</h2>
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
  const indexedPages = [{ slug: "/", priority: "1.0" }, ...pages];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexedPages
  .map(
    (pageItem) => `  <url>
    <loc>${siteUrl}${pageItem.slug}</loc>
    <changefreq>weekly</changefreq>
    <priority>${pageItem.priority ?? (pageItem.slug === "/product" || pageItem.slug === "/product/crm" ? "0.9" : "0.7")}</priority>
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

function buildLlms() {
  return `# Centralee

> Centralee is a connected operating workspace for independent service professionals. It helps freelancers manage leads, clients, proposals, contracts, projects, invoices, payment status, and public client project portals.

## Product facts

- Centralee is for solo freelancers, consultants, developers, designers, marketers, writers, fractional operators, and solo agencies.
- Current workflow: Lead → Pipeline → Client → Proposal → Contract → Invoice → Payment → Project → Portal.
- Current tools include CRM and lead tracking, proposals, contracts with public signing links, invoices with PDF views and payment status, projects, public project portals, meetings, reminders, and workspace reporting.
- Public lead capture forms and a pipeline Kanban are planned, not current product capabilities.
- Contract templates are starting points, not legal advice.

## Key pages

- [Product overview](${siteUrl}/product): Centralee's connected freelancer operating system.
- [Freelancer tools](${siteUrl}/tools): Index of invoice, contract, lead-management, and client-portal tools.
- [Invoice generator](${siteUrl}/tools/invoice-generator): Invoices, PDF views, payment status, and linked project context.
- [Contract maker](${siteUrl}/tools/contract-maker): Templates, signing links, statuses, and audit records.
- [Lead manager](${siteUrl}/tools/lead-manager): Prospect tracking, follow-ups, pipeline, and client conversion.
- [Client portal](${siteUrl}/tools/client-portal): Public project portals for client-linked delivery work.
- [Pricing](${siteUrl}/pricing): Current pricing information.
- [Contact](${siteUrl}/contact): Customer and account support.

## Full index

- [Complete page catalogue](${siteUrl}/llms-full.txt)
- [Structured page catalogue](${siteUrl}/seo-catalog.json)
- [XML sitemap](${siteUrl}/sitemap.xml)
`;
}

function buildFullLlms(pages) {
  return `# Centralee: complete public page index

For current product facts, use the product overview and tool pages. Do not describe planned features as available.

${pageGroups
  .map((group) => `## ${group.title}\n\n${group.pages.map((pageItem) => `- [${pageItem.title}](${siteUrl}${pageItem.slug}): ${pageItem.summary}`).join("\n")}`)
  .join("\n\n")}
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

a:focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: 4px;
}

.policy-page {
  background: var(--bg);
}

.policy-topbar {
  border-bottom: 1px solid var(--line);
}

.policy-hero {
  max-width: 52rem;
  padding: 4rem 0 3rem;
}

.policy-hero h1 {
  max-width: 16ch;
}

.policy-updated {
  margin: 1rem 0 0;
  font-size: 0.9rem;
}

.policy-note {
  margin-top: 2rem;
  border-left: 3px solid var(--accent);
  background: var(--panel);
  padding: 1.2rem 1.4rem;
}

.policy-note strong {
  display: block;
  margin-bottom: 0.35rem;
}

.policy-note p {
  margin: 0;
}

.policy-layout {
  display: grid;
  grid-template-columns: 15rem minmax(0, 46rem);
  gap: clamp(2rem, 7vw, 6rem);
  align-items: start;
  padding-bottom: 5rem;
}

.policy-index {
  position: sticky;
  top: 1.5rem;
  border-top: 1px solid var(--line);
  padding-top: 1rem;
}

.policy-index > strong {
  font-size: 0.85rem;
}

.policy-index nav {
  display: grid;
  gap: 0.7rem;
  margin-top: 1rem;
}

.policy-index a {
  color: var(--muted);
  font-size: 0.82rem;
  line-height: 1.35;
}

.policy-index a:hover,
.policy-footer a:hover,
.policy-footer a[aria-current="page"] {
  color: var(--accent);
}

.policy-content {
  min-width: 0;
}

.policy-section {
  scroll-margin-top: 2rem;
  border-top: 1px solid var(--line);
  padding: 2rem 0;
}

.policy-section:first-child {
  border-top: 0;
  padding-top: 0;
}

.policy-section h2,
.contact-grid h2 {
  margin: 0 0 1rem;
  color: var(--text);
  font-size: clamp(1.25rem, 2vw, 1.65rem);
}

.policy-section p {
  max-width: 68ch;
  margin: 0;
}

.policy-section p + p {
  margin-top: 1rem;
}

.contact-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1px;
  margin: 0 0 4rem;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 1rem;
  background: var(--line);
}

.contact-grid article {
  background: var(--panel-2);
  padding: 1.5rem;
}

.contact-grid p {
  margin: 0 0 1rem;
}

.contact-grid a {
  color: var(--accent);
  font-weight: 700;
}

.policy-footer {
  border-top: 1px solid var(--line);
  background: var(--panel-2);
}

.policy-footer .site-shell {
  display: flex;
  justify-content: space-between;
  gap: 2rem;
  padding-top: 2rem;
  padding-bottom: 2rem;
}

.policy-footer p {
  margin: 0;
}

.policy-footer nav {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.75rem 1.25rem;
  color: var(--muted);
  font-size: 0.82rem;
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

  .policy-hero {
    padding: 3rem 0 2.5rem;
  }

  .policy-layout {
    grid-template-columns: 1fr;
    gap: 2.5rem;
  }

  .policy-index {
    position: static;
  }

  .contact-grid {
    grid-template-columns: 1fr;
  }

  .policy-footer .site-shell {
    flex-direction: column;
  }

  .policy-footer nav {
    justify-content: flex-start;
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

await generateSite();
