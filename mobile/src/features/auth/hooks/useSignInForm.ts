import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import { verifyEmailHref } from '@/constants/routes';
import { normalizeEmail, validateEmail, validateExistingPassword } from '@/utils/authValidation';

import { setPendingPassword } from '../state/pendingPassword';
import { useAuth } from './useAuth';
import { useAuthRequest } from './useAuthRequest';

export function useSignInForm() {
  const router = useRouter();
  const { signInWithEmail, resendVerificationCode } = useAuth();
  const { run, loading, error } = useAuthRequest('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  const submit = useCallback(async () => {
    const errors = {
      email: validateEmail(email) ?? undefined,
      password: validateExistingPassword(password) ?? undefined,
    };
    setFieldErrors(errors);
    if (errors.email || errors.password) return;

    const normalized = normalizeEmail(email);
    const result = await run(() => signInWithEmail(normalized, password));
    // Signed in: the screen redirects on its own. Unverified: continue on the code screen.
    if (!result.ok && result.error.kind === 'emailNotVerified') {
      setPendingPassword(normalized, password);
      void resendVerificationCode(normalized).catch(() => undefined);
      router.push(verifyEmailHref(normalized));
    }
  }, [email, password, run, signInWithEmail, resendVerificationCode, router]);

  return {
    email,
    setEmail,
    password,
    setPassword,
    fieldErrors,
    loading,
    // The e-mail-not-verified case navigates away, so no banner is needed for it.
    error: error && error.kind !== 'emailNotVerified' ? error : null,
    submit,
  };
}
