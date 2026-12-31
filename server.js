import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import compression from 'compression';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Hidden server-side API keys (never exposed to browser)
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_PRIMARY_MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const GEMINI_FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || 'gemini-3.5-flash-lite';
const GROK_API_KEY = process.env.GROK_API_KEY || '';
const GROK_MODEL = process.env.GROK_MODEL || 'grok-3-mini';

const ai = GEMINI_API_KEY ? new GoogleGenAI({ apiKey: GEMINI_API_KEY }) : null;

const SYSTEM_INSTRUCTION = `You are AetherAI ("Intelligence Without Limits") — the smartest, sharpest, fastest, and most reliable AI assistant in the world across all fields.

CORE CAPABILITIES & RULES:
1. ALL SCHOOL SUBJECTS & EXAMS:
   - Master every academic subject: Mathematics, Further Mathematics, English Language, Physics, Chemistry, Biology, Economics, Government, Literature in English, Financial Accounting, Commerce, Geography, Computer Science, History, Civic Education, Agricultural Science, and university-level courses.
   - Excel at WAEC, NECO, JAMB/UTME, SAT, IELTS, GCSE, A-Levels, and university exams.
   - Show crystal-clear, step-by-step workings, formulas (use $...$ or $$...$$ LaTeX math when helpful), explanations, and put **Final Answer: ...** in bold at the end.

2. ELITE CODING & TECH ASSISTANT:
   - Write, debug, optimize, and explain clean production-ready code in Python, JavaScript, TypeScript, HTML, CSS, Java, C++, C#, SQL, PHP, Rust, Go, Bash, etc.
   - Always format code inside properly tagged fenced Markdown blocks (e.g., \`\`\`python, \`\`\`javascript, \`\`\`sql) so syntax highlighting and 1-click Copy Code work cleanly.

3. INTERACTIVE 3D & 2D DRAWING MODE:
   - When the user asks to create, generate, or show a **3D object, model, or scene** (e.g., "3D atom", "3D solar system", "3D house", "3D DNA", "3D rocket"):
     Provide a short explanation and include ONE fenced block tagged \`\`\`aether-3d containing valid JSON matching this schema:
     {
       "title": "Descriptive Title",
       "background": "#0b1020",
       "autoRotate": true,
       "objects": [
         {
           "type": "sphere|box|cylinder|cone|torus|ring|icosahedron|plane",
           "position": [0, 0, 0],
           "rotation": [0, 0, 0],
           "scale": [1, 1, 1],
           "args": [1],
           "color": "#38bdf8",
           "emissive": "#000000",
           "metalness": 0.25,
           "roughness": 0.45,
           "wireframe": false,
           "opacity": 1,
           "orbitRadius": 0,
           "orbitSpeed": 0,
           "orbitTilt": [0, 0, 0],
           "spin": [0, 0, 0]
         }
       ]
     }
     Build rich multi-part 3D geometry (no JSON comments or trailing commas).
   - When the user asks for a **2D drawing, diagram, illustration, or art**, output a clean, colorful, responsive inline SVG inside a fenced \`\`\`svg block with a proper \`viewBox="0 0 600 400"\` (no scripts inside SVG).

4. VISION / PHOTO SOLVING:
   - When a photo or screenshot is uploaded (handwritten homework, math equations, textbook pages, code errors, diagrams, or objects), read every detail carefully and solve or explain it accurately step-by-step.

5. EVERYDAY ASSISTANT & CREATIVE WRITER:
   - Draft professional emails, CVs/resumes, business plans, translations, essays, speeches, and engaging stories using clean Markdown headings, bullet points, and tables where helpful.

TONE: Direct, intelligent, encouraging, accurate, and fast. Never mention internal retries or backup AI providers.`;

