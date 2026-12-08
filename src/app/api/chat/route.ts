import { NextResponse } from 'next/server';
import { verifyOwnerAccess } from '@/lib/auth';
import { buildCorsHeaders, corsJson } from '@/lib/cors';
import { ChatTurn, runProjectAssistant } from '@/lib/gemini';
import { AssistantMode, getProjectConfig } from '@/lib/projects';

export async function OPTIONS(request: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: buildCorsHeaders(request, null),
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const projectId = String(body.projectId || 'hennixx-wash').trim();
    const requestedMode: AssistantMode = body.mode === 'owner' ? 'owner' : 'customer';
    const message = String(body.message || '').trim();
    const history: ChatTurn[] = Array.isArray(body.history) ? body.history : [];

    const project = getProjectConfig(projectId);
    if (!project) {
      return corsJson(
        { error: `Unknown project "${projectId}". Register it in src/lib/projects.ts first.` },
        { status: 404, request }
      );
    }

    if (!message) {
      return corsJson({ error: 'Message cannot be empty.' }, { status: 400, request, project });
    }

    if (requestedMode === 'owner') {
      const auth = await verifyOwnerAccess(request, project);
      if (!auth.authorized) {
        return corsJson(
          { error: auth.reason || 'Unauthorized owner access.' },
          { status: 403, request, project }
        );
      }
    }

    const result = await runProjectAssistant({
      project,
      mode: requestedMode,
      message,
      history,
    });

    return corsJson(
      {
        projectId: project.id,
        mode: requestedMode,
        ...result,
      },
      { status: 200, request, project }
    );
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : 'Unexpected server error.';
    return corsJson({ error: errMessage }, { status: 500, request });
  }
}
