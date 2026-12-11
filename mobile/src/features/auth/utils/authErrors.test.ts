import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { mapAuthError } from './authErrors';

describe('mapAuthError', () => {
  it('maps backend codes', () => {
    assert.equal(mapAuthError({ status: 409, code: 'EMAIL_EXISTS' }, 'register').kind, 'emailExists');
    assert.equal(mapAuthError({ status: 403, code: 'EMAIL_NOT_VERIFIED' }, 'login').kind, 'emailNotVerified');
    assert.equal(mapAuthError({ status: 401, code: 'USE_GOOGLE_OR_RESET' }, 'login').kind, 'useGoogleOrReset');
    assert.equal(mapAuthError({ status: 400, code: 'INVALID_CODE' }, 'verify').kind, 'invalidCode');
    assert.equal(mapAuthError({ status: 429, code: 'TOO_MANY_ATTEMPTS' }, 'reset').kind, 'tooManyAttempts');
  });

  it('maps deactivated accounts and login throttling', () => {
    assert.equal(mapAuthError({ status: 403, code: 'ACCOUNT_DEACTIVATED' }, 'login').kind, 'accountDeactivated');
    assert.match(mapAuthError({ status: 403, code: 'ACCOUNT_DEACTIVATED' }, 'reset').message, /deactivated/);
    assert.equal(mapAuthError({ status: 429, code: 'TOO_MANY_ATTEMPTS' }, 'login').message, 'Too many attempts. Try again later.');
  });

  it('distinguishes plain 401 and 429', () => {
    assert.equal(mapAuthError({ status: 401 }, 'login').message, 'Invalid e-mail or password.');
    assert.match(mapAuthError({ status: 429, code: 'TOO_MANY_REQUESTS' }, 'register').message, /Too many requests/);
  });

  it('passes network and validation messages through', () => {
    assert.equal(mapAuthError({ status: 0, message: 'Could not reach the server.' }, 'login').message, 'Could not reach the server.');
    assert.equal(mapAuthError({ status: 400, message: 'bad name' }, 'register').message, 'bad name');
    assert.equal(mapAuthError(new Error('x'), 'login').kind, 'other');
  });
});
