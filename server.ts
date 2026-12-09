import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

type ProviderId = 'gemini' | 'openai' | 'anthropic' | 'custom';

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface ProviderInfo {
  id: ProviderId;
  name: string;
  subtitle: string;
  configured: boolean;
  secretHint: string;
  model: string;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 3000;
const HOST = '0.0.0.0';

function isPrivateOrBlockedHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h === '0.0.0.0' ||
    h === '::1' ||
    h.endsWith('.local') ||
    h === '169.254.169.254'
  ) {
    return true;
  }
  if (/^10\./.test(h) || /^192\.168\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h) || /^169\.254\./.test(h)) {
    return true;
  }
  return false;
}

function validateCustomBaseUrl(rawUrl: string | undefined): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  try {
    const u = new URL(rawUrl.trim());
    if (u.protocol !== 'https:') return null;
    if (isPrivateOrBlockedHost(u.hostname)) return null;
    return u.toString().replace(/\/+$/, '');
  } catch {
    return null;
  }
}

function getProviders(): ProviderInfo[] {
  const customBase = validateCustomBaseUrl(process.env.CUSTOM_AI_BASE_URL);
  return [
    {
      id: 'gemini',
      name: 'Google Gemini',
      subtitle: 'Built-in Gemini AI assistant',
      configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      secretHint: 'GEMINI_API_KEY',
      model: 'gemini-4-hydrogen',
    },
    {
      id: 'openai',
      name: 'ChatGPT (OpenAI)',
      subtitle: 'Connect OpenAI via Settings > Secrets',
      configured: Boolean(process.env.OPENAI_API_KEY?.trim()),
      secretHint: 'OPENAI_API_KEY',
      model: process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini',
    },
    {
      id: 'anthropic',
      name: 'Claude (Anthropic)',
      subtitle: 'Connect Anthropic via Settings > Secrets',
      configured: Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
      secretHint: 'ANTHROPIC_API_KEY',
      model: process.env.ANTHROPIC_MODEL?.trim() || 'claude-3-5-sonnet-latest',
    },
    {
      id: 'custom',
      name: 'Custom AI Provider',
      subtitle: 'OpenAI-compatible endpoint via Settings > Secrets',
      configured: Boolean(customBase && process.env.CUSTOM_AI_API_KEY?.trim()),
      secretHint: 'CUSTOM_AI_BASE_URL + CUSTOM_AI_API_KEY',
      model: process.env.CUSTOM_AI_MODEL?.trim() || 'gpt-4o-mini',
    },
  ];
}

function buildSystemInstruction(contextSummary?: string): string {
  const base = [
    'You are MIRA, the intelligent, warm, and clear companion inside the FEMITIENO app.',
    'You can answer any general question the user asks (science, everyday life, writing, wellness, learning, etc.) as well as reproductive health, menstrual cycles, fertility, pregnancy, and postpartum topics.',
    'Keep responses concise, structured, and easy to read on a mobile screen.',
    'Medical safety boundaries: You are an educational guide, not a doctor. Never diagnose conditions, confirm pregnancy, or present cycle estimates as contraception.',
    'If the user mentions urgent symptoms (such as soaking through a pad every hour, fainting, sudden severe pelvic/abdominal pain, fever with pelvic pain, difficulty breathing, or self-harm), urge them to seek immediate local emergency or medical care.',
  ];
  if (contextSummary && contextSummary.trim()) {
    base.push(
      `The user chose to share this non-identifying local FEMITIENO context for personalized help:\n${contextSummary.trim().slice(0, 2000)}`
    );
  }
  return base.join('\n\n');
}

async function callGemini(messages: ChatTurn[], systemInstruction: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw Object.assign(new Error('Gemini is not configured. Please add GEMINI_API_KEY in Settings > Secrets.'), {
      status: 503,
    });
  }
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.text }],
  }));

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents,
    config: {
      systemInstruction,
    },
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error('Gemini returned an empty response.');
  }
  return text;
}

async function callOpenAICompatible(
  baseUrl: string,
  apiKey: string,
  model: string,
  messages: ChatTurn[],
  systemInstruction: string,
  providerLabel: string
): Promise<string> {
  const upstream = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemInstruction },
        ...messages.map((m) => ({ role: m.role, content: m.text })),
      ],
    }),
  });

  const data = (await upstream.json().catch(() => ({}))) as {
    choices?: { message?: { content?: string } }[];
    error?: { message?: string };
  };

  if (!upstream.ok) {
    const msg = data.error?.message || `${providerLabel} request failed (${upstream.status}).`;
    throw Object.assign(new Error(msg), { status: upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502 });
  }

  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new Error(`${providerLabel} returned an empty response.`);
  }
  return text;
}

