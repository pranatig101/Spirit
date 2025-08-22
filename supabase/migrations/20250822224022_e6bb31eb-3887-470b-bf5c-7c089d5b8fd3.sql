-- Create user profiles table
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT,
  phone TEXT,
  bio TEXT,
  location TEXT,
  skills TEXT[],
  interests TEXT[],
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create projects table
CREATE TABLE public.projects (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  short_description TEXT,
  category TEXT NOT NULL,
  type TEXT NOT NULL, -- 'startup', 'project', 'idea', etc.
  status TEXT NOT NULL DEFAULT 'active', -- 'active', 'completed', 'paused'
  funding_goal DECIMAL,
  current_funding DECIMAL DEFAULT 0,
  location TEXT,
  remote_allowed BOOLEAN DEFAULT false,
  skills_needed TEXT[],
  team_size INTEGER,
  image_url TEXT,
  website_url TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create project_contacts table to track who contacted whom
CREATE TABLE public.project_contacts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  contacted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  notes TEXT,
  UNIQUE(user_id, project_id)
);

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_contacts ENABLE ROW LEVEL SECURITY;

-- Create policies for profiles table
CREATE POLICY "Profiles are viewable by everyone" 
ON public.profiles 
FOR SELECT 
USING (true);

CREATE POLICY "Users can update their own profile" 
ON public.profiles 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile" 
ON public.profiles 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Create policies for projects table
CREATE POLICY "Projects are viewable by everyone" 
ON public.projects 
FOR SELECT 
USING (true);

CREATE POLICY "Users can create their own projects" 
ON public.projects 
FOR INSERT 
WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Users can update their own projects" 
ON public.projects 
FOR UPDATE 
USING (auth.uid() = owner_id);

CREATE POLICY "Users can delete their own projects" 
ON public.projects 
FOR DELETE 
USING (auth.uid() = owner_id);

-- Create policies for project_contacts table
CREATE POLICY "Users can view their own contacts" 
ON public.project_contacts 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own contacts" 
ON public.project_contacts 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own contacts" 
ON public.project_contacts 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own contacts" 
ON public.project_contacts 
FOR DELETE 
USING (auth.uid() = user_id);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, email)
  VALUES (
    NEW.id, 
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    NEW.email
  );
  RETURN NEW;
END;
$$;

-- Create trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Insert sample projects data
INSERT INTO public.projects (owner_id, title, description, short_description, category, type, funding_goal, location, remote_allowed, skills_needed, team_size, contact_email, contact_phone) VALUES
('00000000-0000-0000-0000-000000000001', 'EcoTech Solutions', 'Revolutionary platform for sustainable technology solutions, connecting eco-conscious consumers with green innovations.', 'Sustainable tech platform for green innovations', 'Technology', 'startup', 50000, 'San Francisco, CA', true, ARRAY['React', 'Node.js', 'Python', 'AI/ML'], 5, 'contact@ecotech.com', '+1-555-0123'),
('00000000-0000-0000-0000-000000000002', 'Community Garden Network', 'Building a network of community gardens to promote local food production and community engagement.', 'Network of community gardens for local food', 'Social Impact', 'project', 25000, 'Portland, OR', false, ARRAY['Marketing', 'Community Management', 'Agriculture'], 8, 'hello@gardennet.org', '+1-555-0456'),
('00000000-0000-0000-0000-000000000003', 'AI-Powered Learning App', 'Personalized learning platform using AI to adapt to individual learning styles and pace.', 'AI-powered personalized learning platform', 'Education', 'startup', 100000, 'Boston, MA', true, ARRAY['AI/ML', 'React Native', 'Python', 'UX Design'], 12, 'team@ailearn.co', '+1-555-0789'),
('00000000-0000-0000-0000-000000000004', 'Local Artisan Marketplace', 'Digital marketplace connecting local artisans with customers who value handmade, authentic products.', 'Marketplace for local handmade products', 'E-commerce', 'startup', 75000, 'Austin, TX', true, ARRAY['E-commerce', 'Web Development', 'Marketing'], 6, 'info@artisanmarket.com', '+1-555-0321');