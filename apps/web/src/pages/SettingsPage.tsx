import type { InvoiceSettings } from "@centralee/shared";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiGet, apiPatch } from "../lib/apiClient";

const emptySettings: InvoiceSettings = {
  businessName: "",
  contactName: "",
  email: "",
  phone: "",
  address: "",
  legalName: "",
  worksSolo: false,
  currency: "INR",
  invoicePrefix: "INV",
  defaultDueDays: 7,
  defaultNotes: "",
  paymentMethods: [],
  taxRates: [],
  meetingBookingEnabled: false,
  meetingAvailability: []
};

export function SettingsPage() {
  const { token, firebaseUser } = useAuth();
  const [settings, setSettings] = useState<InvoiceSettings>(emptySettings);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const hasGoogleProvider = firebaseUser ? firebaseUser.providerData.some((provider) => provider.providerId === "google.com") : true;

  useEffect(() => {
    if (!token) {
      return;
    }

    apiGet<InvoiceSettings>("/v1/settings", token)
      .then((response) => {
        setSettings({
          ...emptySettings,
          ...response,
          paymentMethods: response.paymentMethods ?? [],
          taxRates: response.taxRates ?? [],
          meetingAvailability: response.meetingAvailability ?? []
        });
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load settings."));
  }, [token]);

  const metrics = useMemo(
    () => ({
      paymentMethods: settings.paymentMethods.length,
      taxRates: settings.taxRates.length
    }),
    [settings.paymentMethods.length, settings.taxRates.length]
  );

  function updateField<Key extends keyof InvoiceSettings>(key: Key, value: InvoiceSettings[Key]) {
    setSettings((current) => ({ ...current, [key]: value }));
  }

  function updatePaymentMethod(index: number, key: keyof InvoiceSettings["paymentMethods"][number], value: string) {
    setSettings((current) => ({
      ...current,
      paymentMethods: current.paymentMethods.map((method, methodIndex) =>
        methodIndex === index ? { ...method, [key]: value } : method
      )
    }));
  }

  function updateTaxRate(index: number, key: keyof InvoiceSettings["taxRates"][number], value: string | number) {
    setSettings((current) => ({
      ...current,
      taxRates: current.taxRates.map((rate, rateIndex) =>
        rateIndex === index ? { ...rate, [key]: value } : rate
      )
    }));
  }

  function updateMeetingAvailability(index: number, key: keyof InvoiceSettings["meetingAvailability"][number], value: string) {
    setSettings((current) => ({
      ...current,
      meetingAvailability: current.meetingAvailability.map((window, windowIndex) =>
        windowIndex === index ? { ...window, [key]: value } : window
      )
    }));
  }

  function addPaymentMethod() {
    setSettings((current) => ({
      ...current,
      paymentMethods: [
        ...current.paymentMethods,
        {
          id: `pm_${crypto.randomUUID()}`,
          label: "",
          type: "other",
          details: ""
        }
      ]
    }));
  }

  function addTaxRate() {
    setSettings((current) => ({
      ...current,
      taxRates: [
        ...current.taxRates,
        {
          id: `tax_${crypto.randomUUID()}`,
          label: "",
          rate: 0
        }
      ]
    }));
  }

  function addAvailabilityWindow() {
    setSettings((current) => ({
      ...current,
      meetingAvailability: [
        ...current.meetingAvailability,
        {
          id: `avail_${crypto.randomUUID()}`,
          day: "monday",
          startTime: "10:00",
          endTime: "18:00"
        }
      ]
    }));
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      return;
    }

    setError("");
    setStatus("");

    try {
      const saved = await apiPatch<InvoiceSettings>("/v1/settings", settings, token);
      setSettings({
        ...emptySettings,
        ...saved,
        paymentMethods: saved.paymentMethods ?? [],
        taxRates: saved.taxRates ?? [],
        meetingAvailability: saved.meetingAvailability ?? []
      });
      setStatus("Settings saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save settings.");
    }
  }

  return (
    <section className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Centralee</p>
        <h2 className="mt-2 text-3xl font-semibold">Settings</h2>
        <p className="mt-3 max-w-3xl text-neutral-600">
          Manage reusable billing details, invoice defaults, tax labels, and the payment methods invoices can expose.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Payment methods</p>
          <p className="mt-3 text-2xl font-semibold">{metrics.paymentMethods}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Tax defaults</p>
          <p className="mt-3 text-2xl font-semibold">{metrics.taxRates}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Default due days</p>
          <p className="mt-3 text-2xl font-semibold">{settings.defaultDueDays}</p>
        </div>
      </div>

      <form className="grid gap-4 rounded-md border border-line bg-white p-4" onSubmit={saveSettings}>
        <div>
          <h3 className="text-lg font-semibold">Billing profile</h3>
          <p className="mt-1 text-sm text-neutral-500">
            These values prefill invoices, but every invoice can still be edited before it is saved or sent.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <label className="grid gap-2 text-sm">
            <span>Legal name</span>
            <input aria-label="Legal name" className="rounded border border-line px-3 py-2" onChange={(event) => updateField("legalName", event.target.value)} value={settings.legalName ?? ""} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Business name</span>
            <input aria-label="Business name" className="rounded border border-line px-3 py-2" onChange={(event) => updateField("businessName", event.target.value)} value={settings.businessName ?? ""} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Contact name</span>
            <input aria-label="Contact name" className="rounded border border-line px-3 py-2" onChange={(event) => updateField("contactName", event.target.value)} value={settings.contactName ?? ""} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Billing email</span>
            <input aria-label="Billing email" className="rounded border border-line px-3 py-2" onChange={(event) => updateField("email", event.target.value)} type="email" value={settings.email ?? ""} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Phone</span>
            <input aria-label="Phone" className="rounded border border-line px-3 py-2" onChange={(event) => updateField("phone", event.target.value)} value={settings.phone ?? ""} />
          </label>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            aria-label="I work alone"
            checked={settings.worksSolo}
            onChange={(event) => updateField("worksSolo", event.target.checked)}
            type="checkbox"
          />
          <span>I work alone</span>
        </label>

        <label className="grid gap-2 text-sm">
          <span>Address</span>
          <textarea aria-label="Address" className="rounded border border-line px-3 py-2" onChange={(event) => updateField("address", event.target.value)} value={settings.address ?? ""} />
        </label>

        <div className="grid gap-3 md:grid-cols-4">
          <label className="grid gap-2 text-sm">
            <span>Currency</span>
            <input aria-label="Currency" className="rounded border border-line px-3 py-2" maxLength={3} onChange={(event) => updateField("currency", event.target.value.toUpperCase())} value={settings.currency} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Invoice prefix</span>
            <input aria-label="Invoice prefix" className="rounded border border-line px-3 py-2" onChange={(event) => updateField("invoicePrefix", event.target.value)} value={settings.invoicePrefix} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Default due days</span>
            <input aria-label="Default due days" className="rounded border border-line px-3 py-2" min="0" onChange={(event) => updateField("defaultDueDays", Number(event.target.value) || 0)} type="number" value={settings.defaultDueDays} />
          </label>
        </div>

        <label className="grid gap-2 text-sm">
          <span>Default notes</span>
          <textarea aria-label="Default notes" className="rounded border border-line px-3 py-2" onChange={(event) => updateField("defaultNotes", event.target.value)} value={settings.defaultNotes ?? ""} />
        </label>

        <div className="grid gap-3 rounded border border-line p-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h4 className="font-medium">Payment methods</h4>
              <p className="text-sm text-neutral-500">These methods are available for selection on each invoice.</p>
            </div>
            <button className="rounded border border-line px-3 py-2 text-sm" onClick={addPaymentMethod} type="button">
              Add payment method
            </button>
          </div>

          {settings.paymentMethods.map((method, index) => (
            <div className="grid gap-3 md:grid-cols-3" key={method.id}>
              <label className="grid gap-2 text-sm">
                <span>Payment method label</span>
                <input aria-label="Payment method label" className="rounded border border-line px-3 py-2" onChange={(event) => updatePaymentMethod(index, "label", event.target.value)} value={method.label} />
              </label>
              <label className="grid gap-2 text-sm">
                <span>Payment method type</span>
                <select aria-label="Payment method type" className="rounded border border-line px-3 py-2" onChange={(event) => updatePaymentMethod(index, "type", event.target.value)} value={method.type}>
                  <option value="bank_transfer">Bank transfer</option>
                  <option value="upi">UPI</option>
                  <option value="paypal">PayPal</option>
                  <option value="card">Card</option>
                  <option value="cash">Cash</option>
                  <option value="other">Other</option>
                </select>
              </label>
              <label className="grid gap-2 text-sm">
                <span>Payment method details</span>
                <input aria-label="Payment method details" className="rounded border border-line px-3 py-2" onChange={(event) => updatePaymentMethod(index, "details", event.target.value)} value={method.details} />
              </label>
            </div>
          ))}
        </div>

        <div className="grid gap-3 rounded border border-line p-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h4 className="font-medium">Tax defaults</h4>
              <p className="text-sm text-neutral-500">Reusable labels and rates that invoices can snapshot at creation time.</p>
            </div>
            <button className="rounded border border-line px-3 py-2 text-sm" onClick={addTaxRate} type="button">
              Add tax rate
            </button>
          </div>

          {settings.taxRates.map((rate, index) => (
            <div className="grid gap-3 md:grid-cols-2" key={rate.id}>
              <label className="grid gap-2 text-sm">
                <span>Tax label</span>
                <input aria-label="Tax label" className="rounded border border-line px-3 py-2" onChange={(event) => updateTaxRate(index, "label", event.target.value)} value={rate.label} />
              </label>
              <label className="grid gap-2 text-sm">
                <span>Tax rate</span>
                <input aria-label="Tax rate" className="rounded border border-line px-3 py-2" min="0" onChange={(event) => updateTaxRate(index, "rate", Number(event.target.value) || 0)} type="number" value={rate.rate} />
              </label>
            </div>
          ))}
        </div>

        <div className="grid gap-3 rounded border border-line p-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h4 className="font-medium">Meeting availability</h4>
              <p className="text-sm text-neutral-500">Choose when clients can request meetings from the project portal.</p>
            </div>
            <button className="rounded border border-line px-3 py-2 text-sm" onClick={addAvailabilityWindow} type="button">
              Add availability window
            </button>
          </div>

          {!hasGoogleProvider ? (
            <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              Add a Google login to enable meetings and automatic Google Meet scheduling.
            </p>
          ) : null}

          <label className="flex items-center gap-2 text-sm">
            <input
              aria-label="Enable meeting booking"
              checked={settings.meetingBookingEnabled}
              disabled={!hasGoogleProvider}
              onChange={(event) => updateField("meetingBookingEnabled", event.target.checked)}
              type="checkbox"
            />
            <span>Enable meeting booking</span>
          </label>

          {settings.meetingAvailability.map((window, index) => (
            <div className="grid gap-3 md:grid-cols-3" key={window.id}>
              <label className="grid gap-2 text-sm">
                <span>Meeting day</span>
                <select aria-label="Meeting day" className="rounded border border-line px-3 py-2" onChange={(event) => updateMeetingAvailability(index, "day", event.target.value)} value={window.day}>
                  <option value="monday">Monday</option>
                  <option value="tuesday">Tuesday</option>
                  <option value="wednesday">Wednesday</option>
                  <option value="thursday">Thursday</option>
                  <option value="friday">Friday</option>
                  <option value="saturday">Saturday</option>
                  <option value="sunday">Sunday</option>
                </select>
              </label>
              <label className="grid gap-2 text-sm">
                <span>Start time</span>
                <input aria-label="Start time" className="rounded border border-line px-3 py-2" onChange={(event) => updateMeetingAvailability(index, "startTime", event.target.value)} type="time" value={window.startTime} />
              </label>
              <label className="grid gap-2 text-sm">
                <span>End time</span>
                <input aria-label="End time" className="rounded border border-line px-3 py-2" onChange={(event) => updateMeetingAvailability(index, "endTime", event.target.value)} type="time" value={window.endTime} />
              </label>
            </div>
          ))}
        </div>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {status ? <p className="text-sm text-green-700">{status}</p> : null}

        <div className="flex justify-end">
          <button className="rounded bg-accent px-4 py-2 text-sm font-medium text-white" type="submit">
            Save settings
          </button>
        </div>
      </form>
    </section>
  );
}
