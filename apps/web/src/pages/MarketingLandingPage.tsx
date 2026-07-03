import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  CircleDollarSign,
  FileSignature,
  FileText,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  Settings as SettingsIcon,
  ShieldCheck,
  Sparkles,
  Users,
  Workflow,
  type LucideIcon
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

const appLinks = {
  app: "https://app.centralee.com/",
  signup: "https://app.centralee.com/signup",
  login: "https://app.centralee.com/login"
};

type Suite = {
  title: string;
  description: string;
  modules: string[];
  icon: LucideIcon;
};

const suites: Suite[] = [
  {
    title: "Command center",
    description: "Open one dashboard for urgent items, deadlines, reminders, meetings, and business metrics.",
    modules: ["Dashboard", "Calendar", "Reminders"],
    icon: LayoutDashboard
  },
  {
    title: "Growth",
    description: "Capture raw leads, track source quality, plan acquisition spend, and move qualified work through the pipeline.",
    modules: ["Leads", "Pipeline", "Source spend"],
    icon: Workflow
  },
  {
    title: "Client operations",
    description: "See converted clients, revenue, outstanding balances, project links, source costs, and client quality.",
    modules: ["CRM", "Clients", "Revenue mix", "Balances"],
    icon: Users
  },
  {
    title: "Delivery",
    description: "Create client-linked or standalone projects with value, due dates, estimated hours, tasks, and subtasks.",
    modules: ["Projects", "Tasks", "Project portal"],
    icon: FolderKanban
  },
  {
    title: "Money",
    description: "Draft linked invoices, choose saved payment methods, track overdue money, and keep monthly targets visible.",
    modules: ["Invoices", "Payments", "Payment methods"],
    icon: CircleDollarSign
  },
  {
    title: "Agreements and scheduling",
    description: "Prepare proposals and contracts, set meeting availability, review requests, and confirm Google Meet calls.",
    modules: ["Proposals", "Contracts", "Meeting booking", "Google Meet"],
    icon: FileSignature
  },
  {
    title: "Workspace setup",
    description: "Set up freelancer identity, profile, billing details, invoice defaults, tax labels, and account basics.",
    modules: ["Settings", "Onboarding", "Invoice defaults"],
    icon: SettingsIcon
  }
];

const workflowSteps = [
  "Capture a lead with its source and value.",
  "Qualify it in the pipeline before it becomes client work.",
  "Convert the opportunity into a client and project.",
  "Create the project tasks, contract, invoice, and payment trail.",
  "Share a client-facing project portal and approve meetings when needed."
];

const faqItems = [
  {
    question: "Who is Centralee for?",
    answer:
      "Centralee is built for freelancers and solo service providers who manage leads, clients, projects, invoices, contracts, and meetings."
  },
  {
    question: "Does Centralee replace spreadsheets?",
    answer:
      "It replaces the spreadsheet jobs that track leads, project status, invoice follow-ups, source spend, and client balances."
  },
  {
    question: "Where do users sign up or log in?",
    answer:
      "The public site explains the product. Signup, login, and the dashboard all happen at app.centralee.com."
  },
  {
    question: "Does Centralee process payments directly?",
    answer:
      "The current product manages invoice payment methods, due dates, overdue states, and payment visibility. Payment-gateway processing is not claimed here."
  }
];

function PrimaryLink({ children, href = appLinks.signup }: { children: React.ReactNode; href?: string }) {
  return (
    <motion.a
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="inline-flex items-center justify-center rounded-md bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
      href={href}
    >
      {children}
    </motion.a>
  );
}

function SecondaryLink({ children, href }: { children: React.ReactNode; href: string }) {
  return (
    <motion.a
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="inline-flex items-center justify-center rounded-md bg-transparent border border-border px-6 py-3.5 text-sm font-semibold text-foreground transition-colors hover:bg-accent/10 hover:border-accent hover:text-accent"
      href={href}
    >
      {children}
    </motion.a>
  );
}

