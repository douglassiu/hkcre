import { execFile } from "node:child_process";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("../", import.meta.url)));
const port = Number(process.env.PORT || 4173);
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};
let generationRunning = false;

function runScript(script) {
  return new Promise((resolveScript, rejectScript) => {
    execFile(process.execPath, [script], { cwd: root, maxBuffer: 2 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) {
        rejectScript(new Error([error.message, stdout, stderr].filter(Boolean).join("\n")));
        return;
      }
      resolveScript();
    });
  });
}

function sendJson(response, statusCode, body) {
  response.writeHead(statusCode, {
    "Cache-Control": "no-store",
    "Content-Type": "application/json; charset=utf-8",
  });
  response.end(JSON.stringify(body));
}

const server = createServer(async (request, response) => {
  const pathname = new URL(request.url, "http://localhost").pathname;

  if (pathname === "/api/generate") {
    if (request.method === "GET") {
      sendJson(response, 200, { canGenerateBank: true });
      return;
    }

    if (request.method !== "POST") {
      response.setHeader("Allow", "GET, POST");
      sendJson(response, 405, { error: "Use GET to check availability or POST to generate the question bank." });
      return;
    }

    const origin = request.headers.origin;
    if (origin && new URL(origin).host !== request.headers.host) {
      sendJson(response, 403, { error: "Requests must come from this site." });
      return;
    }

    if (generationRunning) {
      sendJson(response, 409, { error: "Question bank generation is already running." });
      return;
    }

    generationRunning = true;
    try {
      await runScript("scripts/complete-facts.mjs");
      await runScript("scripts/generate-bank.mjs");
      sendJson(response, 200, { message: "Question bank generated." });
    } catch (error) {
      console.error("Question bank generation failed:", error);
      sendJson(response, 500, { error: error.message });
    } finally {
      generationRunning = false;
    }
    return;
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" });
    response.end("Method not allowed.");
    return;
  }

  let filePath;
  try {
    const decodedPath = decodeURIComponent(pathname === "/" ? "/index.html" : pathname);
    filePath = resolve(root, `.${decodedPath}`);
  } catch {
    response.writeHead(400);
    response.end("Bad request.");
    return;
  }

  if (filePath !== root && !filePath.startsWith(`${root}${sep}`)) {
    response.writeHead(403);
    response.end("Forbidden.");
    return;
  }

  try {
    const content = await readFile(filePath);
    response.writeHead(200, {
      "Cache-Control": "no-store",
      "Content-Length": content.length,
      "Content-Type": contentTypes[extname(filePath)] || "application/octet-stream",
    });
    response.end(request.method === "HEAD" ? undefined : content);
  } catch (error) {
    if (error.code !== "ENOENT" && error.code !== "EISDIR") {
      console.error("Static file request failed:", error);
      response.writeHead(500);
      response.end("Internal server error.");
      return;
    }
    response.writeHead(404);
    response.end("Not found.");
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`港法練習 is available at http://localhost:${port}`);
});
