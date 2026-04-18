import { useState } from "react";
import { apiGet } from "../api";
import { FixDemoPanel } from "./FixDemoPanel";

type DataResponse = {
  mode: string;
  rows?: unknown[];
  query?: string;
  warning?: string;
  error?: string;
};

const SQLI_EXAMPLES: Array<{ label: string; value: string }> = [
  { label: "Normal (1)", value: "1" },
  { label: "Başka satır (2)", value: "2" },
  { label: "Tümünü döndür", value: "1 OR 1=1--" },
  {
    label: "UNION örneği",
    value: "1 UNION SELECT 99, 'Enjekte satır', 'sahte-gizli'--",
  },
  { label: "Geçersiz (güvenli mod)", value: "abc" },
];

export function SqlInjectionDemo() {
  const [id, setId] = useState("1");
  const [unsafeRes, setUnsafeRes] = useState<DataResponse | null>(null);
  const [safeRes, setSafeRes] = useState<DataResponse | null>(null);
  const [unsafeErr, setUnsafeErr] = useState<string | null>(null);
  const [safeErr, setSafeErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<"unsafe" | "safe" | null>(null);

  async function run(mode: "unsafe" | "safe") {
    const q = new URLSearchParams({ id, mode });
    setBusy(mode);
    if (mode === "unsafe") setUnsafeErr(null);
    else setSafeErr(null);
    try {
      const data = await apiGet<DataResponse>(`/api/data?${q.toString()}`);
      if (mode === "unsafe") setUnsafeRes(data);
      else setSafeRes(data);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (mode === "unsafe") {
        setUnsafeErr(msg);
        setUnsafeRes(null);
      } else {
        setSafeErr(msg);
        setSafeRes(null);
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <div className="panel">
        <h2>SQL enjeksiyonu — GET /data</h2>
        <p className="muted">
          Güvensiz modda <code>id</code> SQL ile birleştirilir. Güvenli modda
          parametre bağlanır ve sayısal id doğrulanır.
        </p>
        <div className="examples">
          <span>Hızlı örnekler:</span>
          {SQLI_EXAMPLES.map((ex) => (
            <button
              key={ex.label}
              type="button"
              title={ex.value}
              onClick={() => setId(ex.value)}
            >
              {ex.label}
            </button>
          ))}
        </div>
        <div className="row">
          <label>
            id (sorgu)
            <input
              value={id}
              onChange={(e) => setId(e.target.value)}
              placeholder="örn. 1 veya 1 OR 1=1--"
            />
          </label>
        </div>
        <div className="compare">
          <div className="compare-col unsafe">
            <h3>Güvensiz</h3>
            <button
              type="button"
              className="primary"
              disabled={busy !== null}
              onClick={() => void run("unsafe")}
            >
              Güvensiz çalıştır
            </button>
            {unsafeErr && <p className="error">{unsafeErr}</p>}
            {unsafeRes && (
              <>
                {unsafeRes.warning && (
                  <p className="muted">{unsafeRes.warning}</p>
                )}
                {unsafeRes.query && (
                  <pre className="pre">{unsafeRes.query}</pre>
                )}
                <pre className="pre">
                  {JSON.stringify(unsafeRes.rows ?? [], null, 2)}
                </pre>
              </>
            )}
          </div>
          <div className="compare-col safe">
            <h3>Güvenli</h3>
            <button
              type="button"
              className="primary"
              disabled={busy !== null}
              onClick={() => void run("safe")}
            >
              Güvenli çalıştır
            </button>
            {safeErr && <p className="error">{safeErr}</p>}
            {safeRes && (
              <pre className="pre">
                {JSON.stringify(safeRes.rows ?? [], null, 2)}
              </pre>
            )}
          </div>
        </div>
      </div>
      <FixDemoPanel module="sqli" payload={id} />
    </>
  );
}
