export type UserRole = "user" | "admin";

export interface AuthCreatorSettings {
  id: string;
  user_id: string;
  niche: string;
  user_positioning: string;
  language: "id" | "en";
  schedule_hour: number;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
  settings?: AuthCreatorSettings;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  message: string;
  user: User;
}