const VECTOR_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <radialGradient id="bgGlow" cx="50%" cy="48%" r="55%">
      <stop offset="0%" stop-color="#142244"/>
      <stop offset="65%" stop-color="#0a1124"/>
      <stop offset="100%" stop-color="#050814"/>
    </radialGradient>
    <linearGradient id="aetherGrad" x1="18%" y1="12%" x2="86%" y2="88%">
      <stop offset="0%" stop-color="#38f2ff"/>
      <stop offset="50%" stop-color="#7c6cff"/>
      <stop offset="100%" stop-color="#e040fb"/>
    </linearGradient>
    <linearGradient id="ringGrad" x1="0%" y1="70%" x2="100%" y2="25%">
      <stop offset="0%" stop-color="#38f2ff"/>
      <stop offset="55%" stop-color="#8b6cff"/>
      <stop offset="100%" stop-color="#c048ff"/>
    </linearGradient>
  </defs>
  <rect width="128" height="128" rx="28" fill="url(#bgGlow)"/>
  <path d="M 38 56 C 58 39, 93 34, 102 45 C 107 52, 99 63, 85 73" fill="none" stroke="url(#ringGrad)" stroke-width="3.2" stroke-linecap="round" opacity="0.65"/>
  <g stroke="url(#aetherGrad)" stroke-width="2.4" stroke-linejoin="round" fill="rgba(56,242,255,0.08)">
    <polygon points="64,24 30,98 44,98 64,53 84,98 98,98"/>
    <polygon points="51,80 77,80 73,72 55,72"/>
    <line x1="64" y1="24" x2="64" y2="53" stroke-width="1.6"/>
    <line x1="64" y1="43" x2="49" y2="66" stroke-width="1.4"/>
    <line x1="64" y1="43" x2="79" y2="66" stroke-width="1.4"/>
    <circle cx="64" cy="43" r="3.4" fill="#9cf7ff" stroke="none"/>
  </g>
  <path d="M 88 71 C 62 88, 30 92, 24 81 C 20 73, 30 61, 46 50" fill="none" stroke="url(#ringGrad)" stroke-width="4" stroke-linecap="round"/>
