-- Prompts Table for Prompt Studio
-- Stores prompt templates with versioning, variables, and analytics

CREATE TABLE IF NOT EXISTS prompts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  system_prompt TEXT,
  user_prompt_template TEXT NOT NULL,
  variables JSONB DEFAULT '{}',
  model TEXT DEFAULT 'openai/gpt-4o-mini',
  temperature DECIMAL(3,2) DEFAULT 0.7 CHECK (temperature >= 0 AND temperature <= 2),
  max_tokens INTEGER DEFAULT 1000 CHECK (max_tokens > 0 AND max_tokens <= 100000),
  tags TEXT[] DEFAULT '{}',
  version INTEGER DEFAULT 1 CHECK (version > 0),
  parent_id UUID REFERENCES prompts(id) ON DELETE SET NULL,
  is_favorite BOOLEAN DEFAULT FALSE,
  stats JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Prompt Tests Table
-- Stores test executions with results and ratings
CREATE TABLE IF NOT EXISTS prompt_tests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  prompt_id UUID REFERENCES prompts(id) ON DELETE CASCADE NOT NULL,
  variables JSONB NOT NULL,
  output TEXT NOT NULL,
  model TEXT NOT NULL,
  temperature DECIMAL(3,2),
  tokens_used INTEGER,
  cost DECIMAL(10,6),
  execution_time_ms INTEGER,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Enable Row Level Security
ALTER TABLE prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE prompt_tests ENABLE ROW LEVEL SECURITY;

-- RLS Policies for prompts
CREATE POLICY "Users can view own prompts" ON prompts
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own prompts" ON prompts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own prompts" ON prompts
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own prompts" ON prompts
  FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for prompt_tests
CREATE POLICY "Users can view own tests" ON prompt_tests
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM prompts WHERE id = prompt_tests.prompt_id AND user_id = auth.uid())
  );

CREATE POLICY "Users can create own tests" ON prompt_tests
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM prompts WHERE id = prompt_tests.prompt_id AND user_id = auth.uid())
  );

CREATE POLICY "Users can update own tests" ON prompt_tests
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM prompts WHERE id = prompt_tests.prompt_id AND user_id = auth.uid())
  );

CREATE POLICY "Users can delete own tests" ON prompt_tests
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM prompts WHERE id = prompt_tests.prompt_id AND user_id = auth.uid())
  );

-- Indexes for performance
CREATE INDEX prompts_user_id_idx ON prompts(user_id);
CREATE INDEX prompts_created_at_idx ON prompts(created_at DESC);
CREATE INDEX prompts_updated_at_idx ON prompts(updated_at DESC);
CREATE INDEX prompts_tags_idx ON prompts USING GIN(tags);
CREATE INDEX prompts_parent_id_idx ON prompts(parent_id) WHERE parent_id IS NOT NULL;
CREATE INDEX prompts_favorite_idx ON prompts(user_id, is_favorite) WHERE is_favorite = TRUE;

CREATE INDEX prompt_tests_prompt_id_idx ON prompt_tests(prompt_id);
CREATE INDEX prompt_tests_created_at_idx ON prompt_tests(created_at DESC);
CREATE INDEX prompt_tests_rating_idx ON prompt_tests(rating) WHERE rating IS NOT NULL;

-- Update trigger for updated_at
CREATE OR REPLACE FUNCTION update_prompts_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER prompts_updated_at_trigger
  BEFORE UPDATE ON prompts
  FOR EACH ROW
  EXECUTE FUNCTION update_prompts_updated_at();

-- Function to calculate prompt statistics
CREATE OR REPLACE FUNCTION calculate_prompt_stats(prompt_uuid UUID)
RETURNS JSONB AS $$
DECLARE
  result JSONB;
BEGIN
  SELECT jsonb_build_object(
    'total_tests', COUNT(*),
    'avg_rating', ROUND(AVG(rating)::numeric, 2),
    'avg_tokens', ROUND(AVG(tokens_used)::numeric, 0),
    'avg_cost', ROUND(AVG(cost)::numeric, 6),
    'avg_execution_time_ms', ROUND(AVG(execution_time_ms)::numeric, 0),
    'last_test_at', MAX(created_at)
  )
  INTO result
  FROM prompt_tests
  WHERE prompt_id = prompt_uuid;

  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Comments for documentation
COMMENT ON TABLE prompts IS 'Stores prompt templates with versioning and configuration';
COMMENT ON TABLE prompt_tests IS 'Stores test executions and results for prompts';

COMMENT ON COLUMN prompts.variables IS 'JSON object defining template variables with types and defaults: {"var_name": {"type": "string", "default": "value", "required": true}}';
COMMENT ON COLUMN prompts.stats IS 'Cached statistics calculated from prompt_tests';
COMMENT ON COLUMN prompts.parent_id IS 'Reference to parent prompt for version history';
COMMENT ON COLUMN prompts.version IS 'Incremental version number';

COMMENT ON COLUMN prompt_tests.variables IS 'JSON object with actual variable values used in this test';
COMMENT ON COLUMN prompt_tests.rating IS 'User rating of the output quality (1-5 stars)';
COMMENT ON COLUMN prompt_tests.execution_time_ms IS 'Time taken to execute the prompt in milliseconds';
