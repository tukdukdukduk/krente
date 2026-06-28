import { createServer } from "http";
import { getAuthEmailHtml } from "../src/auth/emailTemplates";

const port = 3005;

const server = createServer((req, res) => {
  const url = new URL(req.url || "/", `http://localhost:${port}`);
  const intent = url.pathname.replace("/", "");

  if (intent === "signup" || intent === "login" || intent === "password_help") {
    const html = getAuthEmailHtml(intent as any, "https://app-centralee.pages.dev/auth/action?token=mock_token");
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(html);
    return;
  }

  // Index page
  res.writeHead(200, { "Content-Type": "text/html" });
  res.end(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Email Template Preview</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; padding: 40px; background: #f7f5ef; color: #18181b; }
          h1 { margin-top: 0; }
          ul { list-style: none; padding: 0; }
          li { margin-bottom: 12px; }
          a { display: inline-block; padding: 12px 24px; background: #165c4a; color: white; text-decoration: none; border-radius: 6px; font-weight: 500; }
        </style>
      </head>
      <body>
        <h1>Email Template Preview</h1>
        <p>Select a template to preview in your browser:</p>
        <ul>
          <li><a href="/signup" target="_blank">Signup Email</a></li>
          <li><a href="/login" target="_blank">Login Email</a></li>
          <li><a href="/password_help" target="_blank">Forgot Password Email</a></li>
        </ul>
      </body>
    </html>
  `);
});

server.listen(port, () => {
  console.log(`\n📧 Email template preview server running at: http://localhost:${port}\n`);
});
