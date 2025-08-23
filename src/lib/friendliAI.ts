import OpenAI from 'openai';

// Initialize the OpenAI client with FriendliAI configuration
const createFriendliClient = () => {
  const apiKey = import.meta.env.VITE_FRIENDLI_TOKEN;
  
  console.log('Environment check:', {
    hasToken: !!apiKey,
    tokenLength: apiKey?.length,
    envKeys: Object.keys(import.meta.env).filter(key => key.includes('FRIENDLI'))
  });
  
  if (!apiKey) {
    throw new Error('FRIENDLI_TOKEN environment variable is not set');
  }

  return new OpenAI({
    apiKey,
    baseURL: "https://api.friendli.ai/serverless/v1",
    dangerouslyAllowBrowser: true, // Note: This is not recommended for production
  });
};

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

export const getAIRecommendations = async (
  prompt: string,
  projects: Project[]
): Promise<Project[]> => {
  try {
    const client = createFriendliClient();

    // Create a detailed context about all available projects
    const projectsContext = projects.map(project => `
Project ID: ${project.id}
Title: ${project.title}
Category: ${project.category}
Type: ${project.type}
Description: ${project.description}
Skills Needed: ${project.skills_needed?.join(', ') || 'Not specified'}
Location: ${project.location || 'Not specified'}
Remote Allowed: ${project.remote_allowed ? 'Yes' : 'No'}
Team Size: ${project.team_size || 'Not specified'}
    `).join('\n---\n');

    // Create the system prompt for the AI
    const systemPrompt = `You are an AI assistant that helps users find relevant projects from a database. 
    
You have access to the following projects:
${projectsContext}

Your task is to analyze the user's request and return ONLY the IDs of the most relevant projects (maximum 5 projects).
The response should be a JSON array of project IDs that best match the user's criteria.

Consider these factors when making recommendations:
- Skills required vs. user's interests
- Location preferences
- Remote work preferences
- Project type and category alignment
- Team size preferences
- Overall project description relevance

Return ONLY a JSON array of project IDs, nothing else. Example: ["id1", "id2", "id3"]`;

    const completion = await client.chat.completions.create({
      model: "meta-llama-3.1-8b-instruct",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt }
      ],
      temperature: 0.3,
      max_tokens: 150,
    });

    const responseContent = completion.choices[0]?.message?.content;
    
    if (!responseContent) {
      throw new Error('No response from AI model');
    }

    // Try to parse the JSON response
    let recommendedIds: string[] = [];
    try {
      // Clean the response content to extract just the JSON
      const jsonMatch = responseContent.match(/\[.*\]/);
      if (jsonMatch) {
        recommendedIds = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('Invalid response format');
      }
    } catch (parseError) {
      console.error('Error parsing AI response:', parseError);
      console.log('Raw response:', responseContent);
      throw new Error('Failed to parse AI recommendations');
    }

    // Filter projects based on recommended IDs
    const recommendedProjects = projects.filter(project => 
      recommendedIds.includes(project.id)
    );

    return recommendedProjects;
  } catch (error) {
    console.error('Error getting AI recommendations:', error);
    throw error;
  }
};
