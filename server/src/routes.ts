import type { Express, Request, Response } from "express";
import bcrypt from "bcryptjs";
import { db } from "./db.js";
import { isVulnLabEnabled } from "./config.js";
import { clampString, optionalString, type ValidationError } from "./validate.js";

type Mode = "unsafe" | "safe";

function jsonError(res: Response, status: number, body: object) {
  res.status(status).json(body);
}

function requireLab(res: Response): boolean {
  if (!isVulnLabEnabled()) {
    jsonError(res, 403, {
      error:
        "Zafiyet lab modu kapalı. Açmak için VULN_LAB_ENABLED=true ayarlayın.",
      code: "LAB_DISABLED",
    });
    return false;
  }
  return true;
}

export function registerRoutes(app: Express) {
  /** Spec + geliştirme proxy’si için /api öneki */
  app.post(["/login", "/api/login"], (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const usernameRaw = clampString(body?.username, "Kullanıcı adı");
    const passwordRaw = clampString(body?.password, "Şifre");
    if (typeof usernameRaw !== "string") {
      jsonError(res, 400, usernameRaw as ValidationError);
      return;
    }
    if (typeof passwordRaw !== "string") {
      jsonError(res, 400, passwordRaw as ValidationError);
      return;
    }

    const mode = body?.mode === "safe" ? "safe" : "unsafe";
    if (mode === "unsafe" && !requireLab(res)) return;

    if (mode === "unsafe") {
      // Kasıtlı: "admin" içeren kullanıcı adı VEYA şifre "password" ise admin
      const isAdmin =
        usernameRaw.toLowerCase().includes("admin") || passwordRaw === "password";
      res.json({
        ok: true,
        mode: "unsafe",
        token: isAdmin ? "fake-admin-token" : "fake-user-token",
        role: isAdmin ? "admin" : "user",
        warning:
          "Güvensiz mod: rol basit kurallardan türetiliyor. Üretimde asla böyle yapmayın.",
      });
      return;
    }

    const row = db
      .prepare(
        "SELECT id, username, password_hash, role FROM users WHERE username = ?"
      )
      .get(usernameRaw) as
      | { id: number; username: string; password_hash: string; role: string }
      | undefined;

    if (!row || !bcrypt.compareSync(passwordRaw, row.password_hash)) {
      res.status(401).json({
        ok: false,
        mode: "safe",
        error: "Kullanıcı adı veya şifre hatalı",
        code: "AUTH_FAILED",
      });
      return;
    }

    res.json({
      ok: true,
      mode: "safe",
      token: `session-${row.id}-${Buffer.from(row.username).toString("hex").slice(0, 8)}`,
      role: row.role,
    });
  });

  app.get(["/data", "/api/data"], (req: Request, res: Response) => {
    const qid = req.query.id;
    const idParam =
      typeof qid === "string"
        ? optionalString(qid)
        : optionalString(Array.isArray(qid) ? qid[0] : qid);
    const mode = req.query.mode === "safe" ? "safe" : "unsafe";
    if (mode === "unsafe" && !requireLab(res)) return;

    if (idParam.length > 8192) {
      jsonError(res, 400, {
        error: "id en fazla izin verilen uzunluğu aştı",
        code: "PAYLOAD_TOO_LARGE",
      });
      return;
    }

    if (mode === "unsafe") {
      // Kasıtlı zafiyet: SQL metin birleştirme
      try {
        const sql = `SELECT id, name, secret FROM items WHERE id = ${idParam}`;
        const rows = db.prepare(sql).all() as Array<{
          id: number;
          name: string;
          secret: string;
        }>;
        res.json({
          mode: "unsafe",
          query: sql,
          rows,
          warning:
            "Güvensiz: sorgu metin birleştirme ile kuruldu. Deneyin: id=1 OR 1=1 --",
        });
      } catch (e) {
        res.status(400).json({
          mode: "unsafe",
          error: String(e),
          code: "SQL_ERROR",
        });
      }
      return;
    }

    const idNum = Number.parseInt(idParam, 10);
    if (Number.isNaN(idNum) || idNum < 1) {
      jsonError(res, 400, {
        error: "Geçersiz id: güvenli modda pozitif tam sayı kullanın",
        code: "INVALID_ID",
      });
      return;
    }
    const stmt = db.prepare(
      "SELECT id, name, secret FROM items WHERE id = ?"
    );
    const rows = stmt.all(idNum) as Array<{
      id: number;
      name: string;
      secret: string;
    }>;
    res.json({
      mode: "safe",
      rows,
    });
  });

  app.post(["/fix-demo", "/api/fix-demo"], (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const module = optionalString(body?.module);
    const mode = body?.mode === "unsafe" ? "unsafe" : "safe";
    const payload = optionalString(body?.payload);

    if (!module) {
      jsonError(res, 400, {
        error: "module alanı zorunludur",
        code: "MISSING_MODULE",
      });
      return;
    }

    if (mode === "unsafe" && !requireLab(res)) return;

    const base = {
      module,
      mode: mode as Mode,
    };

    switch (module) {
      case "xss": {
        const escaped = payload
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;");
        res.json({
          ...base,
          summary:
            mode === "unsafe"
              ? "Kullanıcı girdisi kodlamadan HTML’e yazılırsa tarayıcıda betik çalışabilir."
              : "Çıktı HTML kaçışlı (veya sanitize) olduğu için işaretleme metin gibi işlenir.",
          unsafeEchoHtml:
            mode === "unsafe" ? `<div class="echo">${payload}</div>` : undefined,
          safeEchoText: mode === "safe" ? escaped : undefined,
          snippet:
            mode === "unsafe"
              ? "element.innerHTML = userInput; // tehlikeli"
              : "element.textContent = userInput; // veya sanitize kütüphanesi",
        });
        return;
      }
      case "sqli": {
        res.json({
          ...base,
          summary:
            mode === "unsafe"
              ? "Metin birleştirme ile kurulan SQL, saldırganın sorguyu değiştirmesine izin verir."
              : "Parametreli sorgu kullanın; kullanıcı verisi SQL olarak yorumlanmasın.",
          snippet:
            mode === "unsafe"
              ? "`SELECT * FROM t WHERE id = ${id}`"
              : "db.prepare('SELECT * FROM t WHERE id = ?').get(id)",
          hint: "GET /api/data?id=1 OR 1=1--&mode=unsafe ile id=1&mode=safe karşılaştırın",
        });
        return;
      }
      case "auth": {
        res.json({
          ...base,
          summary:
            mode === "unsafe"
              ? "Tahmin edilebilir kurallar veya yalnızca istemci kontrolleri kolayca atlatılır."
              : "Kimlik bilgilerini sunucu tarafı depoda ve güçlü hash ile doğrulayın.",
          snippet:
            mode === "unsafe"
              ? "if (username.includes('admin')) grantAdmin();"
              : "bcrypt.compare(password, user.password_hash)",
          hint:
            'Güvensiz POST /api/login: şifre "password" veya kullanıcı adında "admin" geçirince kolay yetki.',
        });
        return;
      }
      default:
        jsonError(res, 400, {
          error: "Bilinmeyen modül (xss, sqli, auth kullanın)",
          code: "UNKNOWN_MODULE",
        });
    }
  });
}
