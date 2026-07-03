import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { SectionIntro } from "../ui/SectionIntro";

const steps = [
  {
    title: "Lead",
    description: "Capture the inquiry, source, and first signal before it disappears into a thread.",
  },
  {
    title: "Pipeline",
    description: "Qualify the work, estimate its value, and track what still needs a commercial decision.",
  },
  {
    title: "Client",
    description: "Promote real work into an account record with balances, notes, and active context.",
  },
  {
    title: "Project",
    description: "Deliver against a connected project record instead of rebuilding context from scratch.",
  },
  {
    title: "Payment",
    description: "Invoice, follow up, and keep recovery and visibility attached to the same operating chain.",
  },
];

export function Workflow() {
  return (
    <section id="workflow" className="border-b border-border/80 bg-background px-4 py-24 sm:px-6 lg:px-8 lg:py-28">
      <div className="mx-auto max-w-7xl">
        <SectionIntro
          alignment="left"
          title="The operating chain stays connected from first inquiry to final payment."
          body="Centralee is designed so the business does not need a new spreadsheet, document, or inbox search every time the work changes stage."
        />

        <div className="mt-14 grid gap-6 lg:grid-cols-[0.65fr_1.35fr]">
          <div className="rounded-[18px] border border-border/80 bg-card px-5 py-6 sm:px-6">
            <p className="rule-label">What changes</p>
            <p className="mt-4 text-lg leading-8 text-foreground/72">
              Instead of treating lead management, delivery, paperwork, and money as separate admin
              jobs, the system keeps them in one operational sequence with shared context.
            </p>
          </div>

          <div className="grid gap-px overflow-hidden rounded-[18px] border border-border/80 bg-border/80 md:grid-cols-5">
            {steps.map((step, index) => (
              <motion.article
                key={step.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.5, delay: index * 0.06 }}
                className="bg-card px-5 py-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <CheckCircle2 aria-hidden="true" className="h-5 w-5 text-primary" />
                  <span className="rule-label">{String(index + 1).padStart(2, "0")}</span>
                </div>
                <h3 className="mt-6 text-2xl tracking-[-0.03em] text-foreground">{step.title}</h3>
                <p className="mt-3 text-sm leading-6 text-foreground/62">{step.description}</p>
              </motion.article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
