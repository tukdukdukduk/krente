import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowDown, ArrowRight, Check, Menu, X } from "lucide-react";
import { appLinks } from "./lib/constants";

const oldWay = ["Inbox", "Spreadsheet", "Docs", "E-sign", "Tasks", "Invoices"];
const journey = [
  {
    word: "Find",
    route: "Lead → Pipeline",
    title: "Turn a signal into an opportunity.",
    description: "Capture the person, source, expected value, notes, and follow-up while the inquiry is still fresh. Promote it only when it becomes real work.",
    before: "Qualified lead",
    after: "Pipeline · Qualified",
    action: "Move to pipeline",
    next: "Continue to Win",
    outcome: "The deal is created without rebuilding the contact or losing where it came from.",
    fields: [["Contact", "Mira Chen"], ["Company", "Harbor House"], ["Source", "Referral"], ["Value", "$6,850"]],
    carries: ["Contact", "Source", "Notes", "Value", "Follow-up"],
  },
  {
    word: "Win",
    route: "Proposal → Contract",
    title: "Turn shared intent into a signed promise.",
    description: "Build the scope, pricing, timeline, and terms from the same client context. When the proposal is accepted, convert it into a contract without another round of copy and paste.",
    before: "Proposal accepted",
    after: "Contract · Ready to send",
    action: "Create contract",
    next: "Continue to Do",
    outcome: "Scope, line items, client identity, and commercial terms become the agreement record.",
    fields: [["Template", "Brand identity"], ["Scope", "4 deliverables"], ["Timeline", "6 weeks"], ["Total", "$6,850"]],
    carries: ["Client", "Scope", "Line items", "Timeline", "Terms"],
  },
  {
    word: "Do",
    route: "Project → Portal",
    title: "Carry the promise into delivery.",
    description: "Create the project from the accepted work, connect tasks and milestones, and give the client one calm portal for progress, documents, and meeting requests.",
    before: "Project · Active",
    after: "Client portal · Live",
    action: "Open client portal",
    next: "Continue to Paid",
    outcome: "Delivery stays tied to the agreement, with linked contracts, invoices, tasks, and client context.",
    fields: [["Milestone", "Identity direction"], ["Progress", "3 of 4"], ["Review", "Friday"], ["Portal", "Private link"]],
    carries: ["Agreement", "Milestones", "Tasks", "Files", "Meetings"],
  },
  {
    word: "Paid",
    route: "Invoice → Payment",
    title: "Close the commercial loop.",
    description: "Issue the linked invoice with preserved sender, recipient, line items, tax, and payment instructions. Record payment once and let the ledger and client balance agree.",
    before: "Invoice · Sent",
    after: "Payment · Received",
    action: "Mark payment received",
    next: "Replay the journey",
    outcome: "The invoice, money ledger, client revenue, and workspace snapshot update from one payment event.",
    fields: [["Invoice", "#C-1042"], ["Due", "18 Jul"], ["Method", "Bank transfer"], ["Balance", "$3,425"]],
    carries: ["Client", "Line items", "Tax", "Payment terms", "Project"],
  },
];

type PricingPlan = {
  name: string;
  price: string;
  usdPrice: string;
  annualPrice: string;
  annualUsdPrice: string;
  annualTotal: string;
  annualUsdTotal: string;
  descriptor: string;
  description: string;
  features: readonly string[];
  action: string;
  featured?: boolean;
  upcoming?: boolean;
};

