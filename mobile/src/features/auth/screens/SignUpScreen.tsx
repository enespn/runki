import { useRouter } from 'expo-router';

import { Button, TextField } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { PASSWORD_HINT } from '@/utils/authValidation';

import { AuthFormScreen } from '../components/AuthFormScreen';
import { useSignUpForm } from '../hooks/useSignUpForm';

export default function SignUpScreen() {
  const router = useRouter();
  const form = useSignUpForm();

  return (
    <AuthFormScreen
      title="Create account"
      subtitle="We will e-mail you a 6-digit code to confirm your address."
      error={form.error?.message}
      footer={
        <>
          <Button title="Already have an account? Sign in" variant="ghost" onPress={() => router.replace(ROUTES.signIn)} />
          {form.error?.kind === 'emailExists' ? (
            <Button title="Forgot password?" variant="ghost" onPress={() => router.push(ROUTES.forgotPassword)} />
          ) : null}
        </>
      }
    >
      <TextField
        label="Name"
        value={form.name}
        onChangeText={form.setName}
        error={form.fieldErrors.name}
        placeholder="Your name"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        maxLength={100}
      />
      <TextField
        label="E-mail"
        value={form.email}
        onChangeText={form.setEmail}
        error={form.fieldErrors.email}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        textContentType="emailAddress"
      />
      <TextField
        label="Password"
        value={form.password}
        onChangeText={form.setPassword}
        error={form.fieldErrors.password}
        placeholder="At least 8 characters"
        hint={PASSWORD_HINT}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={form.submit}
      />
      <Button title="Create account" loading={form.loading} onPress={form.submit} />
    </AuthFormScreen>
  );
}
