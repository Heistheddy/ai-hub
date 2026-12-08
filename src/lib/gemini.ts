import { Content, GoogleGenAI, Part } from '@google/genai';
import { AssistantMode, ProjectConfig } from './projects';
import { executeToolCall, getDeclarationsForMode } from './tools';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface RunAssistantParams {
  project: ProjectConfig;
  mode: AssistantMode;
  message: string;
  history?: ChatTurn[];
}

export interface RunAssistantResult {
  reply: string;
  toolsUsed: string[];
  model: string;
}

const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

export async function runProjectAssistant({
  project,
  mode,
  message,
  history = [],
}: RunAssistantParams): Promise<RunAssistantResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is missing. Add your free Google AI Studio key to .env.local or Vercel Environment Variables.'
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const tools = getDeclarationsForMode(mode);

  const faqDigest = project.faqs
    .map((f) => `[${f.topic}] Q: ${f.question}\nA: ${f.answer}`)
    .join('\n\n');

  const systemInstruction = `${project.systemInstructions}

Active Project: ${project.name} (${project.id})
Active Mode: ${mode.toUpperCase()}
Today's Date: ${new Date().toISOString().split('T')[0]}

Built-in Knowledge & FAQs:
${faqDigest}`;

  const contents: Content[] = [
    ...history.slice(-12).map((turn) => ({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.content }],
    })),
    {
      role: 'user',
      parts: [{ text: message }],
    },
  ];

  const toolsUsed: string[] = [];

  for (let round = 0; round < 4; round++) {
    const response = await ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents,
      config: {
        systemInstruction,
        temperature: 0.3,
        tools: [{ functionDeclarations: tools }],
      },
    });

    const functionCalls = response.functionCalls;
    if (!functionCalls || functionCalls.length === 0) {
      return {
        reply: response.text?.trim() || 'I could not generate a response. Please try again.',
        toolsUsed,
        model: DEFAULT_MODEL,
      };
    }

    const modelContent = response.candidates?.[0]?.content;
    if (modelContent) {
      contents.push(modelContent);
    }

    const responseParts: Part[] = [];
    for (const call of functionCalls) {
      const fnName = call.name || '';
      toolsUsed.push(fnName);
      const result = await executeToolCall(
        fnName,
        (call.args as Record<string, unknown>) || {},
        project,
        mode
      );
      responseParts.push({
        functionResponse: {
          name: fnName,
          response: result,
        },
      });
    }

    contents.push({
      role: 'user',
      parts: responseParts,
    });
  }

  return {
    reply: 'I ran multiple data checks and hit the step limit. Please try a more specific question.',
    toolsUsed,
    model: DEFAULT_MODEL,
  };
}
