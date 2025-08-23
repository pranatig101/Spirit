import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Loader2, Sparkles, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { getAIRecommendations } from '@/lib/friendliAI';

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

interface AIRecommendationModalProps {
  onProjectSelect: (project: Project) => void;
}

export const AIRecommendationModal = ({ onProjectSelect }: AIRecommendationModalProps) => {
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [recommendations, setRecommendations] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGetRecommendations = async () => {
    if (!prompt.trim()) return;

    setLoading(true);
    setError(null);
    setRecommendations([]);

    try {
      // First, fetch all projects from the database
      const { data: allProjects, error: fetchError } = await supabase
        .from('projects')
        .select('*')
        .eq('status', 'active');

      if (fetchError) throw fetchError;

      if (!allProjects || allProjects.length === 0) {
        setError('No projects found in the database');
        return;
      }

      // Get AI recommendations using our service
      const recommendedProjects = await getAIRecommendations(prompt, allProjects);
      
      if (recommendedProjects && recommendedProjects.length > 0) {
        setRecommendations(recommendedProjects);
      } else {
        setError('No relevant projects found based on your prompt');
      }
    } catch (err) {
      console.error('Error getting AI recommendations:', err);
      setError(err instanceof Error ? err.message : 'Failed to get recommendations');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleGetRecommendations();
  };

  const handleProjectSelect = (project: Project) => {
    onProjectSelect(project);
    setOpen(false);
    setPrompt('');
    setRecommendations([]);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Sparkles className="h-4 w-4" />
          AI Recommendations
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            AI-Powered Project Recommendations
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="prompt" className="block text-sm font-medium mb-2">
              Describe what you're looking for
            </label>
            <Textarea
              id="prompt"
              placeholder="e.g., 'I'm looking for remote-friendly tech projects that need frontend developers and are focused on sustainability'"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="min-h-[100px]"
              disabled={loading}
            />
            <p className="text-xs text-muted-foreground mt-1">
              Be specific about skills, location preferences, project type, or any other criteria
            </p>
          </div>

          <Button 
            type="submit" 
            disabled={!prompt.trim() || loading}
            className="w-full"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Finding Recommendations...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 mr-2" />
                Get AI Recommendations
              </>
            )}
          </Button>
        </form>

        {error && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
            <p className="text-destructive text-sm">{error}</p>
          </div>
        )}

        {recommendations.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">
                Recommended Projects ({recommendations.length})
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setRecommendations([]);
                  setPrompt('');
                }}
              >
                <X className="h-4 w-4 mr-2" />
                Clear
              </Button>
            </div>

            <div className="grid gap-4">
              {recommendations.map((project) => (
                <div
                  key={project.id}
                  className="border rounded-lg p-4 hover:bg-accent/50 transition-colors cursor-pointer"
                  onClick={() => handleProjectSelect(project)}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-semibold text-lg">{project.title}</h4>
                    <div className="flex gap-2">
                      <Badge variant="secondary">{project.category}</Badge>
                      <Badge variant="outline">{project.type}</Badge>
                    </div>
                  </div>
                  
                  <p className="text-muted-foreground mb-3 line-clamp-2">
                    {project.short_description || project.description}
                  </p>
                  
                  <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
                    {project.skills_needed && project.skills_needed.length > 0 && (
                      <span>Skills: {project.skills_needed.join(', ')}</span>
                    )}
                    {project.location && <span>📍 {project.location}</span>}
                    {project.remote_allowed && <span>🌐 Remote-friendly</span>}
                    {project.team_size && <span>👥 Team: {project.team_size}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