const pricingPlans: readonly PricingPlan[] = [
  {
    name: "Free",
    price: "₹0",
    usdPrice: "$0",
    annualPrice: "₹0",
    annualUsdPrice: "$0",
    annualTotal: "₹0",
    annualUsdTotal: "$0",
    descriptor: "Learn the system",
    description: "For a freelancer setting up a connected operating habit for the first time.",
    features: ["3 active clients", "Lead pipeline and CRM", "3 core documents each month", "Centralee-branded public links", "Manual payment tracking"],
    action: "Start free"
  },
  {
    name: "Basic",
    price: "₹499",
    usdPrice: "$7",
    annualPrice: "₹416",
    annualUsdPrice: "$5.83",
    annualTotal: "₹4,990",
    annualUsdTotal: "$70",
    descriptor: "Build your practice",
    description: "For early freelancers replacing loose docs and spreadsheets with one workflow.",
    features: ["10 active clients", "Unlimited core documents", "Reusable proposal and contract templates", "Digital signatures and Centralee-branded links", "Project, contract, and invoice handoffs", "50 client emails each month", "Payment and document status tracking"],
    action: "Choose Basic"
  },
  {
    name: "Operational",
    price: "₹999",
    usdPrice: "$15",
    annualPrice: "₹833",
    annualUsdPrice: "$12.50",
    annualTotal: "₹9,990",
    annualUsdTotal: "$150",
    descriptor: "Run the full loop",
    description: "For working freelancers who need every accepted promise to become organized delivery.",
    features: ["Unlimited solo core workflow", "Digital signatures and client portals", "Meeting booking and 20-minute reminders", "Invoice due and overdue reminders", "Proposal and contract follow-ups", "Recurring invoice automation", "Connected financial and CRM views", "250 client emails each month"],
    action: "Choose Operational",
    featured: true
  },
  {
    name: "Pro",
    price: "₹1,999",
    usdPrice: "$29",
    annualPrice: "₹1,666",
    annualUsdPrice: "$24.17",
    annualTotal: "₹19,990",
    annualUsdTotal: "$290",
    descriptor: "Scale the system",
    description: "For established independents managing more volume, polish, and repeatable operations.",
    features: ["Everything in Operational", "Advanced workflow recipes", "Custom client-facing branding", "Deeper operating reports", "1,000 client emails each month", "Priority setup and support"],
    action: "Choose Pro"
  },
  {
    name: "Agency",
    price: "₹4,999",
    usdPrice: "$59",
    annualPrice: "₹4,166",
    annualUsdPrice: "$49.17",
    annualTotal: "₹49,990",
    annualUsdTotal: "$590",
    descriptor: "Bring the team",
    description: "For small studios ready to coordinate shared clients, delivery, and commercial records.",
    features: ["Everything in Pro", "Up to 5 collaborators", "Roles and shared ownership", "Agency template library", "Priority migration and support"],
    action: "Join agency waitlist",
    upcoming: true
  }
];

function useFounderAvailability() {
  const [remaining, setRemaining] = useState<number | null>(null);
  useEffect(() => {
    const apiBase = import.meta.env.VITE_API_BASE_URL ?? "https://apifreelancer.centralee.com";
    fetch(`${apiBase}/v1/public/billing/founder-availability`)
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((value: { remaining?: number }) => typeof value.remaining === "number" && setRemaining(value.remaining))
      .catch(() => undefined);
  }, []);
  return remaining;
}

function usePricingContext() {
  const [context, setContext] = useState<{ country: string; currency: "INR" | "USD" } | null>(null);
  useEffect(() => {
    const apiBase = import.meta.env.VITE_API_BASE_URL ?? "https://apifreelancer.centralee.com";
    fetch(`${apiBase}/v1/public/billing/pricing-context`)
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((value: { country?: string; currency?: string }) => {
        if (value.country && (value.currency === "INR" || value.currency === "USD")) setContext({ country: value.country, currency: value.currency });
      })
      .catch(() => undefined);
  }, []);
  return context;
}

function LogoGlyph() {
  return (
    <svg viewBox="0 0 128 128" role="presentation">
      <path d="M112 4H48a14 14 0 0 0-10 4L8 38a14 14 0 0 0-4 10v32a14 14 0 0 0 4 10l30 30a14 14 0 0 0 10 4h64a12 12 0 0 0 12-12V90a10 10 0 0 0-10-10h-13a14 14 0 0 0-10 4L80 95a14 14 0 0 1-10 4H58a14 14 0 0 1-10-4L33 80a14 14 0 0 1-4-10V58a14 14 0 0 1 4-10l15-15a14 14 0 0 1 10-4h12a14 14 0 0 1 10 4l11 11a14 14 0 0 0 10 4h13a10 10 0 0 0 10-10V16a12 12 0 0 0-12-12Z" />
    </svg>
  );
}

function Mark() {
  return <span className="brand-mark" aria-hidden="true"><LogoGlyph /></span>;
}

function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header">
      <a className="brand" href="#top" aria-label="Centralee home"><Mark /><span>Centralee</span></a>
      <nav className={open ? "nav-links is-open" : "nav-links"} aria-label="Primary navigation">
        <a href="#system" onClick={() => setOpen(false)}>The system</a>
        <a href="#flow" onClick={() => setOpen(false)}>The flow</a>
        <a href="https://centralee.com/#pricing" onClick={() => setOpen(false)}>Pricing</a>
        <a href={appLinks.login}>Log in</a>
        <a className="nav-cta" href={appLinks.signup}>Enter Centralee <ArrowRight /></a>
      </nav>
      <button className="menu-button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label="Toggle navigation">
        {open ? <X /> : <Menu />}
      </button>
    </header>
  );
}

