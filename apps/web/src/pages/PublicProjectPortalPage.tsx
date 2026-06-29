import { FormEvent, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { apiGet, apiPost } from "../lib/apiClient";

type PublicProjectPortalData = {
  projectId: string;
  projectName: string;
  projectSlug: string;
  clientName?: string;
  meetingBookingEnabled: boolean;
  meetingAvailability: Array<{
    id: string;
    day: string;
    startTime: string;
    endTime: string;
  }>;
  workspaceTimeZone: string;
};

export function PublicProjectPortalPage() {
  const { username = "", projectSlug = "" } = useParams();
  const [project, setProject] = useState<PublicProjectPortalData | null>(null);
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [requestedStart, setRequestedStart] = useState("");
  const [requestedEnd, setRequestedEnd] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!username || !projectSlug) {
      return;
    }

    apiGet<PublicProjectPortalData>(`/v1/public/projects/${username}/${projectSlug}`)
      .then(setProject)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load this project portal."));
  }, [projectSlug, username]);

  async function requestMeeting(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!username || !projectSlug) {
      return;
    }

    setError("");
    setStatus("");

    try {
      await apiPost(`/v1/public/projects/${username}/${projectSlug}/meetings`, {
        clientName,
        clientEmail,
        requestedStartAt: new Date(requestedStart).toISOString(),
        requestedEndAt: new Date(requestedEnd).toISOString(),
        requestedTimezone: project?.workspaceTimeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
      });
      setStatus("Request received. The freelancer will confirm this meeting by email.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not request this meeting.");
    }
  }

  return (
    <main className="min-h-screen bg-paper px-5 py-10 text-ink">
      <section className="mx-auto max-w-4xl space-y-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Project portal</p>
          <h1 className="mt-2 text-3xl font-semibold">{project?.projectName ?? "Loading project..."}</h1>
          <p className="mt-3 max-w-2xl text-neutral-600">
            Request a meeting with the freelancer for this project. Requests stay pending until the freelancer confirms them.
          </p>
        </div>

        {project ? (
          <div className="rounded-md border border-line bg-white p-4">
            <h2 className="text-lg font-semibold">Availability</h2>
            <p className="mt-1 text-sm text-neutral-500">Timezone: {project.workspaceTimeZone}</p>
            <div className="mt-4 space-y-2 text-sm">
              {project.meetingAvailability.map((window) => (
                <div className="rounded border border-line px-3 py-2" key={window.id}>
                  {window.day} · {window.startTime} to {window.endTime}
                </div>
              ))}
              {project.meetingAvailability.length === 0 ? (
                <p className="text-neutral-500">Meeting windows have not been configured yet.</p>
              ) : null}
            </div>
          </div>
        ) : null}

        {project?.meetingBookingEnabled ? (
          <form className="grid gap-4 rounded-md border border-line bg-white p-4" onSubmit={requestMeeting}>
            <div>
              <h2 className="text-lg font-semibold">Request a meeting</h2>
              <p className="mt-1 text-sm text-neutral-500">
                Meetings must be at least 15 minutes, at most 2 hours, and requested at least 1 hour in advance.
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <label className="grid gap-2 text-sm">
                <span>Client name</span>
                <input aria-label="Client name" className="rounded border border-line px-3 py-2" onChange={(event) => setClientName(event.target.value)} required value={clientName} />
              </label>
              <label className="grid gap-2 text-sm">
                <span>Client email</span>
                <input aria-label="Client email" className="rounded border border-line px-3 py-2" onChange={(event) => setClientEmail(event.target.value)} required type="email" value={clientEmail} />
              </label>
              <label className="grid gap-2 text-sm">
                <span>Requested start</span>
                <input aria-label="Requested start" className="rounded border border-line px-3 py-2" onChange={(event) => setRequestedStart(event.target.value)} required type="datetime-local" value={requestedStart} />
              </label>
              <label className="grid gap-2 text-sm">
                <span>Requested end</span>
                <input aria-label="Requested end" className="rounded border border-line px-3 py-2" onChange={(event) => setRequestedEnd(event.target.value)} required type="datetime-local" value={requestedEnd} />
              </label>
            </div>

            {error ? <p className="text-sm text-red-600">{error}</p> : null}
            {status ? <p className="text-sm text-green-700">{status}</p> : null}

            <div className="flex justify-end">
              <button className="rounded bg-accent px-4 py-2 text-sm font-medium text-white" type="submit">
                Request meeting
              </button>
            </div>
          </form>
        ) : (
          <div className="rounded-md border border-line bg-white p-4">
            <h2 className="text-lg font-semibold">Meeting requests are not enabled</h2>
            <p className="mt-1 text-sm text-neutral-500">
              This freelancer has not opened booking for this project yet. Check back later or reach out directly.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
