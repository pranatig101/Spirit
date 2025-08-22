import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { ArrowLeft, Plus, X, Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const CreateProject = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    short_description: '',
    category: '',
    type: '',
    funding_goal: '',
    location: '',
    remote_allowed: false,
    skills_needed: [] as string[],
    team_size: '',
    website_url: '',
    contact_email: '',
    contact_phone: ''
  });
  
  const [newSkill, setNewSkill] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Calculate form completion percentage
  const requiredFields = ['title', 'description', 'category', 'type'];
  const completedFields = requiredFields.filter(field => formData[field as keyof typeof formData]).length;
  const completionPercentage = (completedFields / requiredFields.length) * 100;

  const categories = [
    'Technology', 'Healthcare', 'Education', 'Finance', 'E-commerce', 
    'Social Impact', 'Environment', 'Arts & Culture', 'Sports', 'Food & Beverage',
    'Real Estate', 'Transportation', 'Entertainment', 'Other'
  ];

  const types = [
    'startup', 'project', 'idea', 'nonprofit', 'research', 'community'
  ];

  const handleInputChange = (field: string, value: string | boolean | number) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const addSkill = () => {
    if (newSkill.trim() && !formData.skills_needed.includes(newSkill.trim())) {
      setFormData(prev => ({
        ...prev,
        skills_needed: [...prev.skills_needed, newSkill.trim()]
      }));
      setNewSkill('');
    }
  };

  const removeSkill = (skillToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      skills_needed: prev.skills_needed.filter(skill => skill !== skillToRemove)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please log in to create a project.",
        variant: "destructive"
      });
      return;
    }

    if (!formData.title || !formData.description || !formData.category || !formData.type) {
      toast({
        title: "Missing required fields",
        description: "Please fill in all required fields.",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    try {
      // Debug: Log user information
      console.log('Current user:', {
        id: user.id,
        email: user.email,
        metadata: user.user_metadata
      });

      // First, ensure the user has a profile
      let { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('user_id', user.id)
        .single();

      console.log('Profile check result:', { profile, profileError });

      if (profileError && profileError.code === 'PGRST116') {
        // Profile doesn't exist, create one
        console.log('Creating profile for user:', user.id);
        const { error: createProfileError } = await supabase
          .from('profiles')
          .insert({
            user_id: user.id,
            email: user.email || '',
            full_name: user.user_metadata?.full_name || ''
          });

        if (createProfileError) {
          console.error('Error creating profile:', createProfileError);
          throw createProfileError;
        }
        console.log('Profile created successfully');
      } else if (profileError) {
        console.error('Error checking profile:', profileError);
        throw profileError;
      } else {
        console.log('Profile exists:', profile);
      }

      // Test if we can read from projects table (to verify RLS policies)
      console.log('Testing projects table access...');
      const { data: testRead, error: testReadError } = await supabase
        .from('projects')
        .select('id')
        .limit(1);

      console.log('Test read result:', { testRead, testReadError });

      // Now create the project
      console.log('Creating project with data:', {
        owner_id: user.id,
        title: formData.title,
        description: formData.description,
        category: formData.category,
        type: formData.type
      });

      const { data, error } = await supabase
        .from('projects')
        .insert({
          owner_id: user.id,
          title: formData.title,
          description: formData.description,
          short_description: formData.short_description || null,
          category: formData.category,
          type: formData.type,
          funding_goal: formData.funding_goal ? parseFloat(formData.funding_goal) : null,
          location: formData.location || null,
          remote_allowed: formData.remote_allowed,
          skills_needed: formData.skills_needed.length > 0 ? formData.skills_needed : null,
          team_size: formData.team_size ? parseInt(formData.team_size) : null,
          website_url: formData.website_url || null,
          contact_email: formData.contact_email || null,
          contact_phone: formData.contact_phone || null,
          status: 'active'
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Project created successfully!",
        description: "Your project is now live and visible to the community.",
      });

      navigate(`/discovery`, { state: { newProjectCreated: true } });
    } catch (error: any) {
      console.error('Error creating project:', error);
      
      let errorMessage = "There was an issue creating your project. Please try again.";
      
      if (error?.message) {
        if (error.message.includes('owner_id')) {
          errorMessage = "Profile not found. Please complete your profile first.";
        } else if (error.message.includes('foreign key')) {
          errorMessage = "Database constraint error. Please check your input.";
        } else if (error.message.includes('permission')) {
          errorMessage = "Permission denied. Please make sure you're logged in.";
        }
      }
      
      toast({
        title: "Error creating project",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <h2 className="text-xl font-semibold mb-4">Authentication Required</h2>
              <p className="text-muted-foreground mb-4">
                You need to be logged in to create a project.
              </p>
              <Button onClick={() => navigate('/auth')}>
                Go to Login
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(-1)}
            className="shrink-0"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Create New Project</h1>
            <p className="text-muted-foreground">
              Share your vision with the Spirit community
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Form */}
            <div className="lg:col-span-2 space-y-6">
              {/* Basic Information */}
              <Card>
                <CardHeader>
                  <CardTitle>Basic Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Project Title *</Label>
                    <Input
                      id="title"
                      value={formData.title}
                      onChange={(e) => handleInputChange('title', e.target.value)}
                      placeholder="Enter your project title"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="short_description">Short Description</Label>
                    <Input
                      id="short_description"
                      value={formData.short_description}
                      onChange={(e) => handleInputChange('short_description', e.target.value)}
                      placeholder="Brief description (optional)"
                      maxLength={150}
                    />
                    <p className="text-sm text-muted-foreground">
                      {formData.short_description.length}/150 characters
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Full Description *</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => handleInputChange('description', e.target.value)}
                      placeholder="Describe your project in detail..."
                      rows={6}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="category">Category *</Label>
                      <Select
                        value={formData.category}
                        onValueChange={(value) => handleInputChange('category', value)}
                        required
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((category) => (
                            <SelectItem key={category} value={category}>
                              {category}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="type">Project Type *</Label>
                      <Select
                        value={formData.type}
                        onValueChange={(value) => handleInputChange('type', value)}
                        required
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent>
                          {types.map((type) => (
                            <SelectItem key={type} value={type}>
                              {type.charAt(0).toUpperCase() + type.slice(1)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Project Details */}
              <Card>
                <CardHeader>
                  <CardTitle>Project Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="funding_goal">Funding Goal ($)</Label>
                      <Input
                        id="funding_goal"
                        type="number"
                        value={formData.funding_goal}
                        onChange={(e) => handleInputChange('funding_goal', e.target.value)}
                        placeholder="0"
                        min="0"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="team_size">Team Size</Label>
                      <Input
                        id="team_size"
                        type="number"
                        value={formData.team_size}
                        onChange={(e) => handleInputChange('team_size', e.target.value)}
                        placeholder="Number of people"
                        min="1"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
                      value={formData.location}
                      onChange={(e) => handleInputChange('location', e.target.value)}
                      placeholder="City, State/Country"
                    />
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="remote_allowed"
                      checked={formData.remote_allowed}
                      onCheckedChange={(checked) => handleInputChange('remote_allowed', checked)}
                    />
                    <Label htmlFor="remote_allowed">Remote work allowed</Label>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="website_url">Website URL</Label>
                    <Input
                      id="website_url"
                      type="url"
                      value={formData.website_url}
                      onChange={(e) => handleInputChange('website_url', e.target.value)}
                      placeholder="https://yourproject.com"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Skills Needed */}
              <Card>
                <CardHeader>
                  <CardTitle>Skills Needed</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-2">
                    <Input
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      placeholder="Add a skill (e.g., React, Marketing)"
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill())}
                    />
                    <Button type="button" onClick={addSkill} size="sm">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>

                  {formData.skills_needed.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {formData.skills_needed.map((skill, index) => (
                        <Badge key={index} variant="secondary" className="gap-1">
                          {skill}
                          <button
                            type="button"
                            onClick={() => removeSkill(skill)}
                            className="ml-1 hover:text-destructive"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Contact Information */}
              <Card>
                <CardHeader>
                  <CardTitle>Contact Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="contact_email">Contact Email</Label>
                      <Input
                        id="contact_email"
                        type="email"
                        value={formData.contact_email}
                        onChange={(e) => handleInputChange('contact_email', e.target.value)}
                        placeholder="your@email.com"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="contact_phone">Contact Phone</Label>
                      <Input
                        id="contact_phone"
                        type="tel"
                        value={formData.contact_phone}
                        onChange={(e) => handleInputChange('contact_phone', e.target.value)}
                        placeholder="+1 (555) 123-4567"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Submit Card */}
              <Card className="sticky top-8">
                <CardHeader>
                  <CardTitle>Ready to Publish?</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Form Completion Progress */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Form Completion</span>
                      <span className="font-medium">{Math.round(completionPercentage)}%</span>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2">
                      <div 
                        className="bg-primary h-2 rounded-full transition-all duration-300"
                        style={{ width: `${completionPercentage}%` }}
                      ></div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {completedFields} of {requiredFields.length} required fields completed
                    </p>
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    size="lg"
                    disabled={loading || completionPercentage < 100}
                  >
                    {loading ? (
                      <div className="flex items-center gap-2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        Creating...
                      </div>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        Create Project
                      </>
                    )}
                  </Button>
                  
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => navigate(-1)}
                  >
                    Cancel
                  </Button>
                </CardContent>
              </Card>

              {/* Tips Card */}
              <Card>
                <CardHeader>
                  <CardTitle>Tips for Success</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-muted-foreground">
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0"></div>
                    <p>Be specific about the skills and experience you're looking for</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0"></div>
                    <p>Include a clear project description and goals</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0"></div>
                    <p>Set realistic funding goals and timelines</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0"></div>
                    <p>Provide multiple ways for people to contact you</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateProject;
