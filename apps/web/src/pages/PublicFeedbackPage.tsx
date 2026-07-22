import { FormEvent, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { BrandMark } from "../components/BrandMark";
import { Button } from "../components/ui/button";
import { apiGet, apiPost } from "../lib/apiClient";
import { CheckCircle2, Clock, Star } from "lucide-react";

type FeedbackContext = { clientName: string; projectName?: string; senderName: string; status: string };

export function PublicFeedbackPage() {
  const { workspaceId = "", token = "" } = useParams();
  const [context, setContext] = useState<FeedbackContext | null>(null);
  const [rating, setRating] = useState(0);
  const [whatWentWell, setWhatWentWell] = useState("");
  const [whatCouldImprove, setWhatCouldImprove] = useState("");
  const [testimonial, setTestimonial] = useState("");
  const [testimonialPermission, setTestimonialPermission] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!workspaceId || !token) return;
    apiGet<FeedbackContext>(`/v1/public/feedback/${workspaceId}/${token}`)
      .then((data) => { setContext(data); if (data.status === "responded") setSubmitted(true); })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not open this feedback form."));
  }, [token, workspaceId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rating || !whatWentWell.trim()) {
      setError("Please choose a rating and tell us what went well.");
      return;
    }
    setError("");
    setIsSubmitting(true);
    try {
      await apiPost(`/v1/public/feedback/${workspaceId}/${token}`, { rating, whatWentWell, whatCouldImprove, testimonial, testimonialPermission });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit feedback.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-[100dvh] bg-[#031713] px-4 py-8 text-[#10231D] sm:py-14">
      <div className="mx-auto max-w-xl">
        <header className="mb-6 flex items-center gap-3 text-[#FFFEF8]">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-[#15513F]"><BrandMark className="h-6 w-6" /></span>
          <div><p className="text-sm font-semibold">Centralee</p><p className="text-xs text-[#A8D9BF]">Client feedback</p></div>
        </header>
        <section className="rounded-2xl border border-[#D7D6CE] bg-[#FFFEF8] p-6 shadow-xl sm:p-8">
          {!context && !error ? <div className="flex items-center gap-3 text-sm text-[#617069]"><Clock className="h-5 w-5" />Opening feedback form…</div> : null}
          {error ? <><h1 className="text-2xl font-bold">This feedback form is unavailable</h1><p className="mt-3 text-sm leading-6 text-[#617069]">{error}</p></> : null}
          {context && !submitted ? (
            <>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#617069]">A quick request</p>
              <h1 className="mt-3 text-3xl font-bold tracking-[-0.04em]">How did we do?</h1>
              <p className="mt-3 text-sm leading-6 text-[#617069]">Hi {context.clientName}, {context.senderName} would love to hear your thoughts{context.projectName ? ` about ${context.projectName}` : ""}.</p>
              <form className="mt-7 space-y-5" onSubmit={submit}>
                <fieldset><legend className="text-sm font-semibold">Overall satisfaction</legend><div className="mt-3 flex gap-2" aria-label="Rating from 1 to 5">
                  {[1, 2, 3, 4, 5].map((value) => <button key={value} type="button" aria-label={`${value} star${value === 1 ? "" : "s"}`} aria-pressed={rating === value} onClick={() => setRating(value)} className={`grid h-11 w-11 place-items-center rounded-lg border ${rating >= value ? "border-[#0B3429] bg-[#D8F06F] text-[#0B3429]" : "border-[#D7D6CE] text-[#9CA8A2]"}`}><Star className="h-5 w-5" fill={rating >= value ? "currentColor" : "none"} /></button>)}
                </div></fieldset>
                <label className="block text-sm font-semibold">What went well?<textarea required value={whatWentWell} onChange={(event) => setWhatWentWell(event.target.value)} rows={4} className="mt-2 w-full rounded-lg border border-[#D7D6CE] bg-white px-3 py-2 text-sm font-normal outline-none focus:border-[#0B3429]" /></label>
                <label className="block text-sm font-semibold">What could we improve?<textarea value={whatCouldImprove} onChange={(event) => setWhatCouldImprove(event.target.value)} rows={4} className="mt-2 w-full rounded-lg border border-[#D7D6CE] bg-white px-3 py-2 text-sm font-normal outline-none focus:border-[#0B3429]" /></label>
                <label className="block text-sm font-semibold">Optional testimonial<textarea value={testimonial} onChange={(event) => setTestimonial(event.target.value)} rows={3} className="mt-2 w-full rounded-lg border border-[#D7D6CE] bg-white px-3 py-2 text-sm font-normal outline-none focus:border-[#0B3429]" /></label>
                <label className="flex items-start gap-2 text-xs leading-5 text-[#617069]"><input type="checkbox" checked={testimonialPermission} onChange={(event) => setTestimonialPermission(event.target.checked)} className="mt-1" />You may use my testimonial publicly.</label>
                <Button type="submit" className="w-full" isLoading={isSubmitting}>Send feedback</Button>
              </form>
            </>
          ) : null}
          {submitted ? <div className="py-8 text-center"><CheckCircle2 className="mx-auto h-12 w-12 text-[#0B3429]" /><h1 className="mt-4 text-2xl font-bold">Thank you for the feedback</h1><p className="mt-3 text-sm leading-6 text-[#617069]">Your response has been shared with {context?.senderName ?? "the freelancer"}.</p></div> : null}
        </section>
      </div>
    </main>
  );
}
