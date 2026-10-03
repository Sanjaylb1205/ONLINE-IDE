import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { AiOutlineExclamationCircle } from "react-icons/ai";
import { TbLoader } from "react-icons/tb";
import { HiOutlineMail, HiOutlineLockClosed, HiOutlineEye, HiOutlineEyeOff } from "react-icons/hi";
import TurnstileCaptcha from "../utils/TurnstileCaptcha";
import OtpInputForm from "../utils/OtpInputForm";
import { apiFetch } from "../utils/apifetch";
import AuthLayout from "../components/AuthLayout";
import {
  SESSION_STORAGE_SHARELINKS_KEY,
  SESSION_STORAGE_FETCH_STATUS_KEY,
  LOCAL_STORAGE_TOKEN_KEY,
  LOCAL_STORAGE_USERNAME_KEY,
  LOCAL_STORAGE_LOGIN_KEY,
  LOCAL_STORAGE_GOOGLE_USER,
  BACKEND_API_URL,
  EMAIL_REGEX,
  PASSWORD_REGEX,
} from "../utils/constants";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [captchaToken, setCaptchaToken] = useState(null);
  const [showConfirmPassword, setShowconfirmPassword] = useState(false);
  const [shownewPassword, setshownewPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLogin, setIsLogin] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpResent, setOtpResent] = useState(false);
  const [otpResendError, setOtpResendError] = useState("");
  const [canResendOtp, setCanResendOtp] = useState(false);
  const [resendOtpLoading, setResendOtpLoading] = useState(false);
  const [countdown, setCountdown] = useState(60);

  const captchaRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    document.title =
      emailVerified && !otpVerified
        ? "OTP Verification"
        : otpVerified
        ? "Set New Password"
        : "Forgot Password";
  }, [emailVerified, otpVerified]);

  useEffect(() => {
    const isLogin = localStorage.getItem(LOCAL_STORAGE_LOGIN_KEY);
    setIsLogin(isLogin === "true");
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name === "email") {
      setEmail(value);
    } else if (name === "newPassword") {
      setNewPassword(value);
    } else if (name === "confirmPassword") {
      setConfirmPassword(value);
    }
    if (error) {
      setError("");
    }
  };

  const handleClearOTPEror = () => {
    if (otpResendError) {
      setOtpResendError("");
    }
  };

  const handleOtpChange = (newOtp) => {
    setOtp(newOtp);
    if (error) {
      setError("");
    }
  };

  const maskEmail = (email) => {
    const [username, domain] = email.trim().split("@");
    const visiblePart =
      username.length <= 5 ? username[0] : username.slice(0, 5);
    return `${visiblePart}..@${domain}`;
  };

  const handleSubmitEmail = async (e) => {
    e.preventDefault();

    if (!EMAIL_REGEX.test(email.trim())) {
      setError("Invalid email format");
      return;
    }
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await apiFetch(`${BACKEND_API_URL}/api/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), turnstileToken: captchaToken || "dev-bypass" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.msg || "Unable to send verification email. Please try again.");
      setSuccess("Verification code sent! Please check your email.");
      setEmailVerified(true);
      setCanResendOtp(false);
      setCountdown(60);

      // Start countdown
      let interval = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            setCanResendOtp(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (err) {
      setError(err.message || "Unable to send verification email. Please try again.");
    } finally {
      setLoading(false);
      setCaptchaToken(null);
      captchaRef.current?.reset();
    }
  };

  const handleResendOtp = async () => {
    if (!canResendOtp) return;

    setResendOtpLoading(true);
    setError("");
    setOtpResendError("");
    setSuccess("");
    setOtpResent(false);

    try {
      const response = await apiFetch(`${BACKEND_API_URL}/api/resend-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.msg || "Unable to resend verification code. Please try again.");
      }
      setOtpResent(true);
      setSuccess("Verification code resent! Please check your email.");
      setCanResendOtp(false);
      setCountdown(60);

      let interval = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            setCanResendOtp(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (err) {
      setError(err.message || "Unable to resend verification code. Please try again.");
    } finally {
      setResendOtpLoading(false);
    }
  };

  const handleSubmitOtp = async (e) => {
    e.preventDefault();

    if (loading) return;
    if (otp.length < 6) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await apiFetch(`${BACKEND_API_URL}/api/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), otp }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.msg || "Invalid OTP");
      setSuccess("OTP verified successfully!");
      setOtpVerified(true);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitNewPassword = async (e) => {
    e.preventDefault();
    if (loading) return;
    if (newPassword.trim().length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (!PASSWORD_REGEX.test(newPassword.trim())) {
      setError(
        "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character."
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await apiFetch(`${BACKEND_API_URL}/api/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), newPassword: newPassword.trim(), otp }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.msg || "Password reset failed");

      setSuccess("Password reset successfully! Redirecting...");
      setTimeout(() => {
        if (isLogin) {
          localStorage.setItem(LOCAL_STORAGE_TOKEN_KEY, data.token);
          localStorage.setItem(LOCAL_STORAGE_USERNAME_KEY, data.username);
          localStorage.setItem(LOCAL_STORAGE_LOGIN_KEY, "true");
          localStorage.setItem(LOCAL_STORAGE_GOOGLE_USER, data.isgoogleuser);
          sessionStorage.removeItem(SESSION_STORAGE_SHARELINKS_KEY);
          sessionStorage.removeItem(SESSION_STORAGE_FETCH_STATUS_KEY);
          navigate("/");
          location.reload();
        } else {
          navigate("/login");
        }
      }, 2000);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="w-full max-w-md mx-auto">
        {/* Title Header */}
        <div className="text-center mb-8">
          <h1 className="text-[28px] font-bold text-slate-900 tracking-tight">
            {!emailVerified
              ? "Forgot Password?"
              : !otpVerified
              ? "Enter Verification Code"
              : "Create New Password"}
          </h1>
          <p className="text-[15px] text-slate-500 mt-2 font-medium">
            {!emailVerified
              ? "Enter your email to receive an OTP"
              : !otpVerified
              ? `We sent a 6-digit verification code to: ${email}`
              : "Please enter your new password below"}
          </p>
        </div>

        {!emailVerified && (
          <form onSubmit={handleSubmitEmail} className="space-y-5">
            <div className="relative flex items-center">
              <div className="absolute left-4 text-blue-600 text-xl pointer-events-none">
                <HiOutlineMail />
              </div>
              <input
                type="email"
                name="email"
                placeholder="Email address"
                value={email}
                onChange={handleInputChange}
                required
                disabled={loading}
                className="w-full pl-12 pr-4 py-3.5 bg-white border border-blue-200/80 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-slate-800 placeholder-slate-400 text-[15px] outline-none transition-all shadow-sm"
              />
            </div>

            {error && (
              <p className="text-red-500 text-sm text-center font-medium bg-red-50 py-2 px-3 rounded-lg border border-red-100">
                {error}
              </p>
            )}

            <div className="flex justify-center py-2">
              <TurnstileCaptcha ref={captchaRef} onVerify={(token) => setCaptchaToken(token)} />
            </div>

            {otpResent && !error && (
              <p className="text-green-600 text-sm text-center font-medium bg-green-50 py-2 px-3 rounded-lg border border-green-100">
                Verification code resent! Please check your email.
              </p>
            )}

            {success && (
              <p className="text-green-600 text-sm text-center font-medium bg-green-50 py-2 px-3 rounded-lg border border-green-100">
                {success}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full relative py-3.5 px-6 rounded-xl bg-[#6a35d8] hover:bg-[#5b2ebc] text-white font-medium text-[16px] transition-colors flex items-center justify-center cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-md"
            >
              {loading ? (
                <>
                  <TbLoader className="animate-spin text-xl mr-2" /> Sending OTP...
                </>
              ) : (
                <>
                  Send OTP
                  <span className="absolute right-6 text-xl leading-none">→</span>
                </>
              )}
            </button>
          </form>
        )}

        {emailVerified && !otpVerified && (
          <form onSubmit={handleSubmitOtp} className="space-y-5">
            <div className="bg-blue-50 border border-blue-200/80 rounded-2xl p-4 flex gap-3 items-start">
              <AiOutlineExclamationCircle className="text-blue-600 text-xl flex-shrink-0 mt-0.5" />
              <p className="text-sm text-slate-700 leading-relaxed">
                Check your email <span className="font-bold text-blue-600">{email}</span> for the 6-digit code. Check your spam folder if needed.
              </p>
            </div>

            <OtpInputForm onOtpChange={handleOtpChange} />

            {error && (
              <p className="text-red-500 text-sm text-center font-medium bg-red-50 py-2 px-3 rounded-lg border border-red-100">
                {error}
              </p>
            )}

            {success && (
              <p className="text-green-600 text-sm text-center font-medium bg-green-50 py-2 px-3 rounded-lg border border-green-100">
                {success}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full relative py-3.5 px-6 rounded-xl bg-[#6a35d8] hover:bg-[#5b2ebc] text-white font-medium text-[16px] transition-colors flex items-center justify-center cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-md"
            >
              {loading ? (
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
            </div>
          </form>
        )}

        {otpVerified && (
          <form onSubmit={handleSubmitNewPassword} className="space-y-5">
            <div className="relative flex items-center">
              <div className="absolute left-4 text-blue-600 text-xl pointer-events-none">
                <HiOutlineLockClosed />
              </div>
              <input
                type={shownewPassword ? "text" : "password"}
                name="newPassword"
                placeholder="New Password"
                value={newPassword}
                onChange={handleInputChange}
                required
                disabled={loading}
                className="w-full pl-12 pr-12 py-3.5 bg-white border border-blue-200/80 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-slate-800 placeholder-slate-400 text-[15px] outline-none transition-all shadow-sm"
              />
              <button
                type="button"
                onClick={() => setshownewPassword((prev) => !prev)}
                className="absolute right-4 text-slate-600 hover:text-slate-800 cursor-pointer text-xl p-1 transition-colors"
              >
                {shownewPassword ? <HiOutlineEyeOff /> : <HiOutlineEye />}
              </button>
            </div>

            <div className="relative flex items-center">
              <div className="absolute left-4 text-blue-600 text-xl pointer-events-none">
                <HiOutlineLockClosed />
              </div>
              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                placeholder="Confirm Password"
                value={confirmPassword}
                onChange={handleInputChange}
                required
                disabled={loading}
                className="w-full pl-12 pr-12 py-3.5 bg-white border border-blue-200/80 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl text-slate-800 placeholder-slate-400 text-[15px] outline-none transition-all shadow-sm"
              />
              <button
                type="button"
                onClick={() => setShowconfirmPassword((prev) => !prev)}
                className="absolute right-4 text-slate-600 hover:text-slate-800 cursor-pointer text-xl p-1 transition-colors"
              >
                {showConfirmPassword ? <HiOutlineEyeOff /> : <HiOutlineEye />}
              </button>
            </div>

            {error && (
              <div className="space-y-2 text-center">
                <p className="text-red-500 text-sm font-medium bg-red-50 py-2 px-3 rounded-lg border border-red-100">
                  {error}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setOtpVerified(false);
                    setEmailVerified(false);
                    setError("");
                    setOtp("");
                    setNewPassword("");
                    setConfirmPassword("");
                  }}
                  className="text-sm font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                >
                  ← Request a new code
                </button>
              </div>
            )}

            {success && (
              <p className="text-green-600 text-sm text-center font-medium bg-green-50 py-2 px-3 rounded-lg border border-green-100">
                {success}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full relative py-3.5 px-6 rounded-xl bg-[#6a35d8] hover:bg-[#5b2ebc] text-white font-medium text-[16px] transition-colors flex items-center justify-center cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <TbLoader className="animate-spin text-xl mr-2" /> Resetting Password...
                </>
              ) : (
                <>
                  Reset Password
                  <span className="absolute right-6 text-xl leading-none">→</span>
                </>
              )}
            </button>
          </form>
        )}

        {!isLogin && (
          <p className="text-center mt-8 text-[14px] text-slate-500 font-medium">
            Remember your password?{" "}
            <button
              onClick={() => navigate("/login")}
              className="text-blue-600 font-medium cursor-pointer hover:underline ml-1"
            >
              Sign in
            </button>
          </p>
        )}
      </div>
    </AuthLayout>
  );
};

export default ForgotPassword;
