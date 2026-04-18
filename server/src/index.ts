import express from "express";
import cors from "cors";
import helmet from "helmet";
import { config, isVulnLabEnabled, MAX_PAYLOAD_LENGTH } from "./config.js";
import { registerRoutes } from "./routes.js";
import "./db.js";

const app = express();

app.use(
  helmet({
    // XSS labında kasıtlı satır içi olaylar için (yalnızca geliştirme); gerçek dağıtımda sıkılaştırın.
    contentSecurityPolicy: config.nodeEnv === "development" ? false : undefined,
  })
);
app.use(
  cors({
    origin:
      config.nodeEnv === "development"
        ? ["http://localhost:5173", "http://127.0.0.1:5173"]
        : true,
  })
);
app.use(
  express.json({
    limit: `${Math.ceil(MAX_PAYLOAD_LENGTH / 1024) + 4}kb`,
    strict: true,
  })
);

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    vulnLabEnabled: isVulnLabEnabled(),
    env: config.nodeEnv,
  });
});

registerRoutes(app);

app.use(
  (
    err: Error & { status?: number; type?: string },
    _req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    if (err.type === "entity.too.large" || err.message?.includes("too large")) {
      res.status(413).json({
        error: "İstek gövdesi çok büyük",
        code: "PAYLOAD_TOO_LARGE",
      });
      return;
    }
    if (err instanceof SyntaxError && "body" in err) {
      res.status(400).json({ error: "Geçersiz JSON", code: "INVALID_JSON" });
      return;
    }
    next(err);
  }
);

app.listen(config.port, () => {
  console.log(
    `Güvenlik Oyun Alanı API dinleniyor: http://localhost:${config.port}`
  );
});
