import { Env } from "../apps/worker/src/env";
import { getGoogleAccessToken } from "../apps/worker/src/auth/googleAccessToken";
import { config } from "dotenv";

config({ path: "../apps/worker/.dev.vars" });

const env: any = {
  FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
  FIREBASE_WEB_API_KEY: process.env.FIREBASE_WEB_API_KEY,
  GOOGLE_CLOUD_PRIVATE_KEY: process.env.GOOGLE_CLOUD_PRIVATE_KEY,
  GOOGLE_CLOUD_CLIENT_EMAIL: process.env.GOOGLE_CLOUD_CLIENT_EMAIL,
};

async function main() {
  const token = await getGoogleAccessToken(env);
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${env.FIREBASE_WEB_API_KEY}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: ["primal@centralee.com"] })
  });
  console.log(await res.json());
}
main();
