/**
 * [組員 A 負責] API 請求封裝與 JWT Token 管理
 */
export const TOKEN_KEY = 'repass_jwt_token';

// 本機開發直接打同源相對路徑；若未來前端單獨部署在 Render Static Site，
// 請把下方正式環境網址換成你們的 Render Web Service 網址（例如 https://repass-api.onrender.com）
const isLocalhost =
  window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1';

export const API_BASE_URL = isLocalhost ? '' : '';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

/**
 * 共用 API 請求函式
 * @param {string} endpoint - 例如 '/api/auth/login' 或 '/api/users/me'
 * @param {RequestInit} options - fetch options
 */
export async function apiRequest(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = new Error(data.error || `請求失敗 (${res.status})`);
    err.status = res.status;
    throw err;
  }

  return data;
}