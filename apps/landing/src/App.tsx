import { Header } from "./components/layout/Header";
import { Footer } from "./components/layout/Footer";
import { Hero } from "./components/sections/Hero";
import { Problem } from "./components/sections/Problem";
import { Workflow } from "./components/sections/Workflow";
import { Features } from "./components/sections/Features";
import { FAQ } from "./components/sections/FAQ";
import { motion, AnimatePresence } from "framer-motion";
import { appLinks } from "./lib/constants";
import { Button } from "./components/ui/button";
import { CalendarCheck, FileText, ListChecks, ShieldCheck, Sparkles, ArrowRight } from "lucide-react";

import { useEffect } from "react";
import Lenis from "lenis";

export default function App() {
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 2,
    });

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);

    return () => {
      lenis.destroy();
    };
  }, []);

  return (
    <AnimatePresence>
      <motion.main 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="min-h-screen bg-paper text-ink selection:bg-accent/20 selection:text-accent font-sans"
      >
        <Header />
        
        <Hero />
        <Problem />
        <Workflow />
        <Features />
        
        {/* Additional Custom Sections that didn't need heavy extraction yet but got upgraded */}
        <section className="px-4 py-24 sm:px-6 lg:px-8">
          <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1fr_1.5fr] items-center">
            <motion.div 
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.6 }}
            >
              <h2 className="text-3xl font-bold md:text-5xl leading-tight">
                Clients see the <span className="text-primary">organized</span> version of your business.
              </h2>
            </motion.div>
            
            <div className="grid gap-6 sm:grid-cols-2">
              {[
                { title: "Clean client links", body: "Project portals give clients a single place to request meetings and follow context.", icon: CalendarCheck },
                { title: "Professional documents", body: "Contracts and invoices stay tied to the client, project, and payment trail.", icon: FileText },
                { title: "Controlled meetings", body: "Clients request times. You review, approve, and confirm before it's set.", icon: ListChecks },
                { title: "Reliable follow-up", body: "Dashboard reminders, overdue states, and urgent items keep work visible.", icon: ShieldCheck }
              ].map((item, index) => {
                const Icon = item.icon;
                return (
                  <motion.article 
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-50px" }}
                    transition={{ duration: 0.4, delay: index * 0.1 }}
                    className="rounded-2xl border border-line bg-white p-6 shadow-sm hover:shadow-md transition-shadow" 
                    key={item.title}
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary mb-5">
                      <Icon aria-hidden="true" className="h-6 w-6" />
                    </div>
                    <h3 className="text-xl font-bold">{item.title}</h3>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.body}</p>
                  </motion.article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="border-y border-line bg-accent/5 px-4 py-24 sm:px-6 lg:px-8 relative overflow-hidden">
          <div className="absolute inset-0 bg-grid-pattern opacity-50" />
          <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1fr_0.8fr] relative z-10">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.6 }}
            >
              <h2 className="text-3xl font-bold md:text-5xl leading-tight">Built for freelancers who need operations, not theater.</h2>
              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-700">
                Centralee is practical. This isn't a complex enterprise CRM—it's a focused tool for your leads, pipeline, clients, projects, proposals, invoices, contracts, and meetings.
              </p>
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="rounded-2xl border border-accent/20 bg-white p-8 shadow-xl relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-accent/10 blur-[50px] rounded-full" />
              <div className="flex items-center gap-3 mb-6 relative z-10">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-white">
                  <Sparkles aria-hidden="true" className="h-5 w-5" />
                </div>
                <h3 className="text-xl font-bold">Your 14-day setup path</h3>
              </div>
              <ul className="space-y-4 text-sm leading-relaxed text-slate-700 relative z-10 font-medium">
                <li className="flex items-start gap-3"><span className="text-accent mt-0.5">•</span> Set your profile, billing identity, and invoice defaults.</li>
                <li className="flex items-start gap-3"><span className="text-accent mt-0.5">•</span> Add leads, sources, clients, and active projects.</li>
                <li className="flex items-start gap-3"><span className="text-accent mt-0.5">•</span> Draft invoices and store payment instructions.</li>
                <li className="flex items-start gap-3"><span className="text-accent mt-0.5">•</span> Share a project portal and review meeting requests.</li>
              </ul>
            </motion.div>
          </div>
        </section>

        <section className="px-4 py-32 text-center sm:px-6 lg:px-8 relative overflow-hidden">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-primary/5 blur-[120px] rounded-full pointer-events-none" />
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.7 }}
            className="mx-auto max-w-3xl relative z-10"
          >
            <h2 className="text-4xl font-bold md:text-6xl tracking-tight leading-tight">Organize the business behind your client work.</h2>
            <p className="mx-auto mt-6 max-w-2xl text-xl leading-relaxed text-slate-600">
              Try Centralee with your real leads, projects, invoices, and meetings today.
            </p>
            <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
              <Button asChild size="lg" className="rounded-lg text-base">
                <a href={appLinks.signup}>
                  Start your 14-day free trial
                  <ArrowRight className="ml-2 h-4 w-4" />
                </a>
              </Button>
              <Button variant="outline" size="lg" className="rounded-lg text-base" asChild>
                <a href={appLinks.login}>Login to workspace</a>
              </Button>
            </div>
          </motion.div>
        </section>

        <FAQ />
        
        <Footer />
      </motion.main>
    </AnimatePresence>
  );
}
