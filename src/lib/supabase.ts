import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Template = {
  id: string;
  name: string;
  image_url: string;
  fields_config: FieldConfig[];
  photo_config: PhotoConfig;
  created_at: string;
  user_id: string;
};

export type FieldConfig = {
  id: string;
  name: string;
  label: string;
  x: number;
  y: number;
  fontSize: number;
  color: string;
  fontWeight: string;
};

export type PhotoConfig = {
  x: number;
  y: number;
  width: number;
  height: number;
  borderRadius: number;
};

export type IDCard = {
  id: string;
  template_id: string;
  data: Record<string, string>;
  photo_url: string;
  created_at: string;
  user_id: string;
};
