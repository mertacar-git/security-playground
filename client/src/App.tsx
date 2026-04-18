import { useEffect, useState } from "react";
import { SqlInjectionDemo } from "./components/SqlInjectionDemo";
import { AuthDemo } from "./components/AuthDemo";
import { XssDemo } from "./components/XssDemo";
import { apiGet } from "./api";

type Tab = "sqli" | "auth" | "xss";

export function App() {
  const [tab, setTab] = useState<Tab>("sqli");
  const [health, setHealth] = useState<string>("");

  useEffect(() => {
    void apiGet<{ vulnLabEnabled: boolean; env: string }>("/api/health")
      .then((h) => {
        setHealth(
          `API: ortam=${h.env}, zafiyet labı=${String(h.vulnLabEnabled)}`
        );
      })
      .catch(() => {
        setHealth(
          "API'ye ulaşılamıyor (sunucuyu başlatın, örn. 4000 numaralı port)"
        );
      });
  }, []);

  return (
    <div className="app">
      <div className="banner">
        Yalnızca eğitim labı. Güvensiz modları internete açmayın; gerçek hesap
        bilgisi kullanmayın.
      </div>
      <h1>Güvenlik Oyun Alanı</h1>
      <p className="sub">
        Kasıtlı zafiyetli davranış ile daha güvenli kalıpları yan yana deneyin
        (XSS, SQL enjeksiyonu, kimlik doğrulama).
      </p>
      <p className="health">{health}</p>

      <div className="tabs">
        <button
          type="button"
          className={tab === "sqli" ? "active" : ""}
          onClick={() => setTab("sqli")}
        >
          SQL enjeksiyonu
        </button>
        <button
          type="button"
          className={tab === "auth" ? "active" : ""}
          onClick={() => setTab("auth")}
        >
          Kimlik doğrulama atlatma
        </button>
        <button
          type="button"
          className={tab === "xss" ? "active" : ""}
          onClick={() => setTab("xss")}
        >
          XSS
        </button>
      </div>

      {tab === "sqli" && <SqlInjectionDemo />}
      {tab === "auth" && <AuthDemo />}
      {tab === "xss" && <XssDemo />}
    </div>
  );
}