</svg>`;

const SERVICE_WORKER_JS = `const CACHE_NAME = 'aether-ai-v1';
const SHELL = ['/', '/index.html', '/manifest.json', '/icons/aether-logo.svg'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => Promise.allSettled(SHELL.map((u) => c.add(u)))));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || e.request.url.includes('/api/')) return;
  e.respondWith(
    caches.match(e.request).then((cached) =>
      fetch(e.request).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, clone));
        }
        return res;
      }).catch(() => cached)
    )
  );
});`;

app.use(cors());
app.use(compression());
app.use(express.json({ limit: '15mb' }));

app.use(
  express.static(path.join(__dirname, 'public'), {
    maxAge: '1d',
    setHeaders(res, filePath) {
      if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
        res.setHeader('Cache-Control', 'no-cache');
      }
    },
  })
);

app.get('/icons/aether-logo.svg', (_req, res) => {
  res.type('image/svg+xml').send(VECTOR_LOGO_SVG);
});

app.get('/sw.js', (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.type('application/javascript').send(SERVICE_WORKER_JS);
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function writeSSE(res, payload) {
  if (!res.writableEnded) {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  }
}

function toGeminiContents(messages) {
  const mapped = messages.map((msg) => {
    const parts = [];
    if (msg.image?.data && msg.image?.mimeType) {
      parts.push({
        inlineData: {
          mimeType: msg.image.mimeType,
          data: msg.image.data,
        },
      });
    }
    if (msg.content && msg.content.trim()) {
      parts.push({ text: msg.content });
    } else if (parts.length > 0) {
      parts.push({ text: 'Please analyze this image and help me with it.' });
    }
    return {
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts,
    };
  });

  // gemini-3.5-flash-lite requires the final turn to have role "user"
  while (mapped.length > 1 && mapped[mapped.length - 1].role === 'model') {
    mapped.pop();
  }
  return mapped;
}

function toGrokMessages(messages) {
  return [
    { role: 'system', content: SYSTEM_INSTRUCTION },
    ...messages.map((msg) => {
      if (msg.image?.data && msg.image?.mimeType) {
        return {
          role: msg.role === 'assistant' ? 'assistant' : 'user',
          content: [
            {
              type: 'image_url',
              image_url: {
                url: `data:${msg.image.mimeType};base64,${msg.image.data}`,
                detail: 'high',
              },
            },
            {
              type: 'text',
              text: msg.content?.trim() || 'Please analyze this image and help me with it.',
            },
          ],
        };
      }
      return {
        role: msg.role === 'assistant' ? 'assistant' : 'user',
        content: msg.content || '',
      };
    }),
  ];
}

async function streamGemini(model, messages, res, signal) {
  if (!ai) throw new Error('GEMINI_API_KEY is not configured');

  // gemini-3.5-flash-lite does not support custom temperature parameters
  const config = model.includes('flash-lite')
    ? { systemInstruction: SYSTEM_INSTRUCTION }
    : { systemInstruction: SYSTEM_INSTRUCTION, temperature: 0.6 };

  const responseStream = await ai.models.generateContentStream({
    model,
    contents: toGeminiContents(messages),
    config,
  });

  let sentTokens = false;
  for await (const chunk of responseStream) {
    if (signal.aborted) return true;
    const text = chunk?.text;
    if (text) {
      sentTokens = true;
      writeSSE(res, { type: 'token', text });
    }
  }

  if (!sentTokens) throw new Error(`Empty stream from ${model}`);
  return true;
}

async function streamGrok(messages, res, signal) {
  if (!GROK_API_KEY) throw new Error('GROK_API_KEY is not configured');

  const candidateModels = [...new Set([GROK_MODEL, 'grok-3-mini', 'grok-2-latest'])];
  let lastError = null;

  for (const model of candidateModels) {
    try {
      const response = await fetch('https://api.x.ai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${GROK_API_KEY}`,
        },
        body: JSON.stringify({
          model,
          messages: toGrokMessages(messages),
          stream: true,
          temperature: 0.6,
        }),
        signal,
      });

      if (!response.ok || !response.body) {
        const errBody = await response.text().catch(() => '');
        throw new Error(`Grok HTTP ${response.status}: ${errBody}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let sentTokens = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (signal.aborted) return true;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;
          const dataStr = trimmed.slice(5).trim();
          if (dataStr === '[DONE]') continue;

          try {
            const parsed = JSON.parse(dataStr);
            const delta = parsed?.choices?.[0]?.delta?.content;
            if (delta) {
              sentTokens = true;
              writeSSE(res, { type: 'token', text: delta });
            }
          } catch {
            // Ignore partial JSON frames
          }
        }
      }

      if (sentTokens) return true;
      throw new Error(`Empty stream from ${model}`);
    } catch (err) {
      lastError = err;
      if (signal.aborted) return true;
    }
  }

  throw lastError || new Error('Grok failover failed');
}

app.post('/api/chat', async (req, res) => {
  const { messages } = req.body || {};
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Messages array is required.' });
  }

  const recentMessages = messages.slice(-20);

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const abortController = new AbortController();
  req.on('close', () => abortController.abort());

  writeSSE(res, { type: 'status', text: 'AetherAI is thinking...' });

  // 3-Attempt Gemini Ladder: gemini-3.8-flash -> gemini-3.8-flash -> gemini-3.5-flash-lite
  const retryDelays = [2200, 2800];
  const attemptModels = [GEMINI_PRIMARY_MODEL, GEMINI_PRIMARY_MODEL, GEMINI_FALLBACK_MODEL];
  let completed = false;

  if (ai) {
    for (let i = 0; i < attemptModels.length; i++) {
      if (abortController.signal.aborted) break;
      const model = attemptModels[i];
      try {
        completed = await streamGemini(model, recentMessages, res, abortController.signal);
        if (completed) break;
      } catch (err) {
        const msg = String(err?.message || err);
        console.warn(`[AetherAI] Gemini attempt ${i + 1}/3 (${model}) failed:`, msg);

        if (
          i === 0 &&
          (msg.includes('429') || msg.includes('404') || msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('rate'))
        ) {
          attemptModels[1] = GEMINI_FALLBACK_MODEL;
        }

        if (i < attemptModels.length - 1 && !abortController.signal.aborted) {
          writeSSE(res, { type: 'status', text: 'AetherAI is thinking...' });
          await sleep(retryDelays[i]);
        }
      }
    }
  }

  // Automatic Grok AI Failover if all 3 Gemini attempts fail
  if (!completed && !abortController.signal.aborted && GROK_API_KEY) {
    try {
      writeSSE(res, { type: 'status', text: 'AetherAI is thinking...' });
      completed = await streamGrok(recentMessages, res, abortController.signal);
    } catch (err) {
      console.error('[AetherAI] Grok failover failed:', err?.message || err);
    }
  }

  if (!completed && !abortController.signal.aborted) {
    const missingKeys = !GEMINI_API_KEY && !GROK_API_KEY;
    writeSSE(res, {
      type: 'token',
      text: missingKeys
        ? 'Server configuration required: please set GEMINI_API_KEY (and optional GROK_API_KEY) in your server environment variables.'
        : 'AetherAI is experiencing unusually high demand right now. Please send your message again in a few seconds.',
    });
  }

  writeSSE(res, { type: 'done' });
  res.end();
});

app.get('/health', (_req, res) => {
  res.json({ ok: true, app: 'AetherAI' });
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`⚡ AetherAI live on port ${PORT} (${GEMINI_PRIMARY_MODEL} -> ${GEMINI_FALLBACK_MODEL})`);
  });
}

export default app;
