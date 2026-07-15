import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const VERSION = 'v1';

function getEncryptionKey() {
  const material = process.env.STAFF_CREDENTIAL_ENCRYPTION_KEY;

  if (!material) {
    throw new Error('STAFF_CREDENTIAL_ENCRYPTION_KEY is not configured.');
  }

  return createHash('sha256').update(material, 'utf8').digest();
}

export function encryptStaffPassword(password: string) {
  const initializationVector = randomBytes(12);
  const cipher = createCipheriv(
    ALGORITHM,
    getEncryptionKey(),
    initializationVector,
  );
  const ciphertext = Buffer.concat([
    cipher.update(password, 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return [
    VERSION,
    initializationVector.toString('base64url'),
    authTag.toString('base64url'),
    ciphertext.toString('base64url'),
  ].join('.');
}

export function decryptStaffPassword(value: string | null) {
  if (!value) return null;

  const [version, encodedIv, encodedAuthTag, encodedCiphertext] =
    value.split('.');

  if (
    version !== VERSION ||
    !encodedIv ||
    !encodedAuthTag ||
    !encodedCiphertext
  ) {
    throw new Error('Invalid staff credential ciphertext.');
  }

  const decipher = createDecipheriv(
    ALGORITHM,
    getEncryptionKey(),
    Buffer.from(encodedIv, 'base64url'),
  );
  decipher.setAuthTag(Buffer.from(encodedAuthTag, 'base64url'));

  return Buffer.concat([
    decipher.update(Buffer.from(encodedCiphertext, 'base64url')),
    decipher.final(),
  ]).toString('utf8');
}
