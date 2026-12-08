import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import { OtpInput } from '../components/OtpInput';

export function ForgotPasswordPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState('request'); // 'request' | 'reset'
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [resendAvailableAt, setResendAvailableAt] = useState(0);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const resendRemaining = Math.max(0, Math.ceil((resendAvailableAt - now) / 1000));

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmed = email.trim();
    if (!trimmed) {
      setErrorMsg('Please enter your email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.post('/auth/forgot-password', { email: trimmed });
      const data = res.data?.data || {};
      setResendAvailableAt(Date.now() + (data.cooldownSeconds || 30) * 1000);
      setStep('reset');
      toast.success('Password reset code sent to your email');
    } catch (err) {
      const msg =
        err.response?.data?.error?.details?.[0]?.message ||
        err.response?.data?.error?.message ||
        'Unable to send reset code. Please try again.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (resendRemaining > 0) return;
    setErrorMsg('');
    try {
      const res = await api.post('/auth/otp/resend', {
        identifier: email.trim(),
        channel: 'email',
        purpose: 'reset',
      });
      const data = res.data?.data || {};
      setResendAvailableAt(Date.now() + (data.cooldownSeconds || 30) * 1000);
      setOtp('');
      toast.success('New reset code sent');
    } catch (err) {
      const msg = err.response?.data?.error?.message || 'Please wait before resending.';
      setErrorMsg(msg);
      toast.error(msg);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (otp.length !== 6) {
      setErrorMsg('Please enter the 6-digit verification code.');
      return;
    }
    if (newPassword.length < 8) {
      setErrorMsg('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.post('/auth/reset-password', {
        email: email.trim(),
        otp,
        newPassword,
      });

      toast.success('Password updated! Please sign in.');
      navigate('/login');
    } catch (err) {
      const msg =
        err.response?.data?.error?.details?.[0]?.message ||
        err.response?.data?.error?.message ||
        'Unable to reset password. Check your code and try again.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="w-full max-w-[420px]"
    >
      <div className="auth-card p-6 sm:p-8">
        <Link
          to="/login"
          className="mb-4 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-text-muted transition-colors hover:text-text"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to sign in</span>
        </Link>

        {step === 'request' ? (
          <>
            <div className="mb-6">
              <h1 className="text-2xl font-bold tracking-tight text-text">Reset your password</h1>
              <p className="mt-1.5 text-sm text-text-muted">
                Enter your email address and we&apos;ll send you a 6-digit reset code.
              </p>
            </div>

            <form onSubmit={handleRequestReset} className="space-y-4" noValidate>
              <div>
                <label htmlFor="reset-email" className="mb-1.5 block text-sm font-medium text-text">
                  Email address
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    className="h-11 min-h-[44px] w-full rounded-lg border border-border bg-surface-elevated pl-10 pr-3.5 text-sm text-text placeholder:text-text-muted/60 focus:border-accent focus:shadow-glow-accent focus:outline-none"
                  />
                </div>
              </div>

              {errorMsg && (
                <p role="alert" className="text-xs font-medium text-danger">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex h-11 min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-ink transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span>{isSubmitting ? 'Sending code...' : 'Send reset code'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </>
        ) : (
          <>
            <div className="mb-5">
              <h1 className="text-2xl font-bold tracking-tight text-text">Set a new password</h1>
              <p className="mt-1.5 break-all text-sm text-text-muted">
                Enter the 6-digit code sent to{' '}
                <span className="font-medium text-text">{email}</span>
              </p>
            </div>

            <form onSubmit={handleResetPassword} className="space-y-4" noValidate>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-text">
                  Verification code
                </label>
                <OtpInput
                  value={otp}
                  onChange={(val) => {
                    setOtp(val);
                    if (errorMsg) setErrorMsg('');
                  }}
                />
              </div>

              <div>
                <label htmlFor="new-password" className="mb-1.5 block text-sm font-medium text-text">
                  New password
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="new-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Min. 8 characters"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    className="h-11 min-h-[44px] w-full rounded-lg border border-border bg-surface-elevated pl-10 pr-11 text-sm text-text placeholder:text-text-muted/60 focus:border-accent focus:shadow-glow-accent focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-0.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-text-muted hover:text-text"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirm-password"
                  className="mb-1.5 block text-sm font-medium text-text"
                >
                  Confirm new password
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Re-enter password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    className="h-11 min-h-[44px] w-full rounded-lg border border-border bg-surface-elevated pl-10 pr-3.5 text-sm text-text placeholder:text-text-muted/60 focus:border-accent focus:shadow-glow-accent focus:outline-none"
                  />
                </div>
              </div>

              {errorMsg && (
                <p role="alert" className="text-xs font-medium text-danger">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex h-11 min-h-[44px] w-full items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-ink transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? 'Updating password...' : 'Update password'}
              </button>

              <div className="flex items-center justify-center">
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resendRemaining > 0}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-text-muted transition-colors hover:text-text disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {resendRemaining > 0
                      ? `Resend code in ${resendRemaining}s`
                      : "Didn't receive a code? Resend"}
                  </span>
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </motion.div>
  );
}
