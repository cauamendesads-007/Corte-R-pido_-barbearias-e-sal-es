import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';

// ============================================================================
// AES-256-GCM Encryption for LGPD Compliance (CPF, Chave Pix)
// ============================================================================

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96 bits - recommended for GCM
const AUTH_TAG_LENGTH = 16; // 128 bits
const KEY_LENGTH = 32; // 256 bits
const SALT_LENGTH = 16;

let _encryptionKey: Buffer | null = null;

/**
 * Generates a cryptographically secure 32-byte key for AES-256
 * In production, use a proper key derivation from environment variable
 */
export function generateKey(): Buffer {
  return randomBytes(KEY_LENGTH);
}

/**
 * Derives a 32-byte key from a password/passphrase using scrypt
 * Used to create the encryption key from ENCRYPTION_KEY env variable
 */
export function deriveKey(password: string, salt?: Buffer): { key: Buffer; salt: Buffer } {
  const saltBuffer = salt ?? randomBytes(SALT_LENGTH);
  const key = scryptSync(password, saltBuffer, KEY_LENGTH);
  return { key, salt: saltBuffer };
}

/**
 * Gets the encryption key from environment (lazy initialization)
 * Uses scrypt to derive a 32-byte key from the ENCRYPTION_KEY passphrase
 */
export async function getEncryptionKey(): Promise<Buffer> {
  if (_encryptionKey) {
    return _encryptionKey;
  }
  // Dynamic import to avoid circular dependency
  const { env } = await import('../config/env.js');
  const passphrase = env.ENCRYPTION_KEY;
  if (!passphrase) {
    throw new Error('ENCRYPTION_KEY environment variable is not set');
  }
  // Use a fixed salt for deterministic key derivation
  const salt = Buffer.from('corte-rapido-lgpd-salt', 'utf8');
  _encryptionKey = scryptSync(passphrase, salt, KEY_LENGTH);
  return _encryptionKey;
}

/**
 * Encrypts plaintext using AES-256-GCM
 * Returns an object with encrypted data, IV, and authTag (all as Buffers)
 * Each call generates a unique IV for semantic security
 */
export function encrypt(plaintext: string, key: Buffer): {
  encrypted: Buffer;
  iv: Buffer;
  authTag: Buffer;
} {
  if (!plaintext) {
    return {
      encrypted: Buffer.alloc(0),
      iv: randomBytes(IV_LENGTH),
      authTag: Buffer.alloc(AUTH_TAG_LENGTH),
    };
  }

  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_LENGTH });

  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);

  const authTag = cipher.getAuthTag();

  return { encrypted, iv, authTag };
}

/**
 * Decrypts data encrypted with encrypt()
 * Throws on authentication failure (tampered data, wrong key, corrupted IV/authTag)
 */
export function decrypt(
  encrypted: Buffer,
  iv: Buffer,
  authTag: Buffer,
  key: Buffer
): string {
  if (encrypted.length === 0) {
    return '';
  }

  const decipher = createDecipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_LENGTH });
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]);

  return decrypted.toString('utf8');
}

/**
 * Encrypts and returns a single string suitable for database storage
 * Format: base64(iv):base64(authTag):base64(encrypted)
 */
export function encryptForStorage(plaintext: string, key: Buffer): string {
  if (!plaintext) {
    return '';
  }
  const { encrypted, iv, authTag } = encrypt(plaintext, key);
  return `${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted.toString('base64')}`;
}

/**
 * Decrypts a string stored by encryptForStorage()
 */
export function decryptFromStorage(stored: string, key: Buffer): string {
  if (!stored) {
    return '';
  }

  const [ivB64, authTagB64, encryptedB64] = stored.split(':');
  if (!ivB64 || !authTagB64 || !encryptedB64) {
    throw new Error('Invalid encrypted storage format');
  }

  const iv = Buffer.from(ivB64, 'base64');
  const authTag = Buffer.from(authTagB64, 'base64');
  const encrypted = Buffer.from(encryptedB64, 'base64');

  return decrypt(encrypted, iv, authTag, key);
}