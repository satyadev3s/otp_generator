import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import { useAuthStore } from '../stores/useAuthStore';
import { OtpInput } from '../components/OtpInput';

export function VerifyPage() {
  const navigate = useNavigate();
  const { pendingChallenge, setPendingChallenge, setSession } = useAuthStore();

  const [otp, setOtp] = useState('');
  const [status, setStatus] = useState('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!pendingChallenge) {
    return <Navigate to="/login" replace />;
  }

  const {
    identifier,
    name = '',
    channel = 'email',
    purpose = 'login',
    resendAvailableAt,
  } = pendingChallenge;

  const resendRemaining = Math.max(0, Math.ceil((resendAvailableAt - now) / 1000));

  const handleVerify = async (codeOverride) => {
    const code = typeof codeOverride === 'string' ? codeOverride : otp;
    if (code.length !== 6 || status === 'verifying' || status === 'unlocked') return;

    setStatus('verifying');
    setErrorMsg('');
    try {
      const res = await api.post('/auth/otp/verify', {
        identifier,
        channel,
        purpose,
        ...(name ? { name } : {}),
        otp: code,
      });

      const { accessToken, user } = res.data?.data || {};
      setStatus('unlocked');
      setSession({ accessToken, user });
      toast.success(purpose === 'signup' ? 'Account created!' : 'Signed in successfully');

      setTimeout(() => {
        navigate('/account');
      }, 600);
    } catch (err) {
      setStatus('error');
      const msg =
        err.response?.data?.error?.message ||
        'Invalid or expired code. Please try again.';
      setErrorMsg(msg);
      toast.error(msg);
    }
  };

  const handleResend = async () => {
    if (resendRemaining > 0) return;
    setErrorMsg('');
    try {
      const res = await api.post('/auth/otp/resend', {
        identifier,
        channel,
        purpose,
      });
      const data = res.data?.data || {};
      const current = Date.now();
      setPendingChallenge({
        ...pendingChallenge,
        expiresAt: current + (data.expiresInSeconds || 300) * 1000,
        resendAvailableAt: current + (data.cooldownSeconds || 30) * 1000,
      });
      setOtp('');
      setStatus('idle');
      toast.success('New verification code sent');
    } catch (err) {
      const msg = err.response?.data?.error?.message || 'Please wait before resending.';
      setErrorMsg(msg);
      toast.error(msg);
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
          to={purpose === 'signup' ? '/register' : '/login'}
          className="mb-4 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-text-muted transition-colors hover:text-text"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back</span>
        </Link>

        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-accent/10 text-accent-text">
            <Mail className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-text">Check your email</h1>
          <p className="mt-1.5 break-all text-sm text-text-muted">
            We sent a 6-digit code to <span className="font-medium text-text">{identifier}</span>
          </p>
        </div>

        <div className="space-y-5">
          <OtpInput
            value={otp}
            onChange={(val) => {
              setOtp(val);
              if (status === 'error') {
                setStatus('idle');
                setErrorMsg('');
              }
            }}
            onComplete={handleVerify}
            disabled={status === 'verifying'}
            error={status === 'error'}
            success={status === 'unlocked'}
          />

          <div aria-live="polite" className="min-h-[18px] text-center">
            {errorMsg && <p className="text-xs font-medium text-danger">{errorMsg}</p>}
          </div>

          <button
            type="button"
            onClick={() => handleVerify()}
            disabled={otp.length !== 6 || status === 'verifying' || status === 'unlocked'}
            className="flex h-11 min-h-[44px] w-full items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-ink transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {status === 'verifying' ? 'Verifying...' : 'Verify email'}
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
        </div>
      </div>
    </motion.div>
  );
}
