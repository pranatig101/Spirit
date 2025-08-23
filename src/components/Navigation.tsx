import { useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { useAuth } from '@/hooks/useAuth';
import { Sparkles } from 'lucide-react';

const Navigation = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <nav className="border-b bg-background/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Sparkles className="h-8 w-8 text-primary" />
            <span 
              className="text-2xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent cursor-pointer"
              onClick={() => navigate('/')}
            >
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
            {user && (
              <Button variant="ghost" onClick={() => navigate('/create-project')}>
                Create Project
              </Button>
            )}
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
  );
};

export default Navigation;
