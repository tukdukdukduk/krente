import { Env } from "../apps/worker/src/env";
import { getGoogleAccessToken } from "../apps/worker/src/auth/googleAccessToken";
import fs from "fs";

const raw = fs.readFileSync("./apps/worker/.dev.vars", "utf8");
const env: any = {};
for (const line of raw.split("\n")) {
  if (line.includes("=")) {
    const [k, ...v] = line.split("=");
    env[k.trim()] = v.join("=").trim().replace(/^"/, "").replace(/"$/, "");
  }
}

async function main() {
  const token = await getGoogleAccessToken(env);
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/accounts:lookup`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json"
    },
    body: JSON.stringify({ email: ["primal@centralee.com"] })
  });
  console.log(response.status, await response.json());
}
main();
