
import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

// By removing the authPolicy from the central configuration, we avoid the module resolution issue.
// Auth will be handled within the flows that require it.

export const ai = genkit({
  plugins: [googleAI()],
  model: 'googleai/gemini-2.5-flash',
});
