import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';

export function NotFoundPage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="mx-auto my-auto w-full max-w-md text-center"
    >
      <div className="vault-card p-8">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-surface-elevated text-danger">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="font-mono text-xs uppercase tracking-widest text-text-muted">
          ERR_404 // SECTOR_NOT_FOUND
        </p>
        <h1 className="fluid-h2 mt-2 font-bold text-text">Route locked or missing</h1>
        <p className="mt-3 text-sm text-text-muted">
          This vault corridor does not exist. Check the address or return to the main terminal.
        </p>
        <div className="mt-6 flex justify-center">
          <Link
            to="/"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-accent-ink shadow-glow-accent"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Return to Vault</span>
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
