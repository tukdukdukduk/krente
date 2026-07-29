import { FormEvent, ReactNode, useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDownRight, ArrowUpRight, BadgeDollarSign, BarChart3, CheckCircle2,
  ChevronRight, CircleDollarSign, ClipboardList, FileSignature, FileText, LayoutDashboard,
  LogOut, Mail, Menu, ReceiptText, RefreshCw, Search, Settings2, ShieldCheck, Users, X, MessageSquare, Briefcase
} from "lucide-react";
import {
  GoogleAuthProvider, User, onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, signOut
} from "firebase/auth";
import { firebaseAuth } from "./lib/firebase";
import { adminApi, Agency, AgencyDetail, listAgencies, createAgency, getAgency, updateAgency } from "./lib/api";

const ADMIN_UID = "BqNpD84mRTZCdo1gpvTmlfBDlHq2";

type View = "overview" | "audience" | "users" | "emails" | "documents" | "billing" | "community" | "settings" | "audit" | "agencies";
type Row = Record<string, unknown>;
type AdminUser = {
  uid: string; email?: string; displayName?: string; workspaceId?: string; plan: string;
  subscriptionStatus: string; disabled: boolean; createdAt?: string; lastLoginAt?: string;
  onboardingStatus?: string; freelancerType?: string;
};
type Overview = {
  metrics: { users: number; workspaces: number; activeSubscriptions: number; emailsSent: number; invoices: number; contracts: number; proposals: number; transactions: number; grossRevenue: number };
  plans: Array<{ plan: string; count: number }>;
  recentUsers: AdminUser[];
  recentEmails: Row[];
  recentTransactions: Row[];
};
type AudienceRow = {
  id: string; name?: string; email?: string; phoneNumber?: string; workspaceId?: string; createdAt?: string; lastLoginAt?: string;
  paymentMethod: string; subscriptionStatus: string; plan: string; currentPaid: boolean; lifetimePaid: boolean; inTrial: boolean; suspended?: boolean;
};
type AudienceMetrics = {
  registered: number; activeRegistered: number; lifetimePaid: number; currentPaid: number; activePaid: number;
  lifetimeUnpaid: number; currentUnpaid: number; activeUnpaid: number; lifetimeTrial: number; currentTrial: number; activeTrial: number; suspended?: number;
};
type AudienceReport = {
  dateRange: { from: string | null; to: string | null };
  freelancers: { metrics: AudienceMetrics; rows: AudienceRow[] };
  agencies: { metrics: AudienceMetrics; rows: AudienceRow[] };
};
type CommercialSettings = {
  founderDisplayPriceInr: number; founderDisplayPriceUsd: number;
  founderOriginalPriceUsd: number; annualDiscountPercent: number;
  indiaBasicMonthly: number; indiaOperationalMonthly: number; indiaProMonthly: number; indiaAgencyMonthly: number;
  internationalBasicMonthly: number; internationalOperationalMonthly: number; internationalProMonthly: number; internationalAgencyMonthly: number;
  supportEmail: string; maintenanceMode: boolean; announcement: string;
};

const nav: Array<{ id: View; label: string; icon: typeof LayoutDashboard }> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "audience", label: "User analytics", icon: BarChart3 },
  { id: "users", label: "Users", icon: Users },
  { id: "emails", label: "Email delivery", icon: Mail },
  { id: "documents", label: "Documents", icon: FileText },
  { id: "billing", label: "Billing", icon: BadgeDollarSign },
  { id: "community", label: "Community", icon: MessageSquare },
  { id: "agencies", label: "Agencies", icon: Briefcase },
  { id: "settings", label: "Commercial settings", icon: Settings2 },
  { id: "audit", label: "Audit trail", icon: ClipboardList }
];

function titleCase(value: unknown) {
  return String(value ?? "—").replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function date(value: unknown, includeTime = true) {
  if (!value) return "—";
  const parsed = new Date(typeof value === "number" ? value : String(value));
  if (Number.isNaN(parsed.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-IN", includeTime
    ? { dateStyle: "medium", timeStyle: "short" }
    : { dateStyle: "medium" }).format(parsed);
}

function money(value: unknown, currency = "INR") {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(value ?? 0));
}

function Status({ value }: { value: unknown }) {
  const label = String(value ?? "unknown");
  const good = ["active", "sent", "paid", "completed", "succeeded", "verified"].includes(label.toLowerCase());
  const bad = ["failed", "cancelled", "expired", "past_due", "disabled", "suspended"].includes(label.toLowerCase());
  return <span className={`status ${good ? "good" : bad ? "bad" : "neutral"}`}><span />{titleCase(label)}</span>;
}

function PageHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <header className="page-header">
    <div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{description}</p></div>{action}
  </header>;
}

function Empty({ children }: { children: ReactNode }) {
  return <div className="empty"><Activity size={24} /><p>{children}</p></div>;
}

function Login() {
  const [email, setEmail] = useState("admin@centralee.com");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try { await signInWithEmailAndPassword(firebaseAuth, email, password); }
    catch { setError("Sign-in failed. Check the administrator credentials and try again."); setBusy(false); }
  }
  async function google() {
    setBusy(true); setError("");
    try { await signInWithPopup(firebaseAuth, new GoogleAuthProvider()); }
    catch { setError("Google sign-in was not completed."); setBusy(false); }
  }
  return <main className="login-shell">
    <section className="login-story">
      <div className="brand-mark"><ShieldCheck size={22} /> Centralee Control</div>
      <div><p className="eyebrow light">Private operations layer</p><h1>Every signal.<br />One command centre.</h1><p>Monitor revenue, customers, delivery, and commercial configuration without touching production data by hand.</p></div>
      <div className="login-proof"><span><CheckCircle2 size={16} /> Exact UID authorization</span><span><CheckCircle2 size={16} /> Every change audited</span></div>
    </section>
    <section className="login-panel">
      <form onSubmit={submit}>
        <div className="seal"><ShieldCheck size={24} /></div>
        <p className="eyebrow">Restricted access</p><h2>Administrator sign in</h2>
        <p className="muted">Only the designated Firebase identity can enter this control plane.</p>
        <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required /></label>
        <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></label>
        {error && <p className="form-error">{error}</p>}
        <button className="primary wide" disabled={busy}>{busy ? "Authenticating…" : "Enter control plane"}<ChevronRight size={17} /></button>
        <div className="or"><span />or<span /></div>
        <button type="button" className="secondary wide" onClick={google} disabled={busy}>Continue with Google</button>
      </form>
    </section>
  </main>;
}

