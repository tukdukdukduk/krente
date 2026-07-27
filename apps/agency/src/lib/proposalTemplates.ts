export interface ProposalTemplatePreset {
  id: string;
  title: string;
  category: string;
  tagline: string;
  icon: string;
  defaultScope: string;
  defaultTimeline: string;
  defaultTerms: string;
  defaultLineItems: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
  }>;
  estimatedValue: number;
  engagementType?: "one_time" | "monthly_retainer";
  serviceCommitment?: string;
  discoveryQuestions?: string[];
}

export const PROPOSAL_TEMPLATES: ProposalTemplatePreset[] = [
  {
    id: "web-app-dev",
    title: "Custom Web Product Build",
    category: "Software Development",
    tagline: "A milestone-led product build covering architecture, interface, implementation, QA, and launch.",
    icon: "Code2",
    estimatedValue: 185000,
    serviceCommitment: "Six-week delivery window from confirmed kickoff",
    discoveryQuestions: ["What business outcome must this product achieve?", "Which features are essential for the first release?", "Who provides final approvals and access credentials?"],
    defaultScope: `### Project Objectives
Deliver a high-performance, responsive web application tailored to business goals with secure user authentication, database integration, and intuitive dashboard interfaces.

### Key Deliverables
- **Phase 1: Architecture & Data Modeling**
  - Database schema definition & API spec documentation.
  - User role permissions & auth setup.
- **Phase 2: Frontend & Core UI Component Development**
  - Responsive, accessible product interfaces for the agreed priority workflows.
  - Interactive tables, real-time filters, and state management.
- **Phase 3: Application Services & Agreed Integrations**
  - Secure application services with validation, access control, and documented interfaces.
  - Integration of the third-party systems confirmed during discovery.
- **Phase 4: QA, Performance Optimization & Launch**
  - End-to-end unit and integration testing.
  - Production deployment, domain configuration, handover notes, and launch support.`,
    defaultTimeline: "6 Weeks (Milestones: Week 2 Architecture, Week 4 Core Features, Week 6 Launch)",
    defaultTerms: "50% Upfront deposit before kickoff. 25% upon Milestone 2 code review. 25% final balance upon launch.",
    defaultLineItems: [
      { description: "System Architecture, DB Schema & API Design", quantity: 1, unitPrice: 35000 },
      { description: "Frontend UI/UX Implementation & Component Design", quantity: 1, unitPrice: 75000 },
      { description: "Backend API Services & Third-party Payment Integration", quantity: 1, unitPrice: 55000 },
      { description: "Testing, QA Deployment & Hosting Configuration", quantity: 1, unitPrice: 20000 }
    ]
  },
  {
    id: "ui-ux-design",
    title: "Product Design and Handoff",
    category: "Product Design",
    tagline: "User research, wireframing, high-fidelity Figma prototypes, and scalable design system.",
    icon: "Palette",
    estimatedValue: 120000,
    serviceCommitment: "Four-week design engagement",
    discoveryQuestions: ["Which user journey needs the most improvement?", "What existing research or brand system should be used?", "Who reviews and approves design decisions?"],
    defaultScope: `### Project Objectives
Create an exceptionally intuitive, visual-grade user interface and reusable design system in Figma to elevate product UX and user retention.

### Key Deliverables
- **User Research & Competitor Benchmarking**
  - User flow mapping and wireframe sketches.
- **High-Fidelity UI Design (Figma)**
  - Desktop, Tablet, and Mobile adaptive screen designs.
  - Micro-interactions, hover states, and animated prototype flows.
- **Scalable Design System Component Library**
  - Typography tokens, color palettes, icon libraries, buttons, input variants, and modal dialogs.
- **Developer Handoff Package**
  - Complete Figma design specs, assets export, and redline guides.`,
    defaultTimeline: "4 Weeks (Milestones: Week 1 Wireframes, Week 3 High-Fi UI, Week 4 Handoff)",
    defaultTerms: "50% Upfront deposit. 50% upon delivery of Figma design system package.",
    defaultLineItems: [
      { description: "User Flow Mapping & Low-Fidelity Wireframes", quantity: 1, unitPrice: 25000 },
      { description: "High-Fidelity App Screen Designs & Prototypes", quantity: 1, unitPrice: 65000 },
      { description: "Component Design System & Token Specs", quantity: 1, unitPrice: 30000 }
    ]
  },
  {
    id: "brand-identity",
    title: "Brand Identity System",
    category: "Branding",
    tagline: "Complete brand identity including primary/secondary logos, color palette, typography, and brand book.",
    icon: "Sparkles",
    estimatedValue: 85000,
    serviceCommitment: "Three-week identity engagement",
    discoveryQuestions: ["What should customers understand or feel about the brand?", "Which competitors or visual directions should be avoided?", "Who owns final creative approval?"],
    defaultScope: `### Project Objectives
Establish a distinctive, modern brand identity that captures your company's core values and stands out in competitive markets.

### Key Deliverables
- **Brand Strategy & Positioning**
  - Visual identity moodboards & direction alignment.
- **Logo System Design**
  - Primary logo, wordmark, logomark, and monochrome vector assets (.SVG, .AI, .PNG).
- **Brand Guidelines Book (PDF & Digital)**
  - Color palette codes (HEX, RGB, CMYK), typography pairing rules, spacing guidelines, and usage rules.
- **Collateral Assets**
  - Social media media kit templates, business cards, letterhead, and presentation deck templates.`,
    defaultTimeline: "3 Weeks (Milestones: Week 1 Moodboards & Concepts, Week 2 Logo Refinement, Week 3 Brand Guidelines)",
    defaultTerms: "50% Deposit upon signing. 50% upon delivery of master brand package files.",
    defaultLineItems: [
      { description: "Brand Discovery & Logo Suite Design", quantity: 1, unitPrice: 45000 },
      { description: "Comprehensive Brand Guidelines & Typography Rules", quantity: 1, unitPrice: 25000 },
      { description: "Social Media & Marketing Collateral Templates", quantity: 1, unitPrice: 15000 }
    ]
  },
  {
    id: "mobile-app-dev",
    title: "iOS and Android Product Build",
    category: "Mobile Engineering",
    tagline: "React Native / Flutter mobile app with push notifications, offline support, and store submission.",
    icon: "Smartphone",
    estimatedValue: 240000,
    serviceCommitment: "Eight-week build and submission window",
    discoveryQuestions: ["Which devices and operating-system versions must be supported?", "Are developer accounts and backend APIs ready?", "Which features are required for store submission?"],
    defaultScope: `### Project Objectives
Build and deploy a smooth, high-performance cross-platform mobile application for iOS App Store and Google Play Store.

### Key Deliverables
- **Mobile Architecture & Platform Setup**
  - Agreed cross-platform or native foundation, environments, and release workflow.
- **Core Feature Implementation**
  - The authentication, notifications, and offline behavior confirmed in the final scope.
- **API Synchronization & State Management**
  - Real-time sync, background data refetching, and caching.
- **App Store & Play Store Publishing**
  - App icons, screenshots, store listings, and build submission assistance.`,
    defaultTimeline: "8 Weeks (Milestones: Week 3 Alpha Build, Week 6 Beta Testing, Week 8 App Store Launch)",
    defaultTerms: "40% Deposit. 30% Beta Release. 30% Final Store Approval.",
    defaultLineItems: [
      { description: "Cross-Platform App Engine & Core Architecture", quantity: 1, unitPrice: 90000 },
      { description: "UI Screens, Navigation & Offline Caching", quantity: 1, unitPrice: 95000 },
      { description: "Push Notifications, Biometrics & Store Submission", quantity: 1, unitPrice: 55000 }
    ]
  },
  {
    id: "growth-seo",
    title: "Monthly Organic Growth Retainer",
    category: "Digital Growth",
    tagline: "Technical SEO audit, keyword targeting, content strategy, backlink building, and monthly analytics.",
    icon: "TrendingUp",
    estimatedValue: 60000,
    engagementType: "monthly_retainer",
    serviceCommitment: "Monthly delivery cycle with one reporting review",
    discoveryQuestions: ["Which products, locations, or audiences are the priority?", "What analytics and CMS access is available?", "Which conversion action defines success?"],
    defaultScope: `### Project Objectives
Drive organic search traffic, increase domain authority, and generate inbound sales leads through strategic technical SEO and high-intent content.

### Key Deliverables
- **Comprehensive Technical SEO Audit**
  - Core Web Vitals optimization, site speed improvements, canonical tags, and XML sitemap fixes.
- **Keyword Research & Content Strategy**
  - High-intent keyword mapping and content calendar.
- **On-Page SEO & Content Creation**
  - 4 SEO-optimized long-form articles per month + meta titles and schema markup.
- **Monthly Analytics & Performance Reports**
  - Rank tracking, traffic conversion breakdown, and continuous recommendations.`,
    defaultTimeline: "Monthly Ongoing Campaign (First Audit in Week 1)",
    defaultTerms: "Billed monthly in advance. 30-day cancellation notice.",
    defaultLineItems: [
      { description: "Technical SEO Audit & On-Page Code Optimization", quantity: 1, unitPrice: 20000 },
      { description: "Monthly High-Intent Content Production (4 Articles)", quantity: 1, unitPrice: 28000 },
      { description: "Backlink Outreach & Rank Tracking Analytics", quantity: 1, unitPrice: 12000 }
    ]
  },
  {
    id: "retainer-advisory",
    title: "Product and Engineering Retainer",
    category: "Retainer Services",
    tagline: "Dedicated senior engineering hours, priority SLA response, continuous feature enhancements, and code reviews.",
    icon: "ShieldCheck",
    estimatedValue: 95000,
    engagementType: "monthly_retainer",
    serviceCommitment: "Up to 40 hours per month with priority production support",
    discoveryQuestions: ["What work should receive priority each month?", "What response time is required for critical issues?", "Who can approve scope and production access?"],
    defaultScope: `### Project Objectives
Provide reliable, on-demand senior engineering support, ongoing feature development, and infrastructure monitoring.

### Key Deliverables
- **Dedicated Development Capacity**
  - Up to 40 hours of dedicated engineering/design work per month.
- **Priority SLA & Bug Hotfixes**
  - Same-day response SLA for critical production bugs.
- **Infrastructure & Dependency Maintenance**
  - Security updates, library upgrades, and performance tuning.
- **Bi-weekly Strategy & Architecture Syncs**
  - Product roadmap review and technical consulting.`,
    defaultTimeline: "Monthly Recurring (Renewed automatically)",
    defaultTerms: "Monthly retainer paid on the 1st of every month.",
    defaultLineItems: [
      { description: "Monthly Dedicated Engineering Hours (40 Hrs)", quantity: 1, unitPrice: 80000 },
      { description: "Priority Production SLA Support & Maintenance", quantity: 1, unitPrice: 15000 }
    ]
  },
  {
    id: "consulting-advisory",
    title: "Strategy and Advisory Engagement",
    category: "Consulting",
    tagline: "A decision-led consulting engagement with discovery, recommendations, working sessions, and an action plan.",
    icon: "Sparkles",
    estimatedValue: 75000,
    serviceCommitment: "Four-week advisory engagement with two stakeholder workshops",
    discoveryQuestions: ["Which decision or outcome must this engagement unlock?", "Who needs to participate in discovery and approve recommendations?", "What existing research, data, or constraints should shape the work?"],
    defaultScope: `### Intended Outcome
Help the client reach a clear, evidence-based decision and leave with an executable plan rather than a generic report.

### Included Work
- **Discovery and Context Review**
  - Stakeholder interviews and review of the material supplied by the client.
  - Agreement on the decision criteria, constraints, and success measures.
- **Analysis and Working Sessions**
  - Research and analysis focused on the agreed business question.
  - Two facilitated working sessions with written decisions and open questions.
- **Recommendation and Action Plan**
  - Prioritized recommendations with rationale, dependencies, risks, and owners.
  - A 30/60/90-day action plan and final decision readout.

### Boundaries
Implementation, third-party research costs, and work outside the agreed decision area are quoted separately.`,
    defaultTimeline: "4 Weeks (Discovery, Analysis, Recommendation, Final Readout)",
    defaultTerms: "50% on booking. 50% before the final recommendation and action-plan handoff.",
    defaultLineItems: [
      { description: "Discovery, stakeholder interviews, and context review", quantity: 1, unitPrice: 20000 },
      { description: "Analysis and facilitated decision workshops", quantity: 1, unitPrice: 30000 },
      { description: "Recommendation deck and 30/60/90-day action plan", quantity: 1, unitPrice: 25000 }
    ]
  },
  {
    id: "writing-content-package",
    title: "Messaging and Content Package",
    category: "Writing & Copy",
    tagline: "Audience research, message direction, priority copy assets, revision rounds, and a usable voice guide.",
    icon: "FileText",
    estimatedValue: 65000,
    serviceCommitment: "Three-week writing engagement with two consolidated revision rounds",
    discoveryQuestions: ["Who is the primary audience and what action should the copy drive?", "Which pages or assets are in scope, and who approves them?", "What proof, research, or existing voice material can be supplied?"],
    defaultScope: `### Communication Goal
Create clear, credible copy that helps the intended audience understand the offer and take the agreed next action.

### Included Work
- **Research and Message Direction**
  - Intake, source-material review, audience and competitor scan.
  - Message hierarchy, proof points, objections, and voice direction.
- **Priority Copy Assets**
  - Drafting of the pages or campaign assets named in the final scope.
  - Headlines, calls to action, supporting copy, and basic metadata where relevant.
- **Review and Handoff**
  - Two consolidated revision rounds based on one client feedback document per round.
  - Final approved copy and a concise voice-and-usage note.

### Boundaries
Design, development, legal review, translation, and net-new research interviews are excluded unless listed as line items.`,
    defaultTimeline: "3 Weeks (Direction, First Draft, Revisions and Handoff)",
    defaultTerms: "50% to reserve the work. 50% before release of final editable files. Feedback is due within three business days per round.",
    defaultLineItems: [
      { description: "Audience research and message hierarchy", quantity: 1, unitPrice: 15000 },
      { description: "Priority page or campaign copy package", quantity: 1, unitPrice: 40000 },
      { description: "Two revision rounds and voice guide", quantity: 1, unitPrice: 10000 }
    ]
  },
  {
    id: "video-production",
    title: "Video Production Package",
    category: "Video & Creative",
    tagline: "A controlled production from creative treatment and pre-production through edit, feedback, and final masters.",
    icon: "Sparkles",
    estimatedValue: 110000,
    serviceCommitment: "Four-week production window after brief, assets, and shoot access are confirmed",
    discoveryQuestions: ["Where will the final video be used and what must viewers do or feel?", "Who supplies talent, location, brand assets, and approvals?", "Which aspect ratios, durations, captions, or cut-downs are required?"],
    defaultScope: `### Creative Outcome
Produce a focused video asset designed for the agreed audience, channel, and conversion or communication goal.

### Included Work
- **Creative Development and Pre-production**
  - Brief alignment, treatment, script or outline, shot list, and production schedule.
  - Confirmation of supplied assets, locations, talent, and approval responsibilities.
- **Production**
  - One agreed production day or supplied-footage assembly, as selected in the final scope.
  - Direction and capture of the footage and audio explicitly listed in the shot plan.
- **Post-production and Delivery**
  - Primary edit, licensed or client-supplied music, basic sound mix, color treatment, and captions.
  - Two consolidated feedback rounds and delivery of agreed masters and cut-downs.

### Boundaries
Travel, talent, locations, advanced animation, stock licenses, and reshoots caused by changed scope require written approval and separate cost.`,
    defaultTimeline: "4 Weeks (Pre-production, Production, First Cut, Final Masters)",
    defaultTerms: "50% to book production. 25% after capture or assembly. 25% before delivery of clean final masters.",
    defaultLineItems: [
      { description: "Creative treatment, script, and pre-production", quantity: 1, unitPrice: 25000 },
      { description: "Production or supplied-footage assembly", quantity: 1, unitPrice: 40000 },
      { description: "Edit, two feedback rounds, and final masters", quantity: 1, unitPrice: 45000 }
    ]
  },
  {
    id: "virtual-assistance-retainer",
    title: "Operations Support Retainer",
    category: "Virtual Assistance",
    tagline: "A recurring operations retainer with defined capacity, request channels, response expectations, and monthly review.",
    icon: "ShieldCheck",
    estimatedValue: 45000,
    engagementType: "monthly_retainer",
    serviceCommitment: "Up to 40 hours per month during agreed weekday coverage",
    discoveryQuestions: ["Which recurring tasks and systems are in scope?", "What may be handled independently and what always needs approval?", "Which response times, access controls, and reporting cadence are required?"],
    defaultScope: `### Retainer Outcome
Keep recurring administrative and operating work moving reliably with clear ownership, safe access, and visible priorities.

### Included Work
- **Monthly Capacity and Priorities**
  - Up to 40 hours per month for the agreed task categories.
  - One shared request channel and a prioritized operating queue.
- **Recurring Operations**
  - Calendar, inbox, document, CRM, research, coordination, or reporting tasks specifically selected in the final scope.
  - Written procedures for repeatable work and escalation of blocked or sensitive requests.
- **Communication and Review**
  - Weekday status updates at the agreed cadence and one monthly review.
  - Time and outcome summary with recommendations for the next cycle.

### Boundaries
Unused hours do not roll over unless written otherwise. Purchases, account changes, regulated advice, and work requiring credentials need explicit authorization.`,
    defaultTimeline: "Monthly Retainer (Priorities confirmed at the start of each cycle)",
    defaultTerms: "Billed monthly in advance with 30 days' notice to pause or cancel. Work beyond included capacity requires written approval.",
    defaultLineItems: [
      { description: "Monthly operations support capacity (40 hours)", quantity: 1, unitPrice: 38000 },
      { description: "Process documentation and monthly operations review", quantity: 1, unitPrice: 7000 }
    ]
  }
];
