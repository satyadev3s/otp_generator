import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Mail, ShieldCheck, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import { useAuthStore } from '../stores/useAuthStore';
import { VaultDial } from '../components/VaultDial';

export function SignupPage() {
  const navigate = useNavigate();
  const setPendingChallenge = useAuthStore((s) => s.setPendingChallenge);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setErrorMsg('Enter your full name.');
      return;
    }
    if (!trimmedEmail) {
      setErrorMsg('Enter your email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.post('/auth/otp/request', {
        identifier: trimmedEmail,
        channel: 'email',
        purpose: 'signup',
      });

      const data = res.data?.data || {};
      const now = Date.now();
      setPendingChallenge({
        identifier: trimmedEmail,
        name: trimmedName,
        channel: 'email',
        purpose: 'signup',
        expiresAt: now + (data.expiresInSeconds || 300) * 1000,
        resendAvailableAt: now + (data.cooldownSeconds || 30) * 1000,
        devOtp: data.devOtp || null,
      });

      toast.success('Verification code sent to your email');
      navigate('/verify');
    } catch (err) {
      const msg =
        err.response?.data?.error?.details?.[0]?.message ||
        err.response?.data?.error?.message ||
        'Unable to send verification email. Check your connection.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="mx-auto my-auto w-full max-w-5xl pb-24 md:pb-0"
    >
      <div className="vault-card grid overflow-hidden md:grid-cols-12">
        {/* Left Brand + Vault Dial Panel */}
        <div className="relative hidden flex-col justify-between border-b border-border bg-surface-elevated/50 p-6 md:col-span-5 md:flex md:border-b-0 md:border-r lg:p-8">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-accent-text">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              SMTP Mail Registration
            </span>
            <h2 className="mt-4 text-xl font-bold tracking-tight text-text lg:text-2xl">
              Create your vault, <br />
              no passwords needed.
            </h2>
            <p className="mt-2 text-sm text-text-muted">
              Verify your email once with a 6-digit SMTP one-time code to provision your account.
            </p>
          </div>

          <VaultDial filledDigits={email.trim().length > 3 ? 2 : 0} status="idle" />

          <div className="rounded-xl border border-border bg-bg/60 p-3 font-mono text-[11px] text-text-muted">
            <span className="text-accent-text">$</span> transport: Nodemailer SMTP
            <br />
            <span className="text-violet-text">$</span> ttl: 5m // bcrypt-hashed
          </div>
        </div>

        {/* Right Signup Form Panel */}
        <div className="p-5 sm:p-8 md:col-span-7">
          <div className="mb-6">
            <p className="font-mono text-xs uppercase tracking-widest text-accent-text">
              SIGNUP // SMTP OTP
            </p>
            <h1 className="fluid-h2 mt-1 font-bold text-text">Create an account</h1>
            <p className="mt-1.5 text-sm text-text-muted">
              We&apos;ll send a 6-digit verification code to your email via SMTP.
            </p>
          </div>

          <form id="signup-otp-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="signup-name" className="mb-2 block text-sm font-medium text-text">
                Full name
              </label>
              <div className="relative">
                <User
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
                  aria-hidden="true"
                />
                <input
                  id="signup-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Alex Mercer"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  className="h-12 min-h-[44px] w-full rounded-xl border border-border bg-surface-elevated pl-10 pr-4 text-sm text-text placeholder:text-text-muted/60 focus:border-accent-text focus:shadow-glow-accent focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="signup-email" className="mb-2 block text-sm font-medium text-text">
                Email address
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
                  aria-hidden="true"
                />
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder="alex@company.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  aria-invalid={Boolean(errorMsg)}
                  aria-describedby={errorMsg ? 'signup-error' : undefined}
                  className="h-12 min-h-[44px] w-full rounded-xl border border-border bg-surface-elevated pl-10 pr-4 font-mono text-sm text-text placeholder:text-text-muted/60 focus:border-accent-text focus:shadow-glow-accent focus:outline-none"
                />
              </div>
            </div>

            <div aria-live="polite" className="min-h-[20px]">
              {errorMsg && (
                <p id="signup-error" className="font-mono text-xs text-danger">
                  {errorMsg}
                </p>
              )}
            </div>

            <motion.button
              type="submit"
              disabled={isSubmitting}
              whileTap={{ scale: 0.985 }}
              className="hidden h-12 min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-accent px-6 text-sm font-semibold text-accent-ink shadow-glow-accent transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60 md:inline-flex"
            >
              <span>{isSubmitting ? 'Sending OTP...' : 'Create account with Email OTP'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </motion.button>
          </form>

          <p className="mt-6 text-center text-sm text-text-muted">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-accent-text underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-bg/90 p-3 backdrop-blur-xl md:hidden">
        <button
          type="submit"
          form="signup-otp-form"
          disabled={isSubmitting}
          className="flex h-12 min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-accent px-6 text-sm font-semibold text-accent-ink shadow-glow-accent disabled:opacity-60"
        >
          <span>{isSubmitting ? 'Sending OTP...' : 'Create account with Email OTP'}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </motion.div>
  );
}
