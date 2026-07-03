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
    <section id="top" className="relative overflow-hidden border-b border-border/50 bg-background pt-24 pb-32 lg:pt-32 lg:pb-40">
      {/* Cosmic glow effects */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-[1200px] h-[500px] bg-primary/20 blur-[150px] rounded-[100%] pointer-events-none opacity-60" />
      <div className="absolute top-1/4 right-0 w-[400px] h-[400px] bg-accent/20 blur-[120px] rounded-full pointer-events-none opacity-50" />
      
      <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-4 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8">
        <motion.div 
          variants={container}
          initial="hidden"
          animate="show"
          className="max-w-2xl relative z-10"
        >
          <motion.div variants={item} className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-sm font-medium tracking-wide text-primary mb-8 shadow-sm">
            <span className="flex h-2 w-2 rounded-full bg-accent mr-3 animate-pulse" />
            For elite solo service providers
          </motion.div>
          
          <motion.h1 variants={item} className="text-5xl font-extrabold tracking-tight text-foreground md:text-6xl lg:text-7xl leading-[1.05]">
            Your business, <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent via-primary to-accent bg-[length:200%_auto] animate-pulse-slow">unified.</span>
          </motion.h1>
          
          <motion.p variants={item} className="mt-8 max-w-lg text-lg leading-relaxed text-foreground/60">
            Leads, projects, invoices, and meetings converged into a single, beautiful workspace. Built for momentum.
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
