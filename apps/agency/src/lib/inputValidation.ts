import React from "react";

export const COUNTRY_CODES = [
  { code: "+91", country: "IN", flag: "🇮🇳", label: "India (+91)" },
  { code: "+1", country: "US", flag: "🇺🇸", label: "United States (+1)" },
  { code: "+44", country: "GB", flag: "🇬🇧", label: "United Kingdom (+44)" },
  { code: "+971", country: "AE", flag: "🇦🇪", label: "UAE (+971)" },
  { code: "+61", country: "AU", flag: "🇦🇺", label: "Australia (+61)" },
  { code: "+49", country: "DE", flag: "🇩🇪", label: "Germany (+49)" },
  { code: "+33", country: "FR", flag: "🇫🇷", label: "France (+33)" },
  { code: "+65", country: "SG", flag: "🇸🇬", label: "Singapore (+65)" },
  { code: "+81", country: "JP", flag: "🇯🇵", label: "Japan (+81)" },
  { code: "+1", country: "CA", flag: "🇨🇦", label: "Canada (+1)" }
] as const;

/**
 * Validates email according to RFC 5322 regex rules.
 */
export function isValidEmail(email: string | null | undefined): boolean {
  if (!email || !email.trim()) return false;
  const regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return regex.test(email.trim());
}

/**
 * Validates phone numbers to ensure minimum digit length and prevent dummy numbers (0000000000).
 */
export function isValidPhoneNumber(phone: string | null | undefined): boolean {
  if (!phone || !phone.trim()) return false;
  const digitsOnly = phone.replace(/\D/g, "");
  if (digitsOnly.length < 7 || digitsOnly.length > 15) return false;
  if (/^0+$/.test(digitsOnly) || /^1+$/.test(digitsOnly)) return false;
  return true;
}

/**
 * Validates UPI ID format (e.g. username@upi, 9876543210@ybl, alex@okaxis).
 */
export function isValidUpiId(upi: string | null | undefined): boolean {
  if (!upi || !upi.trim()) return false;
  const regex = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;
  return regex.test(upi.trim());
}

/**
 * Validates Indian Financial System Code (IFSC) (e.g. HDFC0001234).
 */
export function isValidIfscCode(ifsc: string | null | undefined): boolean {
  if (!ifsc || !ifsc.trim()) return false;
  const regex = /^[A-Z]{4}0[A-Z0-9]{6}$/i;
  return regex.test(ifsc.trim());
}

/**
 * Validates PayPal handle, email, or paypal.me URL.
 */
export function isValidPaypal(paypal: string | null | undefined): boolean {
  if (!paypal || !paypal.trim()) return false;
  const trimmed = paypal.trim();
  const isEmail = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(trimmed);
  const isPaypalMe = /^(https?:\/\/)?(www\.)?paypal\.me\/[a-zA-Z0-9._-]{2,}$/i.test(trimmed);
  const isHandle = /^[a-zA-Z0-9._-]{2,30}$/.test(trimmed);
  return isEmail || isPaypalMe || isHandle;
}

/**
 * Validates name / entity fields to ensure they are not purely numeric or empty.
 */
export function isValidName(name: string | null | undefined): boolean {
  if (!name || !name.trim()) return false;
  const trimmed = name.trim();
  return trimmed.length >= 2 && trimmed.length <= 100 && /^[\p{L}\p{M}.'’ -]+$/u.test(trimmed);
}

/** Keeps personal-name fields usable across languages while removing digits and unrelated symbols. */
export function sanitizePersonNameInput(value: string): string {
  return value.replace(/[^\p{L}\p{M}.'’ -]/gu, "").slice(0, 100);
}

/** Phone entry is digits-only in the UI; formatting and country-code controls stay separate. */
export function sanitizePhoneInput(value: string): string {
  return value.replace(/\D/g, "").slice(0, 15);
}

/**
 * Prevents non-numeric characters (e, E, +, -) from being typed into monetary number inputs.
 */
export function blockNonNumericKeystrokes(e: React.KeyboardEvent<HTMLInputElement>) {
  if (["e", "E", "+", "-"].includes(e.key)) {
    e.preventDefault();
  }
}

/**
 * Parses and sanitizes monetary amounts to prevent NaN or negative numbers.
 */
export function sanitizeMoneyAmount(val: string | number | null | undefined): number {
  if (typeof val === "number") return isNaN(val) || val < 0 ? 0 : val;
  if (!val) return 0;
  const num = parseFloat(val);
  return isNaN(num) || num < 0 ? 0 : num;
}
