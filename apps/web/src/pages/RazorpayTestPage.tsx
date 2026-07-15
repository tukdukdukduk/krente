import { useState } from "react";
import { CheckCircle2, CreditCard, XCircle } from "lucide-react";
import { launchRazorpayTestCheckout } from "../billing/checkout";
import { Button } from "../components/ui/button";
import { useAuth } from "../auth/AuthProvider";

export function RazorpayTestPage() {
  const { token } = useAuth();
  const [status, setStatus] = useState<"idle" | "opening" | "verified">("idle");
  const [error, setError] = useState("");

  async function start() {
    if (!token) { setError("Sign in before running the Razorpay test."); return; }
    setError("");
    setStatus("opening");
    try {
      await launchRazorpayTestCheckout({
        token,
        onSuccess: () => setStatus("verified"),
        onError: (message) => { setError(message); setStatus("idle"); },
        onDismiss: () => setStatus("idle")
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not start the test payment.");
      setStatus("idle");
    }
  }

  return <main className="grid min-h-screen place-items-center bg-[#f5f7f2] px-5 text-[#10231d]">
    <section className="w-full max-w-md rounded-2xl border border-[#d8dbd4] bg-white p-7 shadow-sm">
      <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#0b3429] text-[#d8f06f]"><CreditCard className="h-5 w-5" /></span>
      <p className="mt-6 text-xs font-bold uppercase tracking-[0.16em] text-[#52635d]">Development only</p>
      <h1 className="mt-2 text-2xl font-bold tracking-[-0.03em]">Verify Razorpay Checkout</h1>
      <p className="mt-3 text-sm leading-6 text-[#52635d]">Creates a ₹1 test order, opens Razorpay Standard Checkout, then verifies its signature on the Worker.</p>
      {status === "verified" ? <p className="mt-6 flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-700"><CheckCircle2 className="h-4 w-4" />Payment signature verified.</p> : <Button className="mt-6 w-full" isLoading={status === "opening"} onClick={start}><CreditCard className="h-4 w-4" />Pay ₹1 test amount</Button>}
      {error && <p className="mt-4 flex gap-2 rounded-xl bg-rose-50 p-4 text-sm text-rose-700"><XCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}</p>}
    </section>
  </main>;
}
