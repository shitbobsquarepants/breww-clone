const API = 'http://localhost:3001/api/v1';

/** Appel API authentifié. Retourne { ok, data, error } sans jamais lever pour une erreur HTTP. */
export async function api<T = any>(path: string, init?: { method?: string; body?: unknown }): Promise<{ ok: boolean; data: T | null; error: string }> {
  const token = sessionStorage.getItem('token');
  if (!token) { window.location.href = '/login'; return { ok: false, data: null, error: 'Non connecté' }; }
  try {
    const res = await fetch(`${API}${path}`, {
      method: init?.method ?? 'GET',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
    });
    if (res.status === 401) { window.location.href = '/login'; return { ok: false, data: null, error: 'Session expirée' }; }
    const json = await res.json().catch(() => null);
    if (!res.ok) return { ok: false, data: null, error: (Array.isArray(json?.message) ? json.message.join(', ') : json?.message) ?? `Erreur ${res.status}` };
    return { ok: true, data: json as T, error: '' };
  } catch { return { ok: false, data: null, error: 'API injoignable' }; }
}

export const TYPE_LABEL: Record<string, string> = { ingredient: 'Ingrédient', packaging: 'Emballage', cleaning: 'Nettoyage', other: 'Autre' };
export const SUBTYPE_LABEL: Record<string, string> = { malt: 'Malt', hop: 'Houblon', yeast: 'Levure', adjunct: 'Adjuvant', other: 'Autre' };
export const fmtQty = (n: number) => String(Math.round(n * 1000) / 1000).replace('.', ',');
export const fmtMoney = (n: number) => `${(Math.round(n * 100) / 100).toFixed(2).replace('.', ',')} €`;
