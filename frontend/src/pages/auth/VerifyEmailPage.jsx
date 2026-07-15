import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, Mail, ShieldAlert } from "lucide-react";
import toast from "react-hot-toast";
import {
  resendRegistrationOtp,
  resendVerification,
  verifyEmail,
  verifyRegistration,
} from "../../api/auth.api";
import OtpInput from "../../components/auth/OtpInput";
import ResendOtpButton from "../../components/auth/ResendOtpButton";
import { useAuth } from "../../hooks/useAuth";

export default function VerifyEmailPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isRegistrationMode = location.state?.mode === "registration";

  const [identifier, setIdentifier] = useState(location.state?.identifier || "");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isRegistrationMode && user?.emailVerified) {
      navigate("/jobs", { replace: true });
    } else if (user && !identifier) {
      setIdentifier(user.email || user.username);
    }
  }, [user, navigate, identifier, isRegistrationMode]);

  const handleVerify = async (event) => {
    if (event?.preventDefault) event.preventDefault();
    if (!identifier || otp.length !== 6) return;

    setLoading(true);
    setError("");

    try {
      const verifyRequest = isRegistrationMode ? verifyRegistration : verifyEmail;
      const res = await verifyRequest({ identifier, otp });

      if (res.success) {
        setSuccess(true);
        toast.success(
          isRegistrationMode
            ? "Email verified. Account created successfully!"
            : "Email verified successfully!"
        );

        if (isRegistrationMode) {
          setTimeout(() => {
            navigate("/login", {
              replace: true,
              state: {
                registered: true,
                identifier: res.data?.email || identifier,
              },
            });
          }, 1500);
        } else if (user) {
          setTimeout(() => {
            if (user.role === "admin") navigate("/admin");
            else if (user.accountStatus !== "active") navigate("/account-status");
            else navigate("/jobs");
            window.location.reload();
          }, 1500);
        }
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err.message || "Verification failed";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!identifier) {
      toast.error("Please enter your email or username first.");
      throw new Error("Missing identifier");
    }

    const resendRequest = isRegistrationMode ? resendRegistrationOtp : resendVerification;
    const res = await resendRequest({ identifier });
    toast.success("Verification code resent. Please check your inbox.");
    return res;
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative bg-slate-50">
      <div className="w-full max-w-md relative z-10 animate-slide-up">
        <div className="text-center mb-8 relative z-10">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-indigo-100 border border-indigo-200 mb-4">
            <Mail className="w-6 h-6 text-indigo-600" />
          </div>
          <h1 className="font-display text-3xl font-bold text-slate-900 tracking-tight">
            Verify your email
          </h1>
          <p className="text-slate-500 text-sm mt-1.5 font-medium">
            {isRegistrationMode
              ? "Enter the code to finish creating your account"
              : "We sent a 6-digit code to your inbox"}
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 sm:p-10">
          {success ? (
            <div className="text-center py-4">
              <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 bg-emerald-100 border border-emerald-200">
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 mb-2">
                {isRegistrationMode ? "Account Created!" : "Email Verified!"}
              </h2>
              <p className="text-slate-500 text-sm mb-8 max-w-xs mx-auto leading-relaxed">
                {isRegistrationMode
                  ? "Your email is verified and your BCET Connect account is ready."
                  : "Thank you for verifying your email address. Your account is now secure."}
              </p>
              {!user && (
                <Link
                  to="/login"
                  className="w-full btn-primary flex items-center justify-center gap-2"
                >
                  Continue to Login <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>
          ) : (
            <form onSubmit={handleVerify} className="space-y-6">
              {!user && (
                <div>
                  <label className="label">Email or Username</label>
                  <input
                    type="text"
                    value={identifier}
                    onChange={(event) => setIdentifier(event.target.value)}
                    placeholder="Enter your email or username"
                    className="input-field"
                    required
                  />
                </div>
              )}

              <div>
                <label className="label text-center block !mb-4">Enter 6-digit Code</label>
                <div className="flex justify-center">
                  <OtpInput
                    length={6}
                    value={otp}
                    onChange={setOtp}
                    onSubmit={() => handleVerify()}
                  />
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg text-sm font-medium">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || otp.length !== 6 || !identifier}
                className="w-full btn-primary flex items-center justify-center gap-2 mt-4"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <CheckCircle2 className="w-5 h-5" />
                )}
                {loading ? "Verifying..." : "Verify Email"}
              </button>

              <div className="pt-4 flex justify-center">
                <ResendOtpButton onResend={handleResend} />
              </div>
            </form>
          )}

          {!success && !user && (
            <div className="mt-8 pt-6 border-t border-slate-100 text-center">
              <Link
                to="/login"
                className="text-sm font-medium text-primary-600 hover:text-primary-700 flex items-center justify-center gap-1.5 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" /> Back to Sign In
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
