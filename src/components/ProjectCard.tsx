import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MapPin, Users, DollarSign, MessageCircle } from 'lucide-react';

interface Project {
  id: string;
  title: string;
  short_description?: string;
  category: string;
  type: string;
  funding_goal?: number;
  location?: string;
  remote_allowed?: boolean;
  skills_needed?: string[];
  team_size?: number;
  image_url?: string;
}

interface ProjectCardProps {
  project: Project;
  onContact: (project: Project) => void;
}

export const ProjectCard = ({ project, onContact }: ProjectCardProps) => {
  const formatFunding = (amount?: number) => {
    if (!amount) return null;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <Card className="group h-full flex flex-col hover:shadow-lg transition-all duration-300 border-border bg-card">
      {project.image_url && (
        <div className="relative h-48 bg-gradient-to-br from-primary/10 to-primary/5 rounded-t-lg overflow-hidden">
          <img 
            src={project.image_url} 
            alt={project.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>
      )}
      
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2 mb-2">
          <Badge variant="secondary" className="text-xs">
            {project.type}
          </Badge>
          <Badge variant="outline" className="text-xs">
            {project.category}
          </Badge>
        </div>
        <CardTitle className="text-lg font-semibold text-card-foreground line-clamp-2">
          {project.title}
        </CardTitle>
      </CardHeader>

      <CardContent className="flex-1 space-y-3">
        {project.short_description && (
          <p className="text-sm text-muted-foreground line-clamp-3">
            {project.short_description}
          </p>
        )}

        <div className="space-y-2">
          {project.location && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <MapPin className="h-3 w-3" />
              <span>{project.location}</span>
              {project.remote_allowed && (
                <Badge variant="outline" className="text-xs px-1.5 py-0.5">
                  Remote OK
                </Badge>
              )}
            </div>
          )}

          {project.team_size && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Users className="h-3 w-3" />
              <span>{project.team_size} team members</span>
            </div>
          )}

          {project.funding_goal && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <DollarSign className="h-3 w-3" />
              <span>Goal: {formatFunding(project.funding_goal)}</span>
            </div>
          )}
        </div>

        {project.skills_needed && project.skills_needed.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {project.skills_needed.slice(0, 3).map((skill) => (
              <Badge key={skill} variant="secondary" className="text-xs px-2 py-0.5">
                {skill}
              </Badge>
            ))}
            {project.skills_needed.length > 3 && (
              <Badge variant="secondary" className="text-xs px-2 py-0.5">
                +{project.skills_needed.length - 3} more
              </Badge>
            )}
          </div>
        )}
      </CardContent>

      <CardFooter>
        <Button 
          onClick={() => onContact(project)}
          size="sm" 
          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
        >
          <MessageCircle className="h-4 w-4 mr-2" />
          Contact
        </Button>
      </CardFooter>
    </Card>
  );
};