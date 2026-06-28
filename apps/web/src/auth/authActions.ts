import type { AuthEmailIntent } from "@centralee/shared";
import {
  GoogleAuthProvider,
  isSignInWithEmailLink,
  signInWithEmailAndPassword,
  signInWithEmailLink,
  signInWithPopup,
  updatePassword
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

export async function requestAuthEmailLink(email: string, intent: AuthEmailIntent) {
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
