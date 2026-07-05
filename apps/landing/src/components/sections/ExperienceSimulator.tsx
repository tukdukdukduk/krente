import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Inbox,
  ArrowRight,
  Sparkles,
  FileText,
  CheckCircle2,
  DollarSign,
  ArrowUpRight,
  TrendingUp,
  Briefcase,
  Layers,
  Clock,
  ChevronRight,
  Check,
  User,
  Plus,
  ArrowLeft,
  RefreshCw,
  FolderKanban,
  FileSignature
} from "lucide-react";
import { Button } from "../ui/button";

interface Step {
  id: number;
  label: string;
  tag: string;
  title: string;
  experience: string;
  outcome: string;
  metrics: { label: string; value: string; trend?: string }[];
}

const steps: Step[] = [
  {
    id: 1,
    label: "Intake",
    tag: "01 / CAPTURE DEMAND",
    title: "Leads parsed and unified instantly",
    experience:
      "Stop losing leads in messy DMs and scattered email threads. Centralee captures inbound inquiries, extracts key project scope, and registers them into your pipeline in one click.",
    outcome:
      "A clean starting point. Every project details form, email thread, and budget expectation is connected to the prospect before you even draft a proposal.",
    metrics: [
      { label: "Capture rate", value: "100%", trend: "+12%" },
      { label: "Admin time spent", value: "<1 min", trend: "-85%" },
      { label: "Loose threads", value: "0", trend: "Zero leakage" },
    ],
  },
  {
    id: 2,
    label: "Agreement",
    tag: "02 / SECURE COMMITTMENT",
    title: "Proposals and contracts signed in minutes",
    experience:
      "Forget copy-pasting Word templates or paying for separate e-signing tools. Generate structured proposals, attach legally binding contracts, and request deposit payments in a single link.",
    outcome:
      "Full alignment. Clients review, sign digitally, and pay the upfront deposit in a clean, professional portal designed for modern teams.",
    metrics: [
      { label: "Time to sign", value: "<2 hours", trend: "-72%" },
      { label: "Legal protection", value: "100% solid", trend: "Standard clauses" },
      { label: "Deposit secured", value: "50% upfront", trend: "Automated escrow" },
    ],
  },
  {
    id: 3,
    label: "Delivery",
    tag: "03 / EXECUTE WORK",
    title: "Delivery tied directly to contracts",
    experience:
      "Keep execution aligned with what was agreed. Projects and milestone checklists inherit context directly from the signed proposal, preventing scope creep and making progress transparent.",
    outcome:
      "Calm progress. Work through tasks, check off milestones, and automatically draft the next invoice the moment a deliverable is marked done.",
    metrics: [
      { label: "Scope creep risk", value: "0%", trend: "Bound to contract" },
      { label: "Progress tracking", value: "Realtime", trend: "Auto-portal" },
      { label: "Status updates", value: "No emails", trend: "Self-serve client" },
    ],
  },
  {
    id: 4,
    label: "Cashflow",
    tag: "04 / COLLECT REVENUE",
    title: "Invoicing and reconciliation on autopilot",
    experience:
      "Never forget to bill a milestone again. Once delivery is marked done, issue a pre-populated invoice with one tap. Centralee tracks payments and automatically updates balances and business targets.",
    outcome:
      "Predictable cashflow. Stripe and bank transfer integrations reconcile payments instantly, letting you focus on the next high-value opportunity.",
    metrics: [
      { label: "Time to invoice", value: "10 seconds", trend: "98% faster" },
      { label: "Average payment delay", value: "<24h", trend: "Auto-reminders" },
      { label: "Cash flow tracking", value: "Automatic", trend: "Direct dashboard" },
    ],
  },
];

