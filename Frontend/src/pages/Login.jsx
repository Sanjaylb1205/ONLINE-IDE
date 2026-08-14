import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { TbLoader } from "react-icons/tb";
import { HiOutlineMail, HiOutlineLockClosed, HiOutlineEye, HiOutlineEyeOff } from "react-icons/hi";
import { GoogleLogin } from "@react-oauth/google";
import TurnstileCaptcha from "../utils/TurnstileCaptcha";
import { apiFetch } from "../utils/apifetch";
import AuthLayout from "../components/AuthLayout";
import {
  SESSION_STORAGE_SHARELINKS_KEY,
  LOCAL_STORAGE_TOKEN_KEY,
  LOCAL_STORAGE_USERNAME_KEY,
  LOCAL_STORAGE_LOGIN_KEY,
  BACKEND_API_URL,
  EMAIL_REGEX,
  PASSWORD_REGEX,
  LOCAL_STORAGE_GOOGLE_USER,
} from "../utils/constants";

const Login = () => {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [googleLoginError, setGoogleLoginError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [captchaToken, setCaptchaToken] = useState(null);
  const [rememberMe, setRememberMe] = useState(false);

  const captchaRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Login – Online IDE";
  }, []);

  const handleAuthSuccess = (data) => {
    localStorage.setItem(LOCAL_STORAGE_TOKEN_KEY, data.token);
    localStorage.setItem(LOCAL_STORAGE_USERNAME_KEY, data.username);
    localStorage.setItem(LOCAL_STORAGE_LOGIN_KEY, "true");
    localStorage.setItem(LOCAL_STORAGE_GOOGLE_USER, data.isgoogleuser);
    sessionStorage.removeItem(SESSION_STORAGE_SHARELINKS_KEY);
    navigate("/");
    location.reload();
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error || googleLoginError) {
      setError("");
      setGoogleLoginError("");
    }
  };

  const validateForm = () => {
    if (!EMAIL_REGEX.test(formData.email.trim())) {
      setError("Invalid email format");
      return false;
    }
    if (formData.password.trim().length < 8) {
      setError("Password must be at least 8 characters");
      return false;
    }
    if (!PASSWORD_REGEX.test(formData.password.trim())) {
      setError("Invalid password format");
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    if (!validateForm()) return;
    if (!captchaToken) {
      setError("Please complete CAPTCHA");
      return;
    }
    setLoading(true);
    setError("");
    setGoogleLoginError("");
    try {
      const response = await apiFetch(`${BACKEND_API_URL}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.email.trim(),
          password: formData.password.trim(),
          turnstileToken: captchaToken,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(
          data.msg === "Email not verified"
            ? "Email not verified. Please check your inbox."
            : data.msg || "Invalid credentials!"
        );
        return;
      }
      handleAuthSuccess(data);
    } catch (err) {
      setError(err.message || "Server error, please try again.");
    } finally {
      setLoading(false);
      setCaptchaToken(null);
      captchaRef.current?.reset();
    }
  };

  const handleGoogleLoginSuccess = async (credentialResponse) => {
    if (!captchaToken) {
      setGoogleLoginError("Please complete CAPTCHA first");
      return;
    }
    setLoading(true);
    setError("");
    setGoogleLoginError("");
    try {
      const response = await apiFetch(`${BACKEND_API_URL}/api/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: credentialResponse.credential,
          turnstileToken: captchaToken,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error("Google authentication failed.");
      handleAuthSuccess(data);
    } catch {
      setGoogleLoginError("Google login failed. Please try again.");
    } finally {
      setLoading(false);
      setCaptchaToken(null);
      captchaRef.current?.reset();
    }
  };

  return (
    <AuthLayout>
      <div className="w-full max-w-md mx-auto">
        {/* Title Header */}
        <div className="text-center mb-8">
          <h1 className="text-[28px] font-bold text-slate-900 tracking-tight flex items-center justify-center gap-2">
            Welcome Back! <span className="waving-hand text-3xl">👋</span>
          </h1>
          <p className="text-[15px] text-slate-500 mt-2 font-medium">
            Sign in to continue your coding journey
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Email Field */}
          <div className="relative flex items-center">
            <div className="absolute left-4 text-purple-600 text-xl pointer-events-none">
              <HiOutlineMail />
            </div>
            <input
              type="email"
              name="email"
              placeholder="Email address"
              value={formData.email}
              onChange={handleInputChange}
              required
              disabled={loading}
              autoComplete="email"
              className="w-full pl-12 pr-4 py-3.5 bg-white border border-purple-200/80 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 rounded-xl text-slate-800 placeholder-slate-400 text-[15px] outline-none transition-all shadow-sm"
            />
          </div>

          {/* Password Field */}
          <div className="relative flex items-center">
            <div className="absolute left-4 text-purple-600 text-xl pointer-events-none">
              <HiOutlineLockClosed />
            </div>
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              placeholder="Password"
              value={formData.password}
              onChange={handleInputChange}
              required
              disabled={loading}
              autoComplete="current-password"
              className="w-full pl-12 pr-12 py-3.5 bg-white border border-purple-200/80 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 rounded-xl text-slate-800 placeholder-slate-400 text-[15px] outline-none transition-all shadow-sm"
            />
            <button
              type="button"
              onClick={() => setShowPassword((p) => !p)}
              className="absolute right-4 text-slate-600 hover:text-slate-800 cursor-pointer text-xl p-1 transition-colors"
            >
              {showPassword ? <HiOutlineEyeOff /> : <HiOutlineEye />}
            </button>
          </div>

          {/* Remember me & Forgot Password */}
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded text-purple-600 accent-purple-600 border-slate-300 focus:ring-purple-500 cursor-pointer"
              />
              <span className="text-[14px] font-medium text-slate-800">Remember me</span>
            </label>
            <button
              type="button"
              onClick={() => navigate("/forgot-password")}
              className="text-[14px] font-medium text-purple-600 hover:text-purple-700 cursor-pointer transition-colors"
            >
              Forgot Password?
            </button>
          </div>

          {/* Errors */}
          {error && (
            <p className="text-red-500 text-sm text-center font-medium bg-red-50 py-2 px-3 rounded-lg border border-red-100">
              {error}
            </p>
          )}

          {/* Captcha */}
          <div className="flex justify-center py-2">
            <TurnstileCaptcha ref={captchaRef} onVerify={(token) => setCaptchaToken(token)} />
          </div>

          {/* Sign In Button */}
          <button
            type="submit"
            disabled={loading || !captchaToken}
            className="w-full relative py-3.5 px-6 rounded-xl bg-[#6a35d8] hover:bg-[#5b2ebc] text-white font-medium text-[16px] transition-colors flex items-center justify-center cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <TbLoader className="animate-spin text-xl mr-2" /> Signing in...
              </>
            ) : (
              <>
                Sign In
                <span className="absolute right-6 text-xl leading-none">→</span>
              </>
            )}
          </button>
        </form>

        {/* OR Divider */}
        <div className="flex items-center gap-4 my-6 text-slate-400 text-[13px] font-medium">
          <div className="h-[1px] flex-1 bg-slate-200" />
          <span>OR</span>
          <div className="h-[1px] flex-1 bg-slate-200" />
        </div>

        {/* Google Login */}
        <div className={`relative ${!captchaToken || loading ? "pointer-events-none opacity-60" : ""}`}>
          <div className="flex justify-center rounded-xl overflow-hidden shadow-sm border border-purple-200/80">
            <GoogleLogin
              onSuccess={handleGoogleLoginSuccess}
              onError={() => setGoogleLoginError("Google login failed. Please try again.")}
              theme="outline"
              shape="rectangular"
              text="continue_with"
              width="400"
            />
          </div>
          {loading && (
            <div
              className="absolute inset-0 z-50 cursor-not-allowed"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
            />
          )}
        </div>

        {googleLoginError && (
          <p className="text-red-500 text-sm text-center mt-3 font-medium bg-red-50 py-2 px-3 rounded-lg border border-red-100">
            {googleLoginError}
          </p>
        )}

        {/* Switch to Register */}
        <p className="text-center mt-8 text-[14px] text-slate-500 font-medium">
          Don't have an account?{" "}
          <button
            onClick={() => navigate("/register")}
            className="text-purple-600 font-medium cursor-pointer hover:underline ml-1"
          >
            Create one
          </button>
        </p>
      </div>
    </AuthLayout>
  );
};

export default Login;
