import { useCallback, useState } from 'react';

import { sanitizeCode, validateCode, validateNewPassword } from '@/utils/authValidation';

import { clearPendingPassword, takePendingPassword } from '../state/pendingPassword';
import { useAuth } from './useAuth';
import { useAuthRequest } from './useAuthRequest';
import { useCooldown } from './useCooldown';

const RESEND_COOLDOWN_SECONDS = 60;

export function useVerifyEmailForm(email: string) {
  const { verifyEmail, resendVerificationCode } = useAuth();
  const verify = useAuthRequest('verify');
  const resend = useAuthRequest('resend');
  // A code was just sent when this screen opens, so the first resend has to wait too.
  const cooldown = useCooldown(RESEND_COOLDOWN_SECONDS);
  // Carried over in memory from Sign up / Sign in; asked for here when the app was restarted.
  const [carriedPassword] = useState(() => takePendingPassword(email));
  const needsPassword = carriedPassword === null;
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [code, setCodeState] = useState('');
  const [codeError, setCodeError] = useState<string | undefined>();
  const [resent, setResent] = useState(false);

  const setCode = useCallback((value: string) => setCodeState(sanitizeCode(value)), []);

  const submit = useCallback(async () => {
    const invalid = validateCode(code) ?? undefined;
    setCodeError(invalid);
    const passwordInvalid = needsPassword ? (validateNewPassword(password) ?? undefined) : undefined;
    setPasswordError(passwordInvalid);
    if (invalid || passwordInvalid) return;
    const result = await verify.run(() => verifyEmail(email, code, carriedPassword ?? password));
    if (result.ok) clearPendingPassword();
  }, [code, email, verify, verifyEmail, needsPassword, password, carriedPassword]);

  const resendCode = useCallback(async () => {
    setResent(false);
    verify.setError(null);
    const result = await resend.run(() => resendVerificationCode(email));
    if (result.ok) {
      setCodeState('');
      setResent(true);
      cooldown.restart();
    }
  }, [email, resend, resendVerificationCode, cooldown, verify]);

  return {
    code,
    setCode,
    codeError,
    needsPassword,
    password,
    setPassword,
    passwordError,
    loading: verify.loading,
    error: verify.error ?? resend.error,
    // Wrong-attempt lockout burns the code: stress that a new one is required.
    codeExpired: verify.error?.kind === 'tooManyAttempts',
    resent,
    resending: resend.loading,
    resendIn: cooldown.remaining,
    submit,
    resendCode,
  };
}
