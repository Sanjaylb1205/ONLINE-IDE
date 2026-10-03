import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { TbLoader } from "react-icons/tb";
import { HiOutlineMail, HiOutlineLockClosed, HiOutlineEye, HiOutlineEyeOff, HiOutlineUser, HiOutlinePhone } from "react-icons/hi";
import { AiOutlineExclamationCircle } from "react-icons/ai";
import { GoogleLogin } from "@react-oauth/google";
import OtpInputForm from "../utils/OtpInputForm";
import TurnstileCaptcha from "../utils/TurnstileCaptcha";
import { apiFetch } from "../utils/apifetch";
import AuthLayout from "../components/AuthLayout";
import {
  SESSION_STORAGE_SHARELINKS_KEY,
  LOCAL_STORAGE_TOKEN_KEY,
  LOCAL_STORAGE_USERNAME_KEY,
  LOCAL_STORAGE_LOGIN_KEY,
  LOCAL_STORAGE_GOOGLE_USER,
  BACKEND_API_URL,
  USERNAME_REGEX,
  EMAIL_REGEX,
  PASSWORD_REGEX,
} from "../utils/constants";

const Register = () => {
  const [formData, setFormData] = useState({ username: "", email: "", newPassword: "" });
  const [error, setError] = useState("");
  const [googleLoginError, setGoogleLoginError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [captchaToken, setCaptchaToken] = useState(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [otpResent, setOtpResent] = useState(false);
  const [otpResendError, setOtpResendError] = useState("");
  const [canResendOtp, setCanResendOtp] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [otpLoading, setOtpLoading] = useState(false);
  const [resendOtpLoading, setResendOtpLoading] = useState(false);
  const [wrongEmailLoading, setWrongEmailLoading] = useState(false);

  const captchaRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Register – Online IDE";
  }, []);

  const handleAuthSuccess = (data) => {
    localStorage.setItem(LOCAL_STORAGE_TOKEN_KEY, data.token);
    localStorage.setItem(LOCAL_STORAGE_USERNAME_KEY, data.username);
    localStorage.setItem(LOCAL_STORAGE_LOGIN_KEY, "true");
    sessionStorage.removeItem(SESSION_STORAGE_SHARELINKS_KEY);
    localStorage.setItem(LOCAL_STORAGE_GOOGLE_USER, data.isgoogleuser);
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

  const handleClearOTPError = () => {
    if (otpError) {
      setGoogleLoginError("");
      setOtpError("");
    }
    if (otpResendError) {
      setOtpResent(false);
      setGoogleLoginError("");
      setOtpResendError("");
    }
  };

  const validateForm = () => {
    const email = formData.email.trim();
    const username = formData.username.trim();
    const newPassword = formData.newPassword.trim();
    if (!EMAIL_REGEX.test(email)) {
      setError("Invalid email format");
      return false;
    }
    if (!USERNAME_REGEX.test(username)) {
      setError("Username: letters, numbers, _-. (5-30 chars)");
      return false;
    }
    if (username.length < 5 || username.length > 30) {
      setError("Username should be 5–30 characters");
      return false;
    }
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters");
      return false;
    }
    if (!PASSWORD_REGEX.test(newPassword)) {
      setError("Invalid password format");
      return false;
    }
    return true;
  };

  const handleOtpChange = (newOtp) => {
    setOtp(newOtp);
    if (error || googleLoginError) {
      setError("");
      setGoogleLoginError("");
    }
  };

  const maskEmail = (email) => {
    const [username, domain] = email.trim().split("@");
    const visiblePart = username.length <= 5 ? username[0] : username.slice(0, 5);
    return `${visiblePart}..@${domain}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    if (!validateForm()) return;
    setLoading(true);
    setError("");
    setGoogleLoginError("");
    const { username, email, newPassword } = formData;
    try {
      const response = await apiFetch(`${BACKEND_API_URL}/api/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          email: email.trim(),
          password: newPassword.trim(),
          turnstileToken: captchaToken || "dev-bypass",
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (data.msg && data.msg.includes("Email not verified")) {
          setOtpSent(true);
          setIsRegistered(true);
          setOtpResent(true);
          setCanResendOtp(false);
          setCountdown(60);
          setLoading(false);
          return;
        }
        setError(data.msg || "Unable to send verification email. Please try again.");
        setLoading(false);
        return;
      }
      setOtpSent(true);
      setIsRegistered(true);
      setOtpResent(true);
      setCanResendOtp(false);
      setCountdown(60);
      setLoading(false);
    } catch (err) {
      setError(err.message || "Unable to send verification email. Please try again.");
    } finally {
      setCaptchaToken(null);
      captchaRef.current?.reset();
      setLoading(false);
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

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setOtpLoading(true);
    try {
      const response = await apiFetch(`${BACKEND_API_URL}/api/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.email.trim(),
          otp: otp.trim?.() ?? otp,
          password: formData.newPassword.trim(),
        }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.msg || "OTP verification failed.");
      }
      const data = await response.json();
      localStorage.setItem(LOCAL_STORAGE_TOKEN_KEY, data.token);
      localStorage.setItem(LOCAL_STORAGE_USERNAME_KEY, data.username);
      localStorage.setItem(LOCAL_STORAGE_LOGIN_KEY, "true");
      sessionStorage.removeItem(SESSION_STORAGE_SHARELINKS_KEY);
      navigate(window.history.length > 2 ? -1 : "/");
      location.reload();
    } catch (err) {
      setOtpError(err.msg || "OTP verification failed.");
    } finally {
      setOtpLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!canResendOtp) return;
    setResendOtpLoading(true);
    setOtpResendError("");
    setOtpError("");
    setOtpResent(false);
    try {
      const response = await apiFetch(`${BACKEND_API_URL}/api/resend-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formData.email.trim() }),
      });
      const d = await response.json();
      if (!response.ok) {
        throw new Error(d.msg || "Unable to resend verification email. Please try again.");
      }
      setOtpResent(true);
      setCanResendOtp(false);
      setCountdown(60);
    } catch (err) {
      setOtpResent(false);
      setOtpResendError(err.message || "Unable to resend verification email. Please try again.");
    } finally {
      handleClearOTPError();
      setResendOtpLoading(false);
    }
  };

  const handleWrongEmail = async () => {
    setWrongEmailLoading(true);
    try {
      const response = await apiFetch(`${BACKEND_API_URL}/api/wrong-email`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formData.email.trim() }),
      });
      const data = await response.json();
      if (response.ok || data.msg === "User not found") {
        setTimeout(() => {
          navigate("/register");
          location.reload();
        }, 200);
      } else {
        setError(data.msg);
      }
    } catch {
      setError("Error deleting the account, please try again.");
    } finally {
      setWrongEmailLoading(false);
    }
  };

  useEffect(() => {
    let timer;
    if (!canResendOtp) {
      timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev === 1) {
            clearInterval(timer);
            setCanResendOtp(true);
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [canResendOtp]);

  return (
    <AuthLayout>
      <div className="w-full max-w-md mx-auto">
        {/* Title Header */}
        <div className="text-center mb-8">
          <h1 className="text-[28px] font-bold text-slate-900 tracking-tight flex items-center justify-center gap-2">
            {otpSent || isRegistered ? "Enter Verification Code" : "Create Account 🚀"}
          </h1>
          <p className="text-[15px] text-slate-500 mt-2 font-medium">
            {otpSent || isRegistered
              ? `We sent a 6-digit verification code to: ${formData.email}`
              : "Join thousands of developers today"}
          </p>
        </div>

        {isRegistered && !otpSent && (
          <div className="bg-blue-50 border border-blue-200/80 rounded-2xl p-4 flex gap-3 items-start mb-6">
            <AiOutlineExclamationCircle className="text-blue-600 text-xl flex-shrink-0 mt-0.5" />
            <p className="text-sm text-slate-700 leading-relaxed">
              We've sent a verification code to{" "}
              <span
                title={formData.email}
                className="font-bold text-blue-600"
              >
                {formData.email}
              </span>. If you don't see it, be sure to check your{" "}
              <span className="font-bold">spam folder</span>.
            </p>
          </div>
        )}

        {!otpSent ? (
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Username Field */}
            <div className="relative flex items-center">
              <div className="absolute left-4 text-blue-600 text-xl pointer-events-none">
                <HiOutlineUser />
              </div>
              <input
                type="text"
                name="username"
                placeholder="Username"
                value={formData.username}
                onChange={handleInputChange}
                required
                disabled={loading}
                className="w-full pl-12 pr-4 py-3.5 bg-white border border-blue-200/80 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-slate-800 placeholder-slate-400 text-[15px] outline-none transition-all shadow-sm"
              />
            </div>

            {/* Email Field */}
            <div className="relative flex items-center">
              <div className="absolute left-4 text-blue-600 text-xl pointer-events-none">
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
                className="w-full pl-12 pr-4 py-3.5 bg-white border border-blue-200/80 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-slate-800 placeholder-slate-400 text-[15px] outline-none transition-all shadow-sm"
              />
            </div>

            {/* Password Field */}
            <div className="relative flex items-center">
              <div className="absolute left-4 text-blue-600 text-xl pointer-events-none">
                <HiOutlineLockClosed />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                name="newPassword"
                placeholder="Password"
                value={formData.newPassword}
                onChange={handleInputChange}
                required
                disabled={loading}
                className="w-full pl-12 pr-12 py-3.5 bg-white border border-blue-200/80 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-slate-800 placeholder-slate-400 text-[15px] outline-none transition-all shadow-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-4 text-slate-600 hover:text-slate-800 cursor-pointer text-xl p-1 transition-colors"
              >
                {showPassword ? <HiOutlineEyeOff /> : <HiOutlineEye />}
              </button>
            </div>

            {error && (
              <p className="text-red-500 text-sm text-center font-medium bg-red-50 py-2 px-3 rounded-lg border border-red-100">
                {error}
              </p>
            )}

            <div className="flex justify-center py-2">
              <TurnstileCaptcha
                ref={captchaRef}
                onVerify={(token) => setCaptchaToken(token)}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full relative py-3.5 px-6 rounded-xl bg-[#6a35d8] hover:bg-[#5b2ebc] text-white font-medium text-[16px] transition-colors flex items-center justify-center cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <TbLoader className="animate-spin text-xl mr-2" /> Registering...
                </>
              ) : (
                <>
                  Create Account
                  <span className="absolute right-6 text-xl leading-none">→</span>
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleOtpSubmit} className="space-y-5">
            <div className="bg-blue-50 border border-blue-200/80 rounded-2xl p-4 flex gap-3 items-start">
              <AiOutlineExclamationCircle className="text-blue-600 text-xl flex-shrink-0 mt-0.5" />
              <p className="text-sm text-slate-700 leading-relaxed">
                Check your email <span className="font-bold text-blue-600">{formData.email}</span> for the 6-digit code. Check your spam folder if needed.
              </p>
            </div>

            <OtpInputForm onOtpChange={handleOtpChange} />

            {otpError && (
              <p className="text-red-500 text-sm text-center font-medium bg-red-50 py-2 px-3 rounded-lg border border-red-100">
                {otpError}
              </p>
            )}

            {otpResent && !otpError && (
              <p className="text-green-600 text-sm text-center font-medium bg-green-50 py-2 px-3 rounded-lg border border-green-100">
                Verification code resent! Please check your email.
              </p>
            )}

            {otpResendError && (
              <p className="text-red-500 text-sm text-center font-medium bg-red-50 py-2 px-3 rounded-lg border border-red-100">
                {otpResendError}
              </p>
            )}

            <button
              type="submit"
              disabled={otpLoading}
              className="w-full relative py-3.5 px-6 rounded-xl bg-[#6a35d8] hover:bg-[#5b2ebc] text-white font-medium text-[16px] transition-colors flex items-center justify-center cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-md"
            >
              {otpLoading ? (
                <>
                  <TbLoader className="animate-spin text-xl mr-2" /> Verifying OTP...
                </>
              ) : (
                <>
                  Verify OTP
                  <span className="absolute right-6 text-xl leading-none">→</span>
                </>
              )}
            </button>

            <div className="text-center mt-6 space-y-2">
              <p className="text-sm text-slate-500">
                Didn't receive the code?
              </p>
              <div>
                {canResendOtp ? (
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={resendOtpLoading}
                    className="text-sm font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer disabled:opacity-50"
                  >
                    {resendOtpLoading ? "Resending..." : "Resend OTP"}
                  </button>
                ) : (
                  <p className="text-sm text-slate-400 font-medium">
                    Resend available in {countdown} seconds
                  </p>
                )}
              </div>
              <div>
                <button
                  type="button"
                  onClick={handleWrongEmail}
                  disabled={wrongEmailLoading}
                  className="text-xs text-slate-400 hover:text-slate-600 hover:underline cursor-pointer mt-2"
                >
                  {wrongEmailLoading ? "Processing..." : "Wrong Email? Start Over"}
                </button>
              </div>
            </div>
          </form>
        )}

        {!isRegistered && !otpSent && (
          <>
            {/* OR Divider */}
            <div className="flex items-center gap-4 my-6 text-slate-400 text-[13px] font-medium">
              <div className="h-[1px] flex-1 bg-slate-200" />
              <span>OR</span>
              <div className="h-[1px] flex-1 bg-slate-200" />
            </div>

            {/* Google Login */}
            <div className={`relative ${!captchaToken || loading ? "pointer-events-none opacity-60" : ""}`}>
              <div className="flex justify-center rounded-xl overflow-hidden shadow-sm border border-blue-200/80">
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

            <p className="text-center mt-8 text-[14px] text-slate-500 font-medium">
              Already have an account?{" "}
              <button
                onClick={() => navigate("/login")}
                className="text-blue-600 font-medium cursor-pointer hover:underline ml-1"
              >
                Sign in
              </button>
            </p>
          </>
        )}
      </div>
    </AuthLayout>
  );
};

export default Register;
