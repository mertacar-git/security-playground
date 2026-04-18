const base = "";

async function readJson(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return { error: text };
  }
}

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${base}${path}`, {
    headers: { Accept: "application/json" },
  });
  const data = (await readJson(res)) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error ?? `Sunucu hatası (${res.status})`);
  }
  return data as T;
}

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${base}${path}`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const data = (await readJson(res)) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error ?? `Sunucu hatası (${res.status})`);
  }
  return data as T;
}
