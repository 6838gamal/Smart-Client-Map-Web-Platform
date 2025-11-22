'use server';

/**
 * @fileOverview A client summary generation AI agent.
 *
 * - generateClientSummary - A function that handles the generation of client summaries.
 * - ClientSummaryInput - The input type for the generateClientSummary function.
 * - ClientSummaryOutput - The return type for the generateClientSummary function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ClientSummaryInputSchema = z.object({
  clientName: z.string().describe('The name of the client.'),
  interactionHistory: z
    .string()
    .describe(
      'A detailed history of interactions with the client, including dates, communication channels, and topics discussed.'
    ),
  clientData: z
    .string()
    .describe('Relevant data about the client, such as demographics, preferences, and past purchases.'),
});
export type ClientSummaryInput = z.infer<typeof ClientSummaryInputSchema>;

const ClientSummaryOutputSchema = z.object({
  summary: z.string().describe('A concise summary of the client interactions and data.'),
});
export type ClientSummaryOutput = z.infer<typeof ClientSummaryOutputSchema>;

export async function generateClientSummary(
  input: ClientSummaryInput
): Promise<ClientSummaryOutput> {
  return generateClientSummaryFlow(input);
}

const prompt = ai.definePrompt({
  name: 'clientSummaryPrompt',
  input: {schema: ClientSummaryInputSchema},
  output: {schema: ClientSummaryOutputSchema},
  prompt: `You are an AI assistant designed to generate summaries of client interactions and data.

  Based on the interaction history and client data provided, create a concise summary highlighting the key aspects of the client.

  Client Name: {{{clientName}}}
  Interaction History: {{{interactionHistory}}}
  Client Data: {{{clientData}}}

  Summary:`,
});

const generateClientSummaryFlow = ai.defineFlow(
  {
    name: 'generateClientSummaryFlow',
    inputSchema: ClientSummaryInputSchema,
    outputSchema: ClientSummaryOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
