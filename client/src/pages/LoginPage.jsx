import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import { useAuthStore } from '../stores/useAuthStore';

export function LoginPage() {
  const navigate = useNavigate();
  const setPendingChallenge = useAuthStore((s) => s.setPendingChallenge);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg('Please enter your email and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.post('/auth/login', {
        email: trimmedEmail,
        password,
      });

      const data = res.data?.data || {};
      const now = Date.now();
      setPendingChallenge({
        identifier: data.identifier || trimmedEmail,
        channel: 'email',
        purpose: 'login',
        expiresAt: now + (data.expiresInSeconds || 300) * 1000,
        resendAvailableAt: now + (data.cooldownSeconds || 30) * 1000,
        devOtp: data.devOtp || null,
        emailPreviewUrl: data.emailPreviewUrl || null,
      });

      toast.success('Password verified! Enter the OTP sent to your email.');
      navigate('/verify');
    } catch (err) {
      const msg =
        err.response?.data?.error?.details?.[0]?.message ||
        err.response?.data?.error?.message ||
        'Invalid email or password.';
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
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-text">Sign in to OtpGate</h1>
          <p className="mt-1.5 text-sm text-text-muted">
            Enter your email and password, then verify with your email OTP.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="login-email" className="mb-1.5 block text-sm font-medium text-text">
              Email address
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
                aria-hidden="true"
              />
              <input
                id="login-email"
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

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="login-password" className="block text-sm font-medium text-text">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-accent-text hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
                aria-hidden="true"
              />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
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
            <span>{isSubmitting ? 'Verifying...' : 'Continue'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>

        <div className="mt-6 border-t border-border pt-5 text-center text-sm text-text-muted">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-semibold text-accent-text hover:underline">
            Register
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