export function ExperienceSimulator() {
  const [activeStep, setActiveStep] = useState(1);
  const [subState, setSubState] = useState<"idle" | "processing" | "success">("idle");
  const [simulationProgress, setSimulationProgress] = useState(0);

  // Auto progression timer or reset substate when active step changes
  useEffect(() => {
    setSubState("idle");
  }, [activeStep]);

  const handleNext = () => {
    if (activeStep < steps.length) {
      setActiveStep((prev) => prev + 1);
    } else {
      setActiveStep(1); // loop
    }
  };

  const handlePrev = () => {
    if (activeStep > 1) {
      setActiveStep((prev) => prev - 1);
    }
  };

  const triggerAction = () => {
    if (subState !== "idle") return;
    setSubState("processing");

    setTimeout(() => {
      setSubState("success");
      // Give the user a moment to see the success state before going to the next step
      setTimeout(() => {
        handleNext();
      }, 1800);
    }, 1200);
  };

  const currentStepData = steps[activeStep - 1];

  return (
    <section id="experience" className="border-b border-border/80 bg-background px-4 py-24 sm:px-6 lg:px-8 lg:py-28 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(154,24,31,0.05),rgba(255,255,255,0))]" />
      
      <div className="mx-auto max-w-7xl relative z-10">
        {/* Header */}
        <div className="max-w-3xl mb-16">
          <p className="rule-label mb-4">THE WORKSPACE IN ACTION</p>
          <h2 className="text-4xl font-display leading-[1.02] tracking-[-0.04em] text-foreground md:text-5xl lg:text-6xl">
            Experience how the engine actually works.
          </h2>
          <p className="mt-6 text-lg text-foreground/64 leading-8">
            Centralee connects every stage of the freelance cycle. Step through the simulator below to experience how inquiries convert into contracts, delivery, and cash.
          </p>
        </div>

        {/* Step Indicator Tabs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-8 bg-card/60 p-1.5 rounded-xl border border-border/60">
          {steps.map((step) => {
            const isActive = activeStep === step.id;
            return (
              <button
                key={step.id}
                onClick={() => {
                  setActiveStep(step.id);
                  setSubState("idle");
                }}
                className={`relative flex items-center justify-center gap-3.5 px-4 py-3 rounded-lg text-sm font-semibold tracking-[-0.01em] transition-all ${
                  isActive
                    ? "bg-background text-foreground shadow-sm border border-border/80"
                    : "text-foreground/50 hover:text-foreground hover:bg-background/40"
                }`}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-foreground/40"
                  }`}
                >
                  {step.id}
                </span>
                <span className="truncate">{step.label}</span>
              </button>
            );
          })}
        </div>

        {/* Main Simulator Card Grid */}
        <div className="grid gap-8 lg:grid-cols-[0.92fr_1.08fr] items-stretch">
          {/* Left Column: Context, Outcomes, & Metrics */}
          <div className="flex flex-col justify-between bg-card rounded-2xl border border-border/80 p-6 sm:p-8">
            <div className="space-y-6">
              <div>
                <span className="rule-label block mb-3 text-primary font-bold">{currentStepData.tag}</span>
                <h3 className="text-3xl font-display tracking-[-0.03em] leading-tight text-foreground">
                  {currentStepData.title}
                </h3>
              </div>

              <div className="space-y-4 text-base leading-7 text-foreground/72">
                <p>{currentStepData.experience}</p>
                <p className="text-sm font-medium border-l-2 border-primary/50 pl-4 py-1 bg-primary/5 text-foreground/80">
                  <strong className="text-foreground">Connected Outcome:</strong> {currentStepData.outcome}
                </p>
              </div>
            </div>

            {/* Metrics Dashboard */}
            <div className="mt-8 pt-8 border-t border-border/60">
              <p className="rule-label mb-4">IMPACT ON OPERATIONS</p>
              <div className="grid grid-cols-3 gap-4">
                {currentStepData.metrics.map((metric) => (
                  <div key={metric.label} className="bg-background/80 p-3.5 rounded-xl border border-border/60">
                    <p className="text-[10px] uppercase font-bold tracking-wider text-foreground/40 truncate">
                      {metric.label}
                    </p>
                    <p className="text-xl font-bold tracking-tight text-foreground mt-1">
                      {metric.value}
                    </p>
                    <p className="text-[10px] text-primary/80 font-medium mt-0.5 flex items-center gap-0.5">
                      <Sparkles className="h-2.5 w-2.5 shrink-0" />
                      {metric.trend}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive Control instructions */}
            <div className="mt-8 flex items-center justify-between gap-4 bg-background/50 p-4 rounded-xl border border-border/40">
              <div className="flex items-center gap-3">
                <div className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
                </div>
                <p className="text-xs text-foreground/60">
                  {subState === "idle" && "Perform the action in the mock application screen."}
                  {subState === "processing" && "Processing workspace actions..."}
                  {subState === "success" && "Success! Simulating next flow..."}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handlePrev}
                  disabled={activeStep === 1}
                  className="p-1.5 rounded-lg border border-border/60 bg-background text-foreground/60 hover:text-foreground hover:bg-secondary disabled:opacity-30 disabled:pointer-events-none"
                  aria-label="Previous step"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={handleNext}
                  className="p-1.5 rounded-lg border border-border/60 bg-background text-foreground/60 hover:text-foreground hover:bg-secondary"
                  aria-label="Next step"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: High Fidelity Mock Application */}
          <div className="relative flex flex-col min-h-[480px] rounded-2xl border border-border/80 bg-background shadow-2xl overflow-hidden">
            {/* Mock OS Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-card border-b border-border/80 select-none">
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-400/80" />
                  <div className="w-2.5 h-2.5 rounded-full bg-yellow-400/80" />
                  <div className="w-2.5 h-2.5 rounded-full bg-green-400/80" />
                </div>
                <div className="ml-4 flex items-center gap-1.5 px-3 py-1 bg-background rounded-md border border-border/60 text-[11px] font-medium text-foreground/60">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                  app.centralee.com
                </div>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-foreground/40 font-semibold uppercase tracking-[0.08em]">
                <span>Workspace Preview</span>
              </div>
            </div>

            {/* Mock Workspace Content Grid */}
            <div className="flex-1 grid grid-cols-[160px_1fr] text-sm">
              {/* Sidebar */}
              <div className="bg-card/75 border-r border-border/80 p-3 flex flex-col justify-between select-none">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 px-1 py-1.5">
                    <div className="h-6 w-6 rounded bg-primary flex items-center justify-center text-primary-foreground font-bold text-xs">
                      C
                    </div>
                    <div>
                      <p className="text-[11px] font-bold tracking-tight text-foreground truncate leading-none">
                        Alex Miller
                      </p>
                      <p className="text-[9px] text-foreground/40 font-medium truncate mt-0.5">
                        Solo Consultant
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1">
                    {[
                      { icon: Inbox, label: "Leads", stepId: 1 },
                      { icon: FileSignature, label: "Agreements", stepId: 2 },
                      { icon: FolderKanban, label: "Projects", stepId: 3 },
                      { icon: DollarSign, label: "Invoices", stepId: 4 },
                    ].map((item) => {
                      const isHighlighted = activeStep === item.stepId;
                      return (
                        <div
                          key={item.label}
                          className={`flex items-center gap-2.5 px-2 py-1.5 rounded-md text-[11px] font-semibold transition-all ${
                            isHighlighted
                              ? "bg-primary text-primary-foreground"
                              : "text-foreground/60 hover:bg-secondary/40"
                          }`}
                        >
                          <item.icon className="h-3.5 w-3.5" />
                          <span>{item.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-border/60 pt-3">
                  <div className="bg-primary/5 rounded-lg p-2 border border-primary/10">
                    <p className="text-[9px] font-bold text-primary uppercase tracking-[0.06em]">
                      Cash Target
                    </p>
                    <div className="flex items-baseline justify-between mt-1">
                      <p className="text-xs font-bold text-foreground">$12k / $20k</p>
                      <p className="text-[9px] text-primary font-bold">60%</p>
                    </div>
                    <div className="w-full bg-border/40 h-1 rounded-full mt-1.5 overflow-hidden">
                      <motion.div
                        className="bg-primary h-full rounded-full"
                        animate={{
                          width: activeStep === 4 && subState === "success" ? "100%" : "60%",
                        }}
                        transition={{ duration: 0.8 }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Main Workspace Stage */}
              <div className="p-5 bg-background flex flex-col justify-between relative">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeStep}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25 }}
                    className="flex-1 flex flex-col justify-between h-full"
                  >
                    {/* STEP 1: LEAD INTAKE */}
                    {activeStep === 1 && (
                      <div className="space-y-4 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between border-b border-border/60 pb-3">
                            <div>
                              <span className="text-[9px] uppercase font-bold text-primary bg-primary/5 border border-primary/20 px-2 py-0.5 rounded-full">
                                New Inbound
                              </span>
                              <h4 className="text-base font-bold text-foreground mt-1">
                                Web App Redesign & System
                              </h4>
                            </div>
                            <span className="text-[10px] text-foreground/40 font-medium">
                              Today, 10:42 AM
                            </span>
                          </div>

                          <div className="mt-4 bg-card border border-border/80 rounded-xl p-4 space-y-3">
                            <div className="flex items-center gap-2 border-b border-border/40 pb-2">
                              <div className="h-6 w-6 rounded-full bg-secondary flex items-center justify-center text-[10px] font-bold text-foreground">
                                SC
                              </div>
                              <div>
                                <p className="text-[11px] font-bold text-foreground">Sarah Chen</p>
                                <p className="text-[9px] text-foreground/40">CTO, Acme Corp</p>
                              </div>
                            </div>

                            <p className="text-[11px] leading-5 text-foreground/70 italic bg-background/50 p-2.5 rounded-md border border-border/40">
                              "Hi Alex! We loved your recent case studies. We are looking to redesign our flagship app dashboard and implement a clean React component library. Budget is ~$12k. Can we discuss next steps?"
                            </p>

                            <div className="grid grid-cols-2 gap-2 text-[10px]">
                              <div className="bg-background/80 p-2 rounded-lg border border-border/60">
                                <p className="text-foreground/40 font-bold uppercase tracking-wider text-[8px]">
                                  Project Value
                                </p>
                                <p className="text-foreground font-bold mt-0.5">$12,000.00</p>
                              </div>
                              <div className="bg-background/80 p-2 rounded-lg border border-border/60">
                                <p className="text-foreground/40 font-bold uppercase tracking-wider text-[8px]">
                                  Confidence
                                </p>
                                <p className="text-primary font-bold mt-0.5">High (80%)</p>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="pt-4 mt-auto">
                          {subState === "idle" && (
                            <button
                              onClick={triggerAction}
                              className="w-full h-10 rounded-xl bg-primary text-primary-foreground font-semibold text-xs transition-transform hover:scale-[1.01] active:scale-[0.99] shadow-sm flex items-center justify-center gap-2 hover:bg-primary/95 group relative overflow-hidden"
                            >
                              <span className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                              <Sparkles className="h-3.5 w-3.5 animate-pulse text-primary-foreground" />
                              Promote Lead to Agreement
                            </button>
                          )}
                          {subState === "processing" && (
                            <button className="w-full h-10 rounded-xl bg-secondary text-foreground/50 font-semibold text-xs flex items-center justify-center gap-2 border border-border/60 cursor-not-allowed">
                              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                              Creating Opportunity Workspace...
                            </button>
                          )}
                          {subState === "success" && (
                            <button className="w-full h-10 rounded-xl bg-primary text-primary-foreground font-semibold text-xs flex items-center justify-center gap-2 cursor-default border border-primary">
                              <Check className="h-3.5 w-3.5" />
                              Opportunity Created! Moving to Agreement
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* STEP 2: PROPOSAL / AGREEMENT */}
                    {activeStep === 2 && (
                      <div className="space-y-4 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between border-b border-border/60 pb-3">
                            <div>
                              <span className="text-[9px] uppercase font-bold text-foreground/50">
                                Draft Agreement
                              </span>
                              <h4 className="text-base font-bold text-foreground mt-1">
                                Acme Web App Proposal
                              </h4>
                            </div>
                            <span className="text-[10px] text-foreground font-bold text-primary">
                              $12,000.00
                            </span>
                          </div>

                          <div className="mt-4 bg-card border border-border/80 rounded-xl p-3.5 space-y-3 text-[11px]">
                            <div className="flex items-center justify-between bg-background p-2 rounded-lg border border-border/40">
                              <span className="font-semibold text-foreground/72">Client:</span>
                              <span className="font-bold text-foreground">Acme Corp</span>
                            </div>

                            <div className="space-y-1.5">
                              <p className="font-bold text-foreground/50 text-[9px] uppercase tracking-wider">
                                Milestones & Payment Terms
                              </p>
                              <div className="space-y-1">
                                <div className="flex justify-between items-center bg-background/50 p-2 rounded border border-border/40">
                                  <span>Milestone 1: UX/UI Mockups</span>
                                  <span className="font-bold">$6,000 (50%)</span>
                                </div>
                                <div className="flex justify-between items-center bg-background/50 p-2 rounded border border-border/40">
                                  <span>Milestone 2: Code Integration</span>
                                  <span className="font-bold">$6,000 (50%)</span>
                                </div>
                              </div>
                            </div>

                            {/* Contract clause preview */}
                            <div className="p-2 bg-secondary/50 rounded border border-border/60 text-[9px] text-foreground/60 font-mono italic truncate">
                              "Section 4.1: Source code delivery occurs upon milestone completion..."
                            </div>

                            {/* E-Sign box preview */}
                            {subState === "success" && (
                              <motion.div
                                initial={{ opacity: 0, scale: 0.98 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="bg-primary/5 p-2 rounded-lg border border-primary/20 flex items-center justify-between"
                              >
                                <span className="font-bold text-primary flex items-center gap-1">
                                  <Check className="h-3 w-3" /> Signed digitally
                                </span>
                                <span className="text-[9px] font-mono text-foreground/50">
                                  Sarah Chen (sarah@acme.com)
                                </span>
                              </motion.div>
                            )}
                          </div>
                        </div>

                        <div className="pt-4 mt-auto">
                          {subState === "idle" && (
                            <button
                              onClick={triggerAction}
                              className="w-full h-10 rounded-xl bg-primary text-primary-foreground font-semibold text-xs transition-transform hover:scale-[1.01] active:scale-[0.99] shadow-sm flex items-center justify-center gap-2 hover:bg-primary/95"
                            >
                              Send Proposal & Collect Signature
                            </button>
                          )}
                          {subState === "processing" && (
                            <button className="w-full h-10 rounded-xl bg-secondary text-foreground/50 font-semibold text-xs flex items-center justify-center gap-2 border border-border/60 cursor-not-allowed">
                              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                              Awaiting client signature...
                            </button>
                          )}
                          {subState === "success" && (
                            <button className="w-full h-10 rounded-xl bg-primary text-primary-foreground font-semibold text-xs flex items-center justify-center gap-2 cursor-default border border-primary">
                              <Check className="h-3.5 w-3.5" />
                              Agreement Executed & Sealed!
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* STEP 3: WORK / DELIVERY */}
                    {activeStep === 3 && (
                      <div className="space-y-4 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between border-b border-border/60 pb-3">
                            <div>
                              <span className="text-[9px] uppercase font-bold text-primary">
                                Active Project
                              </span>
                              <h4 className="text-base font-bold text-foreground mt-1">
                                Acme Web App Rebuild
                              </h4>
                            </div>
                            <span className="text-[10px] text-foreground/40 font-medium">
                              50% Complete
                            </span>
                          </div>

                          <div className="mt-4 space-y-3">
                            {/* Project Milestones */}
                            <div className="bg-card border border-border/80 rounded-xl p-3.5 space-y-2 text-[11px]">
                              <p className="font-bold text-foreground/50 text-[9px] uppercase tracking-wider">
                                Project Board
                              </p>
                              
                              <div className="space-y-1.5">
                                <div className="flex justify-between items-center bg-secondary/60 p-2 rounded-lg border border-border/40 text-foreground/60">
                                  <div className="flex items-center gap-2 line-through">
                                    <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                                    <span>Milestone 1: UX/UI Mockups</span>
                                  </div>
                                  <span className="text-[9px] font-bold uppercase">Paid</span>
                                </div>

                                <div className={`flex justify-between items-center p-2 rounded-lg border transition-all ${
                                  subState === "success"
                                    ? "bg-secondary/60 border-border/40 text-foreground/60"
                                    : "bg-background border-primary/30 text-foreground"
                                }`}>
                                  <div className="flex items-center gap-2">
                                    {subState === "success" ? (
                                      <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                                    ) : (
                                      <div className="h-3.5 w-3.5 rounded-full border-2 border-primary/50 flex items-center justify-center">
                                        <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                                      </div>
                                    )}
                                    <span className={subState === "success" ? "line-through" : "font-semibold"}>
                                      Milestone 2: Code Integration
                                    </span>
                                  </div>
                                  <span className="text-[9px] font-bold uppercase text-primary">
                                    {subState === "success" ? "Done" : "In Progress"}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Checklist under Milestone 2 */}
                            <div className="bg-card/50 border border-border/60 rounded-xl p-3 space-y-1.5 text-[10px]">
                              <div className="flex items-center gap-2 text-foreground/50 line-through">
                                <Check className="h-3 w-3" />
                                <span>Configure Tailwind design system & tokens</span>
                              </div>
                              <div className="flex items-center gap-2 text-foreground/50 line-through">
                                <Check className="h-3 w-3" />
                                <span>Build global layout & navigation</span>
                              </div>
                              <div className="flex items-center gap-2 text-foreground/80">
                                <div className={`h-3 w-3 rounded-sm border ${
                                  subState === "success" ? "bg-primary border-primary flex items-center justify-center" : "border-foreground/30"
                                }`}>
                                  {subState === "success" && <Check className="h-2 w-2 text-primary-foreground" />}
                                </div>
                                <span className={subState === "success" ? "line-through text-foreground/50" : "font-semibold"}>
                                  Hook up state management & API services
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="pt-4 mt-auto">
                          {subState === "idle" && (
                            <button
                              onClick={triggerAction}
                              className="w-full h-10 rounded-xl bg-primary text-primary-foreground font-semibold text-xs transition-transform hover:scale-[1.01] active:scale-[0.99] shadow-sm flex items-center justify-center gap-2 hover:bg-primary/95"
                            >
                              Deliver Milestone 2 (Finish Tasks)
                            </button>
                          )}
                          {subState === "processing" && (
                            <button className="w-full h-10 rounded-xl bg-secondary text-foreground/50 font-semibold text-xs flex items-center justify-center gap-2 border border-border/60 cursor-not-allowed">
                              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                              Verifying delivery & drafting invoice...
                            </button>
                          )}
                          {subState === "success" && (
                            <button className="w-full h-10 rounded-xl bg-primary text-primary-foreground font-semibold text-xs flex items-center justify-center gap-2 cursor-default border border-primary">
                              <Check className="h-3.5 w-3.5" />
                              Milestone Delivered! Draft Invoice Ready
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* STEP 4: PAYDAY / CASHFLOW */}
                    {activeStep === 4 && (
                      <div className="space-y-4 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between border-b border-border/60 pb-3">
                            <div>
                              <span className="text-[9px] uppercase font-bold text-foreground/50">
                                Invoice #INV-2026-004
                              </span>
                              <h4 className="text-base font-bold text-foreground mt-1">
                                Code Integration - Acme
                              </h4>
                            </div>
                            <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${
                              subState === "success"
                                ? "bg-green-100 border-green-300 text-green-800"
                                : "bg-yellow-100 border-yellow-300 text-yellow-800"
                            }`}>
                              {subState === "success" ? "Paid" : "Draft"}
                            </span>
                          </div>

                          <div className="mt-4 bg-card border border-border/80 rounded-xl p-3.5 space-y-3 text-[11px] relative overflow-hidden">
                            {/* Paid Stamp overlay */}
                            {subState === "success" && (
                              <motion.div
                                initial={{ scale: 2, rotate: -25, opacity: 0 }}
                                animate={{ scale: 1, rotate: -15, opacity: 0.15 }}
                                className="absolute inset-0 flex items-center justify-center pointer-events-none"
                              >
                                <span className="border-4 border-green-600 text-green-600 font-black text-4xl uppercase px-4 py-2 tracking-widest rounded-lg">
                                  PAID
                                </span>
                              </motion.div>
                            )}

                            <div className="flex justify-between items-center text-foreground/60 border-b border-border/40 pb-2">
                              <span>Bill To: Acme Corp</span>
                              <span>Due Date: On Receipt</span>
                            </div>

                            <div className="space-y-2">
                              <div className="flex justify-between items-center text-foreground/80 font-semibold bg-background p-2 rounded border border-border/40">
                                <span>Milestone 2 Completion Payment</span>
                                <span>$6,000.00</span>
                              </div>
                            </div>

                            <div className="border-t border-border/40 pt-2 flex justify-between items-baseline">
                              <span className="font-bold text-foreground/60">Total Amount:</span>
                              <span className="text-lg font-black text-foreground">$6,000.00</span>
                            </div>

                            {/* Client Ledger Balance Card */}
                            <div className="bg-background/80 p-2.5 rounded-lg border border-border/60 grid grid-cols-2 gap-2 text-[10px]">
                              <div>
                                <p className="text-foreground/40 font-bold uppercase tracking-wider text-[8px]">
                                  Total Paid
                                </p>
                                <p className="text-foreground font-bold mt-0.5">
                                  {subState === "success" ? "$12,000.00" : "$6,000.00"}
                                </p>
                              </div>
                              <div>
                                <p className="text-foreground/40 font-bold uppercase tracking-wider text-[8px]">
                                  Pending Outstanding
                                </p>
                                <p className="text-foreground font-bold mt-0.5">
                                  {subState === "success" ? "$0.00" : "$6,000.00"}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="pt-4 mt-auto">
                          {subState === "idle" && (
                            <button
                              onClick={triggerAction}
                              className="w-full h-10 rounded-xl bg-primary text-primary-foreground font-semibold text-xs transition-transform hover:scale-[1.01] active:scale-[0.99] shadow-sm flex items-center justify-center gap-2 hover:bg-primary/95"
                            >
                              Issue Invoice & Collect Deposit
                            </button>
                          )}
                          {subState === "processing" && (
                            <button className="w-full h-10 rounded-xl bg-secondary text-foreground/50 font-semibold text-xs flex items-center justify-center gap-2 border border-border/60 cursor-not-allowed">
                              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                              Collecting payment via Stripe ACH...
                            </button>
                          )}
                          {subState === "success" && (
                            <button className="w-full h-10 rounded-xl bg-green-700 text-white font-semibold text-xs flex items-center justify-center gap-2 cursor-default border border-green-800">
                              <Check className="h-3.5 w-3.5" />
                              Invoiced & Reconciled! Cash Flow Secured
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
