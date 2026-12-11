import { Redirect, useLocalSearchParams } from 'expo-router';

import { Button, TextField } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { PASSWORD_HINT } from '@/utils/authValidation';

import { AuthFormScreen } from '../components/AuthFormScreen';
import { useResetPasswordForm } from '../hooks/useResetPasswordForm';

export default function ResetPasswordScreen() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  if (!email) return <Redirect href={ROUTES.forgotPassword} />;
  return <ResetPasswordForm email={email} />;
}

function ResetPasswordForm({ email }: { email: string }) {
  const form = useResetPasswordForm(email);

  return (
    <AuthFormScreen
      title="Set a new password"
      subtitle={`If an account exists for ${email}, we sent a code. Enter it with your new password.`}
      error={form.error?.message}
      footer={
        <Button
          title={form.resent ? 'New code sent' : form.codeExpired ? 'Request a new code' : 'Resend code'}
          variant="ghost"
          loading={form.resending}
          onPress={form.resendCode}
        />
      }
    >
      <TextField
        label="Verification code"
        value={form.code}
        onChangeText={form.setCode}
        error={form.fieldErrors.code}
        placeholder="123456"
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={6}
      />
      <TextField
        label="New password"
        hint={PASSWORD_HINT}
        value={form.password}
        onChangeText={form.setPassword}
        error={form.fieldErrors.password}
        placeholder="At least 8 characters"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={form.submit}
      />
      <Button title="Reset password and sign in" loading={form.loading} disabled={form.codeExpired} onPress={form.submit} />
    </AuthFormScreen>
  );
}
