/*
  # ID Card Generator System

  1. New Tables
    - `templates`
      - `id` (uuid, primary key)
      - `name` (text) - Template name
      - `image_url` (text) - Base template image URL
      - `fields_config` (jsonb) - Field positions and configurations
      - `photo_config` (jsonb) - Photo mask position and size
      - `created_at` (timestamptz)
      - `user_id` (uuid) - Owner of the template
    
    - `id_cards`
      - `id` (uuid, primary key)
      - `template_id` (uuid, foreign key)
      - `data` (jsonb) - Card data (name, address, etc.)
      - `photo_url` (text) - Photo URL
      - `created_at` (timestamptz)
      - `user_id` (uuid) - Owner of the card

  2. Security
    - Enable RLS on both tables
    - Add policies for authenticated users to manage their own data
*/

CREATE TABLE IF NOT EXISTS templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  image_url text NOT NULL,
  fields_config jsonb DEFAULT '[]'::jsonb,
  photo_config jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  user_id uuid NOT NULL
);

CREATE TABLE IF NOT EXISTS id_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid REFERENCES templates(id) ON DELETE CASCADE,
  data jsonb DEFAULT '{}'::jsonb,
  photo_url text,
  created_at timestamptz DEFAULT now(),
  user_id uuid NOT NULL
);

ALTER TABLE templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE id_cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own templates"
  ON templates FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own templates"
  ON templates FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own templates"
  ON templates FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own templates"
  ON templates FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view own id_cards"
  ON id_cards FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own id_cards"
  ON id_cards FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own id_cards"
  ON id_cards FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own id_cards"
  ON id_cards FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);