import { describe, it, expect, beforeAll } from 'vitest';
import { encrypt, decrypt, generateKey } from '@/utils/crypto';

describe('crypto - AES-256-GCM', () => {
  let encryptionKey: Buffer;

  beforeAll(() => {
    // Generate a test key (32 bytes for AES-256)
    encryptionKey = generateKey();
  });

  describe('generateKey', () => {
    it('should generate a 32-byte key', () => {
      const key = generateKey();
      expect(key).toBeInstanceOf(Buffer);
      expect(key.length).toBe(32);
    });

    it('should generate different keys each call', () => {
      const key1 = generateKey();
      const key2 = generateKey();
      expect(key1).not.toEqual(key2);
    });
  });

  describe('encrypt', () => {
    it('should encrypt a string and return encrypted data with IV and authTag', () => {
      const plaintext = '123.456.789-00'; // CPF example
      const result = encrypt(plaintext, encryptionKey);

      expect(result).toHaveProperty('encrypted');
      expect(result).toHaveProperty('iv');
      expect(result).toHaveProperty('authTag');
      expect(result.encrypted).toBeInstanceOf(Buffer);
      expect(result.iv).toBeInstanceOf(Buffer);
      expect(result.authTag).toBeInstanceOf(Buffer);
      expect(result.iv.length).toBe(12); // 12 bytes for GCM
      expect(result.authTag.length).toBe(16); // 16 bytes for GCM
    });

    it('should produce different ciphertext for same plaintext (unique IV per call)', () => {
      const plaintext = 'chave-pix-teste@email.com';
      const result1 = encrypt(plaintext, encryptionKey);
      const result2 = encrypt(plaintext, encryptionKey);

      expect(result1.encrypted).not.toEqual(result2.encrypted);
      expect(result1.iv).not.toEqual(result2.iv);
      expect(result1.authTag).not.toEqual(result2.authTag);
    });

    it('should encrypt empty string', () => {
      const result = encrypt('', encryptionKey);
      expect(result.encrypted).toBeInstanceOf(Buffer);
      expect(result.encrypted.length).toBe(0);
    });

    it('should handle special characters and unicode', () => {
      const plaintext = 'João Silva - CPF: 123.456.789-00 - Pix: joão@empresa.com.br';
      const result = encrypt(plaintext, encryptionKey);
      expect(result.encrypted).toBeInstanceOf(Buffer);
    });
  });

  describe('decrypt', () => {
    it('should decrypt correctly encrypted data', () => {
      const plaintext = '123.456.789-00';
      const { encrypted, iv, authTag } = encrypt(plaintext, encryptionKey);
      const decrypted = decrypt(encrypted, iv, authTag, encryptionKey);
      expect(decrypted).toBe(plaintext);
    });

    it('should decrypt Chave Pix correctly', () => {
      const plaintext = 'carlos@barbeariadocarlos.com';
      const { encrypted, iv, authTag } = encrypt(plaintext, encryptionKey);
      const decrypted = decrypt(encrypted, iv, authTag, encryptionKey);
      expect(decrypted).toBe(plaintext);
    });

    it('should throw on tampered ciphertext (authTag mismatch)', () => {
      const plaintext = 'dados-sensiveis';
      const { encrypted, iv, authTag } = encrypt(plaintext, encryptionKey);

      // Tamper with the encrypted data
      const tampered = Buffer.from(encrypted);
      tampered[0] = tampered[0] ^ 0xff;

      expect(() => decrypt(tampered, iv, authTag, encryptionKey)).toThrow();
    });

    it('should throw on tampered authTag', () => {
      const plaintext = 'dados-sensiveis';
      const { encrypted, iv, authTag } = encrypt(plaintext, encryptionKey);

      // Tamper with the authTag
      const tamperedTag = Buffer.from(authTag);
      tamperedTag[0] = tamperedTag[0] ^ 0xff;

      expect(() => decrypt(encrypted, iv, tamperedTag, encryptionKey)).toThrow();
    });

    it('should throw on tampered IV', () => {
      const plaintext = 'dados-sensiveis';
      const { encrypted, iv, authTag } = encrypt(plaintext, encryptionKey);

      // Tamper with the IV
      const tamperedIv = Buffer.from(iv);
      tamperedIv[0] = tamperedIv[0] ^ 0xff;

      expect(() => decrypt(encrypted, tamperedIv, authTag, encryptionKey)).toThrow();
    });

    it('should throw with wrong key', () => {
      const plaintext = 'dados-sensiveis';
      const { encrypted, iv, authTag } = encrypt(plaintext, encryptionKey);
      const wrongKey = generateKey();

      expect(() => decrypt(encrypted, iv, authTag, wrongKey)).toThrow();
    });
  });

  describe('round-trip encryption/decryption', () => {
    const testCases = [
      '123.456.789-00', // CPF
      '987.654.321-00', // CPF
      'carlos@barbeariadocarlos.com', // Chave Pix email
      '12345678901', // Chave Pix CPF
      '+5531999991111', // Chave Pix telefone
      'abcdefghijklmnopqrstuvwxyz', // Chave Pix chave aleatória
      '', // empty string
      'a', // single char
      '🔐🔑💰', // emojis
      'João da Silva - CPF: 123.456.789-00', // mixed content
    ];

    testCases.forEach((plaintext) => {
      it(`should round-trip correctly: "${plaintext}"`, () => {
        const { encrypted, iv, authTag } = encrypt(plaintext, encryptionKey);
        const decrypted = decrypt(encrypted, iv, authTag, encryptionKey);
        expect(decrypted).toBe(plaintext);
      });
    });
  });
});