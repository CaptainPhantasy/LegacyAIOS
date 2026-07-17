import { afterEach, describe, expect, it } from 'vitest';
import { decrypt, encrypt } from '../encrypt';

const originalEncryptionKey = process.env.ENCRYPTION_KEY;

afterEach(() => {
  if (originalEncryptionKey === undefined) {
    delete process.env.ENCRYPTION_KEY;
  } else {
    process.env.ENCRYPTION_KEY = originalEncryptionKey;
  }
});

describe('configuration encryption', () => {
  it('round-trips text with a valid AES-256 key', () => {
    process.env.ENCRYPTION_KEY = 'ab'.repeat(32);

    const ciphertext = encrypt('provider-secret');

    expect(ciphertext).not.toContain('provider-secret');
    expect(decrypt(ciphertext)).toBe('provider-secret');
  });

  it('fails with an actionable error when the key is missing', () => {
    delete process.env.ENCRYPTION_KEY;

    expect(() => encrypt('provider-secret')).toThrow(
      'ENCRYPTION_KEY must be a 64-character hexadecimal value',
    );
  });
});
