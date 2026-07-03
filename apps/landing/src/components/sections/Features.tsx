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
    description: "Open one dashboard for urgent items, deadlines, reminders, meetings, and business metrics.",
    modules: ["Dashboard", "Calendar", "Reminders"],
    icon: LayoutDashboard
  },
  {
    title: "Growth",
    description: "Capture raw leads, track source quality, plan acquisition spend, and move qualified work through the pipeline.",
    modules: ["Leads", "Pipeline", "Source spend"],
    icon: Workflow
  },
  {
    title: "Client operations",
    description: "See converted clients, revenue, outstanding balances, project links, source costs, and client quality.",
    modules: ["CRM", "Clients", "Revenue mix", "Balances"],
    icon: Users
  },
  {
    title: "Delivery",
    description: "Create client-linked or standalone projects with value, due dates, estimated hours, tasks, and subtasks.",
    modules: ["Projects", "Tasks", "Project portal"],
    icon: FolderKanban
  },
  {
    title: "Money",
    description: "Draft linked invoices, choose saved payment methods, track overdue money, and keep monthly targets visible.",
    modules: ["Invoices", "Payments", "Payment methods"],
    icon: CircleDollarSign
  },
  {
    title: "Agreements and scheduling",
    description: "Prepare proposals and contracts, set meeting availability, review requests, and confirm Google Meet calls.",
    modules: ["Proposals", "Contracts", "Meeting booking", "Google Meet"],
    icon: FileSignature
  },
  {
    title: "Workspace setup",
    description: "Set up freelancer identity, profile, billing details, invoice defaults, tax labels, and account basics.",
    modules: ["Settings", "Onboarding", "Invoice defaults"],
    icon: SettingsIcon
  }
];

export function Features() {
  return (
    <section id="features" className="px-4 py-24 sm:px-6 lg:px-8 bg-background">
      <div className="mx-auto max-w-7xl">
        <SectionIntro
          title="Everything covered, not everything complicated."
          body="Centralee groups the freelancer business into practical suites that match how work actually moves."
        />
        <div className="mt-16 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {suites.map((suite, index) => {
            const Icon = suite.icon;

            return (
              <motion.article
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5, delay: index * 0.05 }}
                className={`group relative overflow-hidden rounded-2xl border border-line bg-card p-8 shadow-sm transition-all hover:shadow-xl hover:-translate-y-1 ${
                  index === 0 ? "md:col-span-2 xl:col-span-1 xl:row-span-2" : ""
                } ${index === 3 ? "bg-accent/10 border-accent/20" : ""}`}
                key={suite.title}
              >
                <div className="absolute top-0 right-0 p-8 opacity-5 transition-transform group-hover:scale-150 group-hover:opacity-10 pointer-events-none">
                  <Icon className="w-32 h-32 text-accent" />
                </div>
                
                <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-xl bg-accent text-white shadow-md">
                  <Icon aria-hidden="true" className="h-6 w-6" />
                </div>
                <h3 className="mt-6 text-2xl font-bold tracking-tight text-foreground">{suite.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-foreground/70">{suite.description}</p>
                <div className="mt-8 flex flex-wrap gap-2 relative z-10">
                  {suite.modules.map((module) => (
                    <span 
                      className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-foreground/90 transition-colors group-hover:border-accent/30" 
                      key={module}
                    >
                      {module}
                    </span>
                  ))}
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