async function callAnthropic(messages: ChatTurn[], systemInstruction: string): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) {
    throw Object.assign(new Error('Claude is not configured. Please add ANTHROPIC_API_KEY in Settings > Secrets.'), {
      status: 503,
    });
  }
  const model = process.env.ANTHROPIC_MODEL?.trim() || 'claude-3-5-sonnet-latest';
  const upstream = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: 1024,
      system: systemInstruction,
      messages: messages.map((m) => ({ role: m.role, content: m.text })),
    }),
  });

  const data = (await upstream.json().catch(() => ({}))) as {
    content?: { type?: string; text?: string }[];
    error?: { message?: string };
  };

  if (!upstream.ok) {
    const msg = data.error?.message || `Claude request failed (${upstream.status}).`;
    throw Object.assign(new Error(msg), { status: upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502 });
  }

  const text = data.content?.find((c) => c.type === 'text')?.text?.trim();
  if (!text) {
    throw new Error('Claude returned an empty response.');
  }
  return text;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/mira/providers', (_req, res) => {
    res.json({ providers: getProviders() });
  });

  app.post('/api/mira/chat', async (req, res) => {
    try {
      const body = req.body as {
        provider?: unknown;
        messages?: unknown;
        contextSummary?: unknown;
      };

      const provider = typeof body?.provider === 'string' ? (body.provider as ProviderId) : 'gemini';
      if (!['gemini', 'openai', 'anthropic', 'custom'].includes(provider)) {
        res.status(400).json({ error: 'Unsupported AI provider.' });
        return;
      }

      if (!Array.isArray(body?.messages) || body.messages.length === 0) {
        res.status(400).json({ error: 'Messages array is required.' });
        return;
      }

      const cleanMessages: ChatTurn[] = [];
      for (const item of body.messages.slice(-20)) {
        if (!item || typeof item !== 'object') continue;
        const role = (item as { role?: unknown }).role;
        const text = (item as { text?: unknown }).text;
        if ((role === 'user' || role === 'assistant') && typeof text === 'string' && text.trim()) {
          cleanMessages.push({ role, text: text.trim().slice(0, 6000) });
        }
      }

      if (cleanMessages.length === 0 || cleanMessages[cleanMessages.length - 1].role !== 'user') {
        res.status(400).json({ error: 'A valid user message is required.' });
        return;
      }

      const contextSummary = typeof body?.contextSummary === 'string' ? body.contextSummary : undefined;
      const systemInstruction = buildSystemInstruction(contextSummary);

      let replyText = '';
      if (provider === 'gemini') {
        replyText = await callGemini(cleanMessages, systemInstruction);
      } else if (provider === 'openai') {
        const apiKey = process.env.OPENAI_API_KEY?.trim();
        if (!apiKey) {
          res.status(503).json({
            error: 'ChatGPT (OpenAI) is not connected. Add OPENAI_API_KEY in Settings > Secrets.',
          });
          return;
        }
        const model = process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini';
        replyText = await callOpenAICompatible('https://api.openai.com/v1', apiKey, model, cleanMessages, systemInstruction, 'OpenAI');
      } else if (provider === 'anthropic') {
        replyText = await callAnthropic(cleanMessages, systemInstruction);
      } else {
        const baseUrl = validateCustomBaseUrl(process.env.CUSTOM_AI_BASE_URL);
        const apiKey = process.env.CUSTOM_AI_API_KEY?.trim();
        if (!baseUrl || !apiKey) {
          res.status(503).json({
            error: 'Custom AI provider is not connected. Add a valid HTTPS CUSTOM_AI_BASE_URL and CUSTOM_AI_API_KEY in Settings > Secrets.',
          });
          return;
        }
        const model = process.env.CUSTOM_AI_MODEL?.trim() || 'gpt-4o-mini';
        replyText = await callOpenAICompatible(baseUrl, apiKey, model, cleanMessages, systemInstruction, 'Custom AI');
      }

      res.json({ text: replyText, provider });
    } catch (err) {
      const errorObj = err as { status?: number; message?: string };
      const status = typeof errorObj?.status === 'number' && errorObj.status >= 400 ? errorObj.status : 500;
      const message = errorObj?.message || 'Unable to reach AI provider right now.';
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`FEMITIENO server listening on http://${HOST}:${PORT}`);
  });
}

createServer();
