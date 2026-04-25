import crypto from 'node:crypto';

import argon2 from 'argon2';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const SALT_LENGTH = 16;
const KEY_LENGTH = 32;

/**
 * Derives a 256-bit key from the master key using Argon2id.
 */
async function deriveKey(masterKey: string, salt: Buffer): Promise<Buffer> {
  return await argon2.hash(masterKey, {
    salt,
    type: argon2.argon2id,
    hashLength: KEY_LENGTH,
    raw: true,
  });
}

/**
 * Encrypts a string using AES-256-GCM and a master key derived via Argon2.
 * Output format: base64(salt + iv + tag + encryptedPayload)
 */
export async function encrypt(
  text: string,
  masterKey: string,
): Promise<string> {
  if (!masterKey) {
    throw new Error('Encryption failed: masterKey is required');
  }

  const salt = crypto.randomBytes(SALT_LENGTH);
  const iv = crypto.randomBytes(IV_LENGTH);
  const key = await deriveKey(masterKey, salt);

  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(text, 'utf8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  // Combine components into a single buffer
  // Format: salt (16) | iv (12) | tag (16) | encryptedPayload (...)
  const result = Buffer.concat([salt, iv, tag, encrypted]);
  return result.toString('base64');
}

/**
 * Decrypts a base64-encoded payload encrypted by the encrypt function.
 */
export async function decrypt(
  encryptedBase64: string,
  masterKey: string,
): Promise<string> {
  if (!masterKey) {
    throw new Error('Decryption failed: masterKey is required');
  }

  const data = Buffer.from(encryptedBase64, 'base64');

  if (data.length < SALT_LENGTH + IV_LENGTH + 16) {
    throw new Error('Invalid encrypted payload: too short');
  }

  const salt = data.subarray(0, SALT_LENGTH);
  const iv = data.subarray(SALT_LENGTH, SALT_LENGTH + IV_LENGTH);
  const tag = data.subarray(
    SALT_LENGTH + IV_LENGTH,
    SALT_LENGTH + IV_LENGTH + 16,
  );
  const encryptedPayload = data.subarray(SALT_LENGTH + IV_LENGTH + 16);

  const key = await deriveKey(masterKey, salt);

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);

  const decrypted = Buffer.concat([
    decipher.update(encryptedPayload),
    decipher.final(),
  ]);

  return decrypted.toString('utf8');
}
