import { useState } from "react";
import { apiPost } from "../api";

type Module = "xss" | "sqli" | "auth";

type FixDemoResponse = {
  module: string;
  mode: string;
  summary?: string;
  snippet?: string;
  hint?: string;
  unsafeEchoHtml?: string;
  safeEchoText?: string;
};

export function FixDemoPanel({
  module,
  payload,
}: {
  module: Module;
  payload: string;
}) {
  const [unsafeDoc, setUnsafeDoc] = useState<FixDemoResponse | null>(null);
  const [safeDoc, setSafeDoc] = useState<FixDemoResponse | null>(null);
  const [unsafeErr, setUnsafeErr] = useState<string | null>(null);
  const [safeErr, setSafeErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    setUnsafeErr(null);
    setSafeErr(null);
    try {
      const results = await Promise.allSettled([
        apiPost<FixDemoResponse>("/api/fix-demo", {
          module,
          mode: "unsafe",
          payload,
        }),
        apiPost<FixDemoResponse>("/api/fix-demo", {
          module,
          mode: "safe",
          payload,
        }),
      ]);
      const u = results[0];
      const s = results[1];
      if (u.status === "fulfilled") {
        setUnsafeDoc(u.value);
      } else {
        setUnsafeDoc(null);
        setUnsafeErr(u.reason instanceof Error ? u.reason.message : String(u.reason));
      }
      if (s.status === "fulfilled") {
        setSafeDoc(s.value);
      } else {
        setSafeDoc(null);
        setSafeErr(s.reason instanceof Error ? s.reason.message : String(s.reason));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="panel">
      <h2>Düzeltme karşılaştırması (POST /fix-demo)</h2>
      <p className="muted">
        API’den her iki mod için açıklama yükler. XSS için uygun olduğunda
        yükünüzü yansıtır. Lab kapalıysa yalnızca güvenli taraf yüklenebilir.
      </p>
      <button
        type="button"
        className="secondary"
        onClick={() => void load()}
        disabled={loading}
      >
        {loading ? "Yükleniyor…" : "Açıklamayı yükle"}
      </button>
      {(unsafeErr || safeErr) && (
        <p className="error">
          {[unsafeErr, safeErr].filter(Boolean).join(" · ")}
        </p>
      )}
      {(unsafeDoc || safeDoc) && (
        <div className="compare" style={{ marginTop: "0.75rem" }}>
          <div className="compare-col unsafe">
            <h3>Güvensiz (belgelenmiş)</h3>
            {unsafeDoc && (
              <>
                <p>{unsafeDoc.summary}</p>
                {unsafeDoc.snippet && (
                  <pre className="pre">{unsafeDoc.snippet}</pre>
                )}
                {unsafeDoc.hint && (
                  <p className="muted">{unsafeDoc.hint}</p>
                )}
              </>
            )}
          </div>
          <div className="compare-col safe">
            <h3>Güvenli (belgelenmiş)</h3>
            {safeDoc && (
              <>
                <p>{safeDoc.summary}</p>
                {safeDoc.snippet && (
                  <pre className="pre">{safeDoc.snippet}</pre>
                )}
                {safeDoc.hint && (
                  <p className="muted">{safeDoc.hint}</p>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
