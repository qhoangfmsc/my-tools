import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

/** Stores only a one-way hash with salt: nobody, not even the app, can recover the password. */
export interface PasswordHash {
  salt: string
  hash: string
}

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) => scrypt(password.normalize('NFC'), salt, 64, (error, key) => (error ? reject(error) : resolve(key))))

export async function hashPassword(password: string): Promise<PasswordHash> {
  const salt = randomBytes(16)
  return { salt: salt.toString('base64'), hash: (await derive(password, salt)).toString('base64') }
}

export async function matches(password: string, stored: PasswordHash): Promise<boolean> {
  return timingSafeEqual(await derive(password, Buffer.from(stored.salt, 'base64')), Buffer.from(stored.hash, 'base64'))
}
