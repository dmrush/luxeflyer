-- Initialize the database with strictly defined tables

-- 1. `profiles`: id (UUID), email (text), token_balance (int, default 0).
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    token_balance INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = id);

-- Trigger to create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, token_balance)
  VALUES (new.id, new.email, 0);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- 2. `templates`
-- id (UUID), title (text), category (text), thumbnail_url (text).
-- master_json (JSONB): The Gemini prompt containing {{tags}}.
-- config (JSONB): Array of input definitions [{ "key": "name", "label": "Full Name", "type": "text" }].
CREATE TABLE IF NOT EXISTS public.templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    thumbnail_url TEXT,
    master_json JSONB NOT NULL,
    config JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.templates ENABLE ROW LEVEL SECURITY;

-- Anyone can view templates
CREATE POLICY "Anyone can view templates"
    ON public.templates FOR SELECT
    USING (true);

-- Only admin (or authenticated users for now) can insert/update templates.
-- In a real production app, check for an 'admin' role.
CREATE POLICY "Admins can insert templates"
    ON public.templates FOR INSERT
    WITH CHECK (true); -- TEMPORARY: Allow anyone to insert for testing

CREATE POLICY "Admins can update templates"
    ON public.templates FOR UPDATE
    USING (true); -- TEMPORARY: Allow anyone to update for testing


-- 3. `generations`: id, user_id, template_id, result_url, created_at.
CREATE TABLE IF NOT EXISTS public.generations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    template_id UUID NOT NULL REFERENCES public.templates(id) ON DELETE CASCADE,
    result_url TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.generations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own generations"
    ON public.generations FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own generations"
    ON public.generations FOR INSERT
    WITH CHECK (auth.uid() = user_id);


-- Create Storage Buckets
-- You might need to run these manually in the Supabase SQL Editor if using standard Supabase dashboard.
INSERT INTO storage.buckets (id, name, public) VALUES ('templates', 'templates', true);
INSERT INTO storage.buckets (id, name, public) VALUES ('processed', 'processed', true);

-- Storage Policies for 'templates'
CREATE POLICY "Anyone can view templates bucket" ON storage.objects FOR SELECT USING (bucket_id = 'templates');
CREATE POLICY "Authenticated users can upload to templates bucket" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'templates'); -- TEMPORARY: Allow anyone to upload for testing

-- Storage Policies for 'processed'
CREATE POLICY "Anyone can view processed bucket" ON storage.objects FOR SELECT USING (bucket_id = 'processed');
CREATE POLICY "Authenticated users can upload to processed bucket" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'processed'); -- TEMPORARY: Allow anyone to upload for testing
