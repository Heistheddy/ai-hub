'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Code2,
  Copy,
  Database,
  Lock,
  Send,
  ShieldCheck,
  Sparkles,
  User,
  Wrench,
} from 'lucide-react';

type AssistantMode = 'customer' | 'owner';

interface ProjectSummary {
  id: string;
  name: string;
  tagline: string;
  brandColor: string;
  currency: string;
  hasDatabaseConfigured: boolean;
  samplePrompts: {
    customer: string[];
    owner: string[];
  };
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  toolsUsed?: string[];
}

export default function AiHubPage() {
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState('hennixx-wash');
  const [mode, setMode] = useState<AssistantMode>('customer');
  const [geminiReady, setGeminiReady] = useState<boolean | null>(null);
  const [adminSecret, setAdminSecret] = useState('');
  const [showIntegration, setShowIntegration] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [originUrl, setOriginUrl] = useState('https://your-ai-hub.vercel.app');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOriginUrl(window.location.origin);
    const savedSecret = sessionStorage.getItem('ai_hub_admin_secret') || '';
    if (savedSecret) setAdminSecret(savedSecret);

    fetch('/api/projects')
      .then((res) => res.json())
      .then((data) => {
        setGeminiReady(Boolean(data.geminiConfigured));
        setProjects(data.projects || []);
      })
      .catch(() => setGeminiReady(false));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || projects[0],
    [projects, selectedProjectId]
  );

  const handleSecretChange = (value: string) => {
    setAdminSecret(value);
    sessionStorage.setItem('ai_hub_admin_secret', value);
  };

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;

    const nextMessages: ChatMessage[] = [...messages, { role: 'user', content: text }];
    setMessages(nextMessages);
    if (!textOverride) setInput('');
    setSending(true);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (mode === 'owner' && adminSecret.trim()) {
        headers['x-admin-secret'] = adminSecret.trim();
      }

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          projectId: selectedProjectId,
          mode,
          message: text,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setMessages([
          ...nextMessages,
          { role: 'assistant', content: `Error: ${data.error || 'Request failed.'}` },
        ]);
      } else {
        setMessages([
          ...nextMessages,
          {
            role: 'assistant',
            content: data.reply,
            toolsUsed: data.toolsUsed || [],
          },
        ]);
      }
    } catch {
      setMessages([
        ...nextMessages,
        { role: 'assistant', content: 'Network error reaching /api/chat.' },
      ]);
    } finally {
      setSending(false);
    }
  };

  const copySnippet = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const widgetSnippet = `<script
  src="${originUrl}/widget.js"
  data-project="${selectedProjectId}"
  data-color="${activeProject?.brandColor || '#4f46e5'}"
></script>`;

  const apiSnippet = `const res = await fetch('${originUrl}/api/chat', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    // For Owner Insights in Hennixx Wash, include the logged-in Supabase access token:
    // Authorization: \`Bearer \${session.access_token}\`,
  },
  body: JSON.stringify({
    projectId: '${selectedProjectId}',
    mode: '${mode}',
    message: 'How much for a Senator and Duvet?',
    history: [],
  }),
});`;

  const quickPrompts =
    activeProject?.samplePrompts[mode] || [
      'What services and pricing do you offer?',
      'Check my order status',
    ];

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-400/30">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white">AI Hub</h1>
            <p className="text-xs text-slate-400">
              Multi-project Gemini assistant for customer support, FAQs & owner insights
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium ring-1 ${
              geminiReady
                ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30'
                : 'bg-amber-500/15 text-amber-300 ring-amber-500/30'
            }`}
          >
            <Bot className="h-3.5 w-3.5" />
            {geminiReady === null ? 'Checking Gemini...' : geminiReady ? 'Gemini Connected' : 'Add GEMINI_API_KEY'}
          </span>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium ring-1 ${
              activeProject?.hasDatabaseConfigured
                ? 'bg-sky-500/15 text-sky-300 ring-sky-500/30'
                : 'bg-slate-500/15 text-slate-300 ring-slate-500/30'
            }`}
          >
            <Database className="h-3.5 w-3.5" />
            {activeProject?.hasDatabaseConfigured ? 'Live DB Connected' : 'FAQ Mode Only'}
          </span>

          <button
            onClick={() => setShowIntegration((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500 px-3.5 py-1.5 font-semibold text-white transition hover:bg-indigo-400"
          >
            <Code2 className="h-3.5 w-3.5" />
            {showIntegration ? 'Hide Embed Code' : 'Embed / Integrate'}
          </button>
        </div>
      </header>

      {showIntegration && (
        <section className="grid gap-4 rounded-2xl border border-indigo-400/25 bg-slate-900/80 p-5 md:grid-cols-2">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">
                1. Drop-in Website Widget (Bwitty, HTML, PHP, cPanel)
              </h2>
              <button
                onClick={() => copySnippet('widget', widgetSnippet)}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/20"
              >
                {copiedKey === 'widget' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey === 'widget' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="overflow-x-auto rounded-xl bg-black/50 p-3 text-xs text-indigo-200">
              <code>{widgetSnippet}</code>
            </pre>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">
                2. Direct API Call (Next.js / React / Hennixx Wash)
              </h2>
              <button
                onClick={() => copySnippet('api', apiSnippet)}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/20"
              >
                {copiedKey === 'api' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey === 'api' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="overflow-x-auto rounded-xl bg-black/50 p-3 text-xs text-sky-200">
              <code>{apiSnippet}</code>
            </pre>
          </div>
        </section>
      )}

      {/* Main Grid */}
      <div className="grid flex-1 gap-6 lg:grid-cols-[290px_1fr]">
        {/* Sidebar Controls */}
        <aside className="flex flex-col gap-5 rounded-2xl border border-white/10 bg-white/5 p-5">
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Connected Project
            </label>
            <div className="flex flex-col gap-2">
              {projects.map((proj) => {
                const active = proj.id === selectedProjectId;
                return (
                  <button
                    key={proj.id}
                    onClick={() => {
                      setSelectedProjectId(proj.id);
                      setMessages([]);
                    }}
                    className={`flex flex-col rounded-xl border p-3 text-left transition ${
                      active
                        ? 'border-indigo-400/60 bg-indigo-500/15'
                        : 'border-white/10 bg-black/20 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white">{proj.name}</span>
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: proj.brandColor }}
                      />
                    </div>
                    <span className="mt-1 text-xs text-slate-400">{proj.tagline}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Assistant Mode
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setMode('customer')}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  mode === 'customer'
                    ? 'border-indigo-400 bg-indigo-500 text-white'
                    : 'border-white/10 bg-black/20 text-slate-300 hover:border-white/25'
                }`}
              >
                <User className="h-3.5 w-3.5" />
                Customer
              </button>
              <button
                onClick={() => setMode('owner')}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  mode === 'owner'
                    ? 'border-emerald-400 bg-emerald-600 text-white'
                    : 'border-white/10 bg-black/20 text-slate-300 hover:border-white/25'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Owner
              </button>
            </div>
          </div>

          {mode === 'owner' && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-3">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                <Lock className="h-3.5 w-3.5" />
                Hub Admin Secret
              </label>
              <input
                type="password"
                value={adminSecret}
                onChange={(e) => handleSecretChange(e.target.value)}
                placeholder="Matches AI_HUB_ADMIN_SECRET"
                className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-1.5 text-xs text-white outline-none focus:border-emerald-400"
              />
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                Sales reps and public users are blocked from Owner mode. Only your admin secret or a verified Owner login works.
              </p>
            </div>
          )}

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Try Asking
            </p>
            <div className="flex flex-col gap-2">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => sendMessage(prompt)}
                  className="rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-left text-xs text-slate-300 transition hover:border-indigo-400/50 hover:text-white"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Chat Area */}
        <section className="flex h-[620px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-950/70">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold text-white">
                {activeProject?.name || 'Assistant'} —{' '}
                {mode === 'owner' ? 'Owner Business Insights' : 'Customer Support & FAQ'}
              </h2>
              <p className="text-xs text-slate-400">
                {mode === 'owner'
                  ? 'Live revenue, expenses, inventory, and order pipeline tools enabled'
                  : 'Answers FAQs, pricing, and verified single-order lookups'}
              </p>
            </div>
            {messages.length > 0 && (
              <button
                onClick={() => setMessages([])}
                className="rounded-lg border border-white/10 px-2.5 py-1 text-xs text-slate-300 hover:bg-white/10"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-300">
                  <Bot className="h-6 w-6" />
                </div>
                <p className="max-w-md text-sm text-slate-300">
                  Start a conversation with <strong>{activeProject?.name || 'your AI'}</strong> in{' '}
                  <strong>{mode}</strong> mode, or click any sample prompt on the left.
                </p>
              </div>
            )}

            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'rounded-br-sm bg-indigo-600 text-white'
                      : 'rounded-bl-sm border border-white/10 bg-slate-900 text-slate-100'
                  }`}
                >
                  {msg.content}
                </div>
                {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {Array.from(new Set(msg.toolsUsed)).map((tool) => (
                      <span
                        key={tool}
                        className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-medium text-indigo-300"
                      >
                        <Wrench className="h-2.5 w-2.5" />
                        {tool}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div className="flex items-start">
                <div className="rounded-2xl rounded-bl-sm border border-white/10 bg-slate-900 px-4 py-3 text-sm text-slate-400">
                  Thinking...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex gap-2 border-t border-white/10 bg-slate-900/60 p-4"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                mode === 'owner'
                  ? 'Ask about revenue, expenses, low inventory, or pending orders...'
                  : 'Ask about pricing, order tracking, or store policies...'
              }
              className="flex-1 rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-indigo-400"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              Send
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
