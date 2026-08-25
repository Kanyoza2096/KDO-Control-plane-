import express, { Request, Response } from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = process.env.PORT || 3000;
const REAL_BACKEND = process.env.REMOTE_BACKEND_URL;

app.use(express.json({ limit: "10mb" }));

// ═══════════════════════════════════════════════════════════════════════════
// PURE PROXY TO PRODUCTION PY-FASTAPI ENGINE
// No mocks. No fallback. Real data or real errors.
// ═══════════════════════════════════════════════════════════════════════════
app.use(["/api/v1", "/director"], async (req: Request, res: Response) => {
  
  // If backend URL is not set, the server refuses to fake it.
  if (!REAL_BACKEND) {
    return res.status(500).json({ 
      ok: false, 
      error: "REMOTE_BACKEND_URL is not configured" 
    });
  }

  const targetUrl = `${REAL_BACKEND.replace(/\/+$/, '')}${req.originalUrl}`;

  try {
    const headers: Record<string, string> = {};
    if (req.headers.authorization) headers["Authorization"] = req.headers.authorization;
    if (req.headers["x-api-key"]) headers["X-API-Key"] = req.headers["x-api-key"];
    if (req.headers["content-type"]) headers["Content-Type"] = req.headers["content-type"];

    const fetchOptions: any = {
      method: req.method,
      headers,
    };

    if (["POST", "PUT", "DELETE", "PATCH"].includes(req.method) && req.body && Object.keys(req.body).length > 0) {
      fetchOptions.body = JSON.stringify(req.body);
    }

    // ⏰ 60-second timeout to handle your Python AI engine cold-starting or thinking
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000);
    fetchOptions.signal = controller.signal;

    console.log(`[Proxy] ${req.method} ${req.originalUrl} -> Python Engine`);
    const response = await fetch(targetUrl, fetchOptions);
    clearTimeout(timeoutId);

    // Forward the REAL status and body exactly as the Python backend sends it
    res.status(response.status);
    const contentType = response.headers.get("content-type") || "";
    
    if (contentType.includes("application/json")) {
      const json = await response.json();
      return res.json(json);
    } else {
      const text = await response.text();
      return res.send(text);
    }

  } catch (error: any) {
    // If Python is down, tell the frontend the TRUTH.
    console.error(`[Proxy Error] ${error.message}`);
    return res.status(502).json({ 
      ok: false, 
      error: "AI Engine Offline", 
      detail: error.message 
    });
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// VITE & STATIC SERVING (This stays the same)
// ═══════════════════════════════════════════════════════════════════════════
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Control Plane listening on http://0.0.0.0:${PORT}`);
    console.log(`🔗 Proxying /api/v1 to ${REAL_BACKEND}`);
  });
}

startServer();
