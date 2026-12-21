-- Notes folders for organization
CREATE TABLE notes_folders (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  parent_id uuid REFERENCES notes_folders(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Notes table for rich text note-taking app
CREATE TABLE notes (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'Untitled Note',
  content jsonb NOT NULL DEFAULT '{"type":"doc","content":[{"type":"paragraph"}]}',
  content_text text, -- Plain text version for search
  tags text[] DEFAULT '{}',
  folder_id uuid REFERENCES notes_folders(id) ON DELETE SET NULL,
  is_favorite boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes_folders ENABLE ROW LEVEL SECURITY;

-- RLS Policies for notes
CREATE POLICY "Users can view their own notes" ON notes
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own notes" ON notes
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own notes" ON notes
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own notes" ON notes
  FOR DELETE USING (user_id = auth.uid());

-- RLS Policies for folders
CREATE POLICY "Users can view their own folders" ON notes_folders
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own folders" ON notes_folders
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own folders" ON notes_folders
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own folders" ON notes_folders
  FOR DELETE USING (user_id = auth.uid());

-- Indexes for performance
CREATE INDEX notes_user_id_idx ON notes(user_id);
CREATE INDEX notes_folder_id_idx ON notes(folder_id);
CREATE INDEX notes_created_at_idx ON notes(created_at DESC);
CREATE INDEX notes_updated_at_idx ON notes(updated_at DESC);
CREATE INDEX notes_tags_idx ON notes USING gin(tags);
CREATE INDEX notes_content_text_idx ON notes USING gin(to_tsvector('english', content_text));
CREATE INDEX notes_folders_user_id_idx ON notes_folders(user_id);
CREATE INDEX notes_folders_parent_id_idx ON notes_folders(parent_id);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_notes_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update updated_at
CREATE TRIGGER notes_updated_at_trigger
  BEFORE UPDATE ON notes
  FOR EACH ROW
  EXECUTE FUNCTION update_notes_updated_at();