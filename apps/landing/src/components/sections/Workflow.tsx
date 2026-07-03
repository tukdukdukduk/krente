import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { SectionIntro } from "../ui/SectionIntro";

const steps = ["Lead", "Pipeline", "Client", "Project", "Payment"];
const descriptions = [
  "Capture demand before it disappears.",
  "Qualify the work and source.",
  "Track the relationship and value.",
  "Deliver with tasks and deadlines.",
  "Invoice, track, and follow up."
];

export function Workflow() {
  return (
    <section id="workflow" className="border-y border-line bg-background px-4 py-24 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Decorative gradient line */}
      <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-accent to-transparent opacity-20" />
      
      <div className="mx-auto max-w-7xl relative z-10">
        <SectionIntro
          title="One operating system for serious client work."
          body="From first inquiry to final payment, each stage stays connected so you can move faster with less manual admin."
        />
        
        <div className="mt-16 grid gap-4 md:grid-cols-5">
          {steps.map((step, index) => (
            <motion.div 
              key={step}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="relative rounded-2xl border border-line bg-surface p-6 hover:shadow-lg transition-shadow duration-300 group"
            >
              {/* Connector line for desktop */}
              {index !== steps.length - 1 && (
                <div className="hidden md:block absolute top-1/2 -right-4 w-4 h-[1px] bg-line z-0" />
              )}
              
              <div className="relative z-10 flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-white shadow-[0_4px_12px_rgba(15,118,110,0.3)] transition-transform group-hover:scale-110">
                <CheckCircle2 aria-hidden="true" className="h-5 w-5" />
              </div>
              <h3 className="mt-6 text-xl font-bold tracking-tight">{step}</h3>
              <p className="mt-2 text-sm leading-relaxed text-foreground/70">
                {descriptions[index]}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
