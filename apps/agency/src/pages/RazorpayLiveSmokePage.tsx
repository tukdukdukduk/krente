import { useState } from "react";
import { CheckCircle2, CreditCard, XCircle, AlertTriangle } from "lucide-react";
import { launchRazorpayLiveSmokeCheckout } from "../billing/checkout";
import type { RazorpayLiveSmokeResult } from "../billing/checkout";
import { Button } from "../components/ui/button";
import { useAuth } from "../auth/AuthProvider";

export function RazorpayLiveSmokePage() {
  const { token, firebaseUser } = useAuth();
  const [status, setStatus] = useState<"idle" | "opening" | "verified">("idle");
  const [result, setResult] = useState<RazorpayLiveSmokeResult | null>(null);
  const [error, setError] = useState("");

  async function start() {
    if (!token) { setError("Sign in before running the live smoke test."); return; }
    setError("");
    setResult(null);
    setStatus("opening");
    try {
      await launchRazorpayLiveSmokeCheckout({
        token,
        email: firebaseUser?.email ?? undefined,
        onSuccess: (res) => { setResult(res); setStatus("verified"); },
        onError: (message) => { setError(message); setStatus("idle"); },
        onDismiss: () => setStatus("idle"),
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not start the live smoke test.");
      setStatus("idle");
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#f5f7f2] px-5 text-[#10231d]">
      <section className="w-full max-w-md rounded-2xl border border-[#d8dbd4] bg-white p-7 shadow-sm">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#0b3429] text-[#d8f06f]">
          <CreditCard className="h-5 w-5" />
        </span>

        <p className="mt-6 text-xs font-bold uppercase tracking-[0.16em] text-[#52635d]">Admin only · Live mode</p>
        <h1 className="mt-2 text-2xl font-bold tracking-[-0.03em]">Razorpay Live Smoke Test</h1>
        <p className="mt-3 text-sm leading-6 text-[#52635d]">
          Creates a real ₹10/year subscription using your live Razorpay key, opens the checkout, then verifies the signature and auto-schedules cancellation at cycle end.
        </p>

        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p className="text-sm text-amber-700">
              <strong>Real money.</strong> This charges ₹10 to the UPI/card you enter. The subscription will be cancelled automatically after the smoke test completes.
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-1 rounded-xl border border-[#d8dbd4] bg-[#f9faf7] p-4 text-xs text-[#52635d]">
          <p><span className="font-semibold text-[#10231d]">Plan ID:</span> plan_TDiDUvFgUHR7a3</p>
          <p><span className="font-semibold text-[#10231d]">Amount:</span> ₹10.00 / year</p>
          <p><span className="font-semibold text-[#10231d]">Mode:</span> Live</p>
        </div>

        {status === "verified" ? (
          <div className="mt-6 space-y-3">
            <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Payment verified. Live Razorpay checkout works correctly.
            </p>
            {result && (
              <p className="rounded-xl bg-[#f0f5ee] p-3 text-xs text-[#52635d]">
                Cancellation scheduled: <strong className="text-[#10231d]">{result.cancellationScheduled ? "Yes" : "No — cancel manually in Razorpay dashboard"}</strong>
              </p>
            )}
            <Button className="mt-2 w-full" onClick={() => { setStatus("idle"); setResult(null); }}>
              Run again
            </Button>
          </div>
        ) : (
          <Button className="mt-6 w-full" isLoading={status === "opening"} onClick={start}>
            <CreditCard className="h-4 w-4" />
            Pay ₹10 live amount
          </Button>
        )}

        {error && (
          <p className="mt-4 flex gap-2 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </p>
        )}
      </section>
    </main>
  );
}
