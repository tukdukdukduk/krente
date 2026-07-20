import { PRIVACY_VERSION, TERMS_VERSION, type AuthEmailIntent } from "@centralee/shared";
import {
  GoogleAuthProvider,
  isSignInWithEmailLink,
  signInWithEmailAndPassword,
  signInWithEmailLink,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  updatePassword,
  fetchSignInMethodsForEmail,
  linkWithPopup,
  reauthenticateWithPopup,
  unlink,
  verifyBeforeUpdateEmail
} from "firebase/auth";
import { apiPost } from "../lib/apiClient";
import { firebaseAuth } from "../lib/firebase";

const storedEmailKey = "centralee_auth_email";
const googleDriveAccessTokenKey = "centralee.google_drive_access_token";
const googleRedirectIntentKey = "centralee.google_redirect_intent";

function googleProvider() {
  const provider = new GoogleAuthProvider();
  provider.addScope("https://www.googleapis.com/auth/drive.file");
  provider.addScope("https://www.googleapis.com/auth/drive.readonly");
  return provider;
}

function rememberGoogleDriveAccess(credential: Awaited<ReturnType<typeof signInWithPopup>>) {
  const accessToken = GoogleAuthProvider.credentialFromResult(credential)?.accessToken;
  if (accessToken) sessionStorage.setItem(googleDriveAccessTokenKey, accessToken);
  return accessToken;
}

export function storedGoogleDriveAccessToken() {
  return sessionStorage.getItem(googleDriveAccessTokenKey) ?? "";
}

export async function signInWithGoogle() {
  sessionStorage.setItem(googleRedirectIntentKey, "login");
  return signInWithRedirect(firebaseAuth, googleProvider());
}

export async function signUpWithGoogleAndConsent() {
  sessionStorage.setItem(googleRedirectIntentKey, "signup");
  return signInWithRedirect(firebaseAuth, googleProvider());
}

export async function completeGoogleRedirect() {
  const credential = await getRedirectResult(firebaseAuth);
  if (!credential) return null;
  rememberGoogleDriveAccess(credential);
  const intent = sessionStorage.getItem(googleRedirectIntentKey);
  sessionStorage.removeItem(googleRedirectIntentKey);
  if (intent !== "signup") return credential;
  try {
    const token = await credential.user.getIdToken();
    await apiPost<{ recorded: true }>("/v1/auth/policy-consent", {
      termsAccepted: true,
      privacyAccepted: true,
      termsVersion: TERMS_VERSION,
      privacyVersion: PRIVACY_VERSION
    }, token);
    return credential;
  } catch (error) {
    await signOut(firebaseAuth);
    throw error;
  }
}

export function signInWithPassword(email: string, password: string) {
  return signInWithEmailAndPassword(firebaseAuth, email, password);
}

export async function requestAuthEmailLink(rawEmail: string, intent: AuthEmailIntent, acceptedPolicies = false) {
  const email = rawEmail.trim();
  localStorage.setItem(storedEmailKey, email);
  const consent = intent === "signup" && acceptedPolicies
    ? {
        termsAccepted: true,
        privacyAccepted: true,
        termsVersion: TERMS_VERSION,
        privacyVersion: PRIVACY_VERSION
      }
    : {};
  await apiPost<{ sent: true }>("/v1/auth/email-link", { email, intent, ...consent });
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

export async function linkGoogleAccount() {
  if (!firebaseAuth.currentUser) {
    throw new Error("You must be signed in to link an account.");
  }
  const provider = googleProvider();
  provider.setCustomParameters({ prompt: "select_account" }); // Forces account selector
  const credential = await linkWithPopup(firebaseAuth.currentUser, provider);
  rememberGoogleDriveAccess(credential);
  return credential;
}

export async function authorizeGoogleDrive() {
  if (!firebaseAuth.currentUser) throw new Error("You must be signed in to connect Google Drive.");
  const storedAccessToken = storedGoogleDriveAccessToken();
  if (storedAccessToken) return storedAccessToken;
  const provider = googleProvider();
  provider.setCustomParameters({ prompt: "consent" });
  const credential = firebaseAuth.currentUser.providerData.some((item) => item.providerId === "google.com")
    ? await reauthenticateWithPopup(firebaseAuth.currentUser, provider)
    : await linkWithPopup(firebaseAuth.currentUser, provider);
  const accessToken = rememberGoogleDriveAccess(credential);
  if (!accessToken) throw new Error("Google Drive did not return an access token.");
  return accessToken;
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
