-- Email Tables Migration
-- This migration creates the emails table for the Email app

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create emails table
CREATE TABLE IF NOT EXISTS emails (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,

  -- Email addresses
  from_address TEXT NOT NULL,
  to_addresses TEXT[] NOT NULL,
  cc_addresses TEXT[] DEFAULT '{}',
  bcc_addresses TEXT[] DEFAULT '{}',

  -- Email content
  subject TEXT NOT NULL,
  body_text TEXT,
  body_html TEXT,

  -- Metadata
  attachments JSONB DEFAULT '[]',
  folder TEXT DEFAULT 'inbox' CHECK (folder IN ('inbox', 'sent', 'drafts', 'trash', 'archive', 'spam', 'important')),
  is_read BOOLEAN DEFAULT false,
  is_starred BOOLEAN DEFAULT false,
  is_important BOOLEAN DEFAULT false,

  -- Threading and organization
  thread_id TEXT,
  labels TEXT[] DEFAULT '{}',

  -- AI categorization
  ai_category TEXT,
  ai_priority NUMERIC,
  ai_summary TEXT,

  -- Timestamps
  received_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS emails_user_id_idx ON emails(user_id);
CREATE INDEX IF NOT EXISTS emails_folder_idx ON emails(folder);
CREATE INDEX IF NOT EXISTS emails_thread_id_idx ON emails(thread_id);
CREATE INDEX IF NOT EXISTS emails_received_at_idx ON emails(received_at DESC);
CREATE INDEX IF NOT EXISTS emails_sent_at_idx ON emails(sent_at DESC);
CREATE INDEX IF NOT EXISTS emails_is_read_idx ON emails(is_read) WHERE is_read = false;
CREATE INDEX IF NOT EXISTS emails_is_starred_idx ON emails(is_starred) WHERE is_starred = true;
CREATE INDEX IF NOT EXISTS emails_is_important_idx ON emails(is_important) WHERE is_important = true;
CREATE INDEX IF NOT EXISTS emails_ai_category_idx ON emails(ai_category);

-- Full-text search index on subject and body
CREATE INDEX IF NOT EXISTS emails_subject_search_idx ON emails USING gin(to_tsvector('english', subject));
CREATE INDEX IF NOT EXISTS emails_body_text_search_idx ON emails USING gin(to_tsvector('english', body_text));

-- Enable Row Level Security
ALTER TABLE emails ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Users can view their own emails
CREATE POLICY "Users can view own emails"
  ON emails FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert their own emails
CREATE POLICY "Users can create own emails"
  ON emails FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own emails
CREATE POLICY "Users can update own emails"
  ON emails FOR UPDATE
  USING (auth.uid() = user_id);

-- Users can delete their own emails
CREATE POLICY "Users can delete own emails"
  ON emails FOR DELETE
  USING (auth.uid() = user_id);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_emails_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update updated_at
CREATE TRIGGER update_emails_updated_at_trigger
  BEFORE UPDATE ON emails
  FOR EACH ROW
  EXECUTE FUNCTION update_emails_updated_at();

-- Create email_drafts table for draft management
CREATE TABLE IF NOT EXISTS email_drafts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,

  to_addresses TEXT[] DEFAULT '{}',
  cc_addresses TEXT[] DEFAULT '{}',
  bcc_addresses TEXT[] DEFAULT '{}',

  subject TEXT DEFAULT '',
  body_text TEXT DEFAULT '',
  body_html TEXT DEFAULT '',

  attachments JSONB DEFAULT '[]',

  reply_to_email_id UUID REFERENCES emails(id) ON DELETE SET NULL,
  forward_email_id UUID REFERENCES emails(id) ON DELETE SET NULL,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for drafts
CREATE INDEX IF NOT EXISTS email_drafts_user_id_idx ON email_drafts(user_id);
CREATE INDEX IF NOT EXISTS email_drafts_updated_at_idx ON email_drafts(updated_at DESC);

-- Enable RLS for drafts
ALTER TABLE email_drafts ENABLE ROW LEVEL SECURITY;

-- RLS Policies for drafts
CREATE POLICY "Users can view own drafts"
  ON email_drafts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own drafts"
  ON email_drafts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own drafts"
  ON email_drafts FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own drafts"
  ON email_drafts FOR DELETE
  USING (auth.uid() = user_id);

-- Trigger for drafts updated_at
CREATE TRIGGER update_email_drafts_updated_at_trigger
  BEFORE UPDATE ON email_drafts
  FOR EACH ROW
  EXECUTE FUNCTION update_emails_updated_at();

-- Create email_templates table for reusable templates
CREATE TABLE IF NOT EXISTS email_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,

  name TEXT NOT NULL,
  description TEXT,

  subject TEXT NOT NULL,
  body_text TEXT,
  body_html TEXT,

  tags TEXT[] DEFAULT '{}',

  usage_count INTEGER DEFAULT 0,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for templates
CREATE INDEX IF NOT EXISTS email_templates_user_id_idx ON email_templates(user_id);
CREATE INDEX IF NOT EXISTS email_templates_name_idx ON email_templates(name);
CREATE INDEX IF NOT EXISTS email_templates_usage_count_idx ON email_templates(usage_count DESC);

-- Enable RLS for templates
ALTER TABLE email_templates ENABLE ROW LEVEL SECURITY;

-- RLS Policies for templates
CREATE POLICY "Users can view own templates"
  ON email_templates FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own templates"
  ON email_templates FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own templates"
  ON email_templates FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own templates"
  ON email_templates FOR DELETE
  USING (auth.uid() = user_id);

-- Trigger for templates updated_at
CREATE TRIGGER update_email_templates_updated_at_trigger
  BEFORE UPDATE ON email_templates
  FOR EACH ROW
  EXECUTE FUNCTION update_emails_updated_at();

-- Insert some sample emails for demo purposes (optional)
-- These will be tied to the first user that signs up
-- Comment out or remove in production

-- Create a function to seed sample emails for new users
CREATE OR REPLACE FUNCTION seed_sample_emails_for_user(target_user_id UUID)
RETURNS void AS $$
BEGIN
  INSERT INTO emails (
    user_id,
    from_address,
    to_addresses,
    subject,
    body_text,
    folder,
    is_read,
    is_starred,
    received_at
  ) VALUES
  (
    target_user_id,
    'sarah@example.com',
    ARRAY['you@example.com'],
    'Q4 Project Review Meeting',
    E'Hi team,\n\nI wanted to schedule our quarterly review meeting for next week. Please let me know your availability for Tuesday or Wednesday afternoon.\n\nWe''ll be discussing:\n- Q4 achievements and milestones\n- Budget allocation for Q1\n- Team expansion plans\n\nLooking forward to seeing everyone there.\n\nBest regards,\nSarah',
    'inbox',
    false,
    true,
    NOW() - INTERVAL '2 hours'
  ),
  (
    target_user_id,
    'alex@techcorp.com',
    ARRAY['you@example.com'],
    'Re: API Integration Documentation',
    E'Thanks for sending over the documentation. I reviewed it and have a few questions about the authentication flow.\n\nCould you clarify how the refresh tokens are handled? Also, what''s the rate limit policy for the production environment?\n\nLooking forward to your response.\n\nBest,\nAlex',
    'inbox',
    false,
    false,
    NOW() - INTERVAL '4 hours'
  ),
  (
    target_user_id,
    'marketing@company.com',
    ARRAY['you@example.com'],
    'New Feature Launch Announcement',
    E'We are excited to announce the launch of our latest feature!\n\nThis has been months in the making and we''re thrilled to finally share it with you. The new AI-powered analytics dashboard will help you make better decisions faster.\n\nCheck out the announcement blog post and share it with your network.\n\nCheers,\nMarketing Team',
    'inbox',
    true,
    false,
    NOW() - INTERVAL '1 day'
  ),
  (
    target_user_id,
    'david@startup.io',
    ARRAY['you@example.com'],
    'Coffee catch-up?',
    E'Hey!\n\nIt''s been a while since we last connected. Would love to grab coffee sometime this week and hear about what you''ve been working on.\n\nAre you free Thursday morning?\n\nBest,\nDavid',
    'inbox',
    true,
    false,
    NOW() - INTERVAL '2 days'
  );
END;
$$ LANGUAGE plpgsql;

-- Comment: Call seed_sample_emails_for_user(auth.uid()) from your application
-- after a user signs up if you want to provide demo emails
