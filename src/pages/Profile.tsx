import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { User, Mail, Phone, MapPin, Save, Calendar, Edit, Eye, X } from 'lucide-react';

interface Profile {
  id: string;
  user_id: string;
  full_name?: string;
  email?: string;
  phone?: string;
  bio?: string;
  location?: string;
  skills?: string[];
  interests?: string[];
  avatar_url?: string;
}

interface ContactedProject {
  id: string;
  contacted_at: string;
  projects: {
    id: string;
    title: string;
    category: string;
    type: string;
  };
}

interface MyProject {
  id: string;
  title: string;
  description: string;
  short_description?: string;
  category: string;
  type: string;
  status: string;
  funding_goal?: number;
  location?: string;
  remote_allowed: boolean;
  skills_needed?: string[];
  team_size?: number;
  created_at: string;
  updated_at: string;
}

const Profile = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [contactedProjects, setContactedProjects] = useState<ContactedProject[]>([]);
  const [myProjects, setMyProjects] = useState<MyProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedProject, setSelectedProject] = useState<MyProject | null>(null);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<MyProject | null>(null);
  const [projectSaving, setProjectSaving] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    fetchProfile();
    fetchContactedProjects();
    fetchMyProjects();
  }, [user, navigate]);

  const fetchProfile = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) throw error;
      setProfile(data);
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchContactedProjects = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('project_contacts')
        .select(`
          id,
          contacted_at,
          projects (
            id,
            title,
            category,
            type
          )
        `)
        .eq('user_id', user.id)
        .order('contacted_at', { ascending: false });

      if (error) throw error;
      setContactedProjects(data || []);
    } catch (error) {
      console.error('Error fetching contacted projects:', error);
    }
  };

  const fetchMyProjects = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('owner_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setMyProjects(data || []);
    } catch (error) {
      console.error('Error fetching my projects:', error);
    }
  };

  const updateProject = async (projectId: string, updatedData: Partial<MyProject>) => {
    if (!user) return;

    setProjectSaving(true);
    try {
      const { error } = await supabase
        .from('projects')
        .update(updatedData)
        .eq('id', projectId)
        .eq('owner_id', user.id);

      if (error) throw error;

      // Update local state
      setMyProjects(prev => prev.map(project => 
        project.id === projectId ? { ...project, ...updatedData } : project
      ));
      
      // Update editing project if it's the same one
      if (editingProject?.id === projectId) {
        setEditingProject({ ...editingProject, ...updatedData });
      }

      toast({
        title: "Project updated",
        description: "Your project has been updated successfully.",
      });
    } catch (error) {
      console.error('Error updating project:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update project. Please try again.",
      });
    } finally {
      setProjectSaving(false);
    }
  };

  const updateProfile = async (updatedProfile: Partial<Profile>) => {
    if (!user || !profile) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update(updatedProfile)
        .eq('user_id', user.id);

      if (error) throw error;

      setProfile({ ...profile, ...updatedProfile });
      toast({
        title: "Profile updated",
        description: "Your profile has been saved successfully.",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update profile. Please try again.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Profile not found.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-foreground">My Profile</h1>
          <Button variant="outline" onClick={handleSignOut}>
            Sign Out
          </Button>
        </div>

        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList>
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="my-projects">My Projects</TabsTrigger>
            <TabsTrigger value="contacted">Contacted Projects</TabsTrigger>
          </TabsList>

          <TabsContent value="profile">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <User className="h-5 w-5" />
                      Profile Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="full_name">Full Name</Label>
                        <Input
                          id="full_name"
                          value={profile.full_name || ''}
                          onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="email">Email</Label>
                        <Input
                          id="email"
                          type="email"
                          value={profile.email || ''}
                          onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="phone">Phone</Label>
                        <Input
                          id="phone"
                          value={profile.phone || ''}
                          onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="location">Location</Label>
                        <Input
                          id="location"
                          value={profile.location || ''}
                          onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="bio">Bio</Label>
                      <Textarea
                        id="bio"
                        rows={4}
                        value={profile.bio || ''}
                        onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                        placeholder="Tell us about yourself..."
                      />
                    </div>

                    <Button 
                      onClick={() => updateProfile(profile)} 
                      disabled={saving}
                      className="w-full md:w-auto"
                    >
                      <Save className="h-4 w-4 mr-2" />
                      {saving ? 'Saving...' : 'Save Profile'}
                    </Button>
                  </CardContent>
                </Card>
              </div>

              <div>
                <Card>
                  <CardHeader>
                    <CardTitle>Profile Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="text-center">
                      <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                        <User className="h-10 w-10 text-primary" />
                      </div>
                      <h3 className="font-semibold text-lg">{profile.full_name || 'No name set'}</h3>
                      <p className="text-muted-foreground text-sm">{user?.email}</p>
                    </div>

                    <div className="space-y-3">
                      {profile.email && (
                        <div className="flex items-center gap-2 text-sm">
                          <Mail className="h-4 w-4 text-muted-foreground" />
                          <span className="truncate">{profile.email}</span>
                        </div>
                      )}
                      {profile.phone && (
                        <div className="flex items-center gap-2 text-sm">
                          <Phone className="h-4 w-4 text-muted-foreground" />
                          <span>{profile.phone}</span>
                        </div>
                      )}
                      {profile.location && (
                        <div className="flex items-center gap-2 text-sm">
                          <MapPin className="h-4 w-4 text-muted-foreground" />
                          <span>{profile.location}</span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="my-projects">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>My Projects</CardTitle>
                    <p className="text-sm text-muted-foreground">
                      Projects you've created ({myProjects.length})
                    </p>
                  </div>
                  <Button onClick={() => navigate('/create-project')}>
                    Create New Project
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {myProjects.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                      <div className="text-2xl">🚀</div>
                    </div>
                    <h3 className="font-semibold text-lg mb-2">No projects yet</h3>
                    <p className="text-muted-foreground mb-4">
                      Start building your vision by creating your first project.
                    </p>
                    <Button onClick={() => navigate('/create-project')}>
                      Create Your First Project
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {myProjects.map((project) => (
                      <div key={project.id} className="border rounded-lg p-4 hover:border-primary/50 transition-colors">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h4 className="font-semibold text-lg">{project.title}</h4>
                              <Badge 
                                variant={project.status === 'active' ? 'default' : 'secondary'}
                                className="text-xs"
                              >
                                {project.status}
                              </Badge>
                            </div>
                            <p className="text-muted-foreground text-sm mb-3 line-clamp-2">
                              {project.short_description || project.description}
                            </p>
                            <div className="flex flex-wrap gap-2 mb-3">
                              <Badge variant="secondary" className="text-xs">
                                {project.type}
                              </Badge>
                              <Badge variant="outline" className="text-xs">
                                {project.category}
                              </Badge>
                              {project.funding_goal && (
                                <Badge variant="outline" className="text-xs">
                                  ${project.funding_goal.toLocaleString()}
                                </Badge>
                              )}
                              {project.team_size && (
                                <Badge variant="outline" className="text-xs">
                                  {project.team_size} people
                                </Badge>
                              )}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Created: {new Date(project.created_at).toLocaleDateString()}
                              {project.updated_at !== project.created_at && (
                                <span className="ml-4">
                                  Updated: {new Date(project.updated_at).toLocaleDateString()}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex flex-col gap-2 ml-4">
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => {
                                setSelectedProject(project);
                                setEditingProject(null);
                                setProjectModalOpen(true);
                              }}
                              title="View project details"
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              View
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => {
                                setSelectedProject(project);
                                setEditingProject({ ...project });
                                setProjectModalOpen(true);
                              }}
                              title="Edit project"
                            >
                              <Edit className="h-4 w-4 mr-1" />
                              Edit
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="contacted">
            <Card>
              <CardHeader>
                <CardTitle>Contacted Projects</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Projects you've reached out to ({contactedProjects.length})
                </p>
              </CardHeader>
              <CardContent>
                {contactedProjects.length === 0 ? (
                  <div className="text-center py-8">
                    <Mail className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="font-semibold text-lg mb-2">No contacts yet</h3>
                    <p className="text-muted-foreground mb-4">
                      Start connecting with projects to see them here.
                    </p>
                    <Button onClick={() => navigate('/projects')}>
                      Browse Projects
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {contactedProjects.map((contact) => (
                      <div key={contact.id} className="border rounded-lg p-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-semibold">{contact.projects.title}</h4>
                            <div className="flex gap-2 mt-2">
                              <Badge variant="secondary" className="text-xs">
                                {contact.projects.type}
                              </Badge>
                              <Badge variant="outline" className="text-xs">
                                {contact.projects.category}
                              </Badge>
                            </div>
                          </div>
                          <div className="text-right text-sm text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {new Date(contact.contacted_at).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Project Modal */}
      {projectModalOpen && selectedProject && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-background rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">
                  {editingProject ? 'Edit Project' : 'Project Details'}
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setProjectModalOpen(false);
                    setSelectedProject(null);
                    setEditingProject(null);
                  }}
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>

              {editingProject ? (
                // Edit Mode
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="edit-title">Project Title</Label>
                      <Input
                        id="edit-title"
                        value={editingProject.title}
                        onChange={(e) => setEditingProject({ ...editingProject, title: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="edit-category">Category</Label>
                      <Select
                        value={editingProject.category}
                        onValueChange={(value) => setEditingProject({ ...editingProject, category: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {['Technology', 'Healthcare', 'Education', 'Finance', 'E-commerce', 'Social Impact', 'Environment', 'Arts & Culture', 'Sports', 'Food & Beverage', 'Real Estate', 'Transportation', 'Entertainment', 'Other'].map((category) => (
                            <SelectItem key={category} value={category}>
                              {category}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="edit-type">Project Type</Label>
                      <Select
                        value={editingProject.type}
                        onValueChange={(value) => setEditingProject({ ...editingProject, type: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {['startup', 'project', 'idea', 'nonprofit', 'research', 'community'].map((type) => (
                            <SelectItem key={type} value={type}>
                              {type.charAt(0).toUpperCase() + type.slice(1)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="edit-status">Status</Label>
                      <Select
                        value={editingProject.status}
                        onValueChange={(value) => setEditingProject({ ...editingProject, status: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {['active', 'paused', 'completed'].map((status) => (
                            <SelectItem key={status} value={status}>
                              {status.charAt(0).toUpperCase() + status.slice(1)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="edit-short-description">Short Description</Label>
                    <Input
                      id="edit-short-description"
                      value={editingProject.short_description || ''}
                      onChange={(e) => setEditingProject({ ...editingProject, short_description: e.target.value })}
                      placeholder="Brief description"
                    />
                  </div>

                  <div>
                    <Label htmlFor="edit-description">Full Description</Label>
                    <Textarea
                      id="edit-description"
                      rows={4}
                      value={editingProject.description}
                      onChange={(e) => setEditingProject({ ...editingProject, description: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="edit-funding">Funding Goal ($)</Label>
                      <Input
                        id="edit-funding"
                        type="number"
                        value={editingProject.funding_goal || ''}
                        onChange={(e) => setEditingProject({ ...editingProject, funding_goal: e.target.value ? parseFloat(e.target.value) : undefined })}
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <Label htmlFor="edit-team-size">Team Size</Label>
                      <Input
                        id="edit-team-size"
                        type="number"
                        value={editingProject.team_size || ''}
                        onChange={(e) => setEditingProject({ ...editingProject, team_size: e.target.value ? parseInt(e.target.value) : undefined })}
                        placeholder="Number of people"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="edit-location">Location</Label>
                    <Input
                      id="edit-location"
                      value={editingProject.location || ''}
                      onChange={(e) => setEditingProject({ ...editingProject, location: e.target.value })}
                      placeholder="City, State/Country"
                    />
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="edit-remote"
                      checked={editingProject.remote_allowed}
                      onCheckedChange={(checked) => setEditingProject({ ...editingProject, remote_allowed: checked })}
                    />
                    <Label htmlFor="edit-remote">Remote work allowed</Label>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={() => updateProject(editingProject.id, editingProject)}
                      disabled={projectSaving}
                      className="flex-1"
                    >
                      {projectSaving ? 'Saving...' : 'Save Changes'}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setEditingProject(null)}
                      className="flex-1"
                    >
                      Cancel Edit
                    </Button>
                  </div>
                </div>
              ) : (
                // View Mode
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Title</Label>
                      <p className="text-lg font-semibold">{selectedProject.title}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Status</Label>
                      <Badge variant={selectedProject.status === 'active' ? 'default' : 'secondary'}>
                        {selectedProject.status}
                      </Badge>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Category</Label>
                      <p>{selectedProject.category}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Type</Label>
                      <p>{selectedProject.type}</p>
                    </div>
                  </div>

                  {selectedProject.short_description && (
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Short Description</Label>
                      <p>{selectedProject.short_description}</p>
                    </div>
                  )}

                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Description</Label>
                    <p className="whitespace-pre-wrap">{selectedProject.description}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {selectedProject.funding_goal && (
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Funding Goal</Label>
                        <p className="text-lg font-semibold">${selectedProject.funding_goal.toLocaleString()}</p>
                      </div>
                    )}
                    {selectedProject.team_size && (
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Team Size</Label>
                        <p>{selectedProject.team_size} people</p>
                      </div>
                    )}
                    {selectedProject.location && (
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Location</Label>
                        <p>{selectedProject.location}</p>
                      </div>
                    )}
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Remote Work</Label>
                      <p>{selectedProject.remote_allowed ? 'Allowed' : 'Not Allowed'}</p>
                    </div>
                  </div>

                  {selectedProject.skills_needed && selectedProject.skills_needed.length > 0 && (
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Skills Needed</Label>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {selectedProject.skills_needed.map((skill, index) => (
                          <Badge key={index} variant="secondary">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="text-sm text-muted-foreground">
                    <p>Created: {new Date(selectedProject.created_at).toLocaleDateString()}</p>
                    {selectedProject.updated_at !== selectedProject.created_at && (
                      <p>Updated: {new Date(selectedProject.updated_at).toLocaleDateString()}</p>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={() => setEditingProject({ ...selectedProject })}
                      className="flex-1"
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Edit Project
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setProjectModalOpen(false)}
                      className="flex-1"
                    >
                      Close
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;