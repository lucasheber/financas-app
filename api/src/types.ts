import type { Database } from './db/client';

export interface Env {
  DATABASE_URL: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  ALLOWED_EMAILS: string;
  WEB_ORIGIN: string;
  AUTH_COOKIE_SECURE?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
}

export interface AppVariables {
  db: Database;
  user: AuthUser;
}

export interface AppBindings {
  Bindings: Env;
  Variables: AppVariables;
}