function FoundersBanner() {
  const remaining = useFounderAvailability();
  const pricing = usePricingContext();
  const founderPrice = pricing?.currency === "USD" ? "$88" : "₹8,000";
  return (
    <a className="founders-banner" href={`${appLinks.app}pricing?plan=founder`}>
      <strong>Founders Edition is live</strong>
      <span>{remaining === null ? "50 numbered seats" : `${remaining} of 50 seats remaining`} · Lifetime access for {founderPrice}{pricing?.currency === "USD" && " · 60% off"}.</span>
      <ArrowRight aria-hidden="true" />
    </a>
  );
}

function ClientUniverse() {
  const reduceMotion = useReducedMotion();
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const rotateY = useSpring(useTransform(pointerX, [-1, 1], [-13, 13]), { stiffness: 110, damping: 20 });
  const rotateX = useSpring(useTransform(pointerY, [-1, 1], [10, -10]), { stiffness: 110, damping: 20 });

  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (reduceMotion) return;
    const box = event.currentTarget.getBoundingClientRect();
    pointerX.set(((event.clientX - box.left) / box.width) * 2 - 1);
    pointerY.set(((event.clientY - box.top) / box.height) * 2 - 1);
  };

  const reset = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  return (
    <div className="universe-stage" onPointerMove={move} onPointerLeave={reset} aria-label="A 3D client workflow moving from lead to payment">
      <motion.div className="universe" style={reduceMotion ? undefined : { rotateX, rotateY }}>
        <div className="orbit orbit-one" aria-hidden="true" />
        <div className="orbit orbit-two" aria-hidden="true" />
        <div className="axis axis-x" aria-hidden="true" />
        <div className="axis axis-y" aria-hidden="true" />

        <div className="core-cube" aria-hidden="true">
          <span className="cube-face cube-front"><LogoGlyph /></span>
          <span className="cube-face cube-back"><LogoGlyph /></span>
          <span className="cube-face cube-right" />
          <span className="cube-face cube-left" />
          <span className="cube-face cube-top" />
          <span className="cube-face cube-bottom" />
        </div>

        <article className="space-card lead-card">
          <span>New signal</span>
          <strong>Harbor House</strong>
          <p>Brand system · $6,850</p>
          <i>Qualified</i>
        </article>
        <article className="space-card signed-card">
          <span>Agreement</span>
          <strong><Check /> Signed</strong>
          <p>Today · 4:12 PM</p>
        </article>
        <article className="space-card paid-card">
          <span>Invoice #C-1042</span>
          <strong>$3,425</strong>
          <p>Paid in full</p>
        </article>
        <article className="space-card project-card">
          <span>Delivery</span>
          <strong>3 / 4</strong>
          <p>Milestones complete</p>
          <b><i /></b>
        </article>
      </motion.div>
      <p className="drag-note">Move through the field</p>
    </div>
  );
}

