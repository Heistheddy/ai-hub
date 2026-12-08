import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { getProjectSupabaseCredentials, ProjectConfig } from './projects';

export function createProjectAdminClient(project: ProjectConfig): SupabaseClient | null {
  const creds = getProjectSupabaseCredentials(project);
  if (!creds?.url) return null;

  const key = creds.serviceRoleKey || creds.anonKey;
  if (!key) return null;

  return createClient(creds.url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function createProjectAuthClient(project: ProjectConfig): SupabaseClient | null {
  const creds = getProjectSupabaseCredentials(project);
  if (!creds?.url || !creds?.anonKey) return null;

  return createClient(creds.url, creds.anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
