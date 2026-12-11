import { Button, TextField } from '@/components/ui';

import { AuthFormScreen } from '../components/AuthFormScreen';
import { useForgotPasswordForm } from '../hooks/useForgotPasswordForm';

export default function ForgotPasswordScreen() {
  const form = useForgotPasswordForm();

  return (
    <AuthFormScreen
      title="Reset password"
      subtitle="Enter your e-mail. If an account exists, we will send you a code."
      error={form.error?.message}
    >
      <TextField
        label="E-mail"
        value={form.email}
        onChangeText={form.setEmail}
        error={form.emailError}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        textContentType="emailAddress"
        returnKeyType="go"
        onSubmitEditing={form.submit}
      />
      <Button title="Send code" loading={form.loading} onPress={form.submit} />
    </AuthFormScreen>
  );
}
