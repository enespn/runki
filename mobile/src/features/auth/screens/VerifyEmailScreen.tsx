import { Redirect, useLocalSearchParams } from 'expo-router';

import { Button, TextField } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { PASSWORD_HINT } from '@/utils/authValidation';

import { AuthFormScreen } from '../components/AuthFormScreen';
import { useVerifyEmailForm } from '../hooks/useVerifyEmailForm';

export default function VerifyEmailScreen() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  if (!email) return <Redirect href={ROUTES.signIn} />;
  return <VerifyEmailForm email={email} />;
}

function VerifyEmailForm({ email }: { email: string }) {
  const form = useVerifyEmailForm(email);

  const resendTitle = form.codeExpired
    ? 'Request a new code'
    : form.resendIn > 0
      ? `${form.resent ? 'New code sent. ' : ''}Resend in ${form.resendIn}s`
      : 'Resend code';

  return (
    <AuthFormScreen
      title="Check your e-mail"
      subtitle={`Enter the 6-digit code we sent to ${email}.`}
      error={form.error?.message}
      footer={
        <Button
          title={resendTitle}
          variant="ghost"
          loading={form.resending}
          disabled={!form.codeExpired && form.resendIn > 0}
          onPress={form.resendCode}
        />
      }
    >
      <TextField
        label="Verification code"
        value={form.code}
        onChangeText={form.setCode}
        error={form.codeError}
        placeholder="123456"
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={6}
        returnKeyType="go"
        onSubmitEditing={form.submit}
      />
      {form.needsPassword ? (
        <TextField
          label="Password"
          value={form.password}
          onChangeText={form.setPassword}
          error={form.passwordError}
          placeholder="Choose your password"
          hint={PASSWORD_HINT}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="go"
          onSubmitEditing={form.submit}
        />
      ) : null}
      <Button title="Verify and continue" loading={form.loading} disabled={form.codeExpired} onPress={form.submit} />
    </AuthFormScreen>
  );
}
