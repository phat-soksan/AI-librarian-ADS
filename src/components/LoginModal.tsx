import React, { useState } from 'react';
import { BookOpen, Cookie, X } from 'lucide-react';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  authError: string | null;
  onClearError: () => void;
  onLogin: (username: string, password: string) => Promise<boolean>;
  onRegister: (username: string, password: string, displayName?: string) => Promise<boolean>;
}

export function LoginModal({
  isOpen,
  onClose,
  authError,
  onClearError,
  onLogin,
  onRegister,
}: LoginModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    onClearError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    const ok =
      mode === 'login'
        ? await onLogin(username, password)
        : await onRegister(username, password, displayName || undefined);
    setSubmitting(false);
    if (ok) {
      setPassword('');
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FAF9F6] dark:bg-stone-900 border border-stone-200 dark:border-stone-700 shadow-2xl p-6 sm:p-8 space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-[#1B3B6F] text-white flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-widest text-stone-500 dark:text-stone-400">
                Patron Circulation Card
              </p>
              <h2
                id="login-modal-title"
                className="font-serif text-2xl font-semibold text-stone-900 dark:text-stone-100"
              >
                {mode === 'login' ? 'Sign In to Athenaeum' : 'Create Patron Card'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login modal"
            className="p-1.5 text-stone-500 hover:text-stone-900 dark:hover:text-stone-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`flex-1 py-2 text-xs font-medium uppercase tracking-wider transition-colors ${
              mode === 'login'
                ? 'bg-[#1B3B6F] text-white'
                : 'text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-700'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`flex-1 py-2 text-xs font-medium uppercase tracking-wider transition-colors ${
              mode === 'register'
                ? 'bg-[#1B3B6F] text-white'
                : 'text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-700'
            }`}
          >
            New Patron
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="patron-username"
              className="block text-xs font-medium uppercase tracking-wider text-stone-600 dark:text-stone-300 mb-1.5"
            >
              Username
            </label>
            <input
              id="patron-username"
              type="text"
              required
              minLength={3}
              maxLength={32}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. clara_reader"
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-[#1B3B6F]"
            />
          </div>

          {mode === 'register' && (
            <div>
              <label
                htmlFor="patron-display-name"
                className="block text-xs font-medium uppercase tracking-wider text-stone-600 dark:text-stone-300 mb-1.5"
              >
                Display Name (optional)
              </label>
              <input
                id="patron-display-name"
                type="text"
                maxLength={60}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="How Clara should address you"
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-[#1B3B6F]"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="patron-password"
              className="block text-xs font-medium uppercase tracking-wider text-stone-600 dark:text-stone-300 mb-1.5"
            >
              Password
            </label>
            <input
              id="patron-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-[#1B3B6F]"
            />
          </div>

          {authError && (
            <p className="text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-3 py-2">
              {authError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 bg-[#1B3B6F] text-white text-sm font-medium hover:bg-[#152E58] disabled:opacity-50 transition-colors"
          >
            {submitting
              ? 'Please wait…'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Patron Card'}
          </button>
        </form>

        <div className="flex items-start gap-2.5 text-xs text-stone-500 dark:text-stone-400 border-t border-stone-200 dark:border-stone-700 pt-4 leading-relaxed">
          <Cookie className="w-4 h-4 shrink-0 mt-0.5 text-[#8A5A2B]" />
          <p>
            Your session is stored in a secure HTTP cookie so we can remember your reading
            history, shelf, reader theme, and tailor personalized recommendations.
          </p>
        </div>
      </div>
    </div>
  );
}
