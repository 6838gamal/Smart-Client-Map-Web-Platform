
import { config } from 'dotenv';
config();

// Keep these for the other AI features
import '@/ai/flows/smart-agent-recommendations.ts';
import '@/ai/flows/client-sentiment-analysis.ts';
import '@/ai/flows/client-summary-generation.ts';
import '@/ai/flows/smart-agent-chat.ts';

// Add the new sheets service flow
import '@/ai/flows/sheets-service.ts';

import {runInDev} from '@genkit-ai/next/dev';

runInDev();
