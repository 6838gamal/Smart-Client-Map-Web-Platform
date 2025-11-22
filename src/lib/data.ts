
import type { Client, Conversation, Message, TrainingModule } from './types';

// This is now just placeholder data. The app will fetch from Firestore.
export const clients: Client[] = [];

export const conversations: Conversation[] = [
  {
    id: '1',
    clientId: '1',
    clientName: 'Alice Johnson',
    clientAvatar: 'https://i.pravatar.cc/150?u=alice',
    lastMessage: 'Thanks for the update!',
    lastMessageTimestamp: '2024-07-28T10:30:00Z',
    unreadCount: 1,
  },
  {
    id: '2',
    clientId: '2',
    clientName: 'Bob Smith',
    clientAvatar: 'https://i.pravatar.cc/150?u=bob',
    lastMessage: 'Can we schedule a call for tomorrow?',
    lastMessageTimestamp: '2024-07-27T11:05:00Z',
    unreadCount: 0,
  },
   {
    id: '3',
    clientId: '3',
    clientName: 'Charlie Brown',
    clientAvatar: 'https://i.pravatar.cc/150?u=charlie',
    lastMessage: 'The new designs look great!',
    lastMessageTimestamp: '2024-07-26T09:00:00Z',
    unreadCount: 2,
  },
];


export const messages: { [key: string]: Message[] } = {
  '1': [
    { id: '1', sender: 'client', text: 'Hi, I have a question about my last invoice.', timestamp: '2024-07-28T10:30:00Z' },
    { id: '2', sender: 'user', text: 'Of course, Alice. I can help with that. What is your question?', timestamp: '2024-07-28T10:31:00Z' },
    { id: '3', sender: 'client', text: 'Thanks for the update!', timestamp: '2024-07-28T10:31:20Z' },
  ],
  '2': [
    { id: '1', sender: 'user', text: 'Hi Bob, following up on our proposal.', timestamp: '2024-07-27T11:00:00Z' },
    { id: '2', sender: 'client', text: 'Can we schedule a call for tomorrow?', timestamp: '2024-07-27T11:05:00Z' },
  ],
  '3': [
    { id: '1', sender: 'client', text: 'The new designs look great!', timestamp: '2024-07-26T09:00:00Z' },
  ],
};


export const trainingModules: TrainingModule[] = [
  {
    id: '1',
    title: 'Using the Smart Agent Tool',
    content: 'This module covers the core functionalities of the Smart Agent. You will learn how to generate client recommendations, interpret the AI rationale, and apply the suggestions to improve client engagement. We will walk through several real-world scenarios to demonstrate best practices.',
  },
  {
    id: '2',
    title: 'Effective Client Communication',
    content: 'Learn the principles of effective client communication. This module focuses on active listening, clear and concise messaging, and building rapport. We will also cover how to handle difficult conversations and manage client expectations using the messaging tools available in the platform.',
  },
  {
    id: '3',
    title: 'Understanding Client Analytics',
    content: 'Dive into the Client Analysis dashboard. This module explains how to read the various charts and metrics, identify trends in client behavior and sentiment, and use these insights to make data-driven decisions. You will learn to segment your clients and tailor your strategies accordingly.',
  },
  {
    id: '4',
    title: 'Mastering the Map View',
    content: 'This module teaches you how to leverage the Map Visualization feature for geographical insights. Learn to filter clients by location, plan your routes for in-person meetings, and identify regional trends. We will cover all the interactive features of the map.',
  },
];
