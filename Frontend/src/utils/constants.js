export const BACKEND_API_URL = import.meta.env.VITE_BACKEND_API_URL || "http://localhost:5000";
export const GENAI_API_URL = import.meta.env.VITE_GEMINI_API_URL || "http://localhost:5001";
export const TEMP_SHARE_API_URL = import.meta.env.VITE_TEMP_SHARE_URL || "http://localhost:5002";
export const PUBLIC_APP_URL = (import.meta.env.VITE_PUBLIC_APP_URL || "").trim().replace(/\/+$/, "");

/**
 * Returns the base URL for public share links.
 * 
 * - In PRODUCTION: strictly uses VITE_PUBLIC_APP_URL from environment variables
 *   (e.g., https://YOUR-PRODUCTION-DOMAIN.com).
 *   Never generates localhost, 127.0.0.1, internal IP addresses, or temporary quick tunnels.
 * 
 * - In DEVELOPMENT: falls back to window.location.origin (e.g., http://localhost:5173)
 *   unless VITE_PUBLIC_APP_URL is set.
 */
export const getShareBaseUrl = () => {
  if (PUBLIC_APP_URL && !PUBLIC_APP_URL.includes("trycloudflare.com")) {
    return PUBLIC_APP_URL;
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    const origin = window.location.origin;
    if (!origin.includes("trycloudflare.com")) {
      return origin;
    }
  }
  return PUBLIC_APP_URL || (typeof window !== "undefined" ? window.location?.origin : "");
};

export const getPublicShareUrl = (shareId) => {
  const base = getShareBaseUrl();
  return `${base}/${shareId}`;
};

export const LOCAL_STORAGE_USERNAME_KEY = '__username__';
export const LOCAL_STORAGE_TOKEN_KEY = '__token__';
export const LOCAL_STORAGE_LOGIN_KEY = '__login__';
export const LOCAL_STORAGE_THEME_KEY = '__theme__';
export const LOCAL_STORAGE_GOOGLE_USER = '__google__';

export const SESSION_STORAGE_SHARELINKS_KEY = '__sharelinks__';
export const SESSION_STORAGE_FETCH_STATUS_KEY = '__fetchstatus__';

export const RECAPTCHA_SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY;
export const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

export const USERNAME_REGEX =
	/^(?![_.-])(?!.*[_.-]{2})[a-zA-Z0-9._-]{5,30}(?<![_.-])$/;
export const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
export const PASSWORD_REGEX = /^.{8,64}$/;

export const MAX_SIZE = 5 * 1024 * 1024;