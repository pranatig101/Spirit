import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProjectCard } from '@/components/ProjectCard';
import { ContactModal } from '@/components/ContactModal';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { ArrowRight, Sparkles, Users, Target, Search, Plus } from 'lucide-react';

interface Project {
  id: string;
  title: string;
  description: string;
  short_description?: string;
  category: string;
  type: string;
  funding_goal?: number;
  location?: string;
  remote_allowed?: boolean;
  skills_needed?: string[];
  team_size?: number;
  image_url?: string;
  contact_email?: string;
  contact_phone?: string;
  website_url?: string;
}

const Index = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [featuredProjects, setFeaturedProjects] = useState<Project[]>([]);
  const [contactProject, setContactProject] = useState<Project | null>(null);
  const [contactModalOpen, setContactModalOpen] = useState(false);

  useEffect(() => {
    fetchFeaturedProjects();
  }, []);

  const fetchFeaturedProjects = async () => {
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('status', 'active')
        .limit(6)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFeaturedProjects(data || []);
    } catch (error) {
      console.error('Error fetching featured projects:', error);
    }
  };

  const handleContact = (project: Project) => {
    if (!user) {
      navigate('/auth');
      return;
    }
    setContactProject(project);
    setContactModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="border-b bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Sparkles className="h-8 w-8 text-primary" />
              <span className="text-2xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
                Spirit
              </span>
            </div>
            
            <div className="hidden md:flex items-center gap-6">
              <Button variant="ghost" onClick={() => navigate('/projects')}>
                Projects
              </Button>
              <Button variant="ghost" onClick={() => navigate('/discovery')}>
                Discovery
              </Button>
              {user ? (
                <div className="flex items-center gap-2">
                  <Button variant="outline" onClick={() => navigate('/profile')}>
                    Profile
                  </Button>
                </div>
              ) : (
                <Button onClick={() => navigate('/auth')}>
                  Sign In
                </Button>
              )}
            </div>

            <div className="md:hidden">
              {user ? (
                <Button size="sm" onClick={() => navigate('/profile')}>
                  Profile
                </Button>
              ) : (
                <Button size="sm" onClick={() => navigate('/auth')}>
                  Sign In
                </Button>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative py-20 bg-gradient-to-br from-primary/5 via-background to-secondary/10">
        <div className="container mx-auto px-4 text-center">
          <div className="max-w-4xl mx-auto">
            <Badge variant="secondary" className="mb-6 px-4 py-2">
              Connect • Collaborate • Create
            </Badge>
            
            <h1 className="text-4xl md:text-6xl font-bold text-foreground mb-6">
              Where Innovation Meets
              <span className="bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent block">
                Opportunity
              </span>
            </h1>
            
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Spirit connects passionate individuals with groundbreaking projects and startups. 
              Discover your next opportunity or find the perfect collaborators for your vision.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" onClick={() => navigate('/projects')} className="text-base">
                <Search className="h-5 w-5 mr-2" />
                Explore Projects
                <ArrowRight className="h-5 w-5 ml-2" />
              </Button>
              
              {user ? (
                <Button size="lg" variant="outline" onClick={() => navigate('/profile')}>
                  My Profile
                </Button>
              ) : (
                <Button size="lg" variant="outline" onClick={() => navigate('/auth')}>
                  Join Spirit
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Why Choose Spirit?
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Our platform is designed to make connections meaningful and collaborations successful.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="text-center border-primary/20 hover:border-primary/40 transition-colors">
              <CardHeader>
                <Target className="h-12 w-12 text-primary mx-auto mb-4" />
                <CardTitle>Find Your Match</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Advanced filtering and search help you discover projects that align with your skills and interests.
                </p>
              </CardContent>
            </Card>
            
            <Card className="text-center border-primary/20 hover:border-primary/40 transition-colors">
              <CardHeader>
                <Users className="h-12 w-12 text-primary mx-auto mb-4" />
                <CardTitle>Build Connections</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Connect directly with project owners and team members to start meaningful collaborations.
                </p>
              </CardContent>
            </Card>
            
            <Card className="text-center border-primary/20 hover:border-primary/40 transition-colors">
              <CardHeader>
                <Sparkles className="h-12 w-12 text-primary mx-auto mb-4" />
                <CardTitle>Create Impact</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Join innovative projects and startups that are making a real difference in the world.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <ContactModal
        project={contactProject}
        open={contactModalOpen}
        onOpenChange={setContactModalOpen}
      />
    </div>
  );
};

export default Index;
