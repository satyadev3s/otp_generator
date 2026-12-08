import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Monitor,
  Shield,
  ShieldCheck,
  Sparkles,
  Timer,
  UserCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import { useAuthStore } from '../stores/useAuthStore';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

const SECURITY_PILLARS = [
  {
    title: 'Single-Use Email OTPs',
    description:
      'Every 6-digit verification code is cryptographically generated, bcrypt-hashed in storage, and invalidated immediately after use.',
    badge: 'Active',
    icon: KeyRound,
  },
  {
    title: '5-Minute Expiry & Attempt Lockout',
    description:
      'Codes expire automatically after 5 minutes, and more than 5 incorrect attempts invalidate the active challenge to block brute-force guessing.',
    badge: 'Enforced',
    icon: Timer,
  },
  {
    title: 'Token & Session Isolation',
    description:
      'Short-lived access tokens stay in memory while refresh tokens are stored as hashed records with HttpOnly cookie protection.',
    badge: 'Protected',
    icon: Lock,
  },
];

const SECURITY_TIPS = [
  {
    title: 'Review your active sessions',
    detail:
      'Check the Active Sessions list below whenever you sign in from a shared or public computer.',
  },
  {
    title: 'Keep verification codes private',
    detail:
      'OtpGate will never ask you to share your 6-digit code over phone, chat, or email.',
  },
  {
    title: 'Rotate credentials anytime',
    detail:
      'If you spot an unfamiliar IP address in your sign-in timeline, reset your password right away.',
  },
];

