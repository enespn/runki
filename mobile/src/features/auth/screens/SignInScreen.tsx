import { useRouter } from 'expo-router';

import { Button, TextField } from '@/components/ui';
import { ROUTES } from '@/constants/routes';

import { AuthFormScreen } from '../components/AuthFormScreen';
import { useSignInForm } from '../hooks/useSignInForm';

export default function SignInScreen() {
  const router = useRouter();
  const form = useSignInForm();

  return (
    <AuthFormScreen
      title="Welcome back"
      subtitle="Sign in with your e-mail and password."
      error={form.error?.message}
      footer={
        <>
          <Button title="Forgot password?" variant="ghost" onPress={() => router.push(ROUTES.forgotPassword)} />
          <Button title="New here? Create an account" variant="ghost" onPress={() => router.replace(ROUTES.signUp)} />
        </>
      }
    >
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
        placeholder="Your password"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={form.submit}
      />
      <Button title="Sign in" loading={form.loading} onPress={form.submit} />
    </AuthFormScreen>
  );
}
