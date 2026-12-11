import { useCallback, useState } from 'react';

import { sanitizeCode, validateCode, validateNewPassword } from '@/utils/authValidation';

import { useAuth } from './useAuth';
import { useAuthRequest } from './useAuthRequest';

export function useResetPasswordForm(email: string) {
  const { resetPassword, requestPasswordReset } = useAuth();
  const reset = useAuthRequest('reset');
  const resend = useAuthRequest('forgot');
  const [code, setCodeState] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ code?: string; password?: string }>({});
  const [resent, setResent] = useState(false);

  const setCode = useCallback((value: string) => setCodeState(sanitizeCode(value)), []);

  const submit = useCallback(async () => {
    const errors = {
      code: validateCode(code) ?? undefined,
      password: validateNewPassword(password) ?? undefined,
    };
    setFieldErrors(errors);
    if (errors.code || errors.password) return;
    await reset.run(() => resetPassword(email, code, password));
  }, [code, password, email, reset, resetPassword]);

  const resendCode = useCallback(async () => {
    setResent(false);
    reset.setError(null);
    const result = await resend.run(() => requestPasswordReset(email));
    if (result.ok) {
      setCodeState('');
      setResent(true);
    }
  }, [email, resend, requestPasswordReset, reset]);

  return {
    code,
    setCode,
    password,
    setPassword,
    fieldErrors,
    loading: reset.loading,
    error: reset.error ?? resend.error,
    codeExpired: reset.error?.kind === 'tooManyAttempts',
    resent,
    resending: resend.loading,
    submit,
    resendCode,
  };
}
