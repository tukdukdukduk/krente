import { createServer } from "vite";

const server = await createServer({
  appType: "custom",
  logLevel: "silent",
  server: { middlewareMode: true }
});

try {
  await server.ssrLoadModule("/scripts/release-self-check.ts");
} finally {
  await server.close();
}
