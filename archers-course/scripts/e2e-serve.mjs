import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(rootDir, "out");
const host = "127.0.0.1";
const port = Number(process.env.E2E_PORT || 3001);

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".json": "application/json; charset=utf-8",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json; charset=utf-8",
};

function sendNotFound(res) {
  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Not Found");
}

function serveFile(filePath, method, res) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = mimeTypes[ext] ?? "application/octet-stream";
  res.writeHead(200, { "Content-Type": contentType });
  if (method === "HEAD") {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  const method = req.method ?? "GET";
  if (method !== "GET" && method !== "HEAD") {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Method Not Allowed");
    return;
  }

  const parsedUrl = new URL(req.url ?? "/", `http://${host}:${port}`);
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(parsedUrl.pathname);
  } catch {
    sendNotFound(res);
    return;
  }

  const relativePath = decodedPath.replace(/^\/+/, "");
  const resolvedPath = path.resolve(outDir, relativePath);

  if (resolvedPath !== outDir && !resolvedPath.startsWith(`${outDir}${path.sep}`)) {
    sendNotFound(res);
    return;
  }

  fs.stat(resolvedPath, (err, stats) => {
    if (!err && stats.isDirectory()) {
      if (!parsedUrl.pathname.endsWith("/")) {
        res.writeHead(301, { Location: `${parsedUrl.pathname}/${parsedUrl.search}` });
        res.end();
        return;
      }
      const indexFile = path.join(resolvedPath, "index.html");
      fs.stat(indexFile, (indexErr, indexStats) => {
        if (indexErr || !indexStats.isFile()) {
          sendNotFound(res);
          return;
        }
        serveFile(indexFile, method, res);
      });
      return;
    }

    if (!err && stats.isFile()) {
      serveFile(resolvedPath, method, res);
      return;
    }

    sendNotFound(res);
  });
});

server.listen(port, host, () => {
  console.log(`Serving ${outDir} at http://${host}:${port}`);
});