function Metric({ label, value, note, icon: Icon, trend }: { label: string; value: string; note: string; icon: typeof Users; trend?: "up" | "down" }) {
  return <article className="metric-card">
    <div className="metric-top"><span>{label}</span><span className="metric-icon"><Icon size={18} /></span></div>
    <strong>{value}</strong><p>{trend === "up" ? <ArrowUpRight size={14} /> : trend === "down" ? <ArrowDownRight size={14} /> : null}{note}</p>
  </article>;
}

function OverviewView({ data }: { data: Overview }) {
  const maxPlan = Math.max(...data.plans.map((item) => item.count), 1);
  return <>
    <PageHeader eyebrow="Command centre" title="The business, at a glance." description="A live operating view across accounts, paid access, documents, and delivery." />
    <section className="metrics-grid">
      <Metric label="Total users" value={data.metrics.users.toLocaleString()} note={`${data.metrics.workspaces} completed workspaces`} icon={Users} trend="up" />
      <Metric label="Active subscriptions" value={data.metrics.activeSubscriptions.toLocaleString()} note="Paid workspaces in good standing" icon={CircleDollarSign} trend="up" />
      <Metric label="Emails delivered" value={data.metrics.emailsSent.toLocaleString()} note="Recorded since delivery logging began" icon={Mail} />
      <Metric label="Client documents" value={(data.metrics.invoices + data.metrics.contracts + data.metrics.proposals).toLocaleString()} note={`${data.metrics.invoices} invoices · ${data.metrics.contracts} contracts`} icon={FileSignature} />
    </section>
    <section className="overview-grid">
      <article className="panel plan-mix"><div className="panel-head"><div><p className="eyebrow">Distribution</p><h2>Plan mix</h2></div><BarChart3 size={20} /></div>
        <div className="bars">{data.plans.map((item) => <div className="bar-row" key={item.plan}><div><span>{titleCase(item.plan)}</span><strong>{item.count}</strong></div><div className="bar-track"><span style={{ width: `${Math.max(6, item.count / maxPlan * 100)}%` }} /></div></div>)}</div>
      </article>
      <article className="panel"><div className="panel-head"><div><p className="eyebrow">Acquisition</p><h2>Newest accounts</h2></div></div>
        <div className="compact-list">{data.recentUsers.map((user) => <div key={user.uid}><span className="avatar">{(user.displayName || user.email || "U").slice(0, 1).toUpperCase()}</span><span><strong>{user.displayName || user.email}</strong><small>{user.workspaceId || "Onboarding"}</small></span><Status value={user.plan} /></div>)}</div>
      </article>
    </section>
    <section className="panel table-panel"><div className="panel-head"><div><p className="eyebrow">Delivery</p><h2>Recent email activity</h2></div></div>
      <table><thead><tr><th>Recipient</th><th>Subject</th><th>Workspace</th><th>Status</th><th>Sent</th></tr></thead><tbody>{data.recentEmails.map((row) => <tr key={String(row.id)}><td>{String(row.to ?? "—")}</td><td className="strong-cell">{String(row.subject ?? "—")}</td><td>{String(row.workspaceId ?? "System")}</td><td><Status value={row.status} /></td><td>{date(row.createdAt)}</td></tr>)}</tbody></table>
      {!data.recentEmails.length && <Empty>Email events will appear after the next delivery.</Empty>}
    </section>
  </>;
}

function AudienceTable({ rows, agency }: { rows: AudienceRow[]; agency?: boolean }) {
  const [segment, setSegment] = useState("all");
  const filtered = rows.filter((row) => segment === "all" || (segment === "paid" && row.currentPaid) || (segment === "unpaid" && !row.currentPaid && !row.inTrial) || (segment === "trial" && row.inTrial) || (segment === "suspended" && row.suspended));
  return <section className="panel table-panel audience-table">
    <div className="panel-head"><div><p className="eyebrow">{agency ? "Agency directory" : "Freelancer directory"}</p><h2>{agency ? "Agency accounts" : "Registered users"}</h2></div>
      <div className="segmented"><button className={segment === "all" ? "active" : ""} onClick={() => setSegment("all")}>All</button><button className={segment === "paid" ? "active" : ""} onClick={() => setSegment("paid")}>Paid</button><button className={segment === "unpaid" ? "active" : ""} onClick={() => setSegment("unpaid")}>Unpaid</button><button className={segment === "trial" ? "active" : ""} onClick={() => setSegment("trial")}>In trial</button>{agency && <button className={segment === "suspended" ? "active" : ""} onClick={() => setSegment("suspended")}>Suspended</button>}</div>
    </div>
    <table><thead><tr><th>{agency ? "Agency" : "User"}</th><th>Email</th><th>Phone</th><th>Payment method</th><th>Access</th><th>Registered</th><th>Last active</th></tr></thead><tbody>{filtered.map((row) => <tr key={row.id}><td className="strong-cell">{row.name || "—"}<small className="table-subtitle">{row.workspaceId || row.id}</small></td><td>{row.email || "—"}</td><td>{row.phoneNumber || "—"}</td><td>{row.paymentMethod}</td><td><Status value={row.suspended ? "suspended" : row.inTrial ? "trialing" : row.currentPaid ? "paid" : "unpaid"} /></td><td>{date(row.createdAt, false)}</td><td>{date(row.lastLoginAt, false)}</td></tr>)}</tbody></table>
    {!filtered.length && <Empty>No accounts match this segment.</Empty>}
  </section>;
}

