"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const httpProxy = require("http-proxy");

const HOST = "127.0.0.1";
const PORT = 8000;
const DIST = path.resolve(__dirname, "dist");

const proxy = httpProxy.createProxyServer({
    target: "http://127.0.0.1:5000",
    changeOrigin: false,
    xfwd: false,
    proxyTimeout: 20000,
    timeout: 25000
});

const mimeTypes = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
    ".xml": "application/xml",
    ".txt": "text/plain; charset=utf-8",
    ".woff2": "font/woff2"
};

proxy.on("error", (error, req, res) => {
    if (!res.headersSent) {
        res.writeHead(502, {
            "Content-Type": "application/json",
            "Cache-Control": "no-store"
        });
        res.end(JSON.stringify({
            message: "Backend unavailable"
        }));
    } else {
        res.destroy();
    }
});

const server = http.createServer((req, res) => {
    if (req.headers.host !== "localhost:8000") {
        res.writeHead(403);
        return res.end("Host not allowed");
    }

    let pathname;

    try {
        pathname = decodeURIComponent(
            new URL(req.url, "http://localhost:8000").pathname
        );
    } catch {
        res.writeHead(400);
        return res.end("Invalid request");
    }

    if (pathname === "/api" || pathname.startsWith("/api/")) {
        return proxy.web(req, res);
    }

    if (!["GET", "HEAD"].includes(req.method)) {
        res.writeHead(405);
        return res.end("Method not allowed");
    }

    let file = path.resolve(DIST, "." + pathname);

    if (file !== DIST && !file.startsWith(DIST + path.sep)) {
        res.writeHead(403);
        return res.end("Access denied");
    }

    try {
        if (fs.statSync(file).isDirectory()) {
            file = path.join(file, "index.html");
        }

        const realFile = fs.realpathSync(file);
        const realDist = fs.realpathSync(DIST);

        if (!realFile.startsWith(realDist + path.sep)) {
            res.writeHead(403);
            return res.end("Access denied");
        }

        if (!fs.statSync(realFile).isFile()) {
            throw new Error("Not a file");
        }

        res.writeHead(200, {
            "Content-Type":
                mimeTypes[path.extname(realFile).toLowerCase()] ||
                "application/octet-stream",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff"
        });

        if (req.method === "HEAD") {
            return res.end();
        }

        const stream = fs.createReadStream(realFile);
        stream.on("error", () => res.destroy());
        stream.pipe(res);

    } catch {
        res.writeHead(404);
        res.end("Not found");
    }
});

server.listen(PORT, HOST, () => {
    console.log("Nishant Enterprises Development Server");
    console.log("Frontend: http://localhost:8000");
    console.log("API proxy: http://localhost:8000/api");
    console.log("Backend target: http://127.0.0.1:5000");
});
