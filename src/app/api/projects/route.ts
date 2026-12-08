import { NextResponse } from 'next/server';
import { listPublicProjects } from '@/lib/projects';

export async function GET() {
  return NextResponse.json({
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    adminSecretConfigured: Boolean(process.env.AI_HUB_ADMIN_SECRET?.trim()),
    projects: listPublicProjects(),
  });
}
