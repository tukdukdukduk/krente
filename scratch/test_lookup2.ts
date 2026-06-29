import { Env } from "../apps/worker/src/env";
import { verifyFirebaseEmail } from "../apps/worker/src/auth/firebaseIdentity";
import { config } from "dotenv";
import path from "path";

// Load using dotenv but from explicit path
const fs = require('fs');
const dotenv = require('dotenv');
const envConfig = dotenv.parse(fs.readFileSync(path.resolve(__dirname, '../apps/worker/.dev.vars')));

const env: any = {
  ...envConfig
};

async function main() {
  const fbUser = await verifyFirebaseEmail(env, "primal@centralee.com");
  console.log("User:", fbUser);
}
main();
