import CryptoJS from 'crypto-js'
import crypto from 'crypto'

const keyString = process.env.ENCRYPTION_KEY || 'placeholder-key-do-not-use-in-prod'
// Hash the passphrase to ensure a 32-byte key for aes-256-gcm
const ENCRYPTION_KEY = crypto.createHash('sha256').update(String(keyString)).digest()
const ALGORITHM = 'aes-256-gcm'

/**
 * Encrypts a string using AES-256-GCM.
 * Returns a string in the format: iv:authTag:encryptedData
 */
export function encrypt(text) {
  if (!text) return null
  
  const iv = crypto.randomBytes(12) // 96-bit IV is standard for GCM
  const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv)
  
  let encrypted = cipher.update(text, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  
  const authTag = cipher.getAuthTag().toString('hex')
  
  return `${iv.toString('hex')}:${authTag}:${encrypted}`
}

/**
 * Decrypts a string that was encrypted with AES-256-GCM.
 * Supports fallback for legacy CryptoJS (CBC/MD5) tokens.
 */
export function decrypt(ciphertext) {
  if (!ciphertext) return null

  // Fallback for legacy CryptoJS tokens (Base64 for 'Salted__')
  if (ciphertext.startsWith('U2FsdGVkX1')) {
    try {
      const bytes = CryptoJS.AES.decrypt(ciphertext, keyString)
      return bytes.toString(CryptoJS.enc.Utf8)
    } catch (err) {
      console.error('Legacy decryption failed:', err.message)
      return null
    }
  }
  
  try {
    const parts = ciphertext.split(':')
    if (parts.length !== 3) {
      throw new Error('Invalid ciphertext format')
    }
    
    const [ivHex, authTagHex, encryptedHex] = parts
    
    const iv = Buffer.from(ivHex, 'hex')
    const authTag = Buffer.from(authTagHex, 'hex')
    
    const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv)
    decipher.setAuthTag(authTag)
    
    let decrypted = decipher.update(encryptedHex, 'hex', 'utf8')
    decrypted += decipher.final('utf8')
    
    return decrypted
  } catch (err) {
    console.error('GCM Decryption failed:', err.message)
    return null
  }
}
