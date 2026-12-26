const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const {spawn} = require("node:child_process");
const directory = path.resolve(__dirname,"public");
const port = 8765;
const mime = {
  ".html":"text/html; charset=utf-8", ".js":"text/javascript; charset=utf-8",
  ".mjs":"text/javascript; charset=utf-8", ".css":"text/css; charset=utf-8",
  ".ico":"image/x-icon", ".webp":"image/webp", ".png":"image/png",
  ".jpg":"image/jpeg", ".svg":"image/svg+xml", ".mp3":"audio/mpeg",
  ".woff2":"font/woff2", ".webmanifest":"application/manifest+json"
};
const address = "http://127.0.0.1:"+port+"/?preview";
const server = http.createServer((request,response) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url,address).pathname);
  } catch {
    response.writeHead(400).end();
    return;
  }
  const file = path.resolve(directory,"." + (pathname.endsWith("/") ? pathname+"index.html" : pathname));
  if (!file.startsWith(directory + path.sep) || !["GET","HEAD"].includes(request.method)) {
    response.writeHead(404).end();
    return;
  }
  fs.stat(file,(error,stat) => {
    if (error || !stat.isFile()) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200,{"Content-Type":mime[path.extname(file)] || "application/octet-stream",
      "Content-Length":stat.size,"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});
    if (request.method === "HEAD") return response.end();
    fs.createReadStream(file).on("error",() => response.destroy()).pipe(response);
  });
});
server.on("error",error => {
  console.error(error.code === "EADDRINUSE" ? "Port is in use. If the preview is already open, visit "+address : error.message);
  process.exitCode=1;
});
server.listen(port,"127.0.0.1",() => {
  console.log("Mission Control preview: "+address+"\nKeep this window open while previewing. Press Ctrl+C to stop.");
  if (process.platform === "win32" && !process.argv.includes("--no-open")) {
    spawn("explorer.exe",[address],{stdio:"ignore"});
  }
});
