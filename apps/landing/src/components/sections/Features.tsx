import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Workflow,
  Users,
  FolderKanban,
  CircleDollarSign,
  FileSignature,
  Settings as SettingsIcon,
} from "lucide-react";
import { SectionIntro } from "../ui/SectionIntro";

const suites = [
  {
    title: "Command center",
    description: "Your operational hub for urgent items, deadlines, and core business metrics.",
    modules: ["Dashboard", "Calendar", "Reminders"],
    icon: LayoutDashboard
  },
  {
    title: "Growth",
    description: "Capture leads, track source quality, and move work through the pipeline.",
    modules: ["Leads", "Pipeline", "Acquisition"],
    icon: Workflow
  },
  {
    title: "Client operations",
    description: "Manage relationships, track outstanding balances, and monitor client quality.",
    modules: ["CRM", "Clients", "Balances"],
    icon: Users
  },
  {
    title: "Delivery",
    description: "Structure client-linked projects with tracked hours, tasks, and subtasks.",
    modules: ["Projects", "Tasks", "Portals"],
    icon: FolderKanban
  },
  {
    title: "Money",
    description: "Draft invoices, handle payment methods, and monitor overdue targets.",
    modules: ["Invoices", "Payments", "Targets"],
    icon: CircleDollarSign
  },
  {
    title: "Agreements",
    description: "Prepare professional proposals, contracts, and schedule client meetings.",
    modules: ["Proposals", "Contracts", "Meetings"],
    icon: FileSignature
  },
  {
    title: "Workspace",
    description: "Configure identity, billing details, invoice defaults, and taxes.",
    modules: ["Settings", "Defaults", "Taxes"],
    icon: SettingsIcon
  }
];

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

export function Features() {
  return (
    <section id="features" className="px-4 py-32 sm:px-6 lg:px-8 bg-background relative overflow-hidden">
      {/* Background glow for Midnight Galaxy theme */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/5 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="mx-auto max-w-7xl relative z-10">
        <SectionIntro
          title="Built around the full freelancer operating chain."
          body="Each suite maps to a real commercial workflow: acquisition, client management, delivery, agreements, and money."
        />
        
        <motion.div 
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-100px" }}
          className="mt-24 grid gap-x-8 gap-y-16 md:grid-cols-2 xl:grid-cols-3"
        >
          {suites.map((suite, index) => {
            const Icon = suite.icon;

            return (
              <motion.article
                variants={itemVariants}
                className={`group flex flex-col ${index === 0 ? "md:col-span-2 xl:col-span-1 xl:row-span-2" : ""}`}
                key={suite.title}
              >
                <div className="flex items-center gap-4 mb-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-card group-hover:bg-primary transition-colors duration-300">
                    <Icon aria-hidden="true" className="h-5 w-5 text-primary group-hover:text-primary-foreground transition-colors duration-300" />
                  </div>
                  <h3 className="text-2xl font-bold tracking-tight text-foreground">{suite.title}</h3>
                </div>
                
                <p className="text-base leading-relaxed text-foreground/60 mb-6">{suite.description}</p>
                
                <div className="mt-auto flex flex-wrap gap-2">
                  {suite.modules.map((module) => (
                    <span 
                      className="px-3 py-1 text-xs font-medium tracking-wide uppercase text-accent bg-accent/10 rounded-full" 
                      key={module}
                    >
                      {module}
                    </span>
                  ))}
                </div>
              </motion.article>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
