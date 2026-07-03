import { motion } from "framer-motion";

const problems = [
  "Leads hiding in chat threads",
  "Pipeline notes split across sheets",
  "Projects disconnected from invoices",
  "Contracts and payments tracked manually",
  "Clients asking for the same links again",
  "Meetings approved outside the project context"
];

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, x: -20 },
  show: { opacity: 1, x: 0, transition: { duration: 0.5 } }
};

export function Problem() {
  return (
    <section className="px-4 py-32 sm:px-6 lg:px-8 bg-background relative border-b border-border/50">
      <div className="absolute top-1/2 left-0 w-[500px] h-[500px] bg-accent/5 blur-[100px] rounded-full pointer-events-none -translate-y-1/2" />
      
      <div className="mx-auto grid max-w-7xl gap-16 lg:grid-cols-[1.1fr_0.9fr] items-center relative z-10">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
        >
          <h2 className="text-4xl font-bold tracking-tight md:text-5xl leading-[1.15]">
            Most freelancer admin is not hard.
            <br />
            <span className="font-normal text-foreground/40">It is just fragmented.</span>
          </h2>
          <p className="mt-8 max-w-xl text-lg leading-relaxed text-foreground/60">
            Most solo professionals still run their business from inbox threads, scattered notes, loose documents, and spreadsheet tabs. That breaks once you are handling multiple clients, retainers, deadlines, and overdue revenue at the same time.
          </p>
        </motion.div>
        
        <motion.div 
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-100px" }}
          className="flex flex-col gap-6 pl-0 lg:pl-12 border-l-0 lg:border-l border-border/50"
        >
          {problems.map((item, index) => (
            <motion.div 
              key={item}
              variants={itemVariants}
              className="flex items-center gap-4 text-base font-medium text-foreground/80 group"
            >
              <div className="w-1.5 h-1.5 rounded-full bg-accent/50 group-hover:bg-accent group-hover:scale-150 transition-all duration-300 shrink-0" />
              <span className="group-hover:text-foreground transition-colors duration-300">{item}</span>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
