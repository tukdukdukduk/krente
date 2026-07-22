import type { ClientSummary, FeedbackForm, FeedbackFormField, FeedbackFormSubmission, FeedbackRequest, Project } from "@centralee/shared";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { Button } from "../components/ui/button";
import { apiGet, apiPatch, apiPost } from "../lib/apiClient";
import { CheckCircle2, Clock3, Mail, MessageSquareQuote, Plus, Send, Star, TriangleAlert } from "lucide-react";

const statusTone: Record<FeedbackRequest["status"], string> = {
  pending: "bg-muted text-muted-foreground",
  sent: "bg-blue-50 text-blue-700",
  responded: "bg-emerald-50 text-emerald-700",
  failed: "bg-rose-50 text-rose-700"
};

function titleCase(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function FeedbackPage() {
  const { token, session } = useAuth();
  const [clients, setClients] = useState<ClientSummary["items"]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [requests, setRequests] = useState<FeedbackRequest[]>([]);
  const [forms, setForms] = useState<FeedbackForm[]>([]);
  const [selectedForm, setSelectedForm] = useState<FeedbackForm | null>(null);
  const [submissions, setSubmissions] = useState<FeedbackFormSubmission[]>([]);
  const [formName, setFormName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formFields, setFormFields] = useState<FeedbackFormField[]>([{ id: crypto.randomUUID(), label: "How was your experience?", type: "rating", required: true }]);
  const [isFormComposerOpen, setIsFormComposerOpen] = useState(false);
  const [formClientId, setFormClientId] = useState("");
  const [isFormSaving, setIsFormSaving] = useState(false);
  const [clientId, setClientId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [filter, setFilter] = useState<"all" | FeedbackRequest["status"]>("all");
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");

  async function loadData(authToken: string) {
    const [clientSummary, nextProjects, nextRequests, nextForms] = await Promise.all([
      apiGet<ClientSummary>("/v1/clients", authToken),
      apiGet<Project[]>("/v1/projects", authToken),
      apiGet<FeedbackRequest[]>("/v1/feedback", authToken),
      apiGet<FeedbackForm[]>("/v1/feedback/forms", authToken)
    ]);
    setClients(clientSummary.items);
    setProjects(nextProjects);
    setRequests(nextRequests);
    setForms(nextForms);
  }

  useEffect(() => {
    if (!token) return;
    loadData(token).catch((err) => setError(err instanceof Error ? err.message : "Could not load feedback.")).finally(() => setIsLoading(false));
  }, [token]);

  const filteredRequests = useMemo(
    () => filter === "all" ? requests : requests.filter((request) => request.status === filter),
    [filter, requests]
  );
  const selectedClient = clients.find((client) => client.id === clientId);
  const selectedProjects = projects.filter((project) => project.clientId === clientId);
  const responseCount = requests.filter((request) => request.status === "responded").length;

  async function sendRequest() {
    if (!token || !clientId) return;
    setError("");
    setIsSending(true);
    try {
      const request = await apiPost<FeedbackRequest>(`/v1/clients/${clientId}/feedback-requests`, { projectId: projectId || undefined }, token);
      setRequests((current) => [request, ...current]);
      setIsComposerOpen(false);
      setProjectId("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send feedback request.");
    } finally {
      setIsSending(false);
    }
  }

  async function updateAutomation(client: ClientSummary["items"][number], field: "monthlyFeedbackEnabled" | "projectCompletionFeedbackEnabled") {
    if (!token) return;
    try {
      const nextValue = !client[field];
      await apiPatch(`/v1/clients/${client.id}`, { [field]: nextValue }, token);
      setClients((current) => current.map((item) => item.id === client.id ? { ...item, [field]: nextValue } : item));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update automation.");
    }
  }

  async function createForm() {
    if (!token || !formName.trim()) return;
    setIsFormSaving(true);
    setError("");
    try {
      const form = await apiPost<FeedbackForm>("/v1/feedback/forms", { name: formName.trim(), description: formDescription.trim() || undefined, fields: formFields }, token);
      setForms((current) => [form, ...current]);
      setFormName(""); setFormDescription(""); setIsFormComposerOpen(false);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not create form."); }
    finally { setIsFormSaving(false); }
  }

  async function openFormResponses(form: FeedbackForm) {
    if (!token) return;
    setSelectedForm(form);
    try { setSubmissions(await apiGet<FeedbackFormSubmission[]>(`/v1/feedback/forms/${form.id}/submissions`, token)); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not load form responses."); }
  }

  async function sendFormToClient(form: FeedbackForm) {
    if (!token || !formClientId) return;
    try {
      await apiPost(`/v1/feedback/forms/${form.id}/send`, { clientId: formClientId }, token);
      setFormClientId("");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not email this form."); }
  }

  return (
    <section className="space-y-7 pb-12">
      <div className="flex flex-col gap-4 border-b border-border/60 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div><span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-primary"><MessageSquareQuote className="h-3.5 w-3.5" /> Client voice</span><h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground">Feedback</h1><p className="mt-1 max-w-2xl text-sm text-muted-foreground">Request feedback, manage follow-ups, and keep every response connected to the client work it belongs to.</p></div>
        <Button onClick={() => { setError(""); setIsComposerOpen(true); }}><Plus className="h-4 w-4" /> Request feedback</Button>
      </div>

      {error ? <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />{error}</div> : null}

      <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Total requests</p><p className="mt-1 text-2xl font-bold">{requests.length}</p></div><div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Responses received</p><p className="mt-1 text-2xl font-bold text-emerald-700">{responseCount}</p></div><div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Automated clients</p><p className="mt-1 text-2xl font-bold">{clients.filter((client) => client.monthlyFeedbackEnabled || client.projectCompletionFeedbackEnabled).length}</p></div></div>

      {isComposerOpen ? <div className="rounded-2xl border border-primary/30 bg-primary/5 p-5"><div className="flex items-start justify-between gap-4"><div><h2 className="text-base font-bold">Send a feedback request</h2><p className="mt-1 text-xs text-muted-foreground">Choose the client and optionally connect the request to a project.</p></div><button type="button" onClick={() => setIsComposerOpen(false)} className="text-xs font-semibold text-muted-foreground hover:text-foreground">Close</button></div><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs font-semibold">Client<select value={clientId} onChange={(event) => { setClientId(event.target.value); setProjectId(""); }} className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal"><option value="">Choose a client</option>{clients.map((client) => <option key={client.id} value={client.id}>{client.name}{client.email ? "" : " · no email"}</option>)}</select></label><label className="text-xs font-semibold">Project (optional)<select value={projectId} onChange={(event) => setProjectId(event.target.value)} disabled={!clientId} className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal"><option value="">General client feedback</option>{selectedProjects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label></div><div className="mt-4 flex justify-end"><Button onClick={sendRequest} disabled={!selectedClient?.email || isSending} isLoading={isSending}><Send className="h-4 w-4" /> Send request</Button></div></div> : null}

      <div className="rounded-2xl border border-border bg-card shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4"><div><h2 className="font-bold">Request history</h2><p className="mt-1 text-xs text-muted-foreground">Every manual and automated request in this workspace.</p></div><div className="flex flex-wrap gap-1.5">{(["all", "sent", "responded", "failed"] as const).map((item) => <button key={item} type="button" onClick={() => setFilter(item)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${filter === item ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{item === "all" ? "All" : titleCase(item)}</button>)}</div></div>{isLoading ? <p className="p-6 text-sm text-muted-foreground">Loading feedback…</p> : filteredRequests.length ? <div className="divide-y divide-border">{filteredRequests.map((request) => <article key={request.id} className="p-4"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{request.clientName}</h3><span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${statusTone[request.status]}`}>{titleCase(request.status)}</span></div><p className="mt-1 text-xs text-muted-foreground">{request.projectName || "General client feedback"} · {titleCase(request.trigger)} · {new Date(request.createdAt).toLocaleDateString()}</p></div>{request.status === "responded" && request.response ? <div className="flex items-center gap-1 text-sm font-semibold text-emerald-700" aria-label={`${request.response.rating} out of 5 stars`}>{[1, 2, 3, 4, 5].map((star) => <Star key={star} className="h-4 w-4" fill={star <= request.response!.rating ? "currentColor" : "none"} />)}</div> : null}</div>{request.response ? <div className="mt-3 grid gap-3 rounded-xl bg-muted/40 p-3 text-sm sm:grid-cols-2"><div><p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">What went well</p><p className="mt-1 leading-6">{request.response.whatWentWell}</p></div>{request.response.whatCouldImprove ? <div><p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Could improve</p><p className="mt-1 leading-6">{request.response.whatCouldImprove}</p></div> : null}{request.response.testimonial ? <div className="sm:col-span-2"><p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Testimonial {request.response.testimonialPermission ? "· permission granted" : ""}</p><p className="mt-1 leading-6">“{request.response.testimonial}”</p></div> : null}</div> : null}</article>)}</div> : <div className="grid place-items-center px-6 py-14 text-center"><MessageSquareQuote className="h-8 w-8 text-muted-foreground/40" /><p className="mt-3 font-semibold">No feedback requests yet</p><p className="mt-1 text-sm text-muted-foreground">Send your first request to start collecting client voice.</p></div>}</div>

      <div className="rounded-2xl border border-border bg-card shadow-sm"><div className="border-b border-border p-4"><h2 className="font-bold">Automation by client</h2><p className="mt-1 text-xs text-muted-foreground">Automation is opt-in and respects your existing email quota.</p></div><div className="divide-y divide-border">{clients.length ? clients.map((client) => <div key={client.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-semibold">{client.name}</p><p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><Mail className="h-3.5 w-3.5" />{client.email || "No email address"}</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={() => updateAutomation(client, "monthlyFeedbackEnabled")} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${client.monthlyFeedbackEnabled ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"}`}>{client.monthlyFeedbackEnabled ? <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" /> : <Clock3 className="mr-1 inline h-3.5 w-3.5" />} Monthly</button><button type="button" onClick={() => updateAutomation(client, "projectCompletionFeedbackEnabled")} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${client.projectCompletionFeedbackEnabled ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"}`}>{client.projectCompletionFeedbackEnabled ? <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" /> : <Clock3 className="mr-1 inline h-3.5 w-3.5" />} On completion</button></div></div>) : <p className="p-6 text-sm text-muted-foreground">Create a client to configure feedback automation.</p>}</div></div>
      <div className="rounded-2xl border border-border bg-card shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4"><div><h2 className="font-bold">Reusable forms</h2><p className="mt-1 text-xs text-muted-foreground">Create a Google-Forms-style link and collect unlimited responses.</p></div><Button size="sm" onClick={() => setIsFormComposerOpen((open) => !open)}><Plus className="h-4 w-4" /> New form</Button></div>{isFormComposerOpen ? <div className="border-b border-border bg-primary/5 p-4"><div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-semibold">Form name<input value={formName} onChange={(event) => setFormName(event.target.value)} placeholder="Client onboarding check-in" className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal" /></label><label className="text-xs font-semibold">Description<input value={formDescription} onChange={(event) => setFormDescription(event.target.value)} placeholder="Help us improve the next phase" className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal" /></label></div><div className="mt-4 space-y-2"><p className="text-xs font-semibold">Questions</p>{formFields.map((field, index) => <div key={field.id} className="flex flex-col gap-2 sm:flex-row"><input value={field.label} onChange={(event) => setFormFields((current) => current.map((item) => item.id === field.id ? { ...item, label: event.target.value } : item))} className="min-w-0 flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm" /><select value={field.type} onChange={(event) => setFormFields((current) => current.map((item) => item.id === field.id ? { ...item, type: event.target.value as FeedbackFormField["type"] } : item))} className="rounded-lg border border-input bg-background px-3 py-2 text-sm"><option value="rating">Rating 1–5</option><option value="short_text">Short text</option><option value="long_text">Long text</option></select><button type="button" disabled={formFields.length === 1} onClick={() => setFormFields((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="rounded-lg border border-border px-3 text-xs text-muted-foreground disabled:opacity-40">Remove</button></div>)}<button type="button" onClick={() => setFormFields((current) => [...current, { id: crypto.randomUUID(), label: "New question", type: "long_text", required: true }])} className="text-xs font-semibold text-primary">+ Add question</button></div><div className="mt-4 flex justify-end"><Button size="sm" onClick={createForm} disabled={!formName.trim() || isFormSaving} isLoading={isFormSaving}>Create form</Button></div></div> : null}{forms.length ? <div className="divide-y divide-border">{forms.map((form) => <div key={form.id} className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="font-semibold">{form.name}</p><p className="mt-1 text-xs text-muted-foreground">{form.fields.length} question{form.fields.length === 1 ? "" : "s"} · {form.responseCount} response{form.responseCount === 1 ? "" : "s"}</p></div><div className="flex flex-wrap items-center gap-2"><button type="button" onClick={() => navigator.clipboard?.writeText(`${window.location.origin}/forms/${session?.workspace?.id ?? ""}/${form.publicToken}`)} className="rounded-lg border border-border px-3 py-2 text-xs font-semibold">Copy link</button><select value={formClientId} onChange={(event) => setFormClientId(event.target.value)} className="max-w-[12rem] rounded-lg border border-input bg-background px-3 py-2 text-xs"><option value="">Send to client…</option>{clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}</select><button type="button" disabled={!formClientId} onClick={() => sendFormToClient(form)} className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground">Email form</button><button type="button" onClick={() => openFormResponses(form)} className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs font-semibold text-primary">View responses</button></div></div>)}</div> : <p className="p-6 text-sm text-muted-foreground">No reusable forms yet.</p>}</div>
      {selectedForm ? <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4"><div className="flex items-center justify-between gap-3"><div><h2 className="font-bold">{selectedForm.name} responses</h2><p className="mt-1 text-xs text-muted-foreground">{submissions.length} submissions</p></div><button type="button" onClick={() => setSelectedForm(null)} className="text-xs font-semibold text-muted-foreground">Close</button></div>{submissions.length ? <div className="mt-4 space-y-3">{submissions.map((submission) => <article key={submission.id} className="rounded-xl border border-border bg-card p-3"><div className="flex justify-between text-xs"><strong>{submission.clientName || "Anonymous response"}</strong><span className="text-muted-foreground">{new Date(submission.submittedAt).toLocaleString()}</span></div><div className="mt-3 grid gap-2 sm:grid-cols-2">{selectedForm.fields.map((field) => <div key={field.id} className="text-sm"><p className="text-[11px] font-semibold text-muted-foreground">{field.label}</p><p className="mt-1">{String(submission.answers[field.id] ?? "—")}</p></div>)}</div></article>)}</div> : <p className="mt-4 text-sm text-muted-foreground">No submissions yet.</p>}</div> : null}
    </section>
  );
}
