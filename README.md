# Security Playground · Güvenlik Oyun Alanı

Eğitim amaçlı tam yığın (full-stack) lab uygulaması: **SQL enjeksiyonu**, **zayıf kimlik doğrulama** ve **XSS** senaryolarını kasıtlı olarak gösterir; aynı ekranda **güvensiz** ve **güvenli** yaklaşımları karşılaştırmanıza olanak verir. Arayüz ve API mesajları Türkçedir.

> **Önemli uyarı:** Bu depoda **bilinçli olarak zafiyetli kod yolları** bulunur. Yalnızca **localhost** veya tamamen kontrol ettiğiniz izole bir ortamda çalıştırın. Üretim ortamına veya internete açık sunucuya **güvensiz lab moduyla** asla deploy etmeyin; gerçek kullanıcı verisi kullanmayın.

---

## Özellikler

| Modül | Ne öğretir? |
|--------|----------------|
| **SQL enjeksiyonu** | `GET /data` — Metin birleştirme ile SQL vs parametreli sorgu; hızlı örnek yükleri. |
| **Kimlik doğrulama** | `POST /login` — Zayıf kurallar vs `bcrypt` + SQLite kullanıcı doğrulaması. |
| **XSS** | İstemci `dangerouslySetInnerHTML` vs kaçış; sunucu `POST /fix-demo` ile özet ve yansıma. Görünür SVG örneği + klasik `onerror` senaryosu. |
| **Düzeltme karşılaştırması** | `POST /fix-demo` — Modül bazlı açıklama, kod ipuçları ve güvenli/güvensiz mod karşılaştırması. |

Ek olarak: SQLite örnek verisi, OpenAPI tanımı (`server/openapi.yaml`), istek gövdesi boyutu sınırı, üretimde lab’ı kapatma seçeneği.

---

## Yığın (tech stack)

- **Backend:** Node.js, Express, TypeScript, SQLite (`better-sqlite3`), Helmet, CORS  
- **Frontend:** React 19, Vite 6, TypeScript  
- **Monorepo:** npm workspaces (`server`, `client`)

---

## Kurulum

```bash
git clone https://github.com/mertacar-git/security-playground.git
cd security-playground
npm install
```

İsteğe bağlı ortam dosyası:

```bash
copy server\.env.example server\.env
```

`PORT` ve `VULN_LAB_ENABLED` değerlerini ihtiyaca göre düzenleyin (açıklamalar `.env.example` içinde).

---

## Geliştirme

Tek komutla API + arayüz:

```bash
npm run dev
```

- **API:** `http://localhost:4000` (varsayılan; `PORT` değiştirdiyseniz aynı portu kullanın)  
- **Arayüz:** `http://localhost:5173` — Vite, `/api` isteklerini geliştirme modunda API’ye yönlendirir (`client/vite.config.ts` içindeki `PORT` ile uyumlu olmalıdır).

Sağlık kontrolü: `GET /api/health`

---

## Üretim derlemesi

```bash
npm run build
npm start
```

`npm start` yalnızca derlenmiş sunucuyu (`server/dist`) çalıştırır; statik istemci çıktısı için `client/dist` dosyalarını ayrıca bir web sunucusu veya ters vekil (reverse proxy) ile servis etmeniz gerekir.

---

## Güvenlik ve lab modu

| Değişken | Anlamı |
|----------|--------|
| `VULN_LAB_ENABLED` | `false` ise kasıtlı zafiyetli uçlar kapatılır (paylaşımlı sunucularda önerilir). Üretimde varsayılan olarak lab kapalıdır; açmak için açıkça `true` gerekir. |
| `NODE_ENV` | `production` ile birlikte lab varsayılanı daha konservatiftir. |
| Gövde boyutu | Tüm modlarda makul üst sınır (taşma senaryoları için). |

---

## API özeti

| Metot | Yol | Açıklama |
|-------|-----|----------|
| `POST` | `/login`, `/api/login` | Giriş (güvensiz / güvenli mod) |
| `GET` | `/data`, `/api/data` | Kayıt sorgusu (SQLi demosu) |
| `POST` | `/fix-demo`, `/api/fix-demo` | Modül açıklaması ve karşılaştırma |

Ayrıntılı şema: [`server/openapi.yaml`](server/openapi.yaml)

---

## Proje yapısı

```
security-playground/
├── client/          # React + Vite istemci
├── server/          # Express API, SQLite veritabanı (data/ çalışma anında)
├── package.json     # workspaces, kök scriptler
└── README.md
```

---

## Katkı ve lisans

Hata bildirimi ve iyileştirme önerileri için issue açabilirsiniz. Bu proje **yalnızca eğitim ve güvenlik farkındalığı** içindir; kötüye kullanımdan kullanıcı sorumludur.

---

**Not:** İlk çalıştırmada SQLite veritabanı `server/data/` altında oluşturulur; bu klasör `.gitignore` ile repoya dahil edilmez.