export function AccountPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated, clearSession } = useAuthStore();
  const [activeTab, setActiveTab] = useState('overview');

  const { data: historyData = [], isLoading: loadingHistory } = useQuery({
    queryKey: ['me-login-history'],
    queryFn: async () => {
      const res = await api.get('/me/login-history');
      return res.data?.data?.logs || [];
    },
    enabled: isAuthenticated,
  });

  const { data: sessionsData = [], isLoading: loadingSessions } = useQuery({
    queryKey: ['me-sessions'],
    queryFn: async () => {
      const res = await api.get('/me/sessions');
      return res.data?.data?.sessions || [];
    },
    enabled: isAuthenticated,
  });

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Clear local session regardless
    }
    clearSession();
    toast.success('Signed out');
    navigate('/login');
  };

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  const displayName = user.name || user.email?.split('@')[0] || 'User';
  const initials = displayName.slice(0, 2).toUpperCase();
  const successfulLogins = historyData.filter((l) => l.status === 'success');
  const failedLogins = historyData.filter((l) => l.status !== 'success');
  const lastLogin = successfulLogins[0];
  const securityScore = user.isEmailVerified ? (user.twoFactorEnabled ? 100 : 90) : 65;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="w-full max-w-4xl space-y-6"
    >
      {/* Top Welcome & Security Banner */}
      <div className="auth-card p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4 sm:items-center">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accent text-lg font-bold text-accent-ink shadow-glow-accent">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-xl font-bold text-text sm:text-2xl">
                  {getGreeting()}, {displayName}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-0.5 text-xs font-medium text-success">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Verified
                </span>
              </div>
              <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-text-muted">
                <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{user.email}</span>
              </p>
              <p className="mt-2 max-w-xl text-xs leading-relaxed text-text-muted">
                Your OtpGate workspace is unlocked. Every sign-in is guarded by password
                authentication, single-use email OTP verification, and encrypted session tokens.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex h-11 min-h-[44px] shrink-0 items-center justify-center gap-2 self-start rounded-lg border border-border bg-surface-elevated px-4 text-sm font-medium text-text transition-colors hover:border-danger/50 hover:text-danger sm:self-center"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="auth-card p-5">
          <div className="flex items-center justify-between text-text-muted">
            <span className="text-xs font-medium uppercase tracking-wider">Security Posture</span>
            <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <p className="text-xl font-bold text-text">
              {user.isEmailVerified ? 'Strong' : 'Pending'}
            </p>
            <span className="font-mono text-xs font-semibold text-success">{securityScore}/100</span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated">
            <div
              className="h-full rounded-full bg-success transition-all duration-500"
              style={{ width: `${securityScore}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-text-muted">Password + Email OTP gate active</p>
        </div>

        <div className="auth-card p-5">
          <div className="flex items-center justify-between text-text-muted">
            <span className="text-xs font-medium uppercase tracking-wider">Sign-in Summary</span>
            <Activity className="h-4 w-4 text-accent-text" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-text">
            {loadingHistory ? '...' : successfulLogins.length}{' '}
            <span className="font-sans text-xs font-normal text-text-muted">verified</span>
          </p>
          <p className="mt-1 text-xs text-text-muted">
            {lastLogin
              ? `Latest: ${new Date(lastLogin.createdAt).toLocaleString()}`
              : 'Current session active'}
          </p>
          {failedLogins.length > 0 && (
            <p className="mt-1 text-[11px] text-warning">
              {failedLogins.length} failed attempt{failedLogins.length > 1 ? 's' : ''} blocked
            </p>
          )}
        </div>

        <div className="auth-card p-5">
          <div className="flex items-center justify-between text-text-muted">
            <span className="text-xs font-medium uppercase tracking-wider">Active Sessions</span>
            <Monitor className="h-4 w-4 text-violet-text" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-text">
            {loadingSessions ? '...' : sessionsData.length || 1}
          </p>
          <p className="mt-1 text-xs text-text-muted">
            Encrypted refresh token{sessionsData.length > 1 ? 's' : ''} in use
          </p>
        </div>
      </div>

      {/* Section Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'overview', label: 'Security & Overview' },
          { id: 'sessions', label: 'Sessions & Profile' },
          { id: 'activity', label: 'Sign-in Activity' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex h-10 items-center rounded-lg px-4 text-xs font-semibold transition-colors ${
              activeTab === tab.id
                ? 'bg-accent text-accent-ink'
                : 'border border-border bg-surface text-text-muted hover:text-text'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Security & Overview */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="auth-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-text">
                <Shield className="h-4 w-4 text-accent-text" aria-hidden="true" />
                <span>How Your Account Is Protected</span>
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2.5 py-0.5 text-[11px] font-medium text-accent-text">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Zero-Trust OTP Flow
              </span>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {SECURITY_PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex flex-col justify-between rounded-xl border border-border bg-bg/60 p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10 text-accent-text">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success">
                          {item.badge}
                        </span>
                      </div>
                      <h3 className="mt-3 text-sm font-semibold text-text">{item.title}</h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-text-muted">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="auth-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-text">Best Practices & Quick Actions</h2>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-accent-text hover:underline"
              >
                Reset password →
              </Link>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {SECURITY_TIPS.map((tip) => (
                <div
                  key={tip.title}
                  className="rounded-xl border border-border bg-bg/60 p-4 text-xs"
                >
                  <p className="font-semibold text-text">{tip.title}</p>
                  <p className="mt-1.5 leading-relaxed text-text-muted">{tip.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Account Details & Active Sessions */}
      {activeTab === 'sessions' && (
        <div className="grid gap-6 md:grid-cols-12">
          <div className="auth-card p-6 md:col-span-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-text">
              <UserCheck className="h-4 w-4 text-accent-text" aria-hidden="true" />
              <span>Profile Details</span>
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5">
                <dt className="text-text-muted">Full name</dt>
                <dd className="font-medium text-text">{displayName}</dd>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5">
                <dt className="text-text-muted">Email</dt>
                <dd className="truncate font-medium text-text">{user.email}</dd>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5">
                <dt className="text-text-muted">Role</dt>
                <dd className="capitalize font-medium text-text">{user.role || 'user'}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-1.5 text-text-muted">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Joined</span>
                </dt>
                <dd className="font-medium text-text">
                  {new Date(user.createdAt).toLocaleDateString()}
                </dd>
              </div>
            </dl>
          </div>

          <div className="auth-card p-6 md:col-span-7">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-text">
              <Globe className="h-4 w-4 text-accent-text" aria-hidden="true" />
              <span>Active Sessions</span>
            </h2>
            <div className="mt-4 space-y-2.5">
              {sessionsData.slice(0, 5).map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border bg-bg/60 p-3 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Monitor className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-text">{s.device}</p>
                      <p className="font-mono text-[11px] text-text-muted">
                        IP: {s.ip} · Started {new Date(s.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success">
                    Active
                  </span>
                </div>
              ))}
              {!loadingSessions && sessionsData.length === 0 && (
                <p className="text-xs text-text-muted">Current session active.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Recent Sign-in Activity */}
      {activeTab === 'activity' && (
        <div className="auth-card p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-text">Recent Sign-in Activity</h2>
            <span className="text-xs text-text-muted">
              Showing latest {Math.min(historyData.length, 10)} events
            </span>
          </div>
          <div className="mt-4 space-y-2.5">
            {historyData.slice(0, 10).map((log) => (
              <div
                key={log._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-bg/60 px-3.5 py-2.5 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      log.status === 'success' ? 'bg-success' : 'bg-danger'
                    }`}
                  />
                  <span className="font-medium text-text">
                    {log.status === 'success' ? 'Verified sign-in' : 'Blocked attempt'}
                  </span>
                  <span className="rounded bg-surface-elevated px-1.5 py-0.5 font-mono text-[11px] text-text-muted">
                    {log.method}
                  </span>
                  <span className="truncate text-text-muted">IP: {log.ip}</span>
                </div>
                <span className="flex items-center gap-1 font-mono text-[11px] text-text-muted">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
            {!loadingHistory && historyData.length === 0 && (
              <p className="text-xs text-text-muted">No sign-in events recorded yet.</p>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}
