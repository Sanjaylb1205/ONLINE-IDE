export const PRODUCTION_PUBLIC_URL = "https://online-ide-gilt-tau.vercel.app";
export const PRODUCTION_BACKEND_URL = "https://online-ide-production.up.railway.app";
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
 * Checks whether a URL points to localhost, loopback, a private LAN IP, or Vite dev port.
 */
export const isLocalOrPrivateUrl = (url) => {
  if (!url || typeof url !== "string") return true;
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host === "[::1]" ||
      parsed.port === "5173" ||
      parsed.port === "5174"
    ) {
      return true;
    }
    if (/^10\./.test(host) || /^192\.168\./.test(host) || /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) {
      return true;
    }
    return false;
  } catch (_) {
    return true;
  }
};

/**
 * Returns the permanent public HTTPS base URL for share links.
 * Never returns localhost, 127.0.0.1, private LAN IPs, or dev server ports.
 */
export const getShareBaseUrl = () => {
  if (
    PUBLIC_APP_URL &&
    PUBLIC_APP_URL.startsWith("https://") &&
    !isPlaceholderDomain(PUBLIC_APP_URL) &&
    !isLocalOrPrivateUrl(PUBLIC_APP_URL)
  ) {
    return PUBLIC_APP_URL;
  }

  return PRODUCTION_PUBLIC_URL;
};

export const getPublicShareUrl = (shareId) => {
  const base = getShareBaseUrl();
  const cleanId = String(shareId || "").trim().replace(/^\/+/, "");
  const path = cleanId.startsWith("share/") ? cleanId : `share/${cleanId}`;
  return `${base}/${path}`;
};

/**
 * Standard WhatsApp & social share message format
 */
export const generateShareMessage = (shareUrl, languageName) => {
  const langLine = languageName ? `\n\nLanguage: ${languageName}` : "";
  return `Check out my code from ONLINE IDE!${langLine}\n\nOpen my code here:\n${shareUrl}`;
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
  const isEnvLocal =
    !envUrl ||
    envUrl.includes("localhost") ||
    envUrl.includes("127.0.0.1");

  // Always prefer an explicitly configured non-local production URL (e.g., Railway / Render / custom domain)
  if (!isEnvLocal) {
    return envUrl;
  }

  // In local dev / tunnel / mobile LAN access (when envUrl is empty or localhost),
  // route through Vite's reverse proxy relative to origin.
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}${proxyPath}`;
  }

  return envUrl || defaultLocalUrl;
};

export const BACKEND_API_URL = resolveApiUrl(
  import.meta.env.VITE_BACKEND_API_URL,
  "/api-backend",
  "http://localhost:5000"
);

// Always route public share creation & retrieval to the persistent cloud backend
// so links created from localhost AND production read/write the exact same MongoDB database.
const resolveShareApiUrl = () => {
  const candidates = [
    import.meta.env.VITE_SHARE_API_URL,
    import.meta.env.VITE_BACKEND_API_URL,
  ];
  for (const raw of candidates) {
    const cleaned = (raw || "").trim().replace(/\/+$/, "");
    if (cleaned && cleaned.startsWith("https://") && !isLocalOrPrivateUrl(cleaned) && !isPlaceholderDomain(cleaned)) {
      return cleaned;
    }
  }
  return PRODUCTION_BACKEND_URL;
};

export const SHARE_API_URL = resolveShareApiUrl();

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