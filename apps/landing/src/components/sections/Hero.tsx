import { motion } from "framer-motion";
import { appLinks } from "../../lib/constants";
import { Button } from "../ui/button";
import { ArrowRight } from "lucide-react";

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden border-b border-line bg-grid-pattern">
      {/* Premium glow effects */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-[1000px] h-[400px] bg-accent/20 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute top-1/2 left-0 w-64 h-64 bg-primary/10 blur-[100px] rounded-full pointer-events-none" />
      
      <div className="relative mx-auto grid min-h-[calc(100dvh-4rem)] max-w-7xl items-center gap-14 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1fr] lg:px-8">
        <motion.div 
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="max-w-2xl relative z-10"
        >
          <div className="inline-flex items-center rounded-full border border-accent/30 bg-accent/5 px-3 py-1 text-sm font-semibold text-accent mb-6 shadow-sm">
            <span className="flex h-2 w-2 rounded-full bg-accent mr-2 animate-pulse" />
            For elite freelancers and solo service providers
          </div>
          <h1 className="mt-2 text-5xl font-bold tracking-tight text-ink md:text-6xl lg:text-7xl leading-[1.1]">
            Run your entire freelance business in <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-primary">one place.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
            Centralee brings leads, projects, invoices, contracts, payments, meetings, and client delivery into one beautiful, calm workspace.
          </p>
          <div className="mt-10 flex flex-col gap-4 sm:flex-row">
            <Button asChild size="lg" className="rounded-lg text-base">
              <a href={appLinks.signup}>
                Start your 14-day free trial
                <ArrowRight className="ml-2 h-4 w-4" />
              </a>
            </Button>
            <Button variant="outline" size="lg" className="rounded-lg text-base" asChild>
              <a href={appLinks.app}>Open app</a>
            </Button>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.9, rotateX: 10 }}
          animate={{ opacity: 1, scale: 1, rotateX: 0 }}
          transition={{ duration: 1, delay: 0.2, ease: "easeOut" }}
          className="relative perspective-[1000px]"
        >
          <div className="absolute -inset-1 rounded-2xl bg-gradient-to-tr from-accent/40 to-primary/40 blur-2xl opacity-50 animate-pulse-slow" />
          <div className="relative rounded-2xl border border-white/20 bg-white/40 p-2 backdrop-blur-xl shadow-2xl overflow-hidden animate-float">
            <div className="absolute inset-0 bg-gradient-to-b from-white/60 to-white/20 z-0" />
            <img
              alt="Centralee dashboard preview"
              className="relative z-10 w-full rounded-xl border border-line shadow-sm"
              src="/landing-hero.png"
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
