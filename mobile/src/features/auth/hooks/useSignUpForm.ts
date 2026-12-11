import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import { verifyEmailHref } from '@/constants/routes';
import {
  normalizeEmail,
  validateEmail,
  validateName,
  validateNewPassword,
} from '@/utils/authValidation';

import { setPendingPassword } from '../state/pendingPassword';
import { useAuth } from './useAuth';
import { useAuthRequest } from './useAuthRequest';

export function useSignUpForm() {
  const router = useRouter();
  const { signUpWithEmail } = useAuth();
  const { run, loading, error } = useAuthRequest('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; email?: string; password?: string }>({});

  const submit = useCallback(async () => {
    const errors = {
      name: validateName(name) ?? undefined,
      email: validateEmail(email) ?? undefined,
      password: validateNewPassword(password) ?? undefined,
    };
    setFieldErrors(errors);
    if (errors.name || errors.email || errors.password) return;

    const normalized = normalizeEmail(email);
    const result = await run(() => signUpWithEmail(normalized, password, name.trim()));
    if (result.ok && result.value === 'verificationRequired') {
      setPendingPassword(normalized, password);
      router.replace(verifyEmailHref(normalized));
    }
    // 'signedIn': the screen redirects on its own.
  }, [name, email, password, run, signUpWithEmail, router]);

  return { name, setName, email, setEmail, password, setPassword, fieldErrors, loading, error, submit };
}
