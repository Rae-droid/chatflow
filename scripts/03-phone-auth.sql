-- Add phone_number column to users table if it doesn't exist
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_number VARCHAR(20) UNIQUE;

-- Create phone_verification_otp table for OTP verification
CREATE TABLE IF NOT EXISTS phone_verification_otp (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number VARCHAR(20) NOT NULL,
  otp_code VARCHAR(6) NOT NULL,
  attempt_count INTEGER DEFAULT 0,
  max_attempts INTEGER DEFAULT 3,
  created_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP DEFAULT NOW() + INTERVAL '5 minutes',
  verified_at TIMESTAMP,
  UNIQUE(phone_number)
);

-- Create rate_limit table for tracking OTP requests
CREATE TABLE IF NOT EXISTS rate_limit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number VARCHAR(20) NOT NULL,
  action VARCHAR(50) NOT NULL, -- 'send_otp', 'verify_otp'
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(phone_number, action)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_phone_verification_phone ON phone_verification_otp(phone_number);
CREATE INDEX IF NOT EXISTS idx_phone_verification_expires ON phone_verification_otp(expires_at);
CREATE INDEX IF NOT EXISTS idx_rate_limit_phone ON rate_limit(phone_number);
CREATE INDEX IF NOT EXISTS idx_rate_limit_action ON rate_limit(action);

-- Enable RLS on new tables
ALTER TABLE phone_verification_otp ENABLE ROW LEVEL SECURITY;
ALTER TABLE rate_limit ENABLE ROW LEVEL SECURITY;

-- RLS Policies - Allow all for now (will be controlled via API)
CREATE POLICY "Allow all on phone_verification_otp" ON phone_verification_otp FOR ALL USING (true);
CREATE POLICY "Allow all on rate_limit" ON rate_limit FOR ALL USING (true);
