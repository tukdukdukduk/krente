import type { InvoiceSettings } from "@centralee/shared";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiGet, apiPatch } from "../lib/apiClient";
import {
  COUNTRY_CODES,
  isValidEmail,
  isValidPhoneNumber,
  isValidUpiId,
  isValidPaypal,
  isValidName,
  sanitizePersonNameInput,
  sanitizePhoneInput,
  blockNonNumericKeystrokes
} from "../lib/inputValidation";
import { Button } from "../components/ui/button";
import { LockedFeature } from "../components/billing/LockedFeature";
import {
  Building2,
  CreditCard,
  Receipt,
  Calendar,
  Sparkles,
  Save,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  AlertCircle
} from "lucide-react";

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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [phoneCountryCode, setPhoneCountryCode] = useState("+91");

  const hasGoogleProvider = firebaseUser
    ? firebaseUser.providerData.some((provider) => provider.providerId === "google.com")
    : true;

  useEffect(() => {
    if (!token) return;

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

  function removePaymentMethod(index: number) {
    if (!window.confirm("Are you sure you want to delete this?")) return;
    setSettings((current) => ({
      ...current,
      paymentMethods: current.paymentMethods.filter((_, methodIndex) => methodIndex !== index)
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

  function removeTaxRate(index: number) {
    if (!window.confirm("Are you sure you want to delete this?")) return;
    setSettings((current) => ({
      ...current,
      taxRates: current.taxRates.filter((_, rateIndex) => rateIndex !== index)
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

  const WEEKDAYS = [
  { key: "monday", label: "Monday", short: "Mon" },
  { key: "tuesday", label: "Tuesday", short: "Tue" },
  { key: "wednesday", label: "Wednesday", short: "Wed" },
  { key: "thursday", label: "Thursday", short: "Thu" },
  { key: "friday", label: "Friday", short: "Fri" },
  { key: "saturday", label: "Saturday", short: "Sat" },
  { key: "sunday", label: "Sunday", short: "Sun" }
] as const;

  function toggleDayAvailability(dayKey: string) {
    setSettings((current) => {
      const exists = current.meetingAvailability.some((w) => w.day === dayKey);
      if (exists) {
        return {
          ...current,
          meetingAvailability: current.meetingAvailability.filter((w) => w.day !== dayKey)
        };
      } else {
        return {
          ...current,
          meetingAvailability: [
            ...current.meetingAvailability,
            {
              id: `avail_${crypto.randomUUID()}`,
              day: dayKey as any,
              startTime: "10:00",
              endTime: "18:00"
            }
          ]
        };
      }
    });
  }

  function applyWeekdaysPreset() {
    const defaultDays = ["monday", "tuesday", "wednesday", "thursday", "friday"];
    setSettings((current) => ({
      ...current,
      meetingAvailability: defaultDays.map((day) => {
        const existing = current.meetingAvailability.find((w) => w.day === day);
        return {
          id: existing?.id ?? `avail_${crypto.randomUUID()}`,
          day: day as any,
          startTime: existing?.startTime ?? "10:00",
          endTime: existing?.endTime ?? "18:00"
        };
      })
    }));
  }

  function applyEverydayPreset() {
    setSettings((current) => ({
      ...current,
      meetingAvailability: WEEKDAYS.map((wDay) => {
        const existing = current.meetingAvailability.find((w) => w.day === wDay.key);
        return {
          id: existing?.id ?? `avail_${crypto.randomUUID()}`,
          day: wDay.key as any,
          startTime: existing?.startTime ?? "10:00",
          endTime: existing?.endTime ?? "18:00"
        };
      })
    }));
  }

  function clearAllAvailability() {
    setSettings((current) => ({
      ...current,
      meetingAvailability: []
    }));
  }

  function updateDayTime(dayKey: string, key: "startTime" | "endTime", value: string) {
    setSettings((current) => ({
      ...current,
      meetingAvailability: current.meetingAvailability.map((w) =>
        w.day === dayKey ? { ...w, [key]: value } : w
      )
    }));
  }

  function copyTimesToAll(startTime: string, endTime: string) {
    setSettings((current) => ({
      ...current,
      meetingAvailability: current.meetingAvailability.map((w) => ({
        ...w,
        startTime,
        endTime
      }))
    }));
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;

    setError("");
    setStatus("");
    setIsSubmitting(true);

    const cleanedPayload: InvoiceSettings = {
      ...settings,
      email: settings.email && settings.email.trim() ? settings.email.trim() : undefined,
      paymentMethods: settings.paymentMethods.filter((pm) => pm.label.trim() !== "" && pm.details.trim() !== ""),
      taxRates: settings.taxRates.filter((tr) => tr.label.trim() !== "")
    };

    try {
      const saved = await apiPatch<InvoiceSettings>("/v1/settings", cleanedPayload, token);
      setSettings({
        ...emptySettings,
        ...saved,
        paymentMethods: saved.paymentMethods ?? [],
        taxRates: saved.taxRates ?? [],
        meetingAvailability: saved.meetingAvailability ?? []
      });
      setStatus("Settings saved successfully!");
      setTimeout(() => setStatus(""), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save settings.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="space-y-8 pb-16">
      {/* Header & Main Save Trigger */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-6" data-tour="settings-header">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
              <Sparkles className="h-3 w-3" /> System
            </span>
          </div>
          <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">Workspace settings</h2>
          <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
            Set the defaults that keep your documents, payments, and client scheduling consistent.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            data-tour="settings-save"
            form="settings-form"
            type="submit"
            disabled={isSubmitting}
            isLoading={isSubmitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-md hover:bg-primary/90 transition-all duration-200 active:scale-95 disabled:opacity-50"
          >
            {!isSubmitting && <Save className="h-4 w-4" />}
            Save Settings
          </Button>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError("")} className="text-rose-500 hover:text-rose-700">
            <XCircle className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {status ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 flex items-center justify-between animate-in fade-in">
          <span className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" /> {status}
          </span>
          <button onClick={() => setStatus("")} className="text-emerald-500 hover:text-emerald-700">
            <XCircle className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* 4 Primary Executive KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Payment Methods</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
              <CreditCard className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tracking-tight text-foreground">{metrics.paymentMethods}</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Active collection channels</p>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Tax Defaults</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600">
              <Receipt className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tracking-tight text-foreground">{metrics.taxRates}</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Configured tax rates</p>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Default Due Days</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tracking-tight text-foreground">{settings.defaultDueDays} Days</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Invoice payment terms</p>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Google Integration</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
              <ShieldCheck className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className={`text-sm font-extrabold px-2.5 py-0.5 rounded-full ${hasGoogleProvider ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-amber-50 text-amber-700 border border-amber-200"}`}>
              {hasGoogleProvider ? "Google Meet Ready" : "Setup Required"}
            </span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Client scheduling sync</p>
        </div>
      </div>

      <form id="settings-form" className="space-y-8" onSubmit={saveSettings}>
        {/* SECTION 1: BILLING & BUSINESS PROFILE */}
        <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-5" data-tour="settings-profile">
          <div className="flex items-center justify-between border-b border-border/60 pb-4">
            <div>
              <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                <Building2 className="h-5 w-5 text-primary" /> Billing & Business Profile
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Primary business entity information prefilled on invoices and legal contracts.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="text-xs font-semibold text-foreground mb-1 block">Legal Business Name</label>
              <input
                value={settings.legalName ?? ""}
                onChange={(e) => updateField("legalName", e.target.value)}
                placeholder="e.g. Acme Legal Solutions Pvt Ltd"
                className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              {settings.legalName && /^\d+$/.test(settings.legalName.trim()) && (
                <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" /> Name cannot be purely numeric
                </p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground mb-1 block">Brand / Trading Name</label>
              <input
                value={settings.businessName ?? ""}
                onChange={(e) => updateField("businessName", e.target.value)}
                placeholder="e.g. Northstar Design"
                className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              {settings.businessName && /^\d+$/.test(settings.businessName.trim()) && (
                <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" /> Name cannot be purely numeric
                </p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground mb-1 block">Contact Name</label>
              <input
                value={settings.contactName ?? ""}
                onChange={(e) => updateField("contactName", sanitizePersonNameInput(e.target.value))}
                placeholder="e.g. Alex Rivera"
                className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              {settings.contactName && /^\d+$/.test(settings.contactName.trim()) && (
                <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" /> Name cannot be purely numeric
                </p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground mb-1 block">Billing Email</label>
              <input
                type="email"
                value={settings.email ?? ""}
                onChange={(e) => updateField("email", e.target.value)}
                placeholder="e.g. billing@acme.com"
                className={`w-full rounded-xl border bg-background px-3.5 py-2.5 text-xs text-foreground focus:outline-none focus:ring-2 ${
                  settings.email && !isValidEmail(settings.email)
                    ? "border-rose-300 focus:ring-rose-500/20"
                    : "border-input focus:ring-primary/20"
                }`}
              />
              {settings.email && !isValidEmail(settings.email) && (
                <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" /> Invalid email format (e.g. user@domain.com)
                </p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground mb-1 block">Phone Number</label>
              <div className="flex gap-2">
                <select
                  value={phoneCountryCode}
                  onChange={(e) => setPhoneCountryCode(e.target.value)}
                  className="rounded-xl border border-input bg-background px-2 py-2.5 text-xs font-semibold text-foreground focus:outline-none"
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={`${c.country}-${c.code}`} value={c.code}>
                      {c.flag} {c.code}
                    </option>
                  ))}
                </select>
                <input
                  type="tel"
                  value={settings.phone ?? ""}
                  inputMode="numeric"
                  pattern="[0-9]{7,15}"
                  onChange={(e) => updateField("phone", sanitizePhoneInput(e.target.value))}
                  placeholder="9876543210"
                  className={`w-full rounded-xl border bg-background px-3.5 py-2.5 text-xs text-foreground focus:outline-none focus:ring-2 ${
                    settings.phone && !isValidPhoneNumber(settings.phone)
                      ? "border-rose-300 focus:ring-rose-500/20"
                      : "border-input focus:ring-primary/20"
                  }`}
                />
              </div>
              {settings.phone && !isValidPhoneNumber(settings.phone) && (
                <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" /> Valid phone required (7-15 digits)
                </p>
              )}
            </div>

            <div className="flex items-center pt-5">
              <label className="flex items-center gap-2.5 text-xs font-semibold text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.worksSolo}
                  onChange={(e) => updateField("worksSolo", e.target.checked)}
                  className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                />
                <span>Independent Solo Operator / Freelancer</span>
              </label>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-foreground mb-1 block">Registered Business Address</label>
            <textarea
              rows={2}
              value={settings.address ?? ""}
              onChange={(e) => updateField("address", e.target.value)}
              placeholder="Full physical office address, tax registration, and city"
              className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>

        {/* SECTION 2: INVOICE & TAX DEFAULTS */}
        <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-border/60 pb-4">
            <div>
              <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                <Receipt className="h-5 w-5 text-blue-600" /> Invoice Defaults & Tax Rates
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Standard terms, invoice prefixes, tax rates, and default note presets.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="text-xs font-semibold text-foreground mb-1 block">Default Currency</label>
              <input
                maxLength={3}
                value={settings.currency}
                onChange={(e) => updateField("currency", e.target.value.toUpperCase())}
                placeholder="INR"
                className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-xs font-mono uppercase text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground mb-1 block">Invoice Prefix</label>
              <input
                value={settings.invoicePrefix}
                onChange={(e) => updateField("invoicePrefix", e.target.value)}
                placeholder="INV"
                className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-xs font-mono uppercase text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground mb-1 block">Default Due Days</label>
              <input
                type="number"
                min="0"
                onKeyDown={blockNonNumericKeystrokes}
                value={settings.defaultDueDays}
                onChange={(e) => updateField("defaultDueDays", Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-foreground mb-1 block">Default Terms & Payment Notes</label>
            <textarea
              rows={2}
              value={settings.defaultNotes ?? ""}
              onChange={(e) => updateField("defaultNotes", e.target.value)}
              placeholder="e.g. Payment due within 7 days. Late payments subject to 2% monthly interest fee."
              className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Tax Rates Sub-List */}
          <div className="rounded-xl border border-border/60 bg-muted/20 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-xs text-foreground flex items-center gap-1.5">
                <Receipt className="h-4 w-4 text-blue-600" /> Configured Tax Rates ({settings.taxRates.length})
              </h4>
              <button
                type="button"
                onClick={addTaxRate}
                className="inline-flex items-center gap-1 rounded-lg bg-background border border-border px-3 py-1 text-xs font-semibold text-foreground hover:bg-muted"
              >
                <Plus className="h-3.5 w-3.5" /> Add Tax Rate
              </button>
            </div>

            <div className="space-y-2">
              {settings.taxRates.map((rate, index) => (
                <div key={rate.id} className="grid gap-3 sm:grid-cols-2 items-center p-3 rounded-xl border border-border/60 bg-card text-xs">
                  <div>
                    <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">Tax Label</label>
                    <input
                      value={rate.label}
                      onChange={(e) => updateTaxRate(index, "label", e.target.value)}
                      placeholder="e.g. GST (18%) or VAT"
                      className="w-full rounded-lg border border-input bg-background px-3 py-1.5 text-xs text-foreground"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex-1">
                      <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">Tax Rate (%)</label>
                      <input
                        type="number"
                        min="0"
                        onKeyDown={blockNonNumericKeystrokes}
                        value={rate.rate}
                        onChange={(e) => updateTaxRate(index, "rate", Math.max(0, Number(e.target.value) || 0))}
                        className="w-full rounded-lg border border-input bg-background px-3 py-1.5 text-xs text-foreground"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => removeTaxRate(index)}
                      className="p-2 text-rose-600 hover:text-rose-700 mt-5"
                      title="Remove tax rate"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}

              {settings.taxRates.length === 0 && (
                <p className="text-xs text-muted-foreground py-2">No custom tax rates configured.</p>
              )}
            </div>
          </div>
        </div>

        {/* SECTION 3: PAYMENT METHODS */}
        <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-border/60 pb-4">
            <div>
              <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-emerald-600" /> Payment Collection Channels
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Bank account details, UPI IDs, PayPal links, or card processing instructions exposed on invoices.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {settings.paymentMethods.some(pm => pm.label.trim() !== "" && pm.details.trim() !== "") && (
                <Button
                  type="submit"
                  form="settings-form"
                  disabled={isSubmitting}
                  isLoading={isSubmitting}
                  className="inline-flex items-center gap-1 rounded-xl bg-background border border-border px-3.5 py-2 text-xs font-semibold text-foreground shadow-sm hover:bg-muted transition-colors disabled:opacity-50"
                >
                  {!isSubmitting && <Save className="h-3.5 w-3.5" />}
                  {status ? "Payment Updated!" : "Save Methods"}
                </Button>
              )}
              <button
                type="button"
                onClick={addPaymentMethod}
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700"
              >
                <Plus className="h-4 w-4" /> Add Payment Method
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {settings.paymentMethods.map((method, index) => (
              <div key={method.id} className="grid gap-3 sm:grid-cols-3 items-start p-4 rounded-xl border border-border/60 bg-muted/20 text-xs">
                <div>
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">Method Label</label>
                  <input
                    value={method.label}
                    onChange={(e) => updatePaymentMethod(index, "label", e.target.value)}
                    placeholder="e.g. HDFC Bank Account or UPI"
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">Method Type</label>
                  <select
                    value={method.type}
                    onChange={(e) => updatePaymentMethod(index, "type", e.target.value)}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground capitalize"
                  >
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="upi">UPI ID</option>
                    <option value="paypal">PayPal</option>
                    <option value="card">Card Payment</option>
                    <option value="cash">Cash</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">Payment Instructions / Details</label>
                    <input
                      value={method.details}
                      onChange={(e) => updatePaymentMethod(index, "details", e.target.value)}
                      placeholder={
                        method.type === "upi"
                          ? "e.g. username@upi or 9876543210@paytm"
                          : method.type === "paypal"
                          ? "e.g. paypal.me/username or user@paypal.com"
                          : method.type === "bank_transfer"
                          ? "e.g. A/C: 1234567890, IFSC: HDFC0001234"
                          : "Account No, payment link, or instructions"
                      }
                      className={`w-full rounded-xl border bg-background px-3 py-2 text-xs text-foreground ${
                        method.type === "upi" && method.details && !isValidUpiId(method.details)
                          ? "border-rose-300 focus:ring-rose-500/20"
                          : method.type === "paypal" && method.details && !isValidPaypal(method.details)
                          ? "border-rose-300 focus:ring-rose-500/20"
                          : "border-input"
                      }`}
                    />
                    {method.type === "upi" && method.details && !isValidUpiId(method.details) && (
                      <p className="text-[10px] text-rose-600 mt-1 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" /> Standard UPI format: handle@bank (e.g. alex@okaxis)
                      </p>
                    )}
                    {method.type === "paypal" && method.details && !isValidPaypal(method.details) && (
                      <p className="text-[10px] text-rose-600 mt-1 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" /> PayPal format: paypal.me/handle or email@domain.com
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => removePaymentMethod(index)}
                    className="p-2 text-rose-600 hover:text-rose-700 mt-5"
                    title="Remove payment method"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}

            {settings.paymentMethods.length === 0 && (
              <p className="text-xs text-muted-foreground py-2">No payment methods added. Invoices will use default notes.</p>
            )}
          </div>
        </div>

        {/* SECTION 4: CLIENT MEETING AVAILABILITY */}
        <LockedFeature feature="meetingScheduling" featureLabelOverride="Client meeting booking">
        <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-5" data-tour="settings-booking">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-4">
            <div>
              <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                <Calendar className="h-5 w-5 text-purple-600" /> Client meeting booking
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Toggle active working days and set consultation hours for client booking requests.
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={applyWeekdaysPreset}
                className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted"
              >
                Mon – Fri
              </button>
              <button
                type="button"
                onClick={applyEverydayPreset}
                className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted"
              >
                Everyday
              </button>
              <button
                type="button"
                onClick={clearAllAvailability}
                className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
              >
                Clear
              </button>
            </div>
          </div>

          {!hasGoogleProvider && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-amber-600 shrink-0" />
              <span>Connect a Google login to automatically schedule Google Meet video calls.</span>
            </div>
          )}

          <div className="flex items-center justify-between p-3 rounded-xl border border-border/60 bg-muted/20">
            <label className="flex items-center gap-3 text-xs font-bold text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={settings.meetingBookingEnabled}
                disabled={!hasGoogleProvider}
                onChange={(e) => updateField("meetingBookingEnabled", e.target.checked)}
                className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
              />
              <span>Enable Client Meeting Requests in Project Portal</span>
            </label>
          </div>

          {/* Weekday Checkbox Pills Selector */}
          <div>
            <label className="text-xs font-bold text-foreground mb-2 block">Available Working Days</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
              {WEEKDAYS.map((wDay) => {
                const isActive = settings.meetingAvailability.some((w) => w.day === wDay.key);
                return (
                  <button
                    key={wDay.key}
                    type="button"
                    onClick={() => toggleDayAvailability(wDay.key)}
                    className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-bold transition-all ${
                      isActive
                        ? "border-purple-500 bg-purple-500/10 text-purple-700 dark:text-purple-400 shadow-sm"
                        : "border-border/60 bg-background text-muted-foreground hover:bg-muted/50"
                    }`}
                  >
                    <span>{wDay.short}</span>
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={() => {}}
                      className="h-3.5 w-3.5 rounded border-input text-purple-600 pointer-events-none"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Per-Day Time Slot Cards */}
          <div className="space-y-3 pt-2">
            {WEEKDAYS.map((wDay) => {
              const window = settings.meetingAvailability.find((w) => w.day === wDay.key);
              if (!window) return null;

              return (
                <div key={wDay.key} className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl border border-border/60 bg-card gap-3 text-xs shadow-xs">
                  <div className="flex items-center gap-2 font-bold text-foreground min-w-[120px]">
                    <span className="h-2 w-2 rounded-full bg-purple-600" />
                    <span>{wDay.label}</span>
                  </div>

                  <div className="flex items-center gap-3 flex-1">
                    <div className="flex-1">
                      <label className="text-[10px] uppercase font-bold text-muted-foreground mb-1 block">Start Time</label>
                      <input
                        type="time"
                        value={window.startTime}
                        onChange={(e) => updateDayTime(wDay.key, "startTime", e.target.value)}
                        className="w-full rounded-xl border border-input bg-background px-3 py-1.5 text-xs text-foreground font-mono"
                      />
                    </div>

                    <span className="text-muted-foreground mt-4 font-bold">–</span>

                    <div className="flex-1">
                      <label className="text-[10px] uppercase font-bold text-muted-foreground mb-1 block">End Time</label>
                      <input
                        type="time"
                        value={window.endTime}
                        onChange={(e) => updateDayTime(wDay.key, "endTime", e.target.value)}
                        className="w-full rounded-xl border border-input bg-background px-3 py-1.5 text-xs text-foreground font-mono"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => copyTimesToAll(window.startTime, window.endTime)}
                      className="mt-4 px-2.5 py-1.5 rounded-xl border border-border bg-muted/30 text-[11px] font-semibold text-foreground hover:bg-muted transition-colors whitespace-nowrap"
                      title="Apply these hours to all active days"
                    >
                      Copy to All
                    </button>
                  </div>
                </div>
              );
            })}

            {settings.meetingAvailability.length === 0 && (
              <div className="rounded-xl border border-dashed border-border/80 p-6 text-center text-muted-foreground">
                <Clock className="h-8 w-8 mx-auto mb-2 text-muted-foreground/40" />
                <p className="text-xs font-semibold">No availability windows selected</p>
                <p className="text-[11px] text-muted-foreground">Click weekday pills above or use the 'Mon – Fri' quick button.</p>
              </div>
            )}
          </div>
        </div>
        </LockedFeature>

        <div className="flex justify-end pt-4">
          <Button
            type="submit"
            disabled={isSubmitting}
            isLoading={isSubmitting}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground shadow-lg hover:bg-primary/90 transition-all duration-200 active:scale-95 disabled:opacity-50"
          >
            {!isSubmitting && <Save className="h-4 w-4" />}
            Save Workspace Settings
          </Button>
        </div>
      </form>
    </section>
  );
}
