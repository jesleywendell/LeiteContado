import { useCallback, useState } from 'react';
import { logError } from '../../data/error-log';
import { UserError } from '../../domain/types';

const GENERIC_MESSAGE = 'Não deu certo. Tente de novo.';

/** Runs a save or delete, logging failures and turning them into a message for the screen. */
export function useAction() {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const run = useCallback(async (action: () => Promise<unknown>): Promise<boolean> => {
    setErrorMessage(null);
    try {
      await action();
      return true;
    } catch (error) {
      if (error instanceof UserError) {
        setErrorMessage(error.message);
      } else {
        void logError(error);
        setErrorMessage(GENERIC_MESSAGE);
      }
      return false;
    }
  }, []);

  return { errorMessage, run };
}
