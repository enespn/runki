import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import { resetPasswordHref } from '@/constants/routes';
import { normalizeEmail, validateEmail } from '@/utils/authValidation';

import { useAuth } from './useAuth';
import { useAuthRequest } from './useAuthRequest';

export function useForgotPasswordForm() {
  const router = useRouter();
  const { requestPasswordReset } = useAuth();
  const { run, loading, error } = useAuthRequest('forgot');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();

  const submit = useCallback(async () => {
    const invalid = validateEmail(email) ?? undefined;
    setEmailError(invalid);
    if (invalid) return;

    const normalized = normalizeEmail(email);
    const result = await run(() => requestPasswordReset(normalized));
    if (result.ok) router.push(resetPasswordHref(normalized));
  }, [email, run, requestPasswordReset, router]);

  return { email, setEmail, emailError, loading, error, submit };
}