function Hero() {
  const reduceMotion = useReducedMotion();

  return (
    <section id="top" className="gravity-hero">
      <div className="hero-grid" aria-hidden="true" />
      <motion.h1 className="mega-title" initial={reduceMotion ? false : { opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}>
        <span>Your work</span>
        <span>has gravity.</span>
      </motion.h1>
      <ClientUniverse />
      <motion.div className="hero-pitch" initial={reduceMotion ? false : { y: 18 }} animate={{ y: 0 }} transition={{ duration: .7, delay: .35 }}>
        <p>Centralee pulls leads, agreements, delivery, invoices, and client context into one living system.</p>
        <a href={appLinks.signup}>Start your workspace <ArrowRight /></a>
      </motion.div>
      <a className="scroll-cue" href="#system"><span>See the system</span><ArrowDown /></a>
      <div className="hero-coordinate">01 — Independent work, with weight</div>
    </section>
  );
}

function WordTunnel() {
  return (
    <section className="word-tunnel" aria-label="From first hello to final payment">
      <div className="tunnel-line tunnel-forward"><span>HELLO → SIGNED → BUILT → BILLED → PAID → </span><span aria-hidden="true">HELLO → SIGNED → BUILT → BILLED → PAID → </span></div>
      <div className="tunnel-line tunnel-back"><span>ONE RECORD / ZERO DROPPED CONTEXT / </span><span aria-hidden="true">ONE RECORD / ZERO DROPPED CONTEXT / </span></div>
    </section>
  );
}

function System() {
  return (
    <section id="system" className="system-section">
      <div className="system-heading">
        <span>One operating record</span>
        <h2>Every moving part.<br />One center of gravity.</h2>
      </div>

      <div className="product-space">
        <div className="giant-outline" aria-hidden="true">CONNECTED</div>
        <motion.div className="product-slab" initial={{ rotateX: 8, rotateY: -12, y: 70 }} whileInView={{ rotateX: 2, rotateY: -5, y: 0 }} viewport={{ once: true, margin: "-15%" }} transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}>
          <div className="slab-bar"><span /><span /><span /><p>app.centralee.com / command center</p></div>
          <img src="/landing-hero.png" alt="Centralee command center connecting pipeline, projects, invoices, and meetings" />
          <div className="slab-edge" aria-hidden="true" />
        </motion.div>
        <div className="depth-label depth-left"><span>Live pipeline</span><strong>$24,800</strong></div>
        <div className="depth-label depth-right"><span>Client record</span><strong>Context intact</strong></div>
      </div>

      <div className="collapse-story">
        <p>Before Centralee</p>
        <div className="old-tools">{oldWay.map((tool) => <span key={tool}>{tool}</span>)}</div>
        <ArrowDown />
        <div className="one-record"><Mark /><span>One client record moves with the work.</span></div>
      </div>
    </section>
  );
}

