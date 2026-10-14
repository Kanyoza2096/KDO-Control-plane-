import crypto from 'node:crypto';
const password = process.argv[2];
if (!password || password.length < 12) {
  console.error('Usage: node scripts/generate-password-hash.mjs <password>');
  process.exit(1);
}
const salt = crypto.randomBytes(16);
const hash = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
console.log(`${salt.toString('base64url')}:${hash.toString('base64url')}`);
