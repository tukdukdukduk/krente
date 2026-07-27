import type { AppRoutePath } from "@centralee/config";

export type PageTourStep = {
  target: string;
  title: string;
  message: string;
  placement?: "top" | "bottom" | "left" | "right";
};

export const pageTourRegistry: Partial<Record<AppRoutePath, PageTourStep[]>> = {
  "/dashboard": [
    {
      target: "[data-tour='dashboard-actions']",
      title: "Start from these quick controls",
      message: "Calendar, task, and reminder actions live here. This is the fastest place to add something new without leaving the dashboard.",
      placement: "bottom"
    },
    {
      target: "[data-tour='dashboard-shortcuts']",
      title: "These cards jump into core workflows",
      message: "Use these shortcuts when you want to move from overview into projects, invoices, pipeline, or contracts immediately.",
      placement: "bottom"
    },
    {
      target: "[data-tour='dashboard-metrics']",
      title: "This row is your business snapshot",
      message: "It shows client load, invoice pressure, pipeline value, meetings, and what is due this week.",
      placement: "bottom"
    },
    {
      target: "[data-tour='dashboard-feed']",
      title: "This is where priorities surface",
      message: "Urgent items tell you what needs attention now. The agenda beside it shows what is coming next in chronological order.",
      placement: "top"
    },
    {
      target: "[data-tour='dashboard-workspace']",
      title: "Use this area for day-to-day execution",
      message: "Tasks are for your working checklist. Reminders feed the dashboard timeline and calendar.",
      placement: "top"
    }
  ],
  "/crm": [
    {
      target: "[data-tour='crm-quick-actions']",
      title: "This launcher moves you across the workspace",
      message: "Open this when you want to jump straight into leads, pipeline, clients, projects, contracts, or invoices.",
      placement: "bottom"
    },
    {
      target: "[data-tour='crm-relationships']",
      title: "This is the relationship matrix",
      message: "Every lead, pipeline deal, and client account is searchable here with linked projects and financial health.",
      placement: "right"
    },
    {
      target: "[data-tour='crm-timeline']",
      title: "This feed shows cross-workspace activity",
      message: "Use it to understand what changed recently across deals, billing, projects, and relationship movement.",
      placement: "left"
    }
  ],
  "/pipeline": [
    {
      target: "[data-tour='pipeline-create']",
      title: "Create or edit acquisition channels here",
      message: "Add each lead source you spend on or track organically so the platform can measure CAC, ROAS, and source quality.",
      placement: "bottom"
    },
    {
      target: "[data-tour='pipeline-charts']",
      title: "These charts compare spend to output",
      message: "Use them to see which channels are consuming budget and which ones are actually producing revenue.",
      placement: "bottom"
    },
    {
      target: "[data-tour='pipeline-matrix']",
      title: "This table is the detailed performance view",
      message: "Every row breaks down a channel with spend, revenue, ROAS, and actions to inspect or edit it.",
      placement: "top"
    }
  ],
  "/leads": [
    {
      target: "[data-tour='leads-create']",
      title: "Start new lead capture here",
      message: "Use this to add a lead with contact info, source, value, and status before moving it deeper into the funnel.",
      placement: "bottom"
    },
    {
      target: "[data-tour='leads-metrics']",
      title: "This row tracks acquisition health",
      message: "Watch total lead volume, estimated pipeline value, win rate, and the strongest incoming channel.",
      placement: "bottom"
    },
    {
      target: "[data-tour='leads-directory']",
      title: "All leads are managed in this table",
      message: "Search, filter, edit, delete, or push a lead into pipeline from here.",
      placement: "top"
    }
  ],
  "/proposals": [
    {
      target: "[data-tour='proposals-create']",
      title: "Create a new proposal from here",
      message: "This opens the proposal wizard so you can build a client-ready document with pricing, scope, and terms.",
      placement: "bottom"
    },
    {
      target: "[data-tour='proposals-templates']",
      title: "These templates are the quick-start layer",
      message: "Pick one when you want the proposal form prefilled around a common service package.",
      placement: "bottom"
    },
    {
      target: "[data-tour='proposals-table']",
      title: "All proposal records live here",
      message: "Search by title or contact, filter by status, and take actions like view, duplicate, download, or convert accepted work.",
      placement: "top"
    }
  ],
  "/clients": [
    {
      target: "[data-tour='clients-create']",
      title: "Add or convert a client here",
      message: "Use this when a lead becomes a paying account or when you want to create a client directly.",
      placement: "bottom"
    },
    {
      target: "[data-tour='clients-directory']",
      title: "This is the client directory",
      message: "Every client account is searchable here with linked projects, acquisition source, and payment progress.",
      placement: "right"
    },
    {
      target: "[data-tour='clients-analytics']",
      title: "This card shows revenue mix",
      message: "Use it to understand which client accounts contribute the most expected revenue.",
      placement: "left"
    }
  ],
  "/projects": [
    {
      target: "[data-tour='projects-create']",
      title: "Create a new delivery project here",
      message: "This opens the project composer for scope, worth, deadlines, and task structure.",
      placement: "bottom"
    },
    {
      target: "[data-tour='projects-metrics']",
      title: "These metrics summarize delivery workload",
      message: "Track booked revenue, active deliveries, and how many contracts or invoices are already linked.",
      placement: "bottom"
    },
    {
      target: "[data-tour='projects-list']",
      title: "All project deliveries are managed here",
      message: "Search and filter projects, inspect deadlines, and edit delivery scope from this table.",
      placement: "top"
    }
  ],
  "/invoices": [
    {
      target: "[data-tour='invoices-create']",
      title: "Create new invoice",
      message: "Use this button to issue a standalone invoice or a project- or contract-linked one.",
      placement: "bottom"
    },
    {
      target: "[data-tour='invoices-toolbar']",
      title: "Filter and search invoices here",
      message: "Status pills narrow the list, and search helps you find an invoice by number, client, or email.",
      placement: "bottom"
    },
    {
      target: "[data-tour='invoices-table']",
      title: "All invoices appear in this table",
      message: "This is where you review due dates, statuses, recipients, amounts, and available actions.",
      placement: "top"
    }
  ],
  "/contracts": [
    {
      target: "[data-tour='contracts-create']",
      title: "Create contract from here",
      message: "Create a new agreement from a template, then pull in the client and project context you already have.",
      placement: "bottom"
    },
    {
      target: "[data-tour='contracts-metrics']",
      title: "These cards track contract pipeline",
      message: "They show how many agreements exist, how many are still drafts, how many are out for signature, and how many are executed.",
      placement: "bottom"
    },
    {
      target: "[data-tour='contracts-table']",
      title: "All contracts are managed here",
      message: "Search, filter, send for e-sign, and inspect signing state from this table.",
      placement: "top"
    }
  ],
  "/payments": [
    {
      target: "[data-tour='payments-create']",
      title: "Record money entry here",
      message: "Add income, expense, tax, or other treasury entries from this main action.",
      placement: "bottom"
    },
    {
      target: "[data-tour='payments-radar']",
      title: "This radar combines financial signals",
      message: "It pulls forecasts and commitments from pipeline, projects, and contracts so treasury stays connected to the rest of the app.",
      placement: "bottom"
    },
    {
      target: "[data-tour='payments-ledger']",
      title: "This is your working ledger area",
      message: "Search and review transaction history here while the side panels summarize accounts and statements.",
      placement: "top"
    }
  ],
  "/settings": [
    {
      target: "[data-tour='settings-save']",
      title: "Save workspace changes here",
      message: "Any updates to billing defaults, tax settings, payment methods, or booking configuration are committed with this button.",
      placement: "bottom"
    },
    {
      target: "[data-tour='settings-profile']",
      title: "This section controls your billing identity",
      message: "Business name, contact details, address, and invoice defaults are configured here.",
      placement: "bottom"
    },
    {
      target: "[data-tour='settings-booking']",
      title: "This section powers meeting scheduling",
      message: "Configure availability and meeting behavior here when you want clients to book directly from your workspace flows.",
      placement: "top"
    }
  ]
};