function RevealStagger({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{
        duration: 0.6,
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      {children}
    </motion.div>
  );
}

export function MarketingLandingPage() {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqItems.map(item => ({
      "@type": "Question",
      "name": item.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": item.answer
      }
    }))
  };

  return (
    <main className="min-h-screen bg-background text-foreground font-sans">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <header className="sticky top-0 z-20 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-[1400px] items-center justify-between px-6 lg:px-12">
          <a className="flex items-center gap-3" href="#top" aria-label="Centralee home">
            <img src="/logo.png" alt="" className="h-8 w-auto object-contain brightness-0 dark:invert" />
            <span className="text-xl font-display font-semibold tracking-tight">Centralee</span>
          </a>
          <nav className="hidden items-center gap-8 text-sm font-medium text-muted-foreground md:flex" aria-label="Primary">
            <a className="hover:text-foreground transition-colors" href="#features">
              Features
            </a>
            <a className="hover:text-foreground transition-colors" href="#workflow">
              How it works
            </a>
            <a className="hover:text-foreground transition-colors" href="#faq">
              FAQ
            </a>
          </nav>
          <div className="flex items-center gap-4">
            <a className="hidden text-sm font-semibold text-foreground hover:text-primary transition-colors sm:inline-flex" href={appLinks.login}>
              Log in
            </a>
            <a
              className="inline-flex rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              href={appLinks.signup}
            >
              Start free trial
            </a>
          </div>
        </div>
      </header>

      {/* Hero: Asymmetric Split */}
      <section id="top" className="relative overflow-hidden pt-12 md:pt-24 pb-20 border-b border-border/40">
        <div className="mx-auto grid min-h-[max(calc(100dvh-72px),600px)] max-w-[1400px] items-center gap-12 px-6 lg:grid-cols-[1fr_1fr] lg:gap-16 lg:px-12">
          <div className="max-w-xl">
            <RevealStagger>
              <h1 className="text-5xl font-display font-medium text-foreground tracking-tighter leading-[1.1] md:text-6xl lg:text-[72px]">
                Run your entire freelance business from one unified workspace.
              </h1>
              <p className="mt-8 text-lg leading-relaxed text-muted-foreground [text-wrap:balance]">
                Centralee brings leads, projects, invoices, contracts, payments, meetings, and client delivery into one calm workspace.
              </p>
              <div className="mt-10 flex flex-col gap-4 sm:flex-row">
                <PrimaryLink>Start your 14-day free trial</PrimaryLink>
                <SecondaryLink href={appLinks.app}>Open app</SecondaryLink>
              </div>
            </RevealStagger>
          </div>

          <RevealStagger>
            <div className="relative">
              <div className="absolute -inset-4 rounded-3xl bg-primary/5 blur-3xl" />
              <img
                alt="Centralee dashboard with pipeline, projects, invoices, and meeting request panels"
                className="relative w-full rounded-xl border border-border/50 bg-card shadow-2xl"
                src="/landing-hero.png"
              />
            </div>
          </RevealStagger>
        </div>
      </section>

      {/* Philosophy: Asymmetric grid */}
      <section className="px-6 py-24 lg:px-12 bg-card">
        <div className="mx-auto grid max-w-[1400px] gap-12 lg:grid-cols-[1fr_1.2fr]">
          <RevealStagger>
            <h2 className="text-4xl font-display font-medium tracking-tight md:text-5xl">Freelance operations, truly centralized.</h2>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Most freelancers run the business from messages, sheets, notes, calendar reminders, and invoice files. That works until a lead, deadline, or payment slips.
            </p>
          </RevealStagger>
          <RevealStagger>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                "Leads hiding in chat threads",
                "Pipeline notes split across sheets",
                "Projects disconnected from invoices",
                "Contracts and payments tracked manually",
                "Clients asking for the same links again",
                "Meetings approved outside the project context"
              ].map((item) => (
                <div className="rounded-lg border border-border bg-background p-5 text-sm font-medium text-foreground shadow-sm" key={item}>
                  {item}
                </div>
              ))}
            </div>
          </RevealStagger>
        </div>
      </section>

      {/* Operating System: Horizontal Scroll Alternative (Bento style) */}
      <section className="border-y border-border/40 bg-background px-6 py-24 lg:px-12">
        <div className="mx-auto max-w-[1400px]">
          <RevealStagger>
            <h2 className="text-4xl font-display font-medium tracking-tight md:text-5xl">Built for consultants, developers, and solo agencies.</h2>
            <p className="mt-4 max-w-2xl text-lg text-muted-foreground">From first inquiry to final payment, each workflow hands cleanly into the next.</p>
          </RevealStagger>
          <div className="mt-16 grid gap-6 md:grid-cols-5">
            {["Lead", "Pipeline", "Client", "Project", "Payment"].map((step, index) => (
              <RevealStagger key={step}>
                <div className="h-full rounded-xl border border-border bg-card p-6 shadow-sm transition-colors hover:border-primary/20">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <CheckCircle2 aria-hidden="true" className="h-5 w-5" />
                  </div>
                  <h3 className="mt-6 text-xl font-display font-semibold">{step}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {[
                      "Capture demand before it disappears.",
                      "Qualify the work and source.",
                      "Track the relationship and value.",
                      "Deliver with tasks and deadlines.",
                      "Invoice, track, and follow up."
                    ][index]}
                  </p>
                </div>
              </RevealStagger>
            ))}
          </div>
        </div>
      </section>

      {/* Features: Bento Grid */}
      <section id="features" className="px-6 py-24 lg:px-12 bg-card">
        <div className="mx-auto max-w-[1400px]">
          <RevealStagger>
            <div className="max-w-2xl">
              <h2 className="text-4xl font-display font-medium tracking-tight md:text-5xl">Everything you need to manage leads, clients, and revenue.</h2>
              <p className="mt-6 text-lg text-muted-foreground">Centralee groups the freelancer business into practical suites that match how work actually moves.</p>
            </div>
          </RevealStagger>
          
          <div className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {suites.map((suite, index) => {
              const Icon = suite.icon;
              return (
                <RevealStagger key={suite.title}>
                  <article
                    className={[
                      "group h-full rounded-2xl border border-border bg-background p-8 shadow-sm transition-all hover:shadow-md hover:border-primary/30",
                      index === 0 ? "md:col-span-2 lg:col-span-2 lg:row-span-2 bg-gradient-to-br from-background to-primary/5" : "",
                      index === 3 ? "bg-muted/30" : ""
                    ].join(" ")}
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform group-hover:scale-110">
                      <Icon aria-hidden="true" className="h-6 w-6" />
                    </div>
                    <h3 className="mt-8 text-2xl font-display font-medium tracking-tight">{suite.title}</h3>
                    <p className="mt-4 text-base leading-relaxed text-muted-foreground">{suite.description}</p>
                    <div className="mt-8 flex flex-wrap gap-2">
                      {suite.modules.map((module) => (
                        <span className="rounded-md border border-border/50 bg-card px-3 py-1.5 text-xs font-medium text-foreground" key={module}>
                          {module}
                        </span>
                      ))}
                    </div>
                  </article>
                </RevealStagger>
              );
            })}
          </div>
        </div>
      </section>

      {/* Workflow: Vertical Stack */}
      <section id="workflow" className="border-y border-border/40 bg-background px-6 py-32 lg:px-12">
        <div className="mx-auto grid max-w-[1400px] gap-16 lg:grid-cols-[1fr_1.2fr]">
          <RevealStagger>
            <div className="sticky top-32">
              <h2 className="text-4xl font-display font-medium tracking-tight md:text-5xl">A complete freelance workflow.</h2>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
                Centralee is strongest when the same work moves through every stage without a context switch.
              </p>
              <div className="mt-10 flex">
                <PrimaryLink>Start your 14-day free trial</PrimaryLink>
              </div>
            </div>
          </RevealStagger>
          <ol className="grid gap-6">
            {workflowSteps.map((step, index) => (
              <RevealStagger key={step}>
                <li className="grid grid-cols-[4rem_1fr] items-start gap-6 rounded-2xl border border-border bg-card p-6 shadow-sm transition-colors hover:border-primary/20">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-base font-display font-semibold text-primary">
                    {index + 1}
                  </span>
                  <p className="pt-3 text-lg font-medium text-foreground leading-relaxed">{step}</p>
                </li>
              </RevealStagger>
            ))}
          </ol>
        </div>
      </section>

      {/* Client view */}
      <section className="px-6 py-32 lg:px-12 bg-card">
        <div className="mx-auto grid max-w-[1400px] gap-12 lg:grid-cols-[1fr_2fr]">
          <RevealStagger>
            <h2 className="text-4xl font-display font-medium tracking-tight md:text-5xl">Clients see the organized version of your business.</h2>
          </RevealStagger>
          <div className="grid gap-6 sm:grid-cols-2">
            {[
              {
                title: "Clean client links",
                body: "Project portals give clients a single place to request meetings and follow project context.",
                icon: CalendarCheck
              },
              {
                title: "Professional documents",
                body: "Contracts and invoices stay tied to the client, project, and payment trail.",
                icon: FileText
              },
              {
                title: "Controlled meetings",
                body: "Clients request times. You review, approve, and confirm before a real meeting is created.",
                icon: ListChecks
              },
              {
                title: "Reliable follow-up",
                body: "Dashboard reminders, overdue states, and urgent items keep client work visible.",
                icon: ShieldCheck
              }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <RevealStagger key={item.title}>
                  <article className="h-full rounded-xl border border-border bg-background p-8 shadow-sm">
                    <Icon aria-hidden="true" className="h-8 w-8 text-primary" />
                    <h3 className="mt-6 text-xl font-display font-medium tracking-tight">{item.title}</h3>
                    <p className="mt-4 text-base leading-relaxed text-muted-foreground">{item.body}</p>
                  </article>
                </RevealStagger>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="border-y border-border/40 bg-muted/20 px-6 py-32 sm:px-12 text-center">
        <RevealStagger>
          <div className="mx-auto max-w-3xl">
            <h2 className="text-5xl font-display font-medium tracking-tight md:text-6xl text-foreground">Organize the business behind your client work.</h2>
            <p className="mx-auto mt-8 max-w-2xl text-xl leading-relaxed text-muted-foreground [text-wrap:balance]">
              Try Centralee with your real leads, projects, invoices, and meetings. No marketing site account required.
            </p>
            <div className="mt-12 flex flex-col justify-center gap-4 sm:flex-row">
              <PrimaryLink>Start your 14-day free trial</PrimaryLink>
              <SecondaryLink href={appLinks.login}>Log in to your account</SecondaryLink>
            </div>
          </div>
        </RevealStagger>
      </section>

      {/* FAQ */}
      <section id="faq" className="bg-background px-6 py-32 lg:px-12">
        <div className="mx-auto max-w-4xl">
          <RevealStagger>
            <h2 className="text-4xl font-display font-medium tracking-tight text-center md:text-5xl text-foreground">Questions before you move in?</h2>
          </RevealStagger>
          <div className="mt-16 grid gap-6">
            {faqItems.map((item) => (
              <RevealStagger key={item.question}>
                <article className="rounded-xl border border-border bg-card p-8 shadow-sm transition-colors hover:border-primary/20">
                  <h3 className="text-xl font-display font-medium text-foreground">{item.question}</h3>
                  <p className="mt-4 text-base leading-relaxed text-muted-foreground">{item.answer}</p>
                </article>
              </RevealStagger>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-border/40 bg-background px-6 py-12 lg:px-12">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-8 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <img src="/logo.png" alt="" className="h-8 w-auto object-contain brightness-0 dark:invert" />
              <span className="text-xl font-display font-semibold tracking-tight text-foreground">Centralee</span>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">The freelancer operating system for client work.</p>
          </div>
          <nav className="flex flex-wrap gap-x-8 gap-y-4 text-sm font-medium text-muted-foreground" aria-label="Footer">
            <a className="hover:text-foreground transition-colors" href={appLinks.login}>Log in</a>
            <a className="hover:text-foreground transition-colors" href={appLinks.signup}>Start free trial</a>
            <a className="hover:text-foreground transition-colors" href="/privacy">Privacy</a>
            <a className="hover:text-foreground transition-colors" href="/terms">Terms</a>
            <a className="hover:text-foreground transition-colors" href="/security">Security</a>
            <a className="hover:text-foreground transition-colors" href="mailto:support@centralee.com">Contact</a>
          </nav>
        </div>
      </footer>
    </main>
  );
}
