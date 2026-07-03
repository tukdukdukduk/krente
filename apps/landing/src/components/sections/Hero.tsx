import { motion } from "framer-motion";
import { appLinks } from "../../lib/constants";
import { Button } from "../ui/button";
import { ArrowRight } from "lucide-react";

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.15 }
  }
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.8 } }
};

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden border-b border-border/50 bg-background pt-24 pb-24 lg:pb-28">
      <div className="absolute left-1/2 top-0 h-[420px] w-full max-w-[1200px] -translate-x-1/2 rounded-[100%] bg-emerald-400/12 blur-[140px] pointer-events-none" />
      <div className="absolute right-0 top-1/4 h-[360px] w-[360px] rounded-full bg-sky-400/10 blur-[120px] pointer-events-none" />
      
      <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-4 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8">
        <motion.div 
          variants={container}
          initial="hidden"
          animate="show"
          className="max-w-2xl relative z-10"
        >
          <motion.div variants={item} className="mb-8 inline-flex items-center rounded-full border border-emerald-300/20 bg-emerald-300/8 px-4 py-1.5 text-sm font-medium tracking-wide text-emerald-200 shadow-sm">
            <span className="mr-3 flex h-2 w-2 rounded-full bg-emerald-300" />
            Freelance business operating system
          </motion.div>
          
          <motion.h1 variants={item} className="text-5xl font-extrabold leading-[1.02] tracking-tight text-foreground md:text-6xl lg:text-7xl">
            Run clients, projects, invoices, and meetings from one quiet workspace.
          </motion.h1>
          
          <motion.p variants={item} className="mt-8 max-w-xl text-lg leading-relaxed text-foreground/65">
            Centralee centralizes CRM, delivery, contracts, payments, and client operations for consultants, developers, and serious solo agencies.
          </motion.p>
          
          <motion.div variants={item} className="mt-12 flex flex-col gap-4 sm:flex-row">
            <Button asChild size="lg" className="rounded-full px-8 text-base bg-foreground text-background hover:bg-foreground/90 transition-transform hover:scale-105 duration-300">
              <a href={appLinks.signup}>
                Start free trial
                <ArrowRight className="ml-2 h-4 w-4" />
              </a>
            </Button>
            <Button variant="outline" size="lg" className="rounded-full px-8 text-base border-border bg-card hover:bg-card/80 transition-all duration-300" asChild>
              <a href={appLinks.app}>Open app</a>
            </Button>
          </motion.div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95, rotateY: 5, rotateX: 5 }}
          animate={{ opacity: 1, scale: 1, rotateY: 0, rotateX: 0 }}
          transition={{ duration: 1.2, delay: 0.3 }}
          className="relative perspective-[1200px]"
        >
          <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-accent/30 to-primary/30 blur-3xl opacity-40 animate-pulse-slow" />
          <div className="relative rounded-2xl border border-border bg-card/40 p-2 backdrop-blur-2xl shadow-2xl overflow-hidden animate-float">
            <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent z-0" />
            <img
              alt="Centralee dashboard preview"
              className="relative z-10 w-full rounded-xl shadow-lg border border-border/50"
              src="/landing-hero.png"
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
