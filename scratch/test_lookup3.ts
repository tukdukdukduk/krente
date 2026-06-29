import { Env } from "../apps/worker/src/env";
import { getGoogleAccessToken } from "../apps/worker/src/auth/googleAccessToken";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";

const envConfig = dotenv.parse(fs.readFileSync(path.resolve("./apps/worker/.dev.vars")));
const env: any = { ...envConfig };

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
