const base = (window.XUVORA_API_BASE || '').replace(/\/$/, '');
export async function apiRequest(path) {
  const response = await fetch(`${base}/api/h5${path}`, { headers: { Accept: 'application/json' }, cache: 'no-store' });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || 'The drama service is currently unavailable.');
  return result;
}
