export const PUBLIC_APP_URL = (import.meta.env.VITE_PUBLIC_APP_URL || "").trim().replace(/\/+$/, "");

/**
 * Checks if a URL or domain string is a known placeholder/example domain.
 */
export const isPlaceholderDomain = (url) => {
  if (!url || typeof url !== "string") return true;
  const lower = url.trim().toLowerCase();
  return (
    lower === "" ||
    lower.includes("your-production-domain.com") ||
    lower.includes("yourproductiondomain.com") ||
    lower.includes("example.com") ||
    lower.includes("placeholder")
  );
};

/**
 * Returns the base URL for public share links.
 * 
 * - If VITE_PUBLIC_APP_URL is configured (e.g., your local IP or tunnel URL), it is used.
 * - Otherwise, seamlessly falls back to current window.location.origin.
 */
export const getShareBaseUrl = () => {
  // If in browser and accessed via external domain/tunnel/mobile (not localhost):
  if (typeof window !== "undefined" && window.location?.origin) {
    const hostname = window.location.hostname;
    const isLocalhost =
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "[::1]";

    if (!isLocalhost && !isPlaceholderDomain(window.location.origin)) {
      return window.location.origin;
    }
  }

  // If a valid public URL is configured (not empty and not a placeholder), use it
  if (PUBLIC_APP_URL && !isPlaceholderDomain(PUBLIC_APP_URL)) {
    return PUBLIC_APP_URL;
  }

  // Fallback to current browser window origin
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }

  return "";
};

export const getPublicShareUrl = (shareId) => {
  const base = getShareBaseUrl();
  const cleanId = String(shareId || "").trim().replace(/^\/+/, "");
  const path = cleanId.startsWith("share/") ? cleanId : `share/${cleanId}`;
  return base ? `${base}/${path}` : `/${path}`;
};

/**
 * Standard required share message format
 */
export const generateShareMessage = (shareUrl) => {
  return `🚀 Check out my code from ONLINE IDE!\n💻 View my code here:\n🔗 ${shareUrl}\n✨ Code. Create. Share.`;
};

/**
 * Dynamically resolves API endpoints:
 * - When loaded on a mobile phone / network device / Cloudflare tunnel, or when env var points to localhost:
 *   Requests are routed through Vite's reverse proxies (/api-backend, /api-genai, /api-temp)
 *   relative to window.location.origin.
 *   This ensures mobile devices can reach backend services without needing direct port access,
 *   and completely prevents CORS or Mixed Content HTTPS errors.
 * - In production or when an explicit external URL is configured, uses that URL directly.
 */
const resolveApiUrl = (envVar, proxyPath, defaultLocalUrl) => {
  const envUrl = (envVar || "").trim().replace(/\/+$/, "");

  if (typeof window !== "undefined" && window.location?.origin) {
    const hostname = window.location.hostname;
    const isLocalhost =
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "[::1]";

    // If client is on mobile / network IP / tunnel, or if envUrl is localhost/empty:
    // Always use Vite reverse proxy relative to origin so external devices can reach the backend.
    if (!isLocalhost || !envUrl || envUrl.includes("localhost") || envUrl.includes("127.0.0.1")) {
      return `${window.location.origin}${proxyPath}`;
    }
  }

  return envUrl || defaultLocalUrl;
};

export const BACKEND_API_URL = resolveApiUrl(
  import.meta.env.VITE_BACKEND_API_URL,
  "/api-backend",
  "http://localhost:5000"
);

export const GENAI_API_URL = resolveApiUrl(
  import.meta.env.VITE_GEMINI_API_URL,
  "/api-genai",
  "http://localhost:5001"
);

export const TEMP_SHARE_API_URL = resolveApiUrl(
  import.meta.env.VITE_TEMP_SHARE_URL,
  "/api-temp",
  "http://localhost:5002"
);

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