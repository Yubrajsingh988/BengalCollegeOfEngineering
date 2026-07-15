import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import {
  KeyRound, Zap, ArrowLeft, Eye, EyeOff,
  Mail, ShieldCheck, Lock, CheckCircle2,
  Fingerprint, Lightbulb, ShieldAlert
} from "lucide-react";
import toast from "react-hot-toast";
import { requestPasswordReset, verifyPasswordResetOtp, resetPassword } from "../../api/auth.api";
import OtpInput from "../../components/auth/OtpInput";
import ResendOtpButton from "../../components/auth/ResendOtpButton";

/* ─── Step config ─── */
const STEPS = [
  { id: 0, label: "Identify", icon: Mail, desc: "Enter your account identifier" },
  { id: 1, label: "Verify", icon: ShieldCheck, desc: "Enter the OTP sent to your email" },
  { id: 2, label: "Reset", icon: Lock, desc: "Set your new password" },
];

/* ─── Animated step progress ─── */
function ResetStepIndicator({ currentStep, success }) {
  return (
    <div className="flex items-center justify-center gap-0 mb-7 select-none">
      {STEPS.map((step, idx) => {
        const StepIcon = step.icon;
        const isCompleted = success ? true : idx < currentStep;
        const isActive = !success && idx === currentStep;
        return (
          <div key={step.label} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300
                  ${isCompleted
                    ? "bg-primary-600 border-primary-600"
                    : isActive
                    ? "bg-white border-primary-500"
                    : "bg-slate-50 border-slate-200"
                  }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="w-5 h-5 text-white" />
                ) : (
                  <StepIcon className={`w-4 h-4 ${isActive ? "text-primary-600" : "text-slate-500"}`} />
                )}
              </div>
              <span
                className={`text-xs mt-1.5 font-semibold transition-colors duration-300 uppercase tracking-wider ${
                  isCompleted || isActive ? "text-primary-700" : "text-slate-500"
                }`}
              >
                {step.label}
              </span>
            </div>
            {idx < STEPS.length - 1 && (
              <div
                className={`w-12 sm:w-16 h-px mx-1 -mt-4 transition-all duration-500 ${
                  idx < currentStep || success ? "bg-primary-500" : "bg-slate-200"
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [success, setSuccess] = useState(false);

  // State collected across steps
  const [identifier, setIdentifier] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");

  const { register, handleSubmit, formState: { errors }, setError } = useForm();
  const { register: registerNewPass, handleSubmit: handleNewPassSubmit, formState: { errors: errorsNewPass }, setError: setErrorNewPass, watch: watchNewPass } = useForm();
  const newPasswordValue = watchNewPass("newPassword");

  const handleRequestOtp = async (data) => {
    setLoading(true);
    try {
      setIdentifier(data.identifier);
      await requestPasswordReset({ identifier: data.identifier });
      toast.success("If this account exists, an OTP has been sent.");
      setCurrentStep(1);
    } catch (err) {
      // Don't leak enum info, just move forward or show generic
      toast.success("If this account exists, an OTP has been sent.");
      setCurrentStep(1);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (otp.length !== 6) return;
    setLoading(true);
    try {
      const res = await verifyPasswordResetOtp({ identifier, otp });
      if (res.success && res.data?.resetToken) {
        setResetToken(res.data.resetToken);
        toast.success("OTP verified!");
        setCurrentStep(2);
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    const res = await requestPasswordReset({ identifier });
    toast.success("OTP resent to your email.");
    return res;
  };

  const handleResetPassword = async (data) => {
    if (!resetToken) {
      toast.error("Session expired, please restart.");
      setCurrentStep(0);
      return;
    }
    setLoading(true);
    try {
      const res = await resetPassword({ resetToken, newPassword: data.newPassword });
      if (res.success) {
        setSuccess(true);
        toast.success("Password reset successful!");
        setResetToken("");
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || "Reset failed";
      setErrorNewPass("root", { message: msg });
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative bg-slate-50">
      <div className="w-full max-w-md relative z-10 animate-slide-up">

        {/* Header */}
        <div className="text-center mb-8 relative z-10">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-primary-100 border border-primary-200 mb-4">
            <Fingerprint className="w-6 h-6 text-primary-600" />
          </div>
          <h1 className="font-display text-3xl font-bold text-slate-900 tracking-tight">Reset Password</h1>
          <p className="text-slate-500 text-sm mt-1.5 font-medium">Recover access to your BCET Connect account</p>
        </div>

        {/* Step indicator */}
        <ResetStepIndicator currentStep={currentStep} success={success} />

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 sm:p-10">

            {success ? (
              /* ── Success state ── */
              <div className="text-center py-4">
                <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 bg-emerald-100 border border-emerald-200">
                  <KeyRound className="w-8 h-8 text-emerald-600" />
                </div>
                <h2 className="font-display text-xl font-bold text-slate-900 mb-2">Password Reset!</h2>
                <p className="text-slate-500 text-sm mb-8 max-w-xs mx-auto leading-relaxed">
                  Your password has been updated successfully. You can now sign in with your new credentials.
                </p>
                <Link
                  to="/login"
                  className="w-full btn-primary flex items-center justify-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4" /> Back to Login
                </Link>
              </div>
            ) : (
              /* ── Form state ── */
              <>
                <div className="mb-8 text-center sm:text-left">
                  <h2 className="font-display text-xl font-bold text-slate-900">Account Recovery</h2>
                  <p className="text-slate-500 text-sm mt-1">
                    {currentStep === 0
                      ? "Start by entering your account identifier"
                      : currentStep === 1
                      ? "Enter the 6-digit OTP sent to your email"
                      : "Almost there — set your new password"}
                  </p>
                </div>

                {currentStep === 0 && (
                  <form onSubmit={handleSubmit(handleRequestOtp)} noValidate className="space-y-5">
                    <div>
                      <label className="label">Email or Username</label>
                      <input
                        type="text"
                        placeholder="Your identifier"
                        className={`input-field ${errors.identifier ? "border-red-300 focus:border-red-500 focus:ring-red-200" : ""}`}
                        {...register("identifier", { required: "Identifier is required" })}
                      />
                      {errors.identifier && <p className="form-error">{errors.identifier.message}</p>}
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full btn-primary flex items-center justify-center gap-2 mt-4"
                    >
                      {loading ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <Mail className="w-5 h-5" />
                      )}
                      {loading ? "Sending OTP..." : "Request OTP"}
                    </button>
                  </form>
                )}

                {currentStep === 1 && (
                  <form onSubmit={handleVerifyOtp} className="space-y-6">
                    <div>
                      <label className="label text-center block !mb-4">Enter 6-digit Code</label>
                      <div className="flex justify-center">
                        <OtpInput
                          length={6}
                          value={otp}
                          onChange={setOtp}
                          onSubmit={() => handleVerifyOtp()}
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading || otp.length !== 6}
                      className="w-full btn-primary flex items-center justify-center gap-2 mt-4"
                    >
                      {loading ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <ShieldCheck className="w-5 h-5" />
                      )}
                      {loading ? "Verifying..." : "Verify OTP"}
                    </button>
                    
                    <div className="pt-4 flex justify-center">
                      <ResendOtpButton onResend={handleResendOtp} />
                    </div>
                  </form>
                )}

                {currentStep === 2 && (
                  <form onSubmit={handleNewPassSubmit(handleResetPassword)} noValidate className="space-y-5">
                    <div>
                      <label className="label">New Password</label>
                      <div className="relative">
                        <input
                          type={showPass ? "text" : "password"}
                          placeholder="Enter new password"
                          className={`input-field pr-11 ${errorsNewPass.newPassword ? "border-red-300 focus:border-red-500 focus:ring-red-200" : ""}`}
                          {...registerNewPass("newPassword", {
                            required: "New password is required",
                            minLength: { value: 6, message: "At least 6 characters" },
                          })}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPass((p) => !p)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-600 transition-colors p-1"
                          tabIndex={-1}
                        >
                          {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      {errorsNewPass.newPassword && <p className="form-error">{errorsNewPass.newPassword.message}</p>}
                    </div>
                    
                    <div>
                      <label className="label">Confirm New Password</label>
                      <div className="relative">
                        <input
                          type={showPass ? "text" : "password"}
                          placeholder="Confirm new password"
                          className={`input-field pr-11 ${errorsNewPass.confirmPassword ? "border-red-300 focus:border-red-500 focus:ring-red-200" : ""}`}
                          {...registerNewPass("confirmPassword", {
                            required: "Please confirm your password",
                            validate: (value) => value === newPasswordValue || "Passwords do not match"
                          })}
                        />
                      </div>
                      {errorsNewPass.confirmPassword && <p className="form-error">{errorsNewPass.confirmPassword.message}</p>}
                    </div>

                    {errorsNewPass.root && (
                      <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3">
                        <p className="text-red-600 text-sm font-medium text-center">{errorsNewPass.root.message}</p>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full btn-primary flex items-center justify-center gap-2 mt-4"
                    >
                      {loading ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <KeyRound className="w-5 h-5" />
                      )}
                      {loading ? "Resetting..." : "Reset Password"}
                    </button>
                  </form>
                )}

                <div className="mt-8 pt-6 border-t border-slate-100 text-center">
                  <Link
                    to="/login"
                    className="text-sm font-medium text-primary-600 hover:text-primary-700 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back to Sign In
                  </Link>
                </div>
              </>
            )}
        </div>
      </div>
    </div>
  );
}
