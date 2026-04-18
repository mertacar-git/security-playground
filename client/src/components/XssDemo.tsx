import { useMemo, useState } from "react";
import { apiPost } from "../api";
import { FixDemoPanel } from "./FixDemoPanel";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

type FixEcho = {
  unsafeEchoHtml?: string;
  safeEchoText?: string;
};

/** Veri URI ile gerçekten görünen küçük SVG — “enjeksiyonla HTML’in işlendiğini” gösterir */
const GORUNUR_SVG_IMG = `<img alt="Lab önizleme" width="160" height="64" src="data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="64"><rect fill="#dbeafe" width="160" height="64" rx="8" stroke="#3b82f6" stroke-width="1"/><text x="12" y="40" font-size="14" font-family="system-ui,sans-serif" fill="#1e40af">Görünür görsel</text></svg>'
)}" />`;

const XSS_EXAMPLES: Array<{ label: string; value: string }> = [
  { label: "Görünür SVG (data URI)", value: GORUNUR_SVG_IMG },
  { label: "img onerror", value: "<img src=x onerror=alert(1)>" },
  { label: "svg onload", value: "<svg/onload=alert(1)>" },
  {
    label: "script (çoğu tarayıcıda innerHTML’de çalışmaz)",
    value: "<script>alert(1)</script>",
  },
  { label: "a javascript:", value: '<a href="javascript:alert(1)">tıkla</a>' },
  { label: "Düz metin", value: "Merhaba <b>dünya</b>" },
];

export function XssDemo() {
  /** Varsayılan: görünür örnek; klasik onerror için “img onerror” düğmesine basın */
  const [payload, setPayload] = useState(GORUNUR_SVG_IMG);
  const [serverEcho, setServerEcho] = useState<FixEcho | null>(null);
  const [loading, setLoading] = useState(false);
  const [unsafeErr, setUnsafeErr] = useState<string | null>(null);
  const [safeErr, setSafeErr] = useState<string | null>(null);

  const clientSafe = useMemo(() => escapeHtml(payload), [payload]);

  async function loadServerEcho() {
    setLoading(true);
    setUnsafeErr(null);
    setSafeErr(null);
    try {
      const results = await Promise.allSettled([
        apiPost<FixEcho & { mode: string }>("/api/fix-demo", {
          module: "xss",
          mode: "unsafe",
          payload,
        }),
        apiPost<FixEcho & { mode: string }>("/api/fix-demo", {
          module: "xss",
          mode: "safe",
          payload,
        }),
      ]);
      const u = results[0];
      const s = results[1];
      const next: FixEcho = {};
      if (u.status === "fulfilled") {
        next.unsafeEchoHtml = u.value.unsafeEchoHtml;
      } else {
        setUnsafeErr(
          u.reason instanceof Error ? u.reason.message : String(u.reason)
        );
      }
      if (s.status === "fulfilled") {
        next.safeEchoText = s.value.safeEchoText;
      } else {
        setSafeErr(
          s.reason instanceof Error ? s.reason.message : String(s.reason)
        );
      }
      setServerEcho(
        next.unsafeEchoHtml !== undefined || next.safeEchoText !== undefined
          ? next
          : null
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="panel">
        <h2>Siteler arası betik (XSS)</h2>
        <p className="muted">
          İstemci: güvensiz sütunda <code>dangerouslySetInnerHTML</code>; güvenli
          sütunda kaçışlı metin. Sunucu yansıması için{" "}
          <code>POST /fix-demo</code> aynı fikri API üzerinden gösterir.
        </p>
        <div className="examples">
          <span>Hızlı örnekler:</span>
          {XSS_EXAMPLES.map((ex) => (
            <button
              key={ex.label}
              type="button"
              title={ex.value}
              onClick={() => setPayload(ex.value)}
            >
              {ex.label}
            </button>
          ))}
        </div>
        <label>
          Yük (payload)
          <textarea
            value={payload}
            onChange={(e) => setPayload(e.target.value)}
            spellCheck={false}
          />
        </label>
        <p className="muted">
          <strong>Neden bazen “görsel yok”?</strong> Klasik{" "}
          <code>src=x</code> örneği geçersiz adrestir; amaç fotoğraf göstermek
          değil, yüklenemeyen img ile <code>onerror</code> çalıştırmaktır (küçük
          kırık ikon veya boşluk normaldir). Gerçekten çizen bir örnek için
          üstteki <em>Görünür SVG (data URI)</em> düğmesini kullanın.
        </p>
        <p className="muted">
          <code>&lt;script&gt;…&lt;/script&gt;</code> veya{" "}
          <code>onerror</code> deneyin (innerHTML ile eklenen script etiketleri
          çoğu tarayıcıda çalışmaz; olay işleyicileri yine de tetiklenebilir—yalnızca
          bu labda kullanın).
        </p>
        <div className="compare">
          <div className="compare-col unsafe">
            <h3>Güvensiz (istemci render)</h3>
            <div
              className="echo-box xss-preview"
              // Kasıtlı zafiyetli demo — kullanıcı HTML’i işlenir
              dangerouslySetInnerHTML={{ __html: payload }}
            />
          </div>
          <div className="compare-col safe">
            <h3>Güvenli (istemci kaçışı)</h3>
            <div className="echo-box xss-preview">{clientSafe}</div>
          </div>
        </div>
        <div style={{ marginTop: "0.75rem" }}>
          <button
            type="button"
            className="secondary"
            onClick={() => void loadServerEcho()}
            disabled={loading}
          >
            {loading ? "Yükleniyor…" : "Sunucu yansımasını yükle (fix-demo)"}
          </button>
          {(unsafeErr || safeErr) && (
            <p className="error">
              {[unsafeErr, safeErr].filter(Boolean).join(" · ")}
            </p>
          )}
        </div>
        {serverEcho &&
          (serverEcho.unsafeEchoHtml !== undefined ||
            serverEcho.safeEchoText !== undefined) && (
            <div className="compare" style={{ marginTop: "0.75rem" }}>
              <div className="compare-col unsafe">
                <h3>Güvensiz (sunucu parçası)</h3>
                {serverEcho.unsafeEchoHtml !== undefined && (
                  <div
                    className="echo-box xss-preview"
                    dangerouslySetInnerHTML={{
                      __html: serverEcho.unsafeEchoHtml,
                    }}
                  />
                )}
              </div>
              <div className="compare-col safe">
                <h3>Güvenli (sunucu kaçışı)</h3>
                <div className="echo-box xss-preview">
                  {serverEcho.safeEchoText ?? ""}
                </div>
              </div>
            </div>
          )}
      </div>
      <FixDemoPanel module="xss" payload={payload} />
    </>
  );
}
