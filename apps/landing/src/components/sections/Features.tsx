import { motion } from "framer-motion";
import {
  CircleDollarSign,
  FileSignature,
  FolderKanban,
  LayoutDashboard,
  Settings as SettingsIcon,
  Users,
  Workflow,
} from "lucide-react";
import { SectionIntro } from "../ui/SectionIntro";

const suites = [
  {
    title: "Command center",
    description: "Urgent items, calendar pressure, reminders, and the numbers that tell you which commercial tasks need attention next.",
    modules: ["Dashboard", "Calendar", "Reminders"],
    icon: LayoutDashboard,
  },
  {
    title: "Growth",
    description: "Lead capture, source quality, and pipeline movement without losing what brought the work in.",
    modules: ["Leads", "Pipeline", "Acquisition"],
    icon: Workflow,
  },
  {
    title: "Client operations",
    description: "Relationship history, balances, and active account context for people paying you to deliver.",
    modules: ["CRM", "Clients", "Balances"],
    icon: Users,
  },
  {
    title: "Delivery",
    description: "Project records, tasks, subtasks, and portals tied back to the client and agreement record.",
    modules: ["Projects", "Tasks", "Portals"],
    icon: FolderKanban,
  },
  {
    title: "Money",
    description: "Invoices, payment methods, due dates, overdue follow-through, and visibility into incoming cash.",
    modules: ["Invoices", "Payments", "Targets"],
    icon: CircleDollarSign,
  },
  {
    title: "Agreements",
    description: "Proposals, contracts, and meetings kept inside the operating chain instead of stored as isolated documents.",
    modules: ["Proposals", "Contracts", "Meetings"],
    icon: FileSignature,
  },
  {
    title: "Workspace",
    description: "Identity, billing defaults, tax settings, and the background rules that make client operations consistent.",
    modules: ["Settings", "Defaults", "Taxes"],
    icon: SettingsIcon,
  },
];

export function Features() {
  return (
    <section id="features" className="border-b border-border/80 bg-card px-4 py-24 sm:px-6 lg:px-8 lg:py-28">
      <div className="mx-auto max-w-7xl">
        <SectionIntro
          alignment="left"
          title="Every suite maps to a real operational responsibility."
          body="Centralee is structured around what freelance businesses actually have to run: demand, delivery, agreements, money, and the settings that hold the system together."
        />

        <div className="mt-14 grid gap-px overflow-hidden rounded-[18px] border border-border/80 bg-border/80 lg:grid-cols-[1.2fr_0.8fr_0.8fr]">
          {suites.map((suite, index) => {
            const Icon = suite.icon;
            const featured = index === 0;

            return (
              <motion.article
                key={suite.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.55, delay: index * 0.05 }}
                className={`flex h-full flex-col bg-background px-5 py-6 sm:px-6 ${
                  featured ? "lg:row-span-2 lg:min-h-[340px]" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-[12px] border border-border/80 bg-card">
                    <Icon aria-hidden="true" className="h-[18px] w-[18px] text-primary" />
                  </div>
                  <span className="rule-label">{String(index + 1).padStart(2, "0")}</span>
                </div>
                <h3 className="mt-7 text-2xl leading-tight tracking-[-0.03em] text-foreground">
                  {suite.title}
                </h3>
                <p className="mt-3 max-w-[32ch] text-[0.98rem] leading-7 text-foreground/64">
                  {suite.description}
                </p>
                <div className="mt-auto pt-6">
                  <div className="editorial-rule mb-5" />
                  <div className="flex flex-wrap gap-2">
                    {suite.modules.map((module) => (
                      <span
                        key={module}
                        className="rounded-[10px] border border-border/80 bg-card px-3 py-1.5 text-xs font-medium uppercase tracking-[0.12em] text-foreground/56"
                      >
                        {module}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
