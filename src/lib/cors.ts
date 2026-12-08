import { NextResponse } from 'next/server';
import { ProjectConfig } from './projects';

export function buildCorsHeaders(request: Request, project?: ProjectConfig | null): Record<string, string> {
  const origin = request.headers.get('origin') || '';
  const allowedOrigins = project?.allowedOrigins || [];

  const isLocalDev = origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:');
  const isAllowed = !origin || isLocalDev || allowedOrigins.includes(origin) || allowedOrigins.includes('*');

  return {
    'Access-Control-Allow-Origin': isAllowed ? (origin || '*') : allowedOrigins[0] || '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-admin-secret',
    'Vary': 'Origin',
  };
}

export function corsJson(
  data: unknown,
  init: { status?: number; request: Request; project?: ProjectConfig | null }
) {
  return NextResponse.json(data, {
    status: init.status ?? 200,
    headers: buildCorsHeaders(init.request, init.project),
  });
}
