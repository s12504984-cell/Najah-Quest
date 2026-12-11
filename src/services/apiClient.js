const baseUrl = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:3001'
).replace(/\/+$/, '');
const messages = {
  NETWORK: 'تعذّر الاتصال بخادم البيانات التجريبي.',
  INVALID_RESPONSE: 'أعاد خادم البيانات استجابة غير صالحة.',
  NOT_FOUND: 'لم يُعثر على السجل المطلوب.',
  VALIDATION: 'تحقق من البيانات المدخلة.',
  CONFLICT: 'يوجد سجل آخر بهذا المعرّف.',
  HTTP_ERROR: 'تعذّر إتمام الطلب. أعد المحاولة.',
};

export class ApiError extends Error {
  constructor(code, status = null, message = messages[code]) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

export function isEntityId(value) {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9_-]{0,190}$/.test(value);
}

export async function apiRequest(
  path,
  { method = 'GET', query = {}, body, signal } = {},
) {
  const parameters = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '')
      parameters.set(key, String(value));
  }
  const suffix = parameters.size ? '?' + parameters.toString() : '';
  let response;
  try {
    response = await fetch(baseUrl + path + suffix, {
      method,
      signal,
      headers:
        body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError('NETWORK');
  }
  if (!response.ok) {
    throw new ApiError(
      response.status === 404 ? 'NOT_FOUND' : 'HTTP_ERROR',
      response.status,
    );
  }
  if (response.status === 204) return undefined;
  const text = await response.text();
  if (text === '') return undefined;
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError('INVALID_RESPONSE', response.status);
  }
}
