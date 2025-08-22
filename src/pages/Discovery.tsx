import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ProjectCard } from '@/components/ProjectCard';
import { ContactModal } from '@/components/ContactModal';
import { supabase } from '@/integrations/supabase/client';
import { TrendingUp, Users, DollarSign, MapPin, Search, Filter, CheckCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';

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

interface CategoryStats {
  category: string;
  count: number;
  total_funding: number;
}

const Discovery = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [categoryStats, setCategoryStats] = useState<CategoryStats[]>([]);
  const [trendingProjects, setTrendingProjects] = useState<Project[]>([]);
  const [contactProject, setContactProject] = useState<Project | null>(null);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [searchTrend, setSearchTrend] = useState('');
  const [loading, setLoading] = useState(true);
  const [showNewProjectBanner, setShowNewProjectBanner] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    fetchDiscoveryData();
    
    // Check if we're coming from project creation
    if (location.state?.newProjectCreated) {
      setShowNewProjectBanner(true);
      // Auto-hide banner after 5 seconds
      setTimeout(() => setShowNewProjectBanner(false), 5000);
      // Scroll to top to show the banner
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [location.state]);

  const fetchDiscoveryData = async () => {
    try {
      // Fetch all projects
      const { data: projectsData, error: projectsError } = await supabase
        .from('projects')
        .select('*')
        .eq('status', 'active');

      if (projectsError) throw projectsError;

      const projects = projectsData || [];
      setProjects(projects);

      // Calculate category stats
      const categoryMap = new Map<string, { count: number; total_funding: number }>();
      
      projects.forEach(project => {
        const current = categoryMap.get(project.category) || { count: 0, total_funding: 0 };
        categoryMap.set(project.category, {
          count: current.count + 1,
          total_funding: current.total_funding + (project.funding_goal || 0)
        });
      });

      const stats = Array.from(categoryMap.entries()).map(([category, data]) => ({
        category,
        count: data.count,
        total_funding: data.total_funding
      })).sort((a, b) => b.count - a.count);

      setCategoryStats(stats);

      // Get trending projects (most recent for now)
      const trending = projects
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 6);
      
      setTrendingProjects(trending);

    } catch (error) {
      console.error('Error fetching discovery data:', error);
    } finally {
      setLoading(false);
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

  const filteredTrending = trendingProjects.filter(project =>
    searchTrend === '' || 
    project.title.toLowerCase().includes(searchTrend.toLowerCase()) ||
    project.category.toLowerCase().includes(searchTrend.toLowerCase()) ||
    (project.skills_needed?.some(skill => 
      skill.toLowerCase().includes(searchTrend.toLowerCase())
    ))
  );

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading discovery data...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Success Banner for New Project */}
        {showNewProjectBanner && (
          <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <div className="flex-1">
                <h3 className="font-medium text-green-800">Project Created Successfully!</h3>
                <p className="text-sm text-green-700">
                  Your new project is now live and visible in the trending projects below.
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowNewProjectBanner(false)}
                className="text-green-600 hover:text-green-700 hover:bg-green-100"
              >
                ×
              </Button>
            </div>
          </div>
        )}

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Discovery Hub
          </h1>
          <p className="text-muted-foreground">
            Explore trends, insights, and discover new opportunities in the Spirit ecosystem
          </p>
        </div>

        {/* Platform Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-primary/5 to-primary/10">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Projects</p>
                  <p className="text-2xl font-bold text-foreground">{projects.length}</p>
                </div>
                <TrendingUp className="h-8 w-8 text-primary" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-secondary/5 to-secondary/10">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Active Categories</p>
                  <p className="text-2xl font-bold text-foreground">{categoryStats.length}</p>
                </div>
                <Filter className="h-8 w-8 text-primary" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-accent/5 to-accent/10">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Funding Goals</p>
                  <p className="text-2xl font-bold text-foreground">
                    {formatCurrency(projects.reduce((sum, p) => sum + (p.funding_goal || 0), 0))}
                  </p>
                </div>
                <DollarSign className="h-8 w-8 text-primary" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Category Breakdown */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Category Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categoryStats.map((stat) => (
                <div key={stat.category} className="flex items-center justify-between p-4 border rounded-lg hover:bg-secondary/30 transition-colors">
                  <div>
                    <h4 className="font-semibold text-foreground">{stat.category}</h4>
                    <p className="text-sm text-muted-foreground">
                      {stat.count} projects • {formatCurrency(stat.total_funding)} total goals
                    </p>
                  </div>
                  <Badge variant="secondary">{stat.count}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Trending Section */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-2">
                Trending Projects
              </h2>
              <p className="text-muted-foreground">
                Recently added and popular projects
              </p>
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search trending..."
                value={searchTrend}
                onChange={(e) => setSearchTrend(e.target.value)}
                className="pl-10 w-64"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTrending.map((project, index) => (
              <div key={project.id} className="relative">
                {index === 0 && showNewProjectBanner && (
                  <div className="absolute -top-2 -right-2 z-10">
                    <Badge className="bg-green-500 text-white text-xs px-2 py-1">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      New!
                    </Badge>
                  </div>
                )}
                <ProjectCard
                  project={project}
                  onContact={handleContact}
                />
              </div>
            ))}
          </div>

          {filteredTrending.length === 0 && searchTrend && (
            <div className="text-center py-8">
              <Search className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">
                No trending projects found
              </h3>
              <p className="text-muted-foreground">
                Try adjusting your search to find more projects.
              </p>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Ready to Get Started?</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button onClick={() => navigate('/projects')} className="flex-1">
                <Search className="h-4 w-4 mr-2" />
                Browse All Projects
              </Button>
              
              {user ? (
                <Button variant="outline" onClick={() => navigate('/create-project')} className="flex-1">
                  Create Your Project
                </Button>
              ) : (
                <Button variant="outline" onClick={() => navigate('/auth')} className="flex-1">
                  Join Spirit
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <ContactModal
        project={contactProject}
        open={contactModalOpen}
        onOpenChange={setContactModalOpen}
      />
    </div>
  );
};

export default Discovery;