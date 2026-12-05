import { useCallback } from 'react';
import { useSnackbar } from 'notistack';

/**
 * Snackbar helper. Falls back to alert if enqueueSnackbar fails at runtime.
 */
export function useNotify() {
  const snackbar = useSnackbar();

  return useCallback(
    (message, options = {}) => {
      try {
        snackbar.enqueueSnackbar(message, {
          variant: options.variant || 'default',
          ...options,
        });
      } catch {
        // eslint-disable-next-line no-alert
        window.alert(message);
      }
    },
    [snackbar]
  );
}

export default useNotify;
