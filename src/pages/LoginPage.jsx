import { useState } from 'react';
import { Link } from 'react-router-dom';
import AppLogo from '../components/AppLogo';
import { useAuth } from '../hooks/useAuth';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { authErrorMessage } from '../utils/authErrors';

export default function LoginPage() {
  const { login, notice } = useAuth();
  const online = useOnlineStatus();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email, password);
      // On success the auth state changes and this page is replaced.
    } catch (err) {
      setError(authErrorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <div className="pt-safe bg-cold text-white">
        <div className="mx-auto w-full max-w-md px-6 pb-10 pt-12">
          <AppLogo className="h-14 w-14 text-frost" />
          <h1 className="mt-6 text-4xl font-bold leading-tight">Frozen Orders</h1>
          <p className="mt-2 text-lg text-sky-100">Sign in with your staff email.</p>
        </div>
      </div>

      <main className="pb-safe mx-auto w-full max-w-md flex-1 px-6 pt-8">
        {notice && <p className="alert alert-info mb-5">{notice}</p>}
        {!online && (
          <p className="alert alert-info mb-5">You are offline. Connect to the internet to sign in.</p>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div>
            <label htmlFor="email" className="field-label">
              Email
            </label>
            <input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck="false"
              className="field-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="password" className="field-label">
              Password
            </label>
            <div className="flex gap-2">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                className="field-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-secondary shrink-0 px-3"
                onClick={() => setShowPassword((shown) => !shown)}
                aria-pressed={showPassword}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="alert alert-error">
              {error}
            </p>
          )}

          <button type="submit" className="btn btn-primary w-full" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <Link
          to="/forgot-password"
          state={{ email }}
          className="mt-4 inline-flex min-h-touch items-center font-semibold text-glacier underline-offset-4 hover:underline"
        >
          Forgot password?
        </Link>
      </main>
    </div>
  );
}
