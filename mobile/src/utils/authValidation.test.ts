import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  normalizeEmail,
  sanitizeCode,
  utf8ByteLength,
  validateCode,
  validateEmail,
  validateName,
  validateNewPassword,
} from './authValidation';

describe('auth validation', () => {
  it('normalizes and validates e-mails', () => {
    assert.equal(normalizeEmail('  Foo@Bar.COM '), 'foo@bar.com');
    assert.equal(validateEmail('foo@bar.com'), null);
    assert.notEqual(validateEmail(''), null);
    assert.notEqual(validateEmail('foo@bar'), null);
    assert.notEqual(validateEmail('foo bar@x.com'), null);
  });

  it('measures passwords in UTF-8 bytes', () => {
    assert.equal(utf8ByteLength('abc'), 3);
    assert.equal(utf8ByteLength('é'), 2);
    assert.equal(utf8ByteLength('€'), 3);
    assert.equal(utf8ByteLength('😀'), 4);
  });

  it('enforces the 8..72 byte password window', () => {
    assert.notEqual(validateNewPassword('abcdef1'), null);
    assert.equal(validateNewPassword('abcdefg1'), null);
    assert.equal(validateNewPassword('a'.repeat(71) + '1'), null);
    assert.notEqual(validateNewPassword('a'.repeat(72) + '1'), null);
    assert.notEqual(validateNewPassword('é'.repeat(36) + '1'), null);
  });

  it('requires a letter and a number in new passwords', () => {
    assert.notEqual(validateNewPassword('12345678'), null);
    assert.notEqual(validateNewPassword('abcdefgh'), null);
    assert.notEqual(validateNewPassword('!!!!!!!!'), null);
    assert.equal(validateNewPassword('Passw0rd'), null);
  });

  it('validates names', () => {
    assert.notEqual(validateName('   '), null);
    assert.equal(validateName(' Ada '), null);
    assert.notEqual(validateName('x'.repeat(101)), null);
  });

  it('sanitizes and validates the 6-digit code', () => {
    assert.equal(sanitizeCode('12 34-56789'), '123456');
    assert.equal(validateCode('123456'), null);
    assert.notEqual(validateCode('12345'), null);
  });
});
