import { motion } from "framer-motion";
import { ArrowRight, Dot } from "lucide-react";
import { appLinks } from "../../lib/constants";
import { Button } from "../ui/button";

const fadeInUp = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.65 } },
};

const proofPoints = [
  "Leads and pipeline",
  "Clients and balances",
  "Projects and delivery",
  "Proposals, contracts, invoices",
];

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden border-b border-border/80 bg-background">
      <div className="absolute inset-x-0 top-0 h-24 border-b border-border/30" />
      <div className="mx-auto grid min-h-[calc(100dvh-72px)] max-w-7xl gap-14 px-4 pt-16 pb-14 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:px-8 lg:pt-20">
        <motion.div
          initial="hidden"
          animate="show"
          transition={{ staggerChildren: 0.12 }}
          className="relative z-10 max-w-xl"
        >
          <motion.p variants={fadeInUp} className="rule-label mb-7">
            Calm operating layer for serious client work
          </motion.p>
          <motion.h1
            variants={fadeInUp}
            className="max-w-[11ch] text-5xl leading-[0.96] tracking-[-0.04em] text-foreground md:text-6xl lg:text-[5.4rem]"
          >
            Run the whole client operation from one record.
          </motion.h1>
          <motion.p
            variants={fadeInUp}
            className="mt-7 max-w-[34rem] text-lg leading-8 text-foreground/68"
          >
            Centralee connects lead capture, pipeline, proposals, contracts, invoicing, projects,
            and client follow-through in one calm operating layer so fragmentation stops compounding.
          </motion.p>
          <motion.div variants={fadeInUp} className="mt-10 flex flex-col gap-4 sm:flex-row">
            <Button
              asChild
              size="lg"
              className="h-11 rounded-xl border border-primary bg-primary px-6 text-[0.95rem] font-semibold text-primary-foreground hover:bg-primary/92"
            >
              <a href={appLinks.signup}>
                Start 15-day trial
                <ArrowRight className="ml-2 h-4 w-4" />
              </a>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="h-11 rounded-xl border-border bg-card px-6 text-[0.95rem] text-foreground hover:bg-secondary"
            >
              <a href={appLinks.app}>Open app</a>
            </Button>
          </motion.div>
          <motion.div variants={fadeInUp} className="mt-12 editorial-rule pt-5">
            <p className="text-sm font-medium text-foreground/56">
              Built for consultants, developers, designers, marketers, and small client teams.
            </p>
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.18 }}
          className="relative"
        >
          <div className="page-frame relative overflow-hidden rounded-[18px] border border-border/90 bg-card">
            <div className="paper-grid absolute inset-0 opacity-40" />
            <div className="relative border-b border-border/80 px-5 py-4 sm:px-6">
              <div className="flex items-center justify-between gap-6">
                <div>
                  <p className="rule-label">Operating record</p>
                  <p className="mt-1 text-lg font-semibold tracking-[-0.02em] text-foreground">
                    One workspace for client demand and delivery
                  </p>
                </div>
                <div className="hidden text-right sm:block">
                  <p className="text-xs uppercase tracking-[0.14em] text-foreground/42">Centralee</p>
                  <p className="mt-1 text-sm text-foreground/58">Workspace preview</p>
                </div>
              </div>
            </div>
            <div className="relative p-4 sm:p-5">
              <img
                alt="Centralee dashboard preview"
                className="w-full rounded-[14px] border border-border/80"
                src="/landing-hero.png"
              />
            </div>
            <div className="relative grid gap-3 border-t border-border/80 px-5 py-4 sm:grid-cols-2 sm:px-6">
              {proofPoints.map((point) => (
                <div key={point} className="flex items-center gap-2 text-sm text-foreground/66">
                  <Dot className="h-4 w-4 shrink-0 text-primary" />
                  <span>{point}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
