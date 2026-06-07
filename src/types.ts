/**
 * Types definition for ITS ENGINE AI STUDIOS.
 */

export interface User {
  email: string;
  name: string;
  picture: string;
  credits: number;
  lastRegeneration: string; // ISO string
  vipActivated: boolean;
  vipExpires: string | null; // ISO string
  vipCodeUsed: string | null;
  createdAt: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  prompt: string;
  files: Record<string, string>;
  userId: string;
  userName: string;
  userEmail: string;
  published: boolean;
  publishedAt: string | null;
  createdAt: string;
  likesCount: number;
  likedBy?: string[];
}

export interface GeneratedPWA {
  name: string;
  description: string;
  logs: string[];
  files: {
    "index.html": string;
    "App.tsx": string;
    "index.css": string;
    "manifest.json": string;
    "server.js": string;
  };
}
