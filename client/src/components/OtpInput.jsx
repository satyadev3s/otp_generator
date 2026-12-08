import { useRef } from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

/**
 * 6-digit monospace OTP input with auto-advance, backspace navigation,
 * full paste & SMS/WebOTP autofill support, arrow keys, shake on error,
 * and checkmark morph on success.
 */
export function OtpInput({
  value = '',
  onChange,
  onComplete,
  disabled = false,
  error = false,
  success = false,
  label = '6-digit verification code',
}) {
  const inputRefs = useRef([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || '');

  const focusBox = (index) => {
    const clamped = Math.max(0, Math.min(5, index));
    inputRefs.current[clamped]?.focus();
    inputRefs.current[clamped]?.select?.();
  };

  const commitValue = (nextValue) => {
    const cleaned = nextValue.replace(/\D/g, '').slice(0, 6);
    onChange(cleaned);
    if (cleaned.length === 6 && onComplete) {
      onComplete(cleaned);
    }
  };

  const handleChange = (index, raw) => {
    if (disabled || success) return;
    const onlyDigits = raw.replace(/\D/g, '');

    // Handles OS SMS autofill / multi-char input into a single box
    if (onlyDigits.length > 1) {
      const merged = (value.slice(0, index) + onlyDigits).slice(0, 6);
      commitValue(merged);
      focusBox(Math.min(5, index + onlyDigits.length));
      return;
    }

    const nextDigits = [...digits];
    nextDigits[index] = onlyDigits;
    const joined = nextDigits.join('');
    commitValue(joined);

    if (onlyDigits && index < 5) {
      focusBox(index + 1);
    }
  };

  const handleKeyDown = (index, e) => {
    if (disabled || success) return;

    if (e.key === 'Backspace') {
      e.preventDefault();
      const nextDigits = [...digits];
      if (nextDigits[index]) {
        nextDigits[index] = '';
        commitValue(nextDigits.join(''));
      } else if (index > 0) {
        nextDigits[index - 1] = '';
        commitValue(nextDigits.join(''));
        focusBox(index - 1);
      }
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      focusBox(index - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      focusBox(index + 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      focusBox(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      focusBox(5);
    }
  };

  const handlePaste = (index, e) => {
    if (disabled || success) return;
    const pasted = e.clipboardData?.getData('text') || '';
    const onlyDigits = pasted.replace(/\D/g, '');
    if (!onlyDigits) return;
    e.preventDefault();

    // If pasting a full 6-digit code into any box, fill from box 0
    if (onlyDigits.length >= 6) {
      const six = onlyDigits.slice(0, 6);
      commitValue(six);
      focusBox(5);
      return;
    }

    const nextDigits = [...digits];
    for (let i = 0; i < onlyDigits.length && index + i < 6; i++) {
      nextDigits[index + i] = onlyDigits[i];
    }
    commitValue(nextDigits.join(''));
    focusBox(Math.min(5, index + onlyDigits.length));
  };

  if (success) {
    return (
      <motion.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 360, damping: 22 }}
        className="flex h-14 items-center justify-center gap-3 rounded-xl border border-accent-text/50 bg-accent/15 px-4 text-accent-text"
        role="status"
        aria-live="polite"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-accent-ink">
          <Check className="h-5 w-5" strokeWidth={2.75} aria-hidden="true" />
        </span>
        <span className="font-mono text-sm font-semibold tracking-wider">CODE VERIFIED</span>
      </motion.div>
    );
  }

  return (
    <motion.div
      animate={error ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
      transition={{ duration: 0.35 }}
      role="group"
      aria-label={label}
      className="flex items-center justify-between gap-1.5 sm:gap-2.5"
    >
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputRefs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={6}
          disabled={disabled}
          value={digit}
          aria-label={`Digit ${index + 1} of 6`}
          aria-invalid={error}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={(e) => handlePaste(index, e)}
          onFocus={(e) => e.target.select()}
          className={`h-12 w-11 min-h-[44px] min-w-[44px] flex-1 rounded-lg border bg-surface-elevated text-center font-mono text-xl font-bold text-text transition-all focus:outline-none sm:h-13 sm:text-2xl ${
            error
              ? 'border-danger text-danger shadow-[0_0_0_3px_rgba(220,38,38,0.15)]'
              : digit
                ? 'border-accent shadow-inner-focus'
                : 'border-border focus:border-accent focus:shadow-glow-accent'
          } disabled:cursor-not-allowed disabled:opacity-50`}
        />
      ))}
    </motion.div>
  );
}
