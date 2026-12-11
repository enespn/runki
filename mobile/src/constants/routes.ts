import type { Href } from 'expo-router';

// Tab routes are cast because the generated typed-routes file does not always include
// group routes (e.g. on Windows). Detail routes use the typed object form directly.
export const ROUTES = {
  home: '/home' as Href,
  create: '/create' as Href,
  paths: '/paths' as Href,
  stats: '/stats' as Href,
  history: '/history' as Href,
  profile: '/profile' as Href,
  signIn: '/sign-in' as Href,
  signUp: '/sign-up' as Href,
  forgotPassword: '/forgot-password' as Href,
};

// Cast for the same reason as above; the e-mail travels as a route param between auth screens.
export const verifyEmailHref = (email: string): Href =>
  ({ pathname: '/verify-email', params: { email } }) as unknown as Href;
export const resetPasswordHref = (email: string): Href =>
  ({ pathname: '/reset-password', params: { email } }) as unknown as Href;

export const pathDetailHref = (id: number): Href => ({
  pathname: '/path/[id]',
  params: { id: String(id) },
});

// Cast like the tab routes: generated typed-routes only learn new files once the dev server runs.
export const runHref = (pathId: number): Href => `/run/${pathId}` as Href;
