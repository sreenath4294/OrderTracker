import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { sendPasswordReset } from '../services/authService';
import { authErrorMessage } from '../utils/authErrors';

export default function ForgotPasswordPage() {
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email ?? '');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Enter your email address.');
      return;
    }

    setSending(true);
    try {
      await sendPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="pt-safe pb-safe mx-auto min-h-dvh w-full max-w-md px-6">
      <h1 className="mt-12 text-3xl font-bold text-cold">Reset your password</h1>

      {sent ? (
        <p className="alert alert-success mt-6">
          If {email.trim()} belongs to a staff account, a reset link is on its way. Check your inbox and
          spam folder.
        </p>
      ) : (
        <>
          <p className="mt-2 text-base">We will email you a link to set a new password.</p>
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            <div>
              <label htmlFor="reset-email" className="field-label">
                Email
              </label>
              <input
                id="reset-email"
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

            {error && (
              <p role="alert" className="alert alert-error">
                {error}
              </p>
            )}

            <button type="submit" className="btn btn-primary w-full" disabled={sending}>
              {sending ? 'Sending…' : 'Send reset link'}
            </button>
          </form>
        </>
      )}

      <Link
        to="/login"
        className="mt-4 inline-flex min-h-touch items-center font-semibold text-glacier underline-offset-4 hover:underline"
      >
        Back to sign in
      </Link>
    </main>
  );
}
