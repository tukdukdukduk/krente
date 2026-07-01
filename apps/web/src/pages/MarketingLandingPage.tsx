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
    <a
      className="inline-flex items-center justify-center rounded-md bg-accent px-5 py-3 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(22,92,74,0.22)] transition hover:-translate-y-0.5 hover:bg-[#104938] active:translate-y-0"
      href={href}
    >
      {children}
      <ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" />
    </a>
  );
}

function SecondaryLink({ children, href }: { children: React.ReactNode; href: string }) {
  return (
    <a
      className="inline-flex items-center justify-center rounded-md border border-line bg-white px-5 py-3 text-sm font-semibold text-ink transition hover:-translate-y-0.5 hover:border-accent hover:text-accent active:translate-y-0"
      href={href}
    >
      {children}
    </a>
  );
}

function SectionIntro({ title, body }: { title: string; body?: string }) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <h2 className="text-3xl font-semibold text-ink md:text-5xl">{title}</h2>
      {body ? <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-neutral-600">{body}</p> : null}
    </div>
  );
}

export function MarketingLandingPage() {
  return (
    <main className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-20 border-b border-line/80 bg-paper/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <a className="flex items-center gap-3" href="#top" aria-label="Centralee home">
            <img src="/logo.png" alt="" className="h-7 w-auto object-contain" />
            <span className="text-lg font-semibold">Centralee</span>
          </a>
          <nav className="hidden items-center gap-8 text-sm font-medium text-neutral-600 md:flex" aria-label="Primary">
            <a className="hover:text-accent" href="#features">
              Features
            </a>
            <a className="hover:text-accent" href="#workflow">
              How it works
            </a>
            <a className="hover:text-accent" href="#faq">
              FAQ
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <a className="hidden text-sm font-semibold text-neutral-700 hover:text-accent sm:inline-flex" href={appLinks.login}>
              Login
            </a>
            <a
              className="inline-flex rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#104938]"
              href={appLinks.signup}
            >
              Start free trial
            </a>
          </div>
        </div>
      </header>

      <section id="top" className="relative overflow-hidden border-b border-line">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(22,92,74,0.08),transparent_30%),linear-gradient(135deg,rgba(255,255,255,0.7),rgba(247,245,239,0))]" />
        <div className="relative mx-auto grid min-h-[calc(100dvh-4rem)] max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[0.92fr_1.08fr] lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-accent">For freelancers and solo service providers</p>
            <h1 className="mt-5 text-5xl font-semibold text-ink md:text-6xl lg:text-7xl">
              Run your entire freelance business in one place.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-neutral-700">
              Centralee brings leads, projects, invoices, contracts, payments, meetings, and client delivery into one calm workspace.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <PrimaryLink>Start your 14-day free trial</PrimaryLink>
              <SecondaryLink href={appLinks.app}>Open app</SecondaryLink>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 rounded-md bg-white/70 blur-2xl" />
            <img
              alt="Centralee dashboard with pipeline, projects, invoices, and meeting request panels"
              className="relative w-full rounded-md border border-line bg-white shadow-[0_24px_80px_rgba(20,20,20,0.16)]"
              src="/landing-hero.png"
            />
          </div>
        </div>
      </section>

      <section className="px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <h2 className="text-3xl font-semibold md:text-5xl">Your work is good. Your system should match.</h2>
            <p className="mt-5 max-w-xl text-base leading-7 text-neutral-600">
              Most freelancers run the business from messages, sheets, notes, calendar reminders, and invoice files. That works until a lead, deadline, or payment slips.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              "Leads hiding in chat threads",
              "Pipeline notes split across sheets",
              "Projects disconnected from invoices",
              "Contracts and payments tracked manually",
              "Clients asking for the same links again",
              "Meetings approved outside the project context"
            ].map((item) => (
              <div className="rounded-md border border-line bg-white p-4 text-sm font-medium text-neutral-700 shadow-sm" key={item}>
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-white px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionIntro
            title="One operating system for client work."
            body="From first inquiry to final payment, each workflow hands cleanly into the next."
          />
          <div className="mt-12 grid gap-3 md:grid-cols-5">
            {["Lead", "Pipeline", "Client", "Project", "Payment"].map((step, index) => (
              <div className="rounded-md border border-line bg-paper p-5" key={step}>
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-accent text-white">
                  <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                </div>
                <h3 className="mt-4 text-xl font-semibold">{step}</h3>
                <p className="mt-3 text-sm leading-6 text-neutral-600">
                  {[
                    "Capture demand before it disappears.",
                    "Qualify the work and source.",
                    "Track the relationship and value.",
                    "Deliver with tasks and deadlines.",
                    "Invoice, track, and follow up."
                  ][index]}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionIntro
            title="Everything covered, not everything complicated."
            body="Centralee groups the freelancer business into practical suites that match how work actually moves."
          />
          <div className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {suites.map((suite, index) => {
              const Icon = suite.icon;

              return (
                <article
                  className={[
                    "rounded-md border border-line bg-white p-6 shadow-sm",
                    index === 0 ? "md:col-span-2 xl:col-span-1 xl:row-span-2" : "",
                    index === 3 ? "bg-[#edf5ef]" : ""
                  ].join(" ")}
                  key={suite.title}
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-md bg-accent text-white">
                    <Icon aria-hidden="true" className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-2xl font-semibold">{suite.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-neutral-600">{suite.description}</p>
                  <div className="mt-6 flex flex-wrap gap-2">
                    {suite.modules.map((module) => (
                      <span className="rounded-md border border-line bg-paper px-3 py-1.5 text-xs font-semibold text-neutral-700" key={module}>
                        {module}
                      </span>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section id="workflow" className="border-y border-line bg-white px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <h2 className="text-3xl font-semibold md:text-5xl">A complete freelance workflow.</h2>
            <p className="mt-5 max-w-xl text-base leading-7 text-neutral-600">
              Centralee is strongest when the same work moves through every stage without a context switch.
            </p>
            <div className="mt-8">
              <PrimaryLink>Start your 14-day free trial</PrimaryLink>
            </div>
          </div>
          <ol className="grid gap-3">
            {workflowSteps.map((step, index) => (
              <li className="grid grid-cols-[3rem_1fr] items-start gap-4 rounded-md border border-line bg-paper p-4" key={step}>
                <span className="flex h-10 w-10 items-center justify-center rounded-md bg-accent text-sm font-semibold text-white">
                  {index + 1}
                </span>
                <p className="pt-2 text-base font-medium text-neutral-800">{step}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <h2 className="text-3xl font-semibold md:text-5xl">Clients see the organized version of your business.</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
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
                <article className="rounded-md border border-line bg-white p-6 shadow-sm" key={item.title}>
                  <Icon aria-hidden="true" className="h-6 w-6 text-accent" />
                  <h3 className="mt-5 text-xl font-semibold">{item.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-neutral-600">{item.body}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-[#edf5ef] px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[1fr_0.8fr]">
          <div>
            <h2 className="text-3xl font-semibold md:text-5xl">Built for freelancers who need operations, not theater.</h2>
            <p className="mt-5 max-w-2xl text-base leading-7 text-neutral-700">
              Centralee is early and practical. The page is honest about what exists today: workspace setup, leads, pipeline, clients, projects, proposals, invoices, contracts, payments, portals, and meeting requests.
            </p>
          </div>
          <div className="rounded-md border border-line bg-white p-6 shadow-sm">
            <Sparkles aria-hidden="true" className="h-6 w-6 text-accent" />
            <h3 className="mt-5 text-xl font-semibold">Your 14-day setup path</h3>
            <ul className="mt-5 space-y-3 text-sm leading-6 text-neutral-700">
              <li>Set your profile, billing identity, and invoice defaults.</li>
              <li>Add leads, sources, clients, and active projects.</li>
              <li>Draft invoices and store payment instructions.</li>
              <li>Share a project portal and review meeting requests.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="px-4 py-20 text-center sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-4xl font-semibold md:text-6xl">Organize the business behind your client work.</h2>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-neutral-600">
            Try Centralee with your real leads, projects, invoices, and meetings. No marketing site account required.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <PrimaryLink>Start your 14-day free trial</PrimaryLink>
            <SecondaryLink href={appLinks.login}>Login</SecondaryLink>
          </div>
        </div>
      </section>

      <section id="faq" className="border-t border-line bg-white px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <SectionIntro title="Questions before you move in?" />
          <div className="mt-12 grid gap-4">
            {faqItems.map((item) => (
              <article className="rounded-md border border-line bg-paper p-5" key={item.question}>
                <h3 className="text-lg font-semibold">{item.question}</h3>
                <p className="mt-3 text-sm leading-6 text-neutral-600">{item.answer}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-line px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <img src="/logo.png" alt="" className="h-7 w-auto object-contain" />
              <span className="text-lg font-semibold">Centralee</span>
            </div>
            <p className="mt-3 text-sm text-neutral-600">The freelancer operating system for client work.</p>
          </div>
          <nav className="flex flex-wrap gap-x-5 gap-y-3 text-sm font-medium text-neutral-600" aria-label="Footer">
            <a className="hover:text-accent" href={appLinks.login}>
              Login
            </a>
            <a className="hover:text-accent" href={appLinks.signup}>
              Start your 14-day free trial
            </a>
            <a className="hover:text-accent" href="/privacy">
              Privacy
            </a>
            <a className="hover:text-accent" href="/terms">
              Terms
            </a>
            <a className="hover:text-accent" href="/security">
              Security
            </a>
            <a className="hover:text-accent" href="mailto:support@centralee.com">
              Contact
            </a>
          </nav>
        </div>
      </footer>
    </main>
  );
}
