import type { AuthEmailIntent } from "@centralee/shared";
import {
  GoogleAuthProvider,
  OAuthProvider,
  GithubAuthProvider,
  isSignInWithEmailLink,
  signInWithEmailAndPassword,
  signInWithEmailLink,
  signInWithPopup,
  updatePassword,
  fetchSignInMethodsForEmail,
  linkWithPopup,
  unlink,
  verifyBeforeUpdateEmail
} from "firebase/auth";
import { apiPost } from "../lib/apiClient";
import { firebaseAuth } from "../lib/firebase";

const storedEmailKey = "centralee_auth_email";

export function signInWithGoogle() {
  return signInWithPopup(firebaseAuth, new GoogleAuthProvider());
}

export function signInWithPassword(email: string, password: string) {
  return signInWithEmailAndPassword(firebaseAuth, email, password);
}

export async function requestAuthEmailLink(rawEmail: string, intent: AuthEmailIntent) {
  const email = rawEmail.trim();
  localStorage.setItem(storedEmailKey, email);
  await apiPost<{ sent: true }>("/v1/auth/email-link", { email, intent });
}

export function completeEmailLinkSignIn(url: string) {
  if (!isSignInWithEmailLink(firebaseAuth, url)) {
    throw new Error("This sign-in link is invalid or expired.");
  }

  const email = localStorage.getItem(storedEmailKey);

  if (!email) {
    throw new Error("Open this link in the same browser where you requested it.");
  }

  return signInWithEmailLink(firebaseAuth, email, url);
}

export function changeCurrentPassword(password: string) {
  if (!firebaseAuth.currentUser) {
    throw new Error("You must be signed in to change your password.");
  }

  return updatePassword(firebaseAuth.currentUser, password);
}

export async function requestEmailChange(newEmail: string) {
  if (!firebaseAuth.currentUser) {
    throw new Error("You must be signed in to change your email.");
  }
  return verifyBeforeUpdateEmail(firebaseAuth.currentUser, newEmail);
}

export async function fetchAuthMethods(email: string): Promise<string[]> {
  try {
    return await fetchSignInMethodsForEmail(firebaseAuth, email);
  } catch (error) {
    console.warn("Could not fetch sign in methods", error);
    return ["password"]; // Default to password to avoid blocking login on enumeration protection
  }
}

export function linkGoogleAccount() {
  if (!firebaseAuth.currentUser) {
    throw new Error("You must be signed in to link an account.");
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" }); // Forces account selector
  return linkWithPopup(firebaseAuth.currentUser, provider);
}

export function unlinkGoogleAccount() {
  if (!firebaseAuth.currentUser) {
    throw new Error("You must be signed in to unlink an account.");
  }
  return unlink(firebaseAuth.currentUser, "google.com");
}

export async function switchGoogleAccount() {
  if (!firebaseAuth.currentUser) {
    throw new Error("You must be signed in to switch accounts.");
  }
  await unlink(firebaseAuth.currentUser, "google.com");
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return linkWithPopup(firebaseAuth.currentUser, provider);
}

export function linkMicrosoftAccount() {
  if (!firebaseAuth.currentUser) {
    throw new Error("You must be signed in to link an account.");
  }
  const provider = new OAuthProvider('microsoft.com');
  provider.setCustomParameters({ prompt: "select_account" });
  return linkWithPopup(firebaseAuth.currentUser, provider);
}

export function unlinkMicrosoftAccount() {
  if (!firebaseAuth.currentUser) {
    throw new Error("You must be signed in to unlink an account.");
  }
  return unlink(firebaseAuth.currentUser, "microsoft.com");
}

export function linkGithubAccount() {
  if (!firebaseAuth.currentUser) {
    throw new Error("You must be signed in to link an account.");
  }
  return linkWithPopup(firebaseAuth.currentUser, new GithubAuthProvider());
}

export function unlinkGithubAccount() {
  if (!firebaseAuth.currentUser) {
    throw new Error("You must be signed in to unlink an account.");
  }
  return unlink(firebaseAuth.currentUser, "github.com");
}
