import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import express, { type Request, type Response, type Router } from 'express';
import { recordConversionEvent } from './analytics.ts';
import { checkRateLimit, getClientIp } from './auth.ts';
import {
  getCmsBlogPosts,
  getCmsCertificates,
  getCmsChatbotKnowledge,
  getCmsExperience,
  getCmsProfile,
  getCmsProjects,
  getCmsSkillCategories,
} from './db.ts';

interface ChatHistoryTurn {
  role: 'user' | 'model';
  text: string;
}

interface CachedReply {
  reply: string;
  groundedTopics: string[];
  expiresAt: number;
}

const CHAT_CACHE = new Map<string, CachedReply>();
const CACHE_TTL_MS = 5 * 60 * 1000;

export function invalidateChatCache(): void {
  CHAT_CACHE.clear();
}

const STOP_WORDS = new Set([
  'the',
  'is',
  'are',
  'and',
  'or',
  'for',
  'with',
  'what',
  'which',
  'how',
  'who',
  'about',
  'does',
  'did',
  'can',
  'you',
  'your',
  'her',
  'she',
  'mahnoor',
  'rehman',
  'tell',
  'please',
  'kya',
  'hai',
  'hain',
  'mein',
  'aur',
  'ka',
  'ki',
  'ke',
]);

function tokenizeQuery(query: string): string[] {
  return Array.from(
    new Set(
      query
        .toLowerCase()
        .replace(/[^a-z0-9\s+#.-]/g, ' ')
        .split(/\s+/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 2 && !STOP_WORDS.has(t))
    )
  ).slice(0, 14);
}

function scoreText(tokens: string[], haystack: string, baseBoost = 0): number {
  if (tokens.length === 0) return baseBoost;
  const lower = haystack.toLowerCase();
  let score = baseBoost;
  for (const token of tokens) {
    if (lower.includes(token)) {
      score += token.length >= 4 ? 3 : 2;
    }
  }
  return score;
}

export function retrievePortfolioContext(query: string): {
  systemInstruction: string;
  groundedTopics: string[];
} {
  const profile = getCmsProfile();
  const skillCategories = getCmsSkillCategories();
  const projects = getCmsProjects(false);
  const experience = getCmsExperience();
  const certificates = getCmsCertificates();
  const blogPosts = getCmsBlogPosts(false);
  const knowledgeEntries = getCmsChatbotKnowledge(true);

  const tokens = tokenizeQuery(query);
  const groundedTopics: string[] = [];

  // Score knowledge base entries
  const scoredKb = knowledgeEntries
    .map((k) => ({
      entry: k,
      score: scoreText(
        tokens,
        `${k.topic} ${k.category} ${k.content} ${k.tags.join(' ')}`,
        Math.min(4, Math.floor((k.priority || 5) / 3))
      ),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  scoredKb.forEach((item) => groundedTopics.push(item.entry.topic));

  // Score projects (include top 8 relevant or featured so prompt stays tight and accurate)
  const scoredProjects = projects
    .map((p) => ({
      project: p,
      score: scoreText(
        tokens,
        `${p.title} ${p.repoName} ${p.language} ${p.category} ${p.description} ${p.features.join(' ')}`,
        p.featured ? 2 : 0
      ),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);

  const projectsContext = scoredProjects
    .map(({ project: p }) => {
      const links = [
        p.liveUrl ? `Live Demo: ${p.liveUrl}` : '',
        p.githubUrl ? `GitHub: ${p.githubUrl}` : '',
      ]
        .filter(Boolean)
        .join(' | ');
      return `- ${p.title} [${p.category} · ${p.language || 'Web'} · ${p.status}]: ${p.description}${
        p.features.length ? ` | Features: ${p.features.slice(0, 3).join('; ')}` : ''
      }${links ? ` | ${links}` : ''}`;
    })
    .join('\n');

  // Compact skill summary across all 7 categories
  const skillsContext = skillCategories
    .map((cat) => {
      const names = cat.items
        .map((item) =>
          item.showProficiency && item.level > 0 ? `${item.name} (${item.level}%)` : item.name
        )
        .join(', ');
      return `- ${cat.title}: ${names}`;
    })
    .join('\n');

  // Matching blog posts
  const scoredBlogs = blogPosts
    .map((b) => ({
      post: b,
      score: scoreText(tokens, `${b.title} ${b.category} ${b.excerpt} ${b.tags.join(' ')}`, 1),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const blogsContext = scoredBlogs.length
    ? scoredBlogs
        .map(
          ({ post }) =>
            `- "${post.title}" [${post.category}, ${post.readingTimeMinutes} min read]: ${post.excerpt}`
        )
        .join('\n')
    : 'No published technical articles at the moment.';

  const certificatesContext = certificates.length
    ? certificates
        .map(
          (c) =>
            `- ${c.title} by ${c.issuer}${c.date ? ` (${c.date})` : ''}${
              c.credentialId ? ` · Credential ID: ${c.credentialId}` : ''
            }`
        )
        .join('\n')
    : 'No formal certificates are currently published in the Certificates gallery.';

  const experienceContext = experience
    .map((e) => `- [${e.period}] ${e.title} (${e.organization}): ${e.description}`)
    .join('\n');

  const kbContext = scoredKb
    .map((item) => `- [${item.entry.category}] ${item.entry.topic}: ${item.entry.content}`)
    .join('\n');

  const systemInstruction = [
    `You are the official AI Portfolio Assistant for ${profile.displayName} (@${profile.handle}).`,
    `Role: ${profile.roleTitle}`,
    `Location: ${profile.location}`,
    `Availability: ${profile.availabilityStatus || 'Open to Python, AI & Full-Stack opportunities'}`,
    `Contact Email: ${profile.email}`,
    `GitHub Profile: ${profile.githubUrl}`,
    `LinkedIn Profile: ${profile.linkedinUrl}`,
    '',
    `Bio Summary: ${profile.aboutSummary}`,
    `About:\n${profile.aboutParagraphs.join('\n')}`,
    `Career Goals:\n${profile.careerGoals.map((g) => `- ${g}`).join('\n')}`,
    '',
    `Retrieved Curated Knowledge:\n${kbContext || 'Using core portfolio profile & repository records.'}`,
    '',
    `Skills & Technologies (only cite what is listed):\n${skillsContext}`,
    '',
    `Relevant Portfolio Projects (6 live Vercel demos across 17 public GitHub repositories):\n${projectsContext}`,
    'Full Public GitHub Roster: SOLIS-ATELIER (https://solisatelier.vercel.app), E-commerce-website (https://ecommercewebsite-dun-eta.vercel.app), E-commerce. (https://ecommercestore-blond.vercel.app), chrono-void (https://chrono-void-jade.vercel.app), jobportal (https://jobportal-one-alpha.vercel.app), ludo-champion (https://ludo-champion.vercel.app), ai-chatbot, professional-ai-chatbot, watsapp, highway-hero, pandas (Python/Pandas Jupyter Notebook), premium-store, professional-job-portal., job-portal, software-code, website, E-commerce.',
    '',
    `Experience & Learning Timeline:\n${experienceContext}`,
    '',
    `Certificates & Credentials:\n${certificatesContext}`,
    '',
    `Technical Blog & Notes:\n${blogsContext}`,
    '',
    'Services & Collaboration Areas: Python Data Workflows (Pandas, NumPy, EDA), Grounded AI Chatbots & LLM Interfaces, Full-Stack React/Next.js/TypeScript Web Apps, UI/UX Design, and GSAP/Three.js Interactive Frontends.',
    '',
    'Strict Grounding & Output Rules:',
    '- Respond accurately, warmly, and concisely in the visitor’s language (English, Urdu, or Roman Urdu).',
    '- Keep replies focused (2–5 crisp sentences or neat short bullets) unless asked for a detailed walkthrough.',
    '- STRICT HONESTY: Never invent employers, university degrees, certificates, client work, metrics, or technologies not grounded in the sections above.',
    '- When asked about hiring, freelance collaboration, internships, or contact details, provide mahnoorkn9900121@gmail.com, her GitHub/LinkedIn, or invite the visitor to use the Contact form or Download CV button.',
  ].join('\n');

  return { systemInstruction, groundedTopics };
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function normalizeHistory(rawHistory: unknown): ChatHistoryTurn[] {
  if (!Array.isArray(rawHistory)) return [];
  return rawHistory
    .filter(
      (item): item is ChatHistoryTurn =>
        Boolean(item) &&
        typeof item === 'object' &&
        ((item as ChatHistoryTurn).role === 'user' || (item as ChatHistoryTurn).role === 'model') &&
        typeof (item as ChatHistoryTurn).text === 'string' &&
        (item as ChatHistoryTurn).text.trim().length > 0
    )
    .slice(-12)
    .map((item) => ({
      role: item.role,
      text: item.text.trim().slice(0, 2000),
    }));
}

export async function generateGroundedChatReply(
  message: string,
  history: ChatHistoryTurn[] = []
): Promise<{ reply: string; groundedTopics: string[]; cached: boolean }> {
  const cacheKey =
    history.length === 0 ? `single:${message.toLowerCase().trim()}` : '';
  if (cacheKey) {
    const cached = CHAT_CACHE.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return {
        reply: cached.reply,
        groundedTopics: cached.groundedTopics,
        cached: true,
      };
    }
  }

  const ai = getGeminiClient();
  if (!ai) {
    throw Object.assign(
      new Error(
        'Gemini AI assistant is unavailable because GEMINI_API_KEY is not configured in Settings > Secrets.'
      ),
      { status: 503 }
    );
  }

  const { systemInstruction, groundedTopics } = retrievePortfolioContext(message);
  const contents = [
    ...history.map((turn) => ({
      role: turn.role,
      parts: [{ text: turn.text }],
    })),
    {
      role: 'user' as const,
      parts: [{ text: message }],
    },
  ];

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents,
    config: {
      systemInstruction,
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.LOW,
      },
    },
  });

  const reply = response.text?.trim();
  if (!reply) {
    throw Object.assign(
      new Error('The AI assistant returned an empty response. Please try phrasing your question differently.'),
      { status: 502 }
    );
  }

  if (cacheKey) {
    if (CHAT_CACHE.size > 100) {
      CHAT_CACHE.clear();
    }
    CHAT_CACHE.set(cacheKey, {
      reply,
      groundedTopics,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });
  }

  return { reply, groundedTopics, cached: false };
}

function mapGeminiError(err: unknown): { status: number; error: string } {
  const msg = err instanceof Error ? err.message : 'Unable to reach Gemini AI service right now.';
  const rawStatus =
    typeof (err as { status?: number })?.status === 'number'
      ? (err as { status: number }).status
      : 500;

  if (rawStatus === 503) {
    return { status: 503, error: msg };
  }
  if (rawStatus === 403 || rawStatus === 400 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
    return {
      status: rawStatus === 400 ? 400 : 403,
      error: 'Gemini API key permission check failed. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (rawStatus === 429 || /RESOURCE_EXHAUSTED|quota/i.test(msg)) {
    return {
      status: 429,
      error: 'AI assistant rate limit reached temporarily. Please wait a moment and try again.',
    };
  }
  return { status: rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500, error: msg };
}

export function createPublicChatRouter(): Router {
  const router = express.Router();

  router.post('/chat', async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    const limitCheck = checkRateLimit(`ai-chat:${ip}`, 30, 60_000);
    if (!limitCheck.allowed) {
      res.status(429).json({
        error: `Too many chat messages sent. Please wait ${limitCheck.retryAfterSeconds}s before trying again.`,
      });
      return;
    }

    const body = (req.body || {}) as {
      message?: unknown;
      history?: unknown;
      sessionId?: unknown;
      visitorId?: unknown;
    };

    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (!message) {
      res.status(400).json({ error: 'Please enter a message to ask the AI assistant.' });
      return;
    }
    if (message.length > 2000) {
      res.status(400).json({ error: 'Message is too long (maximum 2000 characters).' });
      return;
    }

    try {
      const history = normalizeHistory(body.history);
      const result = await generateGroundedChatReply(message, history);
      recordConversionEvent(
        'chatbot_interaction',
        message.slice(0, 80),
        typeof body.sessionId === 'string' ? body.sessionId : '',
        typeof body.visitorId === 'string' ? body.visitorId : ''
      );
      res.json({
        reply: result.reply,
        groundedTopics: result.groundedTopics,
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.error });
    }
  });

  router.post('/chat/stream', async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    const limitCheck = checkRateLimit(`ai-chat-stream:${ip}`, 30, 60_000);
    if (!limitCheck.allowed) {
      res.status(429).json({
        error: `Too many chat messages sent. Please wait ${limitCheck.retryAfterSeconds}s before trying again.`,
      });
      return;
    }

    const body = (req.body || {}) as {
      message?: unknown;
      history?: unknown;
      sessionId?: unknown;
      visitorId?: unknown;
    };

    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (!message) {
      res.status(400).json({ error: 'Please enter a message to ask the AI assistant.' });
      return;
    }
    if (message.length > 2000) {
      res.status(400).json({ error: 'Message is too long (maximum 2000 characters).' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI assistant is unavailable because GEMINI_API_KEY is not configured in Settings > Secrets.',
      });
      return;
    }

    const history = normalizeHistory(body.history);
    const cacheKey = history.length === 0 ? `single:${message.toLowerCase().trim()}` : '';

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let clientClosed = false;
    req.on('close', () => {
      clientClosed = true;
    });

    const sendEvent = (event: string, data: unknown) => {
      if (clientClosed || res.writableEnded) return;
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    try {
      if (cacheKey) {
        const cached = CHAT_CACHE.get(cacheKey);
        if (cached && cached.expiresAt > Date.now()) {
          recordConversionEvent(
            'chatbot_interaction',
            message.slice(0, 80),
            typeof body.sessionId === 'string' ? body.sessionId : '',
            typeof body.visitorId === 'string' ? body.visitorId : ''
          );
          sendEvent('meta', { groundedTopics: cached.groundedTopics, cached: true });
          sendEvent('delta', { text: cached.reply });
          sendEvent('done', { reply: cached.reply });
          if (!res.writableEnded) res.end();
          return;
        }
      }

      const { systemInstruction, groundedTopics } = retrievePortfolioContext(message);
      sendEvent('meta', { groundedTopics, cached: false });

      const contents = [
        ...history.map((turn) => ({
          role: turn.role,
          parts: [{ text: turn.text }],
        })),
        {
          role: 'user' as const,
          parts: [{ text: message }],
        },
      ];

      const stream = await ai.models.generateContentStream({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      let fullReply = '';
      for await (const chunk of stream) {
        if (clientClosed || res.writableEnded) break;
        const piece = chunk.text || '';
        if (piece) {
          fullReply += piece;
          sendEvent('delta', { text: piece });
        }
      }

      if (clientClosed || res.writableEnded) return;

      const cleanReply = fullReply.trim();
      if (!cleanReply) {
        sendEvent('error', {
          error: 'The AI assistant returned an empty response. Please try phrasing your question differently.',
        });
        if (!res.writableEnded) res.end();
        return;
      }

      if (cacheKey) {
        if (CHAT_CACHE.size > 100) CHAT_CACHE.clear();
        CHAT_CACHE.set(cacheKey, {
          reply: cleanReply,
          groundedTopics,
          expiresAt: Date.now() + CACHE_TTL_MS,
        });
      }

      recordConversionEvent(
        'chatbot_interaction',
        message.slice(0, 80),
        typeof body.sessionId === 'string' ? body.sessionId : '',
        typeof body.visitorId === 'string' ? body.visitorId : ''
      );
      sendEvent('done', { reply: cleanReply });
      if (!res.writableEnded) res.end();
    } catch (err) {
      if (!clientClosed && !res.writableEnded) {
        const mapped = mapGeminiError(err);
        sendEvent('error', { error: mapped.error });
        res.end();
      }
    }
  });

  return router;
}
