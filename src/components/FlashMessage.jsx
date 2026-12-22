import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

let pendingFlash = '';

// Queue a message for the next page that shows <FlashMessage /> (works with navigate(-1)).
export function setFlash(message) {
  pendingFlash = message;
}

/**
 * Shows a one-time message, passed either with navigate(path, { state: { flash } })
 * or with setFlash(). Clears it so it does not reappear on refresh.
 */
export default function FlashMessage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [message, setMessage] = useState(() => {
    const initial = location.state?.flash || pendingFlash;
    pendingFlash = '';
    return initial || '';
  });

  useEffect(() => {
    if (location.state?.flash) {
      setMessage(location.state.flash);
      navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
    }
  }, [location.state, location.pathname, location.search, navigate]);

  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(''), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  if (!message) return null;

  return (
    <p role="status" className="alert alert-success mb-4">
      {message}
    </p>
  );
}
