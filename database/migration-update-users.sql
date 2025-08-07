-- Migration to update users table with Stack Auth fields
-- Run this after updating the schema.sql file

-- Add new columns to existing users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS external_id VARCHAR(255) UNIQUE,
ADD COLUMN IF NOT EXISTS first_name VARCHAR(255),
ADD COLUMN IF NOT EXISTS last_name VARCHAR(255),
ADD COLUMN IF NOT EXISTS username VARCHAR(255) UNIQUE,
ADD COLUMN IF NOT EXISTS has_image BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS primary_email_address VARCHAR(255),
ADD COLUMN IF NOT EXISTS primary_phone_number VARCHAR(20),
ADD COLUMN IF NOT EXISTS primary_web3_wallet VARCHAR(255),
ADD COLUMN IF NOT EXISTS phone_number_verified BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS two_factor_enabled BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS public_metadata JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS unsafe_metadata JSONB DEFAULT '{}';

-- Add indexes for new columns
CREATE INDEX IF NOT EXISTS idx_users_external_id ON users(external_id);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);

-- Update existing records to populate new fields from existing data
UPDATE users SET 
  external_id = id::text WHERE external_id IS NULL,
  primary_email_address = email WHERE primary_email_address IS NULL,
  has_image = (avatar_url IS NOT NULL AND avatar_url != '') WHERE has_image = FALSE;

-- Add comment to track migration
COMMENT ON TABLE users IS 'Updated with Stack Auth authentication fields - Migration completed';