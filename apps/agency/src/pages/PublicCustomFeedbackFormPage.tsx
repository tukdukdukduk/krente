import type { FeedbackFormField } from "@centralee/shared";
import { FormEvent, useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { BrandMark } from "../components/BrandMark";
import { Button } from "../components/ui/button";
import { apiGet, apiPost } from "../lib/apiClient";
import { CheckCircle2, Clock3 } from "lucide-react";

type PublicForm = { name: string; description?: string; fields: FeedbackFormField[] };

export function PublicCustomFeedbackFormPage() {
  const { workspaceId = "", token = "" } = useParams();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState<PublicForm | null>(null);
  const [answers, setAnswers] = useState<Record<string, string | number>>({});
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!workspaceId || !token) return;
    apiGet<PublicForm>(`/v1/public/feedback-forms/${workspaceId}/${token}`)
      .then(setForm)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not open this form."));
  }, [token, workspaceId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      await apiPost(`/v1/public/feedback-forms/${workspaceId}/${token}`, { clientId: searchParams.get("clientId") || undefined, answers });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit this form.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return <main className="min-h-[100dvh] bg-[#031713] px-4 py-8 text-[#10231D] sm:py-14"><div className="mx-auto max-w-xl"><header className="mb-6 flex items-center gap-3 text-[#FFFEF8]"><span className="grid h-10 w-10 place-items-center rounded-lg bg-[#15513F]"><BrandMark className="h-6 w-6" /></span><div><p className="text-sm font-semibold">Centralee</p><p className="text-xs text-[#A8D9BF]">Feedback form</p></div></header><section className="rounded-2xl border border-[#D7D6CE] bg-[#FFFEF8] p-6 shadow-xl sm:p-8">{!form && !error ? <div className="flex items-center gap-3 text-sm text-[#617069]"><Clock3 className="h-5 w-5" />Opening form…</div> : null}{error ? <><h1 className="text-2xl font-bold">This form is unavailable</h1><p className="mt-3 text-sm leading-6 text-[#617069]">{error}</p></> : null}{form && !submitted ? <><h1 className="text-3xl font-bold tracking-[-0.04em]">{form.name}</h1>{form.description ? <p className="mt-3 text-sm leading-6 text-[#617069]">{form.description}</p> : null}<form onSubmit={submit} className="mt-7 space-y-5">{form.fields.map((field) => <label key={field.id} className="block text-sm font-semibold">{field.label}{field.type === "rating" ? <span className="mt-2 flex gap-2">{[1, 2, 3, 4, 5].map((value) => <button key={value} type="button" aria-label={`${value} out of 5`} onClick={() => setAnswers((current) => ({ ...current, [field.id]: value }))} className={`grid h-10 w-10 place-items-center rounded-lg border text-sm ${Number(answers[field.id]) >= value ? "border-[#0B3429] bg-[#D8F06F]" : "border-[#D7D6CE]"}`}>{value}</button>)}</span> : <textarea required={field.required} rows={field.type === "long_text" ? 5 : 3} value={String(answers[field.id] ?? "")} onChange={(event) => setAnswers((current) => ({ ...current, [field.id]: event.target.value }))} className="mt-2 w-full rounded-lg border border-[#D7D6CE] bg-white px-3 py-2 text-sm font-normal outline-none focus:border-[#0B3429]" />}</label>)}<Button type="submit" className="w-full" isLoading={isSubmitting}>Submit response</Button></form></> : null}{submitted ? <div className="py-8 text-center"><CheckCircle2 className="mx-auto h-12 w-12 text-[#0B3429]" /><h1 className="mt-4 text-2xl font-bold">Response received</h1><p className="mt-3 text-sm leading-6 text-[#617069]">Thanks for taking the time to share your thoughts.</p></div> : null}</section></div></main>;
}
