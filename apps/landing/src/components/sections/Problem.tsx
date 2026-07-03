import { motion } from "framer-motion";

const problems = [
  "Leads hiding in chat threads",
  "Pipeline notes split across sheets",
  "Projects disconnected from invoices",
  "Contracts and payments tracked manually",
  "Clients asking for the same links again",
  "Meetings approved outside the project context"
];

export function Problem() {
  return (
    <section className="px-4 py-24 sm:px-6 lg:px-8 bg-background">
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1fr_1fr] items-center">
        <motion.div 
          initial={{ opacity: 0, x: -30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-4xl font-bold tracking-tight md:text-5xl leading-tight">
            Your work is good. <br/>
            <span className="text-foreground/50">Your system should match.</span>
          </h2>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-foreground/70">
            Most freelancers run their business from direct messages, messy spreadsheets, scattered notes, calendar reminders, and loose invoice files. That works perfectly—until a lead, deadline, or payment slips through the cracks.
          </p>
        </motion.div>
        
        <div className="grid gap-4 sm:grid-cols-2 relative">
          {/* Decorative blur */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-accent/10 blur-[80px] rounded-full pointer-events-none" />
          
          {problems.map((item, index) => (
            <motion.div 
              key={item}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="relative z-10 rounded-xl border border-line bg-card/60 p-5 backdrop-blur-sm shadow-sm transition-all hover:shadow-md hover:-translate-y-1 hover:border-accent/30"
            >
              <div className="flex items-center gap-3 text-sm font-medium text-foreground">
                <div className="w-1.5 h-1.5 rounded-full bg-red-400 shrink-0" />
                {item}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
