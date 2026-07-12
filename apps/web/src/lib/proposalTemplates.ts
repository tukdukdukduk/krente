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
  - Modern responsive dashboard interfaces with dark/light mode support.
  - Interactive tables, real-time filters, and state management.
- **Phase 3: Backend API & Third-party Integrations**
  - RESTful / GraphQL endpoint development with rate-limiting & validation.
  - Payment gateway integration (Stripe / Razorpay) & webhooks.
- **Phase 4: QA, Performance Optimization & Launch**
  - End-to-end unit and integration testing.
  - Cloud hosting setup (Vercel / Cloudflare / AWS) and domain SSL setup.`,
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
- **Mobile Architecture & Native Bridge Configuration**
  - React Native / Expo foundation setup.
- **Core Feature Implementation**
  - Biometric login (FaceID / TouchID), push notifications (Firebase FCM), and offline storage.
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
  }
];
