import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Mail, Phone, ExternalLink } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

interface Project {
  id: string;
  title: string;
  contact_email?: string;
  contact_phone?: string;
  website_url?: string;
}

interface ContactModalProps {
  project: Project | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ContactModal = ({ project, open, onOpenChange }: ContactModalProps) => {
  const { user } = useAuth();
  const [contacted, setContacted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleContactSubmit = async () => {
    if (!user || !project) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('project_contacts')
        .upsert({
          user_id: user.id,
          project_id: project.id,
          contacted_at: new Date().toISOString(),
        });

      if (error) throw error;

      toast({
        title: "Contact recorded",
        description: "We've saved that you contacted this project.",
      });

      onOpenChange(false);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to record contact. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!project) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-foreground">
            Contact {project.title}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {project.contact_email && (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50">
              <Mail className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-medium text-foreground">Email</p>
                <a 
                  href={`mailto:${project.contact_email}`}
                  className="text-sm text-primary hover:underline"
                >
                  {project.contact_email}
                </a>
              </div>
            </div>
          )}

          {project.contact_phone && (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50">
              <Phone className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-medium text-foreground">Phone</p>
                <a 
                  href={`tel:${project.contact_phone}`}
                  className="text-sm text-primary hover:underline"
                >
                  {project.contact_phone}
                </a>
              </div>
            </div>
          )}

          {project.website_url && (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50">
              <ExternalLink className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-medium text-foreground">Website</p>
                <a 
                  href={project.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-primary hover:underline"
                >
                  Visit website
                </a>
              </div>
            </div>
          )}

          <div className="flex items-center space-x-2 p-4 border rounded-lg">
            <Checkbox 
              id="contacted" 
              checked={contacted}
              onCheckedChange={(checked) => setContacted(checked as boolean)}
            />
            <label
              htmlFor="contacted"
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
            >
              I have contacted this project
            </label>
          </div>

          <div className="flex gap-2 pt-4">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleContactSubmit}
              disabled={!contacted || loading}
              className="flex-1"
            >
              {loading ? "Saving..." : "Mark as Contacted"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};