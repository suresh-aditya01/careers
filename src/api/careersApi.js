
const RAW_BASE = (import.meta.env.VITE_BACKEND_URL || '').trim().replace(/\/+$/, '');

export function getApiBaseUrl() {
  return RAW_BASE;
}

export function buildApiUrl(path) {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${RAW_BASE}${normalized}`;
}

export function getPdfDownloadUrl(pdfUrl) {
  if (!pdfUrl) return '';
  if (/^https?:\/\//i.test(pdfUrl)) return pdfUrl;
  return buildApiUrl(pdfUrl);
}

/**
 * Formats ISO/date values to DD-MM-YYYY to match Aditya University portal styling.
 */
export function formatDisplayDate(value) {
  if (!value) return '';
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return '';
  const dd = String(dt.getDate()).padStart(2, '0');
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const yyyy = dt.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

async function parseJsonResponse(res) {
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { success: false, message: text || 'Unexpected server response.' };
  }
  if (!res.ok || json.success === false) {
    const err = new Error(json.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = json.code || '';
    err.errors = json.errors || null;
    err.data = json;
    throw err;
  }
  return json;
}

export async function fetchPublicCards() {
  const res = await fetch(buildApiUrl('/api/public/careers/cards'));
  const json = await parseJsonResponse(res);
  return Array.isArray(json.data) ? json.data : [];
}

export async function fetchPublicCardBySlug(slug) {
  const res = await fetch(buildApiUrl(`/api/public/careers/cards/${encodeURIComponent(slug)}`));
  const json = await parseJsonResponse(res);
  return json.data || null;
}

export async function fetchPublicCardForm(slug, { school = '', position = '' } = {}) {
  const params = new URLSearchParams();
  if (school) params.set('school', school);
  if (position) params.set('position', position);
  const qs = params.toString();
  const url = buildApiUrl(
    `/api/public/careers/cards/${encodeURIComponent(slug)}/form${qs ? `?${qs}` : ''}`
  );
  const res = await fetch(url);
  const json = await parseJsonResponse(res);
  return json.data;
}

export async function uploadCareerFile(file) {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(buildApiUrl('/api/public/careers/upload'), {
    method: 'POST',
    body: formData,
  });
  return parseJsonResponse(res);
}

export async function submitPublicCardApplication(slug, submittedData) {
  const res = await fetch(buildApiUrl(`/api/public/careers/cards/${encodeURIComponent(slug)}/apply`), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      submittedData,
      source: 'careers.adityauniversity.in',
    }),
  });
  return parseJsonResponse(res);
}
