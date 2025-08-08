import crypto from 'crypto'

// Environment variables for encryption
const ENCRYPTION_KEY = process.env.API_KEY_ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex')
const ALGORITHM = 'aes-256-gcm'

/**
 * Bank-vault level API key encryption system
 * Uses AES-256-GCM for authenticated encryption
 */
export class ApiKeyVault {
  private static instance: ApiKeyVault
  private readonly encryptionKey: Buffer

  private constructor() {
    // Ensure we have a proper 32-byte key
    this.encryptionKey = Buffer.from(ENCRYPTION_KEY.slice(0, 64), 'hex')
    if (this.encryptionKey.length !== 32) {
      throw new Error('Invalid encryption key length. Must be 32 bytes (64 hex characters)')
    }
  }

  static getInstance(): ApiKeyVault {
    if (!ApiKeyVault.instance) {
      ApiKeyVault.instance = new ApiKeyVault()
    }
    return ApiKeyVault.instance
  }

  /**
   * Encrypt an API key with authenticated encryption
   */
  encrypt(plaintext: string): string {
    try {
      // Generate a random IV for each encryption
      const iv = crypto.randomBytes(16)
      const cipher = crypto.createCipheriv(ALGORITHM, this.encryptionKey, iv)
      cipher.setAAD(Buffer.from('api-key-vault', 'utf8'))

      let encrypted = cipher.update(plaintext, 'utf8', 'hex')
      encrypted += cipher.final('hex')

      const authTag = cipher.getAuthTag()

      // Combine IV + AuthTag + Encrypted data
      const combined = iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted
      return combined
    } catch (error) {
      throw new Error(`Encryption failed: ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  /**
   * Decrypt an API key with authentication verification
   */
  decrypt(encryptedData: string): string {
    try {
      const parts = encryptedData.split(':')
      if (parts.length !== 3) {
        throw new Error('Invalid encrypted data format')
      }

      const iv = Buffer.from(parts[0], 'hex')
      const authTag = Buffer.from(parts[1], 'hex')
      const encrypted = parts[2]

      const decipher = crypto.createDecipheriv(ALGORITHM, this.encryptionKey, iv)
      decipher.setAAD(Buffer.from('api-key-vault', 'utf8'))
      decipher.setAuthTag(authTag)

      let decrypted = decipher.update(encrypted, 'hex', 'utf8')
      decrypted += decipher.final('utf8')

      return decrypted
    } catch (error) {
      throw new Error(`Decryption failed: ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  /**
   * Generate a secure API key
   */
  generateApiKey(prefix: string = 'sk-proj'): string {
    const randomBytes = crypto.randomBytes(32)
    const timestamp = Date.now().toString(36)
    const random = randomBytes.toString('base64url').slice(0, 32)
    
    return `${prefix}-${timestamp}-${random}`
  }

  /**
   * Hash an API key for database storage (one-way)
   */
  hashApiKey(apiKey: string): string {
    return crypto.createHash('sha256').update(apiKey).digest('hex')
  }

  /**
   * Verify an API key against its hash
   */
  verifyApiKey(apiKey: string, hash: string): boolean {
    const computedHash = this.hashApiKey(apiKey)
    return crypto.timingSafeEqual(Buffer.from(computedHash), Buffer.from(hash))
  }

  /**
   * Create a masked version of API key for display
   */
  maskApiKey(apiKey: string): string {
    if (apiKey.length < 12) return '***'
    
    const start = apiKey.slice(0, 8)
    const end = apiKey.slice(-4)
    const middle = '...'.repeat(Math.max(1, Math.floor((apiKey.length - 12) / 3)))
    
    return `${start}${middle}${end}`
  }
}

/**
 * API Key permissions and scopes
 */
export enum ApiKeyPermission {
  CHAT = 'chat',
  GENERATE = 'generate',
  FRAGMENTS = 'fragments',
  ADMIN = 'admin',
  READ_ONLY = 'read_only'
}

export interface ApiKeyMetadata {
  id: string
  name: string
  permissions: ApiKeyPermission[]
  createdAt: Date
  lastUsed?: Date
  usageCount: number
  isActive: boolean
  rateLimit?: {
    requests: number
    window: number // in seconds
  }
}

/**
 * API Key management service
 */
export class ApiKeyService {
  private vault: ApiKeyVault

  constructor() {
    this.vault = ApiKeyVault.getInstance()
  }

  /**
   * Create a new API key with metadata
   */
  async createApiKey(
    name: string,
    permissions: ApiKeyPermission[],
    userId: string
  ): Promise<{ apiKey: string; metadata: ApiKeyMetadata }> {
    const apiKey = this.vault.generateApiKey()
    const encryptedKey = this.vault.encrypt(apiKey)
    const keyHash = this.vault.hashApiKey(apiKey)

    const metadata: ApiKeyMetadata = {
      id: crypto.randomUUID(),
      name,
      permissions,
      createdAt: new Date(),
      usageCount: 0,
      isActive: true
    }

    // Store in database (encrypted key and metadata)
    // This would be implemented with your database layer
    await this.storeApiKey(metadata.id, encryptedKey, keyHash, metadata, userId)

    return {
      apiKey, // Return plain key only once
      metadata
    }
  }

  /**
   * Validate and decrypt an API key
   */
  async validateApiKey(apiKey: string): Promise<ApiKeyMetadata | null> {
    const keyHash = this.vault.hashApiKey(apiKey)
    
    // Look up key by hash in database
    const storedData = await this.getApiKeyByHash(keyHash)
    if (!storedData || !storedData.isActive) {
      return null
    }

    // Update last used timestamp
    await this.updateLastUsed(storedData.id)

    return storedData
  }

  /**
   * Revoke an API key
   */
  async revokeApiKey(keyId: string): Promise<void> {
    await this.updateApiKeyStatus(keyId, false)
  }

  /**
   * Get masked API key for display
   */
  getMaskedKey(apiKey: string): string {
    return this.vault.maskApiKey(apiKey)
  }

  // Database operations (to be implemented with your DB layer)
  private async storeApiKey(
    id: string,
    encryptedKey: string,
    keyHash: string,
    metadata: ApiKeyMetadata,
    userId: string
  ): Promise<void> {
    // Implementation depends on your database
    console.log('Storing API key:', { id, keyHash, metadata, userId })
  }

  private async getApiKeyByHash(hash: string): Promise<ApiKeyMetadata | null> {
    // Implementation depends on your database
    console.log('Looking up API key by hash:', hash)
    return null
  }

  private async updateLastUsed(keyId: string): Promise<void> {
    // Implementation depends on your database
    console.log('Updating last used for key:', keyId)
  }

  private async updateApiKeyStatus(keyId: string, isActive: boolean): Promise<void> {
    // Implementation depends on your database
    console.log('Updating API key status:', { keyId, isActive })
  }
}

// Export singleton instance
export const apiKeyService = new ApiKeyService()
