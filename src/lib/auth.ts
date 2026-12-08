import { ProjectConfig } from './projects';
import { createProjectAdminClient, createProjectAuthClient } from './supabase-admin';

export interface OwnerAuthResult {
  authorized: boolean;
  actor: string;
  reason?: string;
}

/**
 * Verifies whether a request is allowed to access Owner Business Insights.
 * Sales reps and unauthenticated users are strictly denied.
 */
export async function verifyOwnerAccess(
  request: Request,
  project: ProjectConfig
): Promise<OwnerAuthResult> {
  const adminSecret = process.env.AI_HUB_ADMIN_SECRET?.trim();
  const providedSecret = request.headers.get('x-admin-secret')?.trim();

  if (adminSecret && providedSecret && providedSecret === adminSecret) {
    return { authorized: true, actor: 'hub-admin' };
  }

  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    return {
      authorized: false,
      actor: 'anonymous',
      reason: 'Owner mode requires a valid Owner login token or Hub Admin passcode.',
    };
  }

  const authClient = createProjectAuthClient(project);
  const adminClient = createProjectAdminClient(project);
  if (!authClient || !adminClient) {
    return {
      authorized: false,
      actor: 'anonymous',
      reason: `Supabase auth credentials are not configured for ${project.name}.`,
    };
  }

  const {
    data: { user },
    error: userError,
  } = await authClient.auth.getUser(token);

  if (userError || !user) {
    return {
      authorized: false,
      actor: 'anonymous',
      reason: 'Invalid or expired session token.',
    };
  }

  const { data: profile, error: profileError } = await adminClient
    .from('profiles')
    .select('role, full_name')
    .eq('id', user.id)
    .single();

  if (profileError || !profile) {
    return {
      authorized: false,
      actor: user.id,
      reason: 'User profile could not be verified.',
    };
  }

  if (profile.role !== 'owner' && profile.role !== 'tech') {
    return {
      authorized: false,
      actor: profile.full_name || user.id,
      reason: 'Access denied: business insights are restricted to owners and tech admins.',
    };
  }

  return {
    authorized: true,
    actor: profile.full_name || user.email || user.id,
  };
}
