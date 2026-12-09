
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

let cardsListCache = null;
let inFlightCardsPromise = null;
const cardCache = new Map();
const inFlightCardPromises = new Map();
const formCache = new Map();
const inFlightFormPromises = new Map();

function normalizeSlugKey(slug) {
  return String(slug || '').trim().toLowerCase();
}

function getFormCacheKey(slug, { school = '', position = '' } = {}) {
  return `${normalizeSlugKey(slug)}::${String(school || '').trim()}::${String(position || '').trim()}`;
}

function storeCardInCache(card) {
  if (!card || !card.slug) return;
  const key = normalizeSlugKey(card.slug);
  const existing = cardCache.get(key);
  cardCache.set(key, existing ? { ...existing, ...card } : card);
}

export function getCachedPublicCards() {
  return Array.isArray(cardsListCache) ? cardsListCache : null;
}

export function getCachedPublicCard(slug) {
  const key = normalizeSlugKey(slug);
  if (!key) return null;
  if (cardCache.has(key)) return cardCache.get(key);
  if (Array.isArray(cardsListCache)) {
    return (
      cardsListCache.find((c) => normalizeSlugKey(c.slug) === key) ||
      cardsListCache.find((c) => String(c.rectype || '') === String(slug)) ||
      null
    );
  }
  return null;
}

export function getCachedPublicCardForm(slug, { school = '', position = '' } = {}) {
  const key = getFormCacheKey(slug, { school, position });
  return formCache.get(key) || null;
}

export async function fetchPublicCards({ force = false } = {}) {
  if (!force && inFlightCardsPromise) {
    return inFlightCardsPromise;
  }

  const request = (async () => {
    const res = await fetch(buildApiUrl('/api/public/careers/cards'));
    const json = await parseJsonResponse(res);
    const list = Array.isArray(json.data) ? json.data : [];
    cardsListCache = list;
    list.forEach(storeCardInCache);
    return list;
  })();

  inFlightCardsPromise = request.finally(() => {
    if (inFlightCardsPromise === request) {
      inFlightCardsPromise = null;
    }
  });

  return inFlightCardsPromise;
}

export async function fetchPublicCardBySlug(slug) {
  const key = normalizeSlugKey(slug);
  if (key && inFlightCardPromises.has(key)) {
    return inFlightCardPromises.get(key);
  }

  const request = (async () => {
    const res = await fetch(buildApiUrl(`/api/public/careers/cards/${encodeURIComponent(slug)}`));
    const json = await parseJsonResponse(res);
    const data = json.data || null;
    if (data) {
      storeCardInCache(data);
    }
    return data;
  })();

  if (key) {
    inFlightCardPromises.set(
      key,
      request.finally(() => {
        if (inFlightCardPromises.get(key) === request) {
          inFlightCardPromises.delete(key);
        }
      })
    );
    return inFlightCardPromises.get(key);
  }

  return request;
}

export function prefetchPublicCardBySlug(slug) {
  const key = normalizeSlugKey(slug);
  if (!key) return Promise.resolve(null);
  const cached = getCachedPublicCard(slug);
  if (cached) return Promise.resolve(cached);
  return fetchPublicCardBySlug(slug).catch(() => null);
}

export async function fetchPublicCardForm(slug, { school = '', position = '', force = false } = {}) {
  const cacheKey = getFormCacheKey(slug, { school, position });
  if (!force && formCache.has(cacheKey)) {
    return formCache.get(cacheKey);
  }
  if (!force && inFlightFormPromises.has(cacheKey)) {
    return inFlightFormPromises.get(cacheKey);
  }

  const params = new URLSearchParams();
  if (school) params.set('school', school);
  if (position) params.set('position', position);
  const qs = params.toString();
  const url = buildApiUrl(
    `/api/public/careers/cards/${encodeURIComponent(slug)}/form${qs ? `?${qs}` : ''}`
  );

  const request = (async () => {
    const res = await fetch(url);
    const json = await parseJsonResponse(res);
    const data = json.data;
    if (data) {
      formCache.set(cacheKey, data);
      if (data.card?.slug) {
        storeCardInCache(data.card);
      }
    }
    return data;
  })();

  inFlightFormPromises.set(
    cacheKey,
    request.finally(() => {
      if (inFlightFormPromises.get(cacheKey) === request) {
        inFlightFormPromises.delete(cacheKey);
      }
    })
  );

  return inFlightFormPromises.get(cacheKey);
}

export function prefetchPublicCardForm(slug, { school = '', position = '' } = {}) {
  const key = normalizeSlugKey(slug);
  if (!key) return Promise.resolve(null);
  const cached = getCachedPublicCardForm(slug, { school, position });
  if (cached) return Promise.resolve(cached);
  return fetchPublicCardForm(slug, { school, position }).catch(() => null);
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

export async function submitPublicCardApplication(slug, submittedData, captchaToken = '') {
  const res = await fetch(buildApiUrl(`/api/public/careers/cards/${encodeURIComponent(slug)}/apply`), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      submittedData,
      captchaToken: captchaToken || undefined,
      source: 'careers.adityauniversity.in',
    }),
  });
  return parseJsonResponse(res);
} 
