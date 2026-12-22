import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Returns goBack(fallbackPath).
 * Goes back in the app's history when there is somewhere to go back to (keeping list filters),
 * otherwise opens fallbackPath (e.g. when the page was opened from a link).
 */
export function useGoBack() {
  const navigate = useNavigate();
  return useCallback(
    (fallbackPath) => {
      const index = window.history.state?.idx ?? 0;
      if (index > 0) navigate(-1);
      else navigate(fallbackPath, { replace: true });
    },
    [navigate],
  );
}
