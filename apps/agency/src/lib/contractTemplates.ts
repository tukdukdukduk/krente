import type { CreateContract } from "@centralee/shared";

export type ContractTemplatePreset = {
  id: string;
  templateId: CreateContract["templateId"];
  name: string;
  category: string;
  description: string;
  recommendedFor: string;
  defaultTitle: string;
  questions: {
    key: string;
    label: string;
    type: "text" | "number" | "select" | "date";
    defaultValue?: string;
    options?: { label: string; value: string }[];
    placeholder?: string;
  }[];
  contentGenerator: (answers: Record<string, string>) => string;
};

export const CONTRACT_TEMPLATE_PRESETS: ContractTemplatePreset[] = [
  {
    id: "msa",
    templateId: "general_service",
    name: "Master Services Agreement (MSA)",
    category: "General Framework",
    description: "Comprehensive overarching legal terms for ongoing client relationships, IP rights, liabilities, and billing.",
    recommendedFor: "Agencies & Freelancers engaging in multi-project ongoing client relationships.",
    defaultTitle: "Master Services Agreement",
    questions: [
      { key: "freelancerName", label: "Service Provider / Business Name", type: "text", defaultValue: "Centralee Studio" },
      { key: "clientName", label: "Client Account / Company Name", type: "text", placeholder: "e.g. Acme Corporation" },
      { key: "effectiveDate", label: "Agreement Effective Date", type: "date" },
      { key: "paymentTerms", label: "Payment Due Period", type: "select", defaultValue: "14_days", options: [
        { label: "Due on Receipt", value: "Due upon receipt of invoice" },
        { label: "Net 14 Days", value: "Within 14 days of invoice date" },
        { label: "Net 30 Days", value: "Within 30 days of invoice date" }
      ]},
      { key: "ipOwnership", label: "Intellectual Property Ownership", type: "select", defaultValue: "upon_full_payment", options: [
        { label: "Transferred upon Full Payment", value: "All Intellectual Property rights transfer to Client upon full payment of all fees." },
        { label: "Retained by Provider (Licensed)", value: "Provider retains core IP ownership and grants Client an exclusive perpetual license." }
      ]},
      { key: "governingLaw", label: "Governing Jurisdiction", type: "text", defaultValue: "New Delhi, India" }
    ],
    contentGenerator: (a) => `MASTER SERVICES AGREEMENT

This Master Services Agreement ("Agreement") is entered into and made effective as of ${a.effectiveDate || "[Effective Date]"}, by and between:

SERVICE PROVIDER: ${a.freelancerName || "[Provider Name]"}
CLIENT: ${a.clientName || "[Client Name]"}

1. SERVICES & STATEMENTS OF WORK
Provider agrees to perform professional services for Client as detailed in one or more Statements of Work ("SOW") executed under this Agreement. Each SOW shall incorporate the terms and conditions of this MSA.

2. COMPENSATION & INVOICING
Client agrees to compensate Provider in accordance with the fees specified in each SOW.
Payment Terms: ${a.paymentTerms || "Net 14 Days"}. Late payments shall accrue interest at 1.5% per month on any outstanding balance.

3. INTELLECTUAL PROPERTY RIGHTS
${a.ipOwnership || "All Intellectual Property rights transfer to Client upon full payment of all fees."} Provider retains ownership of pre-existing materials, tools, and proprietary frameworks.

4. CONFIDENTIALITY
Both parties agree to maintain the strict confidentiality of all proprietary, financial, and technical information disclosed during the performance of services under this Agreement.

5. TERMINATION
Either party may terminate this Agreement or any active SOW upon thirty (30) days written notice. Client shall remain liable for all fees and expenses incurred prior to the termination date.

6. GOVERNING LAW
This Agreement shall be governed by and construed in accordance with the laws of ${a.governingLaw || "New Delhi, India"}.

IN WITNESS WHEREOF, the parties have executed this Master Services Agreement electronically as of the date signed below.`
  },
  {
    id: "sow_fixed",
    templateId: "statement_of_work",
    name: "Statement of Work (Fixed Fee)",
    category: "Project Scope",
    description: "Detailed project scope, milestones, deliverable specifications, and fixed contract value.",
    recommendedFor: "Fixed-fee web design, software development, or custom branding projects.",
    defaultTitle: "Statement of Work - Fixed Project",
    questions: [
      { key: "freelancerName", label: "Service Provider / Business Name", type: "text", defaultValue: "Centralee Studio" },
      { key: "clientName", label: "Client Account Name", type: "text", placeholder: "e.g. Acme Corporation" },
      { key: "projectName", label: "Project Title", type: "text", placeholder: "e.g. E-Commerce Portal Development" },
      { key: "projectWorth", label: "Total Fixed Contract Value (INR)", type: "number", placeholder: "e.g. 150000" },
      { key: "depositPercent", label: "Upfront Deposit Percentage", type: "select", defaultValue: "50%", options: [
        { label: "50% Upfront Deposit", value: "50% upfront deposit prior to commencement, 50% upon final delivery" },
        { label: "33% Milestones (3 Parts)", value: "33% deposit, 33% mid-project milestone, 34% final completion" },
        { label: "100% Full Prepayment", value: "100% full prepayment prior to commencement" }
      ]},
      { key: "deliveryDeadline", label: "Target Completion Date", type: "date" },
      { key: "projectScope", label: "Detailed Deliverable Scope", type: "text", placeholder: "List key deliverables..." }
    ],
    contentGenerator: (a) => `STATEMENT OF WORK (FIXED FEE)

PROJECT TITLE: ${a.projectName || "[Project Name]"}
DATE: ${new Date().toLocaleDateString()}

PARTIES:
- Provider: ${a.freelancerName || "[Provider Name]"}
- Client: ${a.clientName || "[Client Name]"}

1. PROJECT SCOPE & DELIVERABLES
Provider agrees to deliver the following deliverables according to the technical specifications outlined:
${a.projectScope || "Deliverables as specified in the project roadmap."}

2. COMMERCIAL TERMS & CONTRACT VALUE
Total Fixed Contract Worth: ₹${Number(a.projectWorth || 0).toLocaleString("en-IN")} INR.
Payment Structure: ${a.depositPercent || "50% upfront deposit, 50% upon delivery"}.

3. TIMELINE & TARGET COMPLETION
Target Completion Date: ${a.deliveryDeadline || "[Target Date]"}.
Timelines are contingent upon prompt client feedback and asset provision within 48 hours of request.

4. REVISIONS & OUT OF SCOPE
Includes up to two (2) rounds of client revisions per deliverable milestone. Additional requests or major scope shifts will be billed at an hourly rate of ₹2,500/hr under a separate Change Request.

5. ACCEPTANCE & SIGN-OFF
Final project sign-off and delivery of production credentials will occur upon receipt of final remaining invoice payment.

IN WITNESS WHEREOF, the parties hereto execute this Statement of Work electronically.`
  },
  {
    id: "nda_mutual",
    templateId: "nda",
    name: "Mutual Non-Disclosure Agreement (NDA)",
    category: "Legal Protection",
    description: "Binds both parties to secrecy regarding business plans, source code, financial data, and trade secrets.",
    recommendedFor: "Pre-sale discussions, client onboarding, or sensitive product development.",
    defaultTitle: "Mutual Non-Disclosure Agreement",
    questions: [
      { key: "freelancerName", label: "Disclosing Party 1 / Business", type: "text", defaultValue: "Centralee Studio" },
      { key: "clientName", label: "Disclosing Party 2 / Client", type: "text", placeholder: "e.g. Acme Corporation" },
      { key: "effectiveDate", label: "Effective Date", type: "date" },
      { key: "termYears", label: "Confidentiality Term", type: "select", defaultValue: "2 years", options: [
        { label: "2 Years from Disclosure", value: "two (2) years" },
        { label: "3 Years from Disclosure", value: "three (3) years" },
        { label: "5 Years from Disclosure", value: "five (5) years" }
      ]}
    ],
    contentGenerator: (a) => `MUTUAL NON-DISCLOSURE AGREEMENT

This Mutual Non-Disclosure Agreement ("NDA") is entered into as of ${a.effectiveDate || "[Effective Date]"}, by and between:

PARTY 1: ${a.freelancerName || "[Provider Name]"}
PARTY 2: ${a.clientName || "[Client Name]"}

1. PURPOSE
The parties wish to explore a potential business relationship or perform services under which each party may disclose proprietary or confidential information to the other.

2. CONFIDENTIAL INFORMATION
"Confidential Information" shall include all non-public technical, financial, operational, source code, strategy, and business information disclosed directly or indirectly by either party.

3. OBLIGATIONS OF CONFIDENTIALITY
Each party agrees to hold all Confidential Information in strict confidence and to take all reasonable precautions to protect such information from unauthorized disclosure.

4. EXCLUSIONS
Confidential Information does not include information that is: (a) publicly known, (b) already known to the receiving party, or (c) independently developed without access to Confidential Information.

5. TERM & SURVIVAL
The obligations under this NDA shall survive for a period of ${a.termYears || "two (2) years"} from the effective date of disclosure.

IN WITNESS WHEREOF, the parties execute this NDA electronically.`
  },
  {
    id: "retainer_monthly",
    templateId: "retainer",
    name: "Monthly Retainer Agreement",
    category: "Ongoing Recurring",
    description: "Locks in monthly recurring revenue (MRR) for ongoing maintenance, support, or design allocation.",
    recommendedFor: "Monthly support retainers, ongoing SEO/marketing, or dedicated developer hours.",
    defaultTitle: "Monthly Retainer Services Agreement",
    questions: [
      { key: "freelancerName", label: "Service Provider Name", type: "text", defaultValue: "Centralee Studio" },
      { key: "clientName", label: "Client Account Name", type: "text", placeholder: "e.g. Acme Corporation" },
      { key: "monthlyAmount", label: "Monthly Retainer Fee (INR)", type: "number", placeholder: "e.g. 40000" },
      { key: "allocatedHours", label: "Allocated Monthly Hours", type: "number", placeholder: "e.g. 25" },
      { key: "billingCycle", label: "Billing Schedule", type: "select", defaultValue: "1st_of_month", options: [
        { label: "1st of Every Month (Prepaid)", value: "Invoiced on the 1st of each month in advance" },
        { label: "15th of Every Month", value: "Invoiced on the 15th of each month" }
      ]}
    ],
    contentGenerator: (a) => `MONTHLY RETAINER SERVICES AGREEMENT

PROVIDER: ${a.freelancerName || "[Provider Name]"}
CLIENT: ${a.clientName || "[Client Name]"}
EFFECTIVE DATE: ${new Date().toLocaleDateString()}

1. RETAINER SERVICES & ALLOCATION
Provider agrees to allocate up to ${a.allocatedHours || "20"} hours per calendar month for ongoing design, engineering, and maintenance services requested by Client.

2. RETAINER COMPENSATION
Monthly Fee: ₹${Number(a.monthlyAmount || 0).toLocaleString("en-IN")} INR per month.
Billing Schedule: ${a.billingCycle || "Invoiced on the 1st of each month in advance"}. Unused monthly hours do not roll over to subsequent months.

3. OVERAGE HOURS
Any additional hours requested beyond the monthly allocation shall be billed at an overage rate of ₹2,000/hour with prior written client confirmation.

4. CANCELLATION NOTICE
Either party may cancel this monthly retainer agreement upon thirty (30) days written notice prior to the start of the next billing cycle.

IN WITNESS WHEREOF, the parties execute this Retainer Agreement electronically.`
  }
];

export function generateContractContent(
  templatePresetId: string,
  answers: Record<string, string>
): string {
  const preset = CONTRACT_TEMPLATE_PRESETS.find((p) => p.id === templatePresetId);
  if (!preset) {
    return `GENERAL SERVICE CONTRACT\n\nClient: ${answers.clientName || "[Client]"}\nProject: ${answers.projectName || "[Project]"}\nValue: ₹${answers.projectWorth || 0}\n\nTerms and conditions as agreed between parties.`;
  }
  return preset.contentGenerator(answers);
}
