import { useState } from "react";
import { apiPost } from "../api";
import { FixDemoPanel } from "./FixDemoPanel";

type LoginResponse = {
  ok: boolean;
  mode?: string;
  token?: string;
  role?: string;
  warning?: string;
  error?: string;
};

const AUTH_EXAMPLES: Array<{
  label: string;
  username: string;
  password: string;
}> = [
  { label: "Güvenli: alice", username: "alice", password: "CorrectHorseBattery!" },
  { label: "Güvenli: admin", username: "admin", password: "CorrectHorseBattery!" },
  { label: "Güvenli: bob", username: "bob", password: "CorrectHorseBattery!" },
  { label: "Güvenli: demo", username: "demo", password: "LabDemo2026!" },
  { label: "Güvensiz: şifre password", username: "visitor", password: "password" },
  { label: "Güvensiz: admin içeren ad", username: "superadmin", password: "x" },
  { label: "Güvenli: yanlış şifre", username: "alice", password: "wrong-password" },
];

export function AuthDemo() {
  const [username, setUsername] = useState("alice");
  const [password, setPassword] = useState("CorrectHorseBattery!");
  const [unsafeOut, setUnsafeOut] = useState<LoginResponse | null>(null);
  const [safeOut, setSafeOut] = useState<LoginResponse | null>(null);
  const [unsafeErr, setUnsafeErr] = useState<string | null>(null);
  const [safeErr, setSafeErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<"unsafe" | "safe" | null>(null);

  async function run(mode: "unsafe" | "safe") {
    setBusy(mode);
    if (mode === "unsafe") setUnsafeErr(null);
    else setSafeErr(null);
    try {
      const data = await apiPost<LoginResponse>("/api/login", {
        username,
        password,
        mode,
      });
      if (mode === "unsafe") setUnsafeOut(data);
      else setSafeOut(data);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (mode === "unsafe") {
        setUnsafeErr(msg);
        setUnsafeOut(null);
      } else {
        setSafeErr(msg);
        setSafeOut(null);
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <div className="panel">
        <h2>Kimlik doğrulama — POST /login</h2>
        <p className="muted">
          Güvenli mod: <code>alice</code>, <code>admin</code>, <code>bob</code> →{" "}
          <code>CorrectHorseBattery!</code>; <code>demo</code> →{" "}
          <code>LabDemo2026!</code>. Güvensiz mod: kullanıcı adında
          &quot;admin&quot; veya şifre <code>password</code> ile kolay yetki.
        </p>
        <div className="examples">
          <span>Hızlı örnekler:</span>
          {AUTH_EXAMPLES.map((ex) => (
            <button
              key={ex.label}
              type="button"
              onClick={() => {
                setUsername(ex.username);
                setPassword(ex.password);
              }}
            >
              {ex.label}
            </button>
          ))}
        </div>
        <div className="row">
          <label>
            kullanıcı adı
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>
          <label>
            şifre
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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
              Giriş (güvensiz)
            </button>
            {unsafeErr && <p className="error">{unsafeErr}</p>}
            {unsafeOut && (
              <>
                {unsafeOut.warning && (
                  <p className="muted">{unsafeOut.warning}</p>
                )}
                <pre className="pre">{JSON.stringify(unsafeOut, null, 2)}</pre>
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
              Giriş (güvenli)
            </button>
            {safeErr && <p className="error">{safeErr}</p>}
            {safeOut && (
              <pre className="pre">{JSON.stringify(safeOut, null, 2)}</pre>
            )}
          </div>
        </div>
      </div>
      <FixDemoPanel module="auth" payload={`${username}:${password.length}`} />
    </>
  );
}
