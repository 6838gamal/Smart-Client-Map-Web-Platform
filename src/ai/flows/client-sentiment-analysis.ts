'use server';

/**
 * @fileOverview This file defines a Genkit flow for performing sentiment analysis on client communications.
 *
 * It includes:
 * - `analyzeClientSentiment`: A function to analyze client communication sentiment.
 * - `ClientSentimentInput`: The input type for the `analyzeClientSentiment` function.
 * - `ClientSentimentOutput`: The output type for the `analyzeClientSentiment` function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ClientSentimentInputSchema = z.object({
  communicationText: z
    .string()
    .describe('The text of the client communication to analyze.'),
});
export type ClientSentimentInput = z.infer<typeof ClientSentimentInputSchema>;

const ClientSentimentOutputSchema = z.object({
  sentimentScore: z
    .number()
    .describe(
      'A numerical score representing the sentiment of the communication.  Higher scores indicate more positive sentiment, lower scores indicate negative sentiment, and scores around 0 indicate neutral sentiment.'
    ),
  sentimentLabel: z
    .string()
    .describe(
      'A general label for the sentiment of the communication, such as "Positive", "Negative", or "Neutral".'
    ),
  reasoning: z
    .string()
    .describe(
      'A brief explanation of why the communication was classified with the given sentiment.'
    ),
});
export type ClientSentimentOutput = z.infer<typeof ClientSentimentOutputSchema>;

export async function analyzeClientSentiment(
  input: ClientSentimentInput
): Promise<ClientSentimentOutput> {
  return clientSentimentAnalysisFlow(input);
}

const clientSentimentAnalysisPrompt = ai.definePrompt({
  name: 'clientSentimentAnalysisPrompt',
  input: {schema: ClientSentimentInputSchema},
  output: {schema: ClientSentimentOutputSchema},
  prompt: `You are an AI assistant specializing in sentiment analysis.  Your task is to analyze the sentiment of client communications and provide a sentiment score, label, and reasoning.

Analyze the following client communication:

{{communicationText}}

Provide a sentiment score between -1 and 1, where -1 is very negative, 0 is neutral, and 1 is very positive.  Also, provide a general sentiment label (Positive, Negative, or Neutral) and a brief explanation of your reasoning. Adhere to the output schema.`,
});

const clientSentimentAnalysisFlow = ai.defineFlow(
  {
    name: 'clientSentimentAnalysisFlow',
    inputSchema: ClientSentimentInputSchema,
    outputSchema: ClientSentimentOutputSchema,
  },
  async input => {
    const {output} = await clientSentimentAnalysisPrompt(input);
    return output!;
  }
);
