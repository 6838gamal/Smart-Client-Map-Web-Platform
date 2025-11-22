'use server';

/**
 * @fileOverview Provides AI-powered recommendations for improving client engagement.
 *
 * - getSmartAgentRecommendations - A function that returns AI-powered recommendations for improving client engagement.
 * - SmartAgentRecommendationsInput - The input type for the getSmartAgentRecommendations function.
 * - SmartAgentRecommendationsOutput - The return type for the getSmartAgentRecommendations function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SmartAgentRecommendationsInputSchema = z.object({
  clientProfile: z.string().describe('Detailed profile of the client including interaction history and preferences.'),
  recentInteractions: z.string().describe('Summary of recent interactions with the client.'),
  businessGoals: z.string().describe('The overarching business goals for the client relationship.'),
});
export type SmartAgentRecommendationsInput = z.infer<typeof SmartAgentRecommendationsInputSchema>;

const SmartAgentRecommendationsOutputSchema = z.object({
  recommendations: z.array(
    z.string().describe('Actionable recommendations to improve client engagement.')
  ).describe('A list of recommendations for the agent.'),
  rationale: z.string().describe('The AI rationale behind the provided recommendations.'),
});
export type SmartAgentRecommendationsOutput = z.infer<typeof SmartAgentRecommendationsOutputSchema>;

export async function getSmartAgentRecommendations(input: SmartAgentRecommendationsInput): Promise<SmartAgentRecommendationsOutput> {
  return smartAgentRecommendationsFlow(input);
}

const smartAgentRecommendationsPrompt = ai.definePrompt({
  name: 'smartAgentRecommendationsPrompt',
  input: {schema: SmartAgentRecommendationsInputSchema},
  output: {schema: SmartAgentRecommendationsOutputSchema},
  prompt: `You are an AI-powered smart agent assistant that provides recommendations to improve client engagement. Based on the client profile, recent interactions, and business goals, provide a list of actionable recommendations and a rationale for each. 

Client Profile: {{{clientProfile}}}
Recent Interactions: {{{recentInteractions}}}
Business Goals: {{{businessGoals}}}

Recommendations should be specific, measurable, achievable, relevant, and time-bound (SMART). Return the recommendations along with a rationale explaining why each recommendation would be effective in achieving the stated business goals. Focus on strengthening the client relationship and fostering long-term engagement.

Format your response as a JSON object with 'recommendations' (an array of strings) and 'rationale' (a string explaining the reasoning behind the recommendations).`,
});

const smartAgentRecommendationsFlow = ai.defineFlow(
  {
    name: 'smartAgentRecommendationsFlow',
    inputSchema: SmartAgentRecommendationsInputSchema,
    outputSchema: SmartAgentRecommendationsOutputSchema,
  },
  async input => {
    const {output} = await smartAgentRecommendationsPrompt(input);
    return output!;
  }
);
