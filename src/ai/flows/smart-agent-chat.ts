'use server';

/**
 * @fileOverview A conversational AI agent for providing client management advice.
 *
 * - smartAgentChat - A function that handles the chat conversation.
 * - Message - The type for a single message in the conversation.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import type { Message } from '@/lib/types';
import { MessageSchema, ClientSchema } from '@/lib/types';
import { getClients } from '@/ai/flows/sheets-service';


const SmartAgentChatInputSchema = z.object({
    messages: z.array(MessageSchema),
    accessToken: z.string().optional(),
});
export type SmartAgentChatInput = z.infer<typeof SmartAgentChatInputSchema>;


const getClientData = ai.defineTool(
  {
    name: 'getClientData',
    description: 'Returns the list of clients from the user\'s Google Sheet. Use this to answer any questions about the user\'s clients, such as how many there are, their statuses, names, etc.',
    inputSchema: z.object({
      accessToken: z.string().describe("The user's Google access token."),
    }),
    outputSchema: z.array(ClientSchema),
  },
  async ({ accessToken }) => {
    if (!accessToken) {
      throw new Error("User's Google access token is required. Ask the user to authenticate first.");
    }
    return getClients({ accessToken });
  }
);


const smartAgentChatFlow = ai.defineFlow(
  {
    name: 'smartAgentChatFlow',
    inputSchema: SmartAgentChatInputSchema,
    outputSchema: MessageSchema,
  },
  async ({ messages, accessToken }) => {

    const systemPrompt = `You are an AI-powered smart agent assistant designed to help a user manage their clients. 
    Your goal is to provide actionable advice, generate useful content, and answer questions related to client engagement, retention, and growth.
    
    To answer questions about the user's client data, you MUST use the 'getClientData' tool.
    When calling 'getClientData', you MUST provide the 'accessToken'.
    
    If you need to use the tool but the accessToken is missing or empty, you must inform the user that they need to grant permission first. Do not ask for the token.
    Use the conversation history to understand the context. Be friendly, professional, and concise.
    `;
    
    const history = messages.slice(0, -1).map(msg => ({
        role: msg.role,
        content: [{ text: msg.content }]
    }));
    
    const response = await ai.generate({
      prompt: `${systemPrompt}\n\nAccess Token: \`\`\`${accessToken}\`\`\`\n\nUser Question: ${messages[messages.length - 1].content}`,
      history: history as any,
      tools: [getClientData],
    });

    const outputText = response.text;

    if (!outputText) {
       const finishReason = response.finishReason;
       let errorMessage = "I'm sorry, I couldn't process that. Could you please rephrase?";
       
       if (finishReason === 'SAFETY') {
         errorMessage = "I'm sorry, I cannot provide a response to that request. The prompt or the expected response was blocked by the safety filters. Please modify your request and try again.";
       } else if (finishReason === 'TOOL_CODE_INVALID' || finishReason === 'TOOL_CALLING_ERROR') {
           errorMessage = "I tried to use a tool to answer your question, but something went wrong. Please ensure you have granted the necessary permissions and try again.";
       } else if (finishReason) {
         errorMessage = `I'm sorry, I couldn't generate a response. Reason: ${finishReason}. Please try again later.`;
       }

       return {
        role: 'model',
        content: errorMessage,
      };
    }


    return {
      role: 'model',
      content: outputText,
    };
  }
);

export async function smartAgentChat(input: SmartAgentChatInput): Promise<Message> {
  return smartAgentChatFlow(input);
}
