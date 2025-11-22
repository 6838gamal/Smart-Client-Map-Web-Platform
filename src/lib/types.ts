import { z } from 'zod';

const AddressSchema = z.object({
  street: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zip: z.string().optional(),
  country: z.string().optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
}).optional();

export const ClientSchema = z.object({
  id: z.string(),
  userId: z.string().optional(), // Optional as it might not be stored in Sheets
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  company: z.string().optional(),
  status: z.enum(['Active', 'Lead', 'Lost']),
  avatar: z.string().optional(),
  address: AddressSchema,
  createdAt: z.string().optional(), // Changed to string for Sheets compatibility
  updatedAt: z.string().optional(), // Changed to string for Sheets compatibility
});
export type Client = z.infer<typeof ClientSchema>;


export const MessageSchema = z.object({
  id: z.string().optional(),
  role: z.enum(['user', 'model']),
  content: z.string().nullable(),
  tool_code: z.string().optional(),
});
export type Message = z.infer<typeof MessageSchema>;


export type Conversation = {
  id: string;
  clientId: string;
  clientName: string;
  clientAvatar: string;
  lastMessage: string;
  lastMessageTimestamp: string;
  unreadCount: number;
};

export type TrainingModule = {
  id: string;
  title: string;
  content: string;
  videoUrl?: string;
};

export type FirebaseUser = {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  providerId: string;
};