function Flow() {
  const [active, setActive] = useState(0);
  const [completed, setCompleted] = useState<boolean[]>(journey.map((_, index) => index === 0));
  const trackRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"],
  });
  const stage = journey[active];
  const done = completed[active];

  const activateStage = (index: number, alignScroll = true) => {
    const next = Math.max(0, Math.min(journey.length - 1, index));
    setActive(next);
    setCompleted(journey.map((_, itemIndex) => itemIndex <= next));

    const track = trackRef.current;
    if (!alignScroll || !track || !window.matchMedia("(min-width: 901px)").matches) return;
    const trackTop = window.scrollY + track.getBoundingClientRect().top;
    const scrollableDistance = Math.max(0, track.offsetHeight - window.innerHeight);
    const chapterCenter = (next + 0.5) / journey.length;
    window.scrollTo({
      top: trackTop + scrollableDistance * chapterCenter,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  useMotionValueEvent(scrollYProgress, "change", (progress) => {
    if (!window.matchMedia("(min-width: 901px)").matches) return;
    const next = Math.min(journey.length - 1, Math.floor(Math.min(progress, 0.9999) * journey.length));
    setActive((current) => current === next ? current : next);
    setCompleted((current) => {
      const updated = journey.map((_, index) => index <= next);
      return current.every((value, index) => value === updated[index]) ? current : updated;
    });
  });

  const runHandoff = () => {
    if (!done) {
      setCompleted((current) => current.map((value, index) => index === active ? true : value));
      return;
    }

    if (active === journey.length - 1) {
      activateStage(0);
      return;
    }

    activateStage(active + 1);
  };

  return (
    <section id="flow" className="flow-section">
      <header>
        <div>
          <span>From first signal to money in the bank</span>
          <h2>Not modules.<br />Momentum.</h2>
        </div>
        <p>Scroll to move one Harbor House record from Find to Paid. Every active tab, handoff, and screen is the next chapter of the same client story.</p>
      </header>

      <div className="flow-scroll-track" ref={trackRef}>
        <div className="journey-experience">
          <nav className="journey-rail" aria-label="Interactive client journey">
            {journey.map((item, index) => (
              <button
                key={item.word}
                className={`${active === index ? "is-active" : ""} ${completed[index] ? "is-complete" : ""}`}
                onClick={() => activateStage(index)}
                aria-current={active === index ? "step" : undefined}
                aria-pressed={active === index}
              >
                <span>0{index + 1}</span>
                <strong>{item.word}</strong>
                <small>{item.route}</small>
                <i>{completed[index] ? <Check /> : <ArrowRight />}</i>
              </button>
            ))}
          </nav>

          <div className="journey-viewport" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`ghost-${stage.word}`}
                className="journey-ghost"
                aria-hidden="true"
                initial={reduceMotion ? false : { opacity: 0, x: 28 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, x: -18 }}
                transition={{ duration: .24, ease: [0.16, 1, 0.3, 1] }}
              >{stage.word}</motion.div>
            </AnimatePresence>
            <div className="journey-progress" aria-hidden="true">
              <motion.i className="journey-progress-scroll" style={{ scaleX: scrollYProgress }} />
              <i className="journey-progress-steps" style={{ transform: `scaleX(${(active + 1) / journey.length})` }} />
            </div>
            <div className={done ? "handoff-beam is-active" : "handoff-beam"} aria-hidden="true"><i /><i /><i /></div>

            <motion.div
              className="journey-record"
              animate={{ rotateY: -7, rotateX: done ? -2 : 3 }}
              transition={{ duration: .25, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="record-shadow record-shadow-two" aria-hidden="true" />
              <div className="record-shadow record-shadow-one" aria-hidden="true" />
              <AnimatePresence mode="wait" initial={false}>
                <motion.article
                  key={stage.word}
                  className="record-surface"
                  initial={reduceMotion ? false : { opacity: .35, y: 18, z: 40, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, z: 40, filter: "blur(0px)" }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -10, z: 40, filter: "blur(4px)" }}
                  transition={{ duration: .28, ease: [0.16, 1, 0.3, 1] }}
                >
                  <div className="record-head">
                    <span>{stage.route}</span>
                    <b className={done ? "is-done" : ""}>{done ? stage.after : stage.before}</b>
                  </div>
                  <div className="record-body">
                    <p>Harbor House / Client record</p>
                    <h3>{stage.title}</h3>
                    <div className="record-fields">
                      {stage.fields.map(([label, value]) => <span key={label}><small>{label}</small><strong>{value}</strong></span>)}
                    </div>
                  </div>
                  <button className={done ? "record-action is-done" : "record-action"} onClick={runHandoff}>
                    <span>{done ? stage.next : stage.action}</span>
                    {done ? <ArrowRight /> : <span className="action-disc"><ArrowRight /></span>}
                  </button>
                </motion.article>
              </AnimatePresence>
            </motion.div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.aside
                key={`explainer-${stage.word}`}
                className="handoff-explainer"
                initial={reduceMotion ? false : { opacity: .45, y: 16, rotate: 1, z: 112 }}
                animate={{ opacity: 1, y: 0, rotate: 2, z: 112 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -8, rotate: 2, z: 112 }}
                transition={{ duration: .24, ease: [0.16, 1, 0.3, 1] }}
              >
                <span>{done ? "Handoff complete" : "What moves with it"}</span>
                <p>{done ? stage.outcome : stage.description}</p>
                <div>{stage.carries.map((item) => <small key={item}><Check />{item}</small>)}</div>
              </motion.aside>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

function Pricing() {
  const founderSeatsRemaining = useFounderAvailability();
  const pricing = usePricingContext();
  const international = pricing?.currency === "USD";
  const [billingInterval, setBillingInterval] = useState<"monthly" | "annual">("annual");
  const founderPrice = international ? "$88" : "₹8,000";
  return (
    <section className="pricing-section">
      <div className="founders-offer">
        <div>
          <span>Founders Edition · {founderSeatsRemaining === null ? "50 seats only" : `${founderSeatsRemaining} seats remaining`}</span>
          <h2>Build Centralee with us. Keep it for life.</h2>
        </div>
        <div>
          <p>{international && <><s>$220</s> · </>}<strong>{founderPrice} once.</strong>{international && " 60% off."} Lifetime access for our first 50 founding members.</p>
          <ul className="founders-includes">
            <li><Check />Every Pro feature, now and as the solo product grows</li>
            <li><Check />All reminders, recurring invoices, and workflow automations</li>
            <li><Check />Custom branding, advanced reports, and 1,000 monthly client emails</li>
            <li><Check />Founder channel, priority setup, and a numbered permanent seat</li>
          </ul>
          <small>One solo workspace. Fair-use email and storage limits apply. Team seats and future standalone products are separate. One-time purchase; non-refundable.</small>
          {founderSeatsRemaining === 0
            ? <span className="founders-sold-out">Founder seats are fully claimed</span>
            : <a href={`${appLinks.app}pricing?plan=founder`}>Know more <ArrowRight /></a>}
        </div>
      </div>

      <header id="pricing" className="pricing-heading">
        <div>
          <span>Five ways to begin</span>
          <h2>Pay for the<br />operation you run.</h2>
        </div>
        <div>
          <p>Start with the connected core. Move up when client volume, repeatable workflows, or a team make the system more valuable.</p>
          <small>{international ? "International pricing in USD · taxes included" : "Founding pricing for India · taxes may apply"} · {billingInterval === "annual" ? "Yearly plans are shown as their effective monthly rate." : "Monthly plans are billed each month."}</small>
          <div className="pricing-cycle-toggle" role="tablist" aria-label="Billing interval">
            <button type="button" role="tab" aria-selected={billingInterval === "monthly"} onClick={() => setBillingInterval("monthly")}>Monthly</button>
            <button type="button" role="tab" aria-selected={billingInterval === "annual"} onClick={() => setBillingInterval("annual")}><span>Yearly</span><strong>Save 17%</strong></button>
          </div>
        </div>
      </header>

      <div className="pricing-grid">
        {pricingPlans.map((plan, index) => (
          <article key={plan.name} className={`${plan.featured ? "is-featured" : ""} ${plan.upcoming ? "is-upcoming" : ""}`}>
            <div className="plan-index">0{index + 1}</div>
            <div className="plan-name-row">
              <h3>{plan.name}</h3>
              {plan.featured ? <span>Best starting point</span> : plan.upcoming ? <span>Opening next</span> : null}
            </div>
            <p className="plan-descriptor">{plan.descriptor}</p>
            <div className="plan-price"><strong>{billingInterval === "annual" ? international ? plan.annualUsdPrice : plan.annualPrice : international ? plan.usdPrice : plan.price}</strong><span>/ month</span></div>
            {plan.name !== "Free" && !plan.upcoming && billingInterval === "annual" && <small className="plan-yearly-saving"><strong>Save 17%</strong><span>{international ? plan.annualUsdTotal : plan.annualTotal} billed yearly · two months free</span></small>}
            {plan.name !== "Free" && !plan.upcoming && billingInterval === "monthly" && <small className="plan-monthly-note">Cancel before renewal · keep access through the paid period</small>}
            <p className="plan-description">{plan.description}</p>
            <ul>
              {plan.features.map((feature) => <li key={feature}><Check />{feature}</li>)}
            </ul>
            <a href={`${appLinks.app}pricing?plan=${plan.name.toLowerCase()}&interval=${billingInterval}`}>Know more <ArrowRight /></a>
          </article>
        ))}
      </div>

      <div className="automation-ledger">
        <div>
          <h3>The follow-up work runs itself.</h3>
          <p>Operational, Pro, and Founder members get the complete automation layer—not a vague “automation” checkbox.</p>
        </div>
        <ol>
          <li><span>01</span><strong>Invoices</strong><p>Due-soon notices, overdue follow-ups, recurring invoice creation, and payment-status updates.</p></li>
          <li><span>02</span><strong>Proposals</strong><p>Timed follow-ups after sending, with automatic stopping after acceptance or decline.</p></li>
          <li><span>03</span><strong>Contracts</strong><p>Signing reminders that stop immediately when the agreement is signed or voided.</p></li>
          <li><span>04</span><strong>Meetings</strong><p>Request, confirmation, decline, and 20-minute reminder emails for both sides.</p></li>
          <li><span>05</span><strong>Workflow recipes</strong><p>Accepted work can become a project, contract, invoice, tasks, and client portal without re-entry.</p></li>
        </ol>
      </div>
    </section>
  );
}

function Closing() {
  return (
    <section className="closing-section">
      <div className="closing-core" aria-hidden="true"><div><LogoGlyph /></div><i /><i /><i /></div>
      <p>Your next client is already moving.</p>
      <h2>Give the work<br /><span>a world of its own.</span></h2>
      <a href={appLinks.signup}>Build your workspace <ArrowRight /></a>
      <small>Start free · Move at your pace</small>
    </section>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <a className="brand" href="#top"><Mark /><span>Centralee</span></a>
      <p>The operating system for independent work.</p>
      <nav aria-label="Footer links"><a href="/product/">Product</a><a href={`${appLinks.app}pricing`}>Pricing</a><a href="/terms/">Terms</a><a href="/privacy/">Privacy</a><a href="/shipping/">Shipping</a><a href="/cancellation-and-refunds/">Cancellation &amp; refunds</a><a href="/contact/">Contact</a></nav>
      <span>© {new Date().getFullYear()} Centralee</span>
    </footer>
  );
}

export default function App() {
  return (
    <div className="landing-page">
      <a className="skip-link" href="#system">Skip to content</a>
      <FoundersBanner />
      <Header />
      <main><Hero /><WordTunnel /><System /><Flow /><Pricing /><Closing /></main>
      <Footer />
    </div>
  );
}
