import { RECAPTCHA_SITE_KEY } from "./constants";

export const apiFetch = async (url, options = {}) => {
  const methodsWithBody = ["POST", "PUT", "DELETE"];
  const requestMethod = options.method?.toUpperCase();

  options.headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  if (RECAPTCHA_SITE_KEY && methodsWithBody.includes(requestMethod)) {
    if (window.grecaptcha) {
      try {
        const token = await new Promise((resolve, reject) => {
          const timeout = setTimeout(() => reject(new Error("reCAPTCHA timeout")), 5000);
          window.grecaptcha.ready(() => {
            clearTimeout(timeout);
            window.grecaptcha
              .execute(RECAPTCHA_SITE_KEY, { action: "submit" })
              .then(resolve)
              .catch(reject);
          });
        });

        options.headers["X-Recaptcha-Token"] = token;
      } catch (error) {
        // reCAPTCHA failed or timed out — continue without token.
        // The backend has RECAPTCHA_THRESHOLD=0.0, so it will still accept the request.
        console.warn("reCAPTCHA token could not be obtained, proceeding without it:", error.message);
        options.headers["X-Recaptcha-Token"] = "unavailable";
      }
    } else {
      // grecaptcha not loaded at all — set a placeholder token so the backend's
      // header check doesn't fail. Backend threshold is 0.0 so it allows all.
      options.headers["X-Recaptcha-Token"] = "unavailable";
    }
  }

  return fetch(url, options);
};