function AudienceMetrics({ title, metrics, agency }: { title: string; metrics: AudienceMetrics; agency?: boolean }) {
  const cards: Array<[string, number]> = agency ? [
    ["Total registered agencies", metrics.registered], ["Total paid agencies", metrics.lifetimePaid], ["Total active paid agencies", metrics.activePaid],
    ["Total suspended agencies", metrics.suspended ?? 0], ["Total unpaid agencies", metrics.lifetimeUnpaid], ["Total in-trial agencies", metrics.currentTrial]
  ] : [
    ["Lifetime registered users", metrics.registered], ["Active registered users", metrics.activeRegistered],
    ["Lifetime paid users", metrics.lifetimePaid], ["Current paid users", metrics.currentPaid], ["Active paid users", metrics.activePaid],
    ["Lifetime unpaid users", metrics.lifetimeUnpaid], ["Current unpaid users", metrics.currentUnpaid], ["Active unpaid users", metrics.activeUnpaid],
    ["Lifetime in-trial users", metrics.lifetimeTrial], ["Current in-trial users", metrics.currentTrial], ["Active in-trial users", metrics.activeTrial]
  ];
  return <section className="audience-section"><div className="audience-section-title"><h2>{title}</h2><span>{agency ? "Agency workspaces" : "Individual accounts"}</span></div><div className="audience-grid">{cards.map(([label, value]) => <Metric key={label} label={label} value={value.toLocaleString()} note="Within selected period" icon={Users} />)}</div></section>;
}

function AudienceView({ data, apply }: { data: AudienceReport; apply: (from: string, to: string) => void }) {
  const [from, setFrom] = useState(data.dateRange.from ?? "");
  const [to, setTo] = useState(data.dateRange.to ?? "");
  useEffect(() => { setFrom(data.dateRange.from ?? ""); setTo(data.dateRange.to ?? ""); }, [data.dateRange.from, data.dateRange.to]);
  return <>
    <PageHeader eyebrow="Customer intelligence" title="Users, payments, and access." description="Registration totals use account creation dates; active totals use last sign-in dates. Paid, trial, and unpaid are separate current states." action={<div className="date-filter"><label>From<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label><label>To<input type="date" value={to} onChange={(event) => setTo(event.target.value)} /></label><button className="primary" onClick={() => apply(from, to)}>Apply</button><button className="secondary" onClick={() => { setFrom(""); setTo(""); apply("", ""); }}>All time</button></div>} />
    <AudienceMetrics title="Freelancers" metrics={data.freelancers.metrics} />
    <AudienceTable rows={data.freelancers.rows} />
    <AudienceMetrics title="Agencies" metrics={data.agencies.metrics} agency />
    <AudienceTable rows={data.agencies.rows} agency />
  </>;
}

function UsersView({ users, refresh }: { users: AdminUser[]; refresh: () => Promise<void> }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const filtered = useMemo(() => users.filter((user) => [user.email, user.displayName, user.workspaceId, user.uid].some((item) => String(item ?? "").toLowerCase().includes(query.toLowerCase()))), [users, query]);
  return <>
    <PageHeader eyebrow="Customer operations" title="Users and access." description="Inspect every Firebase account and adjust its workspace subscription with a complete audit trail." action={<div className="search"><Search size={17} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search users" /></div>} />
    <section className="panel table-panel">
      <table><thead><tr><th>User</th><th>Workspace</th><th>Plan</th><th>Account</th><th>Last login</th><th /></tr></thead><tbody>{filtered.map((user) => <tr key={user.uid}><td><div className="user-cell"><span className="avatar">{(user.displayName || user.email || "U")[0].toUpperCase()}</span><span><strong>{user.displayName || "Unnamed user"}</strong><small>{user.email || user.uid}</small></span></div></td><td>{user.workspaceId || <span className="muted">Not created</span>}</td><td><Status value={user.plan} /></td><td><Status value={user.disabled ? "disabled" : user.onboardingStatus || "active"} /></td><td>{date(user.lastLoginAt)}</td><td><button className="row-action" onClick={() => setSelected(user)}>Manage<ChevronRight size={15} /></button></td></tr>)}</tbody></table>
      {!filtered.length && <Empty>No accounts match this search.</Empty>}
    </section>
    {selected && <SubscriptionDrawer user={selected} close={() => setSelected(null)} saved={async () => { await refresh(); setSelected(null); }} />}
  </>;
}

function ConvertToAgencyDrawer({ user, close, saved }: { user: AdminUser; close: () => void; saved: () => Promise<void> }) {
  const [brandName, setBrandName] = useState(user.displayName || "");
  const [maxSeats, setMaxSeats] = useState(3);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const cost = 2500 + Math.max(0, maxSeats - 3) * 150;
  async function convert() {
    setBusy(true); setError("");
    try {
      await adminApi(`/v1/admin/users/${user.uid}/convert-to-agency`, {
        method: "POST",
        body: JSON.stringify({ brandName, maxSeats, ownerEmail: user.email })
      });
      await saved();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Conversion failed."); setBusy(false); }
  }
  return <div className="drawer-backdrop" onMouseDown={(e) => e.target === e.currentTarget && close()}><aside className="drawer">
    <button className="icon-button drawer-close" onClick={close} aria-label="Close"><X size={19} /></button>
    <p className="eyebrow">Agency conversion</p><h2>Convert to Agency</h2>
    <p className="muted">This promotes <strong>{user.displayName || user.email}</strong>'s workspace ({user.workspaceId}) to full agency mode and sets their billing plan to agency/active.</p>
    <label>Agency Brand Name<input value={brandName} onChange={(e) => setBrandName(e.target.value)} placeholder="Acme Digital" required /></label>
    <label>Max Seats<input type="number" min="1" value={maxSeats} onChange={(e) => setMaxSeats(Number(e.target.value))} /></label>
    <div className="notice"><strong>Cost</strong><p>₹2,500 base + {Math.max(0, maxSeats - 3)} extra × ₹150 = <strong>{money(cost)}/mo</strong></p></div>
    {error && <p className="form-error">{error}</p>}
    <div className="drawer-actions"><button className="secondary" onClick={close}>Cancel</button><button className="primary" onClick={convert} disabled={busy || !brandName || !user.workspaceId}>{busy ? "Converting…" : "Convert to Agency"}</button></div>
  </aside></div>;
}

function SubscriptionDrawer({ user, close, saved }: { user: AdminUser; close: () => void; saved: () => Promise<void> }) {
  const VALID_PLANS = ["basic", "operational", "pro", "founder"];
  const VALID_STATUSES = ["active", "trialing", "past_due", "cancelled", "expired"];
  const [plan, setPlan] = useState(VALID_PLANS.includes(user.plan) ? user.plan : "basic");
  const [status, setStatus] = useState(VALID_STATUSES.includes(user.subscriptionStatus) ? user.subscriptionStatus : "active");
  const [interval, setInterval] = useState("monthly");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [converting, setConverting] = useState(false);
  async function save() {
    setBusy(true); setError("");
    try {
      await adminApi(`/v1/admin/users/${user.uid}/subscription`, { method: "PATCH", body: JSON.stringify({ plan, status, interval, provider: "admin" }) });
      await saved();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "The subscription could not be updated."); setBusy(false); }
  }
  async function toggleAccess() {
    setBusy(true); setError("");
    try {
      await adminApi(`/v1/admin/users/${user.uid}/access`, { method: "PATCH", body: JSON.stringify({ disabled: !user.disabled }) });
      await saved();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Account access could not be updated."); setBusy(false); }
  }
  if (converting) return <ConvertToAgencyDrawer user={user} close={() => setConverting(false)} saved={saved} />;
  return <div className="drawer-backdrop" onMouseDown={(event) => event.target === event.currentTarget && close()}><aside className="drawer">
    <button className="icon-button drawer-close" onClick={close} aria-label="Close"><X size={19} /></button>
    <p className="eyebrow">Privileged action</p><h2>Manage subscription</h2><p className="muted">This immediately changes server-side entitlements. The action and its previous state will be recorded.</p>
    <div className="identity-card"><span className="avatar large">{(user.displayName || user.email || "U")[0].toUpperCase()}</span><div><strong>{user.displayName || user.email}</strong><span>{user.email}</span><small>{user.workspaceId || "No workspace"}</small></div></div>
    <label>Plan<select value={plan} onChange={(e) => setPlan(e.target.value)}><option value="basic">Basic</option><option value="operational">Operational</option><option value="pro">Pro</option><option value="founder">Founder Edition</option><option value="agency">Agency</option></select></label>
    <label>Status<select value={status} onChange={(e) => setStatus(e.target.value)}><option value="active">Active</option><option value="trialing">Trialing</option><option value="past_due">Past due</option><option value="cancelled">Cancelled</option><option value="expired">Expired</option></select></label>
    <label>Billing interval<select value={interval} onChange={(e) => setInterval(e.target.value)}><option value="monthly">Monthly</option><option value="annual">Annual</option></select></label>
    {error && <p className="form-error">{error}</p>}
    <div className="notice" style={{cursor:"pointer"}} onClick={() => setConverting(true)}><strong>🏢 Convert to Agency</strong><p>Promote this workspace to multi-user agency mode with custom seat limits and branding.</p></div>
    <div className="danger-zone"><div><strong>{user.disabled ? "Restore account access" : "Suspend account access"}</strong><p>{user.disabled ? "Allow this identity to sign in again." : "Immediately block this Firebase identity from signing in."}</p></div><button className={user.disabled ? "secondary" : "danger-button"} onClick={toggleAccess} disabled={busy}>{user.disabled ? "Restore" : "Suspend"}</button></div>
    <div className="drawer-actions"><button className="secondary" onClick={close}>Cancel</button><button className="primary" onClick={save} disabled={busy || !user.workspaceId}>{busy ? "Saving…" : "Apply subscription"}</button></div>
  </aside></div>;
}

function EmailsView({ rows }: { rows: Row[] }) {
  return <><PageHeader eyebrow="Communication ledger" title="Every delivery, traceable." description="Provider-level outbound events record the sender, recipient, subject, category, and result." />
    <section className="panel table-panel"><table><thead><tr><th>From</th><th>To</th><th>Subject</th><th>Category</th><th>Status</th><th>Time</th></tr></thead><tbody>{rows.map((row) => <tr key={String(row.id)}><td>{String(row.from ?? "—")}</td><td className="strong-cell">{String(row.to ?? "—")}</td><td>{String(row.subject ?? "—")}</td><td>{titleCase(row.category ?? "system")}</td><td><Status value={row.status} /></td><td>{date(row.createdAt)}</td></tr>)}</tbody></table>{!rows.length && <Empty>No delivery events have been recorded yet.</Empty>}</section></>;
}

function DocumentsView({ rows, type, setType }: { rows: Row[]; type: string; setType: (type: string) => void }) {
  return <><PageHeader eyebrow="Workspace records" title="Documents across Centralee." description="Inspect invoices, contracts, and proposals across every customer workspace." action={<div className="segmented">{["invoices", "contracts", "proposals"].map((item) => <button className={type === item ? "active" : ""} onClick={() => setType(item)} key={item}>{titleCase(item)}</button>)}</div>} />
    <section className="panel table-panel"><table><thead><tr><th>Document</th><th>Workspace</th><th>Client</th><th>Status</th><th>Value</th><th>Updated</th></tr></thead><tbody>{rows.map((row) => <tr key={String(row.path)}><td className="strong-cell">{String(row.invoiceNumber ?? row.title ?? row.name ?? row.id)}</td><td>{String(row.workspaceId ?? String(row.path).split("/")[1] ?? "—")}</td><td>{String(row.clientName ?? row.contactName ?? row.clientId ?? "—")}</td><td><Status value={row.status} /></td><td>{typeof row.total === "number" || typeof row.value === "number" ? money(row.total ?? row.value, String(row.currency ?? "INR")) : "—"}</td><td>{date(row.updatedAt ?? row.updateTime)}</td></tr>)}</tbody></table>{!rows.length && <Empty>No {type} were found.</Empty>}</section></>;
}

function CommunityView({ posts, flags, refresh }: { posts: Row[]; flags: Row[]; refresh: () => Promise<void> }) {
  const [editing, setEditing] = useState<Row | null>(null);
  const [title, setTitle] = useState(""); const [body, setBody] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  function open(row?: Row) { setEditing(row ?? {}); setTitle(String(row?.title ?? "")); setBody(String(row?.body ?? "")); setError(""); }
  async function save(status?: string) { setBusy(true); setError(""); try { const path = editing?.id ? `/v1/admin/community/posts/${editing.id}` : "/v1/admin/community/posts"; await adminApi(path, { method: editing?.id ? "PATCH" : "POST", body: JSON.stringify({ title, body, status: status ?? editing?.status ?? "draft" }) }); setEditing(null); await refresh(); } catch (reason) { setError(reason instanceof Error ? reason.message : "The post could not be saved."); } finally { setBusy(false); } }
  async function review(id: string) { await adminApi(`/v1/admin/community/flags/${id}`, { method: "PATCH" }); await refresh(); }
  return <><PageHeader eyebrow="Editorial control" title="Community publishing." description="Publish team-written posts and review member flags." action={<button className="primary" onClick={() => open()}>New post</button>} /><section className="panel table-panel"><table><thead><tr><th>Post</th><th>Status</th><th>Votes</th><th>Comments</th><th /></tr></thead><tbody>{posts.map((row) => <tr key={String(row.id)}><td className="strong-cell">{String(row.title)}</td><td><Status value={row.status} /></td><td>{Number(row.upvotes ?? 0) - Number(row.downvotes ?? 0)}</td><td>{String(row.commentCount ?? 0)}</td><td><button className="row-action" onClick={() => open(row)}>Edit<ChevronRight size={15} /></button></td></tr>)}</tbody></table>{!posts.length && <Empty>No community posts yet.</Empty>}</section><section className="panel table-panel"><div className="panel-head"><div><p className="eyebrow">Moderation</p><h2>Flags to review</h2></div></div><table><thead><tr><th>Target</th><th>Reason</th><th>Status</th><th /></tr></thead><tbody>{flags.map((row) => <tr key={String(row.id)}><td>{String(row.targetType)} · {String(row.postId)}</td><td>{String(row.reason ?? "No reason")}</td><td><Status value={row.status} /></td><td>{row.status === "open" && <button className="row-action" onClick={() => review(String(row.id))}>Mark reviewed</button>}</td></tr>)}</tbody></table>{!flags.length && <Empty>No flags have been submitted.</Empty>}</section>{editing && <div className="drawer-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setEditing(null)}><aside className="drawer"><button className="icon-button drawer-close" onClick={() => setEditing(null)} aria-label="Close"><X size={19} /></button><p className="eyebrow">Community post</p><h2>{editing.id ? "Edit post" : "Create post"}</h2><label>Title<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} /></label><label>Body<textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={20000} rows={12} /></label>{error && <p className="form-error">{error}</p>}<div className="drawer-actions"><button className="secondary" onClick={() => setEditing(null)}>Cancel</button><button className="secondary" onClick={() => save("draft")} disabled={busy}>Save draft</button><button className="primary" onClick={() => save("published")} disabled={busy}>Publish</button></div></aside></div>}</>;
}

function BillingView({ rows }: { rows: Row[] }) {
  return <><PageHeader eyebrow="Revenue operations" title="Billing transactions." description="A single ledger for payments and subscription events received from Razorpay and Dodo Payments." />
    <section className="panel table-panel"><table><thead><tr><th>Transaction</th><th>Workspace</th><th>Provider</th><th>Plan</th><th>Amount</th><th>Status</th><th>Time</th></tr></thead><tbody>{rows.map((row) => <tr key={String(row.id)}><td className="mono">{String(row.providerPaymentId ?? row.id)}</td><td className="strong-cell">{String(row.workspaceId ?? "—")}</td><td>{titleCase(row.provider)}</td><td>{titleCase(row.plan)}</td><td>{money(Number(row.amountMinor ?? 0) / 100, String(row.currency ?? "INR"))}</td><td><Status value={row.status} /></td><td>{date(row.paidAt ?? row.createdAt)}</td></tr>)}</tbody></table>{!rows.length && <Empty>Payment events will appear here after provider confirmation.</Empty>}</section></>;
}

const priceFields: Array<{ key: keyof CommercialSettings; label: string; currency?: string }> = [
  { key: "indiaBasicMonthly", label: "Basic monthly", currency: "INR" }, { key: "indiaOperationalMonthly", label: "Operational monthly", currency: "INR" },
  { key: "indiaProMonthly", label: "Pro monthly", currency: "INR" }, { key: "indiaAgencyMonthly", label: "Agency monthly", currency: "INR" },
  { key: "internationalBasicMonthly", label: "Basic monthly", currency: "USD" }, { key: "internationalOperationalMonthly", label: "Operational monthly", currency: "USD" },
  { key: "internationalProMonthly", label: "Pro monthly", currency: "USD" }, { key: "internationalAgencyMonthly", label: "Agency monthly", currency: "USD" }
];

function SettingsView({ initial, refresh }: { initial: CommercialSettings; refresh: () => Promise<void> }) {
  const [settings, setSettings] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => setSettings(initial), [initial]);
  function update(key: keyof CommercialSettings, value: string | boolean) {
    setSettings((current) => ({ ...current, [key]: typeof current[key] === "number" ? Number(value) : value })); setSaved(false);
  }
  async function save() {
    setBusy(true); setError("");
    try { await adminApi("/v1/admin/settings", { method: "PATCH", body: JSON.stringify(settings) }); await refresh(); setSaved(true); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Settings could not be saved."); }
    finally { setBusy(false); }
  }
  return <><PageHeader eyebrow="Commercial control" title="Pricing and availability." description="Control public display pricing, annual savings, and operational notices from one audited source." action={<button className="primary" onClick={save} disabled={busy}>{busy ? "Publishing…" : "Publish changes"}</button>} />
    <div className="notice"><ShieldCheck size={18} /><div><strong>Provider prices stay protected.</strong><p>These values drive Centralee’s public pricing. Razorpay and Dodo product amounts must be changed in their provider dashboards before publishing a matching display price.</p></div></div>
    {saved && <div className="success-line"><CheckCircle2 size={17} /> Commercial settings published and audited.</div>}{error && <p className="form-error">{error}</p>}
    <section className="settings-grid">
      <article className="panel form-panel"><div className="panel-head"><div><p className="eyebrow">India</p><h2>INR pricing</h2></div></div><div className="field-grid">{priceFields.filter((item) => item.currency === "INR").map((item) => <label key={item.key}>{item.label}<div className="affixed"><span>₹</span><input type="number" min="0" value={Number(settings[item.key])} onChange={(e) => update(item.key, e.target.value)} /></div></label>)}</div></article>
      <article className="panel form-panel"><div className="panel-head"><div><p className="eyebrow">International</p><h2>USD pricing</h2></div></div><div className="field-grid">{priceFields.filter((item) => item.currency === "USD").map((item) => <label key={item.key}>{item.label}<div className="affixed"><span>$</span><input type="number" min="0" value={Number(settings[item.key])} onChange={(e) => update(item.key, e.target.value)} /></div></label>)}</div></article>
      <article className="panel form-panel"><div className="panel-head"><div><p className="eyebrow">Founder Edition</p><h2>Lifetime offer</h2></div></div><div className="field-grid"><label>India price<input type="number" min="0" value={settings.founderDisplayPriceInr} onChange={(e) => update("founderDisplayPriceInr", e.target.value)} /></label><label>International price<input type="number" min="0" value={settings.founderDisplayPriceUsd} onChange={(e) => update("founderDisplayPriceUsd", e.target.value)} /></label><label>Original USD price<input type="number" min="0" value={settings.founderOriginalPriceUsd} onChange={(e) => update("founderOriginalPriceUsd", e.target.value)} /></label></div></article>
      <article className="panel form-panel"><div className="panel-head"><div><p className="eyebrow">Site operations</p><h2>Public controls</h2></div></div><div className="field-grid"><label>Annual savings (%)<input type="number" min="0" max="100" value={settings.annualDiscountPercent} onChange={(e) => update("annualDiscountPercent", e.target.value)} /></label><label>Support email<input value={settings.supportEmail} onChange={(e) => update("supportEmail", e.target.value)} /></label><label className="full">Announcement<input value={settings.announcement} onChange={(e) => update("announcement", e.target.value)} placeholder="Optional public notice" /></label><label className="toggle full"><span><strong>Maintenance mode</strong><small>Stored for controlled site maintenance workflows.</small></span><input type="checkbox" checked={settings.maintenanceMode} onChange={(e) => update("maintenanceMode", e.target.checked)} /></label></div></article>
    </section>
  </>;
}

function AuditView({ rows }: { rows: Row[] }) {
  return <><PageHeader eyebrow="Accountability" title="Administrative audit trail." description="Every privileged mutation records who changed what, its target, and when it happened." />
    <section className="timeline">{rows.map((row) => <article key={String(row.id)}><span className="timeline-dot"><ShieldCheck size={16} /></span><div><div className="timeline-head"><strong>{titleCase(row.action)}</strong><time>{date(row.createdAt)}</time></div><p><b>{String(row.actorEmail ?? row.actorUid ?? "Administrator")}</b> changed {titleCase(row.targetType)} <span className="mono">{String(row.targetId ?? "")}</span>.</p></div></article>)}{!rows.length && <Empty>No privileged changes have been made.</Empty>}</section></>;
}

function AgenciesView({ agencies, refresh }: { agencies: Agency[]; refresh: () => Promise<void> }) {
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<Agency | null>(null);

  return <>
    <PageHeader eyebrow="Agency management" title="Agencies." description="Provision and manage multi-tenant agency workspaces. Convert existing users or create fresh agency accounts." action={<button className="primary" onClick={() => setCreating(true)}>+ New Agency</button>} />
    <section className="panel table-panel">
      <table>
        <thead><tr><th>Brand Name</th><th>Owner</th><th>Seats</th><th>Monthly</th><th>Status</th><th>Since</th><th /></tr></thead>
        <tbody>{agencies.map(agency => (
          <tr key={agency.id}>
            <td><div className="user-cell"><span className="avatar">{(agency.brandName || "A")[0].toUpperCase()}</span><span><strong>{agency.brandName || "—"}</strong><small className="mono">{agency.id}</small></span></div></td>
            <td>{(agency as any).ownerEmail || "—"}</td>
            <td>{agency.maxSeats}</td>
            <td>{money(agency.monthlyCostInr)}</td>
            <td><Status value={agency.suspended ? "suspended" : "active"} /></td>
            <td>{date(agency.createdAt, false)}</td>
            <td><button className="row-action" onClick={() => setSelected(agency)}>Manage<ChevronRight size={15} /></button></td>
          </tr>
        ))}</tbody>
      </table>
      {!agencies.length && <Empty>No agencies yet. Create one above or convert an existing user from the Users tab.</Empty>}
    </section>
    {creating && <CreateAgencyDrawer close={() => setCreating(false)} saved={async () => { await refresh(); setCreating(false); }} />}
    {selected && <AgencyDetailDrawer agency={selected} close={() => setSelected(null)} saved={async () => { await refresh(); setSelected(null); }} />}
  </>;
}

function CreateAgencyDrawer({ close, saved }: { close: () => void; saved: () => Promise<void> }) {
  const [brandName, setBrandName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [maxSeats, setMaxSeats] = useState(3);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  
  const cost = 2500 + Math.max(0, maxSeats - 3) * 150;

  async function submit() {
    setBusy(true); setError("");
    try {
      await createAgency(undefined, { subdomain: "", brandName, ownerEmail, ownerName, maxSeats, notes });
      await saved();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create agency.");
      setBusy(false);
    }
  }

  return <div className="drawer-backdrop" onMouseDown={(event) => event.target === event.currentTarget && close()}><aside className="drawer">
    <button className="icon-button drawer-close" onClick={close} aria-label="Close"><X size={19} /></button>
    <p className="eyebrow">Provisioning</p><h2>Create Agency</h2>
    <label>Brand Name<input value={brandName} onChange={(e) => setBrandName(e.target.value)} required /></label>
    <label>Owner Name<input value={ownerName} onChange={(e) => setOwnerName(e.target.value)} required /></label>
    <label>Owner Email<input type="email" value={ownerEmail} onChange={(e) => setOwnerEmail(e.target.value)} required /></label>
    <label>Max Seats<input type="number" min="1" value={maxSeats} onChange={(e) => setMaxSeats(Number(e.target.value))} required /></label>
    <div className="notice"><strong>Seat cost calculator</strong><p>Base ₹2,500 + {Math.max(0, maxSeats - 3)} extra seats × ₹150 = Total {money(cost)} / month</p></div>
    <label>Notes<textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
    {error && <p className="form-error">{error}</p>}
    <div className="drawer-actions"><button className="secondary" onClick={close}>Cancel</button><button className="primary" onClick={submit} disabled={busy || !brandName || !ownerEmail}>Create</button></div>
  </aside></div>;
}

function AgencyDetailDrawer({ agency, close, saved }: { agency: Agency; close: () => void; saved: () => Promise<void> }) {
  const [detail, setDetail] = useState<AgencyDetail | null>(null);
  const [maxSeats, setMaxSeats] = useState(agency.maxSeats);
  const [suspended, setSuspended] = useState(agency.suspended || false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const cost = 2500 + Math.max(0, maxSeats - 3) * 150;

  useEffect(() => { getAgency(undefined, agency.id).then(setDetail).catch(() => setError("Failed to load details")); }, [agency.id]);

  async function save() {
    setBusy(true); setError("");
    try {
      await updateAgency(undefined, agency.id, { maxSeats, suspended, brandName: agency.brandName || "Agency" });
      await saved();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update agency.");
      setBusy(false);
    }
  }

  return <div className="drawer-backdrop" onMouseDown={(event) => event.target === event.currentTarget && close()}><aside className="drawer">
    <button className="icon-button drawer-close" onClick={close} aria-label="Close"><X size={19} /></button>
    <p className="eyebrow">Agency workspace</p><h2>{agency.brandName || agency.id}</h2>
    <div className="identity-card" style={{marginBottom:16}}>
      <span className="avatar large">{(agency.brandName || "A")[0].toUpperCase()}</span>
      <div>
        <strong>{agency.brandName}</strong>
        <span className="mono" style={{fontSize:12}}>{agency.id}</span>
        <small>{(agency as any).ownerEmail || "No owner email recorded"}</small>
      </div>
    </div>
    <label>Max Seats
      <input type="number" min="1" value={maxSeats} onChange={(e) => setMaxSeats(Number(e.target.value))} required />
    </label>
    <div className="notice"><strong>Seat pricing</strong><p>₹2,500 + {Math.max(0, maxSeats - 3)} extra × ₹150 = <strong>{money(cost)}/mo</strong></p></div>
    <label className="toggle"><span><strong>Suspend agency</strong><small>Blocks all team member logins immediately.</small></span><input type="checkbox" checked={suspended} onChange={(e) => setSuspended(e.target.checked)} /></label>
    
    <div style={{marginTop: 20}}>
      <p className="eyebrow" style={{marginBottom:8}}>Team members</p>
      {detail ? (
        detail.members.length ? (
          <div className="compact-list">{detail.members.map(m => <div key={m.uid}><span className="avatar">{(m.displayName || m.email || "?")[0].toUpperCase()}</span><span><strong>{m.displayName || m.email}</strong><small>{m.email}</small></span></div>)}</div>
        ) : <p className="muted" style={{fontSize:13}}>No members yet. The owner can invite team members from the agency portal.</p>
      ) : <div className="loading-panel"><span className="spinner" /></div>}
    </div>

    {error && <p className="form-error">{error}</p>}
    <div className="drawer-actions"><button className="secondary" onClick={close}>Close</button><button className="primary" onClick={save} disabled={busy}>Save changes</button></div>
  </aside></div>;
}

export function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [denied, setDenied] = useState(false);
  const [view, setView] = useState<View>("overview");
  const [mobileNav, setMobileNav] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [overviewData, setOverviewData] = useState<Overview | null>(null);
  const [audienceData, setAudienceData] = useState<AudienceReport | null>(null);
  const [audienceRange, setAudienceRange] = useState({ from: "", to: "" });
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [communityPosts, setCommunityPosts] = useState<Row[]>([]);
  const [communityFlags, setCommunityFlags] = useState<Row[]>([]);
  const [settings, setSettings] = useState<CommercialSettings | null>(null);
  const [documentType, setDocumentType] = useState("invoices");
  const [agencies, setAgencies] = useState<Agency[]>([]);

  useEffect(() => onAuthStateChanged(firebaseAuth, async (next) => {
    if (next && next.uid !== ADMIN_UID) { setDenied(true); await signOut(firebaseAuth); setUser(null); }
    else { setDenied(false); setUser(next); }
    setAuthReady(true);
  }), []);

  async function load(target = view, range = audienceRange) {
    if (!user) return;
    setLoading(true); setError("");
    try {
      if (target === "overview") setOverviewData(await adminApi<Overview>("/v1/admin/overview"));
      if (target === "audience") {
        const query = new URLSearchParams();
        if (range.from) query.set("from", range.from);
        if (range.to) query.set("to", range.to);
        setAudienceData(await adminApi<AudienceReport>(`/v1/admin/audience${query.size ? `?${query}` : ""}`));
      }
      if (target === "users") setUsers(await adminApi<AdminUser[]>("/v1/admin/users"));
      if (target === "emails") setRows(await adminApi<Row[]>("/v1/admin/emails"));
      if (target === "billing") setRows(await adminApi<Row[]>("/v1/admin/transactions"));
      if (target === "audit") setRows(await adminApi<Row[]>("/v1/admin/audit"));
      if (target === "settings") setSettings(await adminApi<CommercialSettings>("/v1/admin/settings"));
      if (target === "documents") setRows(await adminApi<Row[]>(`/v1/admin/documents?type=${documentType}`));
      if (target === "community") { setCommunityPosts(await adminApi<Row[]>("/v1/admin/community/posts")); setCommunityFlags(await adminApi<Row[]>("/v1/admin/community/flags")); }
      if (target === "agencies") setAgencies(await listAgencies());
    } catch (reason) { setError(reason instanceof Error ? reason.message : "The control plane could not load this view."); }
    finally { setLoading(false); }
  }
  useEffect(() => { if (user) void load(view); }, [user, view, documentType]);

  if (!authReady) return <div className="boot"><span className="spinner" /><p>Securing control plane</p></div>;
  if (!user) return <><Login />{denied && <div className="denied-toast">This Firebase identity is not authorized for Centralee Control.</div>}</>;

  const active = nav.find((item) => item.id === view)!;
  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
      <div className="brand-mark"><ShieldCheck size={21} /> Centralee <span>Control</span></div>
      <nav>{nav.map((item) => <button className={view === item.id ? "active" : ""} onClick={() => { setView(item.id); setMobileNav(false); }} key={item.id}><item.icon size={18} /><span>{item.label}</span>{view === item.id && <ChevronRight size={15} />}</button>)}</nav>
      <div className="sidebar-user"><span className="avatar">A</span><div><strong>Administrator</strong><small>{user.email}</small></div><button onClick={() => signOut(firebaseAuth)} aria-label="Sign out"><LogOut size={17} /></button></div>
    </aside>
    <main className="main">
      <div className="topbar"><button className="menu-button" onClick={() => setMobileNav(!mobileNav)}><Menu size={20} /></button><span><active.icon size={16} />{active.label}</span><div><span className="live"><i />Production</span><button className="icon-button" onClick={() => load()} disabled={loading} aria-label="Refresh"><RefreshCw size={17} className={loading ? "spin" : ""} /></button></div></div>
      <div className="content">
        {error && <div className="error-banner"><span>{error}</span><button onClick={() => load()}>Try again</button></div>}
        {loading && ((view === "overview" && !overviewData) || (view === "audience" && !audienceData)) && <div className="loading-panel"><span className="spinner" />Loading protected data…</div>}
        {view === "overview" && overviewData && <OverviewView data={overviewData} />}
        {view === "audience" && audienceData && <AudienceView data={audienceData} apply={(from, to) => { const range = { from, to }; setAudienceRange(range); void load("audience", range); }} />}
        {view === "users" && <UsersView users={users} refresh={() => load("users")} />}
        {view === "emails" && <EmailsView rows={rows} />}
        {view === "documents" && <DocumentsView rows={rows} type={documentType} setType={setDocumentType} />}
        {view === "community" && <CommunityView posts={communityPosts} flags={communityFlags} refresh={() => load("community")} />}
        {view === "billing" && <BillingView rows={rows} />}
        {view === "settings" && settings && <SettingsView initial={settings} refresh={() => load("settings")} />}
        {view === "audit" && <AuditView rows={rows} />}
        {view === "agencies" && <AgenciesView agencies={agencies} refresh={() => load("agencies")} />}
      </div>
    </main>
  </div>;
}
