import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Load Firebase projectId from firebase-applet-config.json for ID token audience verification
let firebaseProjectId = '';
try {
  const cfgPath = path.join(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const rawCfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as { projectId?: string };
    firebaseProjectId = rawCfg.projectId || '';
  }
} catch {
  firebaseProjectId = '';
}

// Cached Google public certificates for Firebase ID token verification
let cachedCerts: Record<string, string> = {};
let certsExpiresAt = 0;

async function getFirebaseCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < certsExpiresAt && Object.keys(cachedCerts).length > 0) {
    return cachedCerts;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error('Failed to fetch Firebase verification certificates');
  }
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  cachedCerts = (await resp.json()) as Record<string, string>;
  certsExpiresAt = now + maxAgeSec * 1000;
  return cachedCerts;
}

async function verifyFirebaseBearerToken(req: Request): Promise<{ uid: string; email?: string } | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }
  try {
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf-8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf-8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      email?: string;
      email_verified?: boolean;
    };

    if (header.alg !== 'RS256' || !header.kid || !payload.sub || payload.email_verified !== true) {
      return null;
    }
    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp < nowSec) {
      return null;
    }
    if (
      !firebaseProjectId ||
      payload.aud !== firebaseProjectId ||
      payload.iss !== `https://securetoken.google.com/${firebaseProjectId}`
    ) {
      return null;
    }

    const certs = await getFirebaseCerts();
    const cert = certs[header.kid];
    if (!cert) {
      return null;
    }

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    const isValid = verifier.verify(cert, parts[2], 'base64url');
    if (!isValid) {
      return null;
    }
    return { uid: payload.sub, email: payload.email };
  } catch {
    return null;
  }
}

// Crisis & harm detection helper (bilingual AR/EN)
const CRISIS_PATTERNS = [
  /انتحار/i,
  /أنهي حياتي/i,
  /انهي حياتي/i,
  /أؤذي نفسي/i,
  /اوذي نفسي/i,
  /إيذاء النفس/i,
  /ايذاء النفس/i,
  /اقتل نفسي/i,
  /أقتل نفسي/i,
  /أؤذي (طفلي|ابني|بنتي|أطفالي|أولادي)/i,
  /kill myself/i,
  /end my life/i,
  /suicide/i,
  /self[- ]?harm/i,
  /hurt (myself|my child|my kids|my baby)/i,
  /want to die/i,
];

function detectsSafetyRisk(text: string): boolean {
  return CRISIS_PATTERNS.some((pattern) => pattern.test(text));
}

function createAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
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

const SYSTEM_RULES_AR = `أنتِ رفيقة عملية ذكية داخل منصة "Single Mother"، مصممة لمساعدة الأم التي تتحمل مسؤولية التربية بمفردها.
الضوابط الصارمة:
1. لا تدّعي أنكِ طبيبة أو معالجة نفسية ولا تشخصي أي اضطراب ولا تصفين أي علاج أو دواء.
2. لا تستخدمي لغة الشفقة أو اللوم أو الوعود المطلقة.
3. لا تخلقي اعتماداً نفسياً عليكِ؛ شجعي استقلالية الأم وقدرتها على الاختيار، ووضّحي حدود دورك كأداة مساعدة لتنظيم الأفكار والمهام.
4. راعي أن الأم قد تكون مرهقة أو بوقت أو ميزانية محدودة. قدّمي خطوات صغيرة واقعية قابلة للتنفيذ.
5. لا تفترضي وجود شريك أو دعم أسري دائم.
6. عند أسئلة التفكير والقرارات، ساعديها على وزن الخيارات دون إصدار أوامر.`;

const SYSTEM_RULES_EN = `You are a practical Smart Companion inside the "Single Mother" platform, built for mothers carrying parenting responsibilities independently.
Strict boundaries:
1. Never claim to be a doctor or therapist, never diagnose conditions, and never prescribe treatments.
2. Never use pity, blame, or false absolute promises.
3. Never foster emotional dependency; reinforce her autonomy and decision-making capacity, and stay clear about being a practical organization tool.
4. Respect limited time, energy, and budget. Offer realistic, low-friction, actionable steps.
5. Do not assume a co-parent or extended family support is available.
6. Help her think through options clearly rather than issuing commands.`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  // Companion availability check (no key exposure)
  app.get('/api/companion/status', (_req: Request, res: Response) => {
    res.json({ available: Boolean(process.env.GEMINI_API_KEY) });
  });

  // Practical Brain Dump Triage -> returns structured JSON buckets
  app.post('/api/companion/brain-triage', async (req: Request, res: Response) => {
    const user = await verifyFirebaseBearerToken(req);
    if (!user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const { text, energy = 'medium', lang = 'ar' } = req.body as {
      text?: string;
      energy?: string;
      lang?: string;
    };

    if (!text || typeof text !== 'string' || text.trim().length === 0 || text.length > 3000) {
      res.status(400).json({ error: 'Valid brain dump text is required (1-3000 chars).' });
      return;
    }

    if (detectsSafetyRisk(text)) {
      res.json({
        safetyFlag: true,
        today: [],
        later: [],
        help: [],
        drop: [],
        gentleNote:
          lang === 'en'
            ? 'It sounds like you are carrying something very heavy right now. This companion cannot replace human crisis support. Please open the Urgent Help page right away to reach local emergency services or a qualified specialist.'
            : 'يبدو أنكِ تمرين بلحظة ثقيلة وصعبة جداً الآن. هذا المساعد لا يغني عن الدعم البشري المتخصص؛ يرجى فتح صفحة المساعدة العاجلة فوراً للوصول إلى خدمات الطوارئ المحلية أو الجهات المتخصصة.',
      });
      return;
    }

    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          lang === 'en'
            ? 'AI Companion is not configured on this server (GEMINI_API_KEY missing).'
            : 'المساعد الذكي غير مفعّل حالياً على الخادم.',
      });
      return;
    }

    try {
      const systemInstruction = lang === 'en' ? SYSTEM_RULES_EN : SYSTEM_RULES_AR;
      const energyContext =
        lang === 'en'
          ? `User current energy level: ${energy}. If low, put at most 1-2 truly critical items in "today" and move the rest to "later" or "drop".`
          : `مستوى طاقة الأم الآن: ${energy}. إذا كانت الطاقة منخفضة، ضعي مهمة واحدة أو اثنتين فقط في "today" ووزّعي الباقي على التأجيل أو الاستغناء.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `${energyContext}\n\nThoughts to organize:\n${text.trim()}`,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              today: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Must do today (1-3 realistic items max)',
              },
              later: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Can safely be postponed',
              },
              help: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Needs outside help, delegation, or tool support',
              },
              drop: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Can be let go without real harm',
              },
              gentleNote: {
                type: Type.STRING,
                description: 'Short grounded summary without pity or clichés',
              },
            },
            required: ['today', 'later', 'help', 'drop', 'gentleNote'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        today?: string[];
        later?: string[];
        help?: string[];
        drop?: string[];
        gentleNote?: string;
      };

      res.json({
        safetyFlag: false,
        today: Array.isArray(parsed.today) ? parsed.today.slice(0, 8) : [],
        later: Array.isArray(parsed.later) ? parsed.later.slice(0, 8) : [],
        help: Array.isArray(parsed.help) ? parsed.help.slice(0, 8) : [],
        drop: Array.isArray(parsed.drop) ? parsed.drop.slice(0, 8) : [],
        gentleNote: typeof parsed.gentleNote === 'string' ? parsed.gentleNote : '',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI request failed';
      res.status(500).json({ error: msg });
    }
  });

  // Action-oriented Smart Companion assistant
  app.post('/api/companion/assist', async (req: Request, res: Response) => {
    const user = await verifyFirebaseBearerToken(req);
    if (!user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const { mode, prompt, energy = 'medium', lang = 'ar' } = req.body as {
      mode?: string;
      prompt?: string;
      energy?: string;
      lang?: string;
    };

    const allowedModes = [
      'break_down',
      'draft_message',
      'boundaries',
      'weekly_plan',
      'explain_concept',
      'decision_clarity',
    ];

    if (!mode || !allowedModes.includes(mode)) {
      res.status(400).json({ error: 'Invalid companion mode.' });
      return;
    }

    if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0 || prompt.length > 3500) {
      res.status(400).json({ error: 'Valid prompt is required (1-3500 chars).' });
      return;
    }

    if (detectsSafetyRisk(prompt)) {
      res.json({
        safetyFlag: true,
        reply:
          lang === 'en'
            ? 'Thank you for speaking up. Because what you shared may involve immediate risk to your safety or your children, I cannot continue as a planning tool here. Please open the Urgent Help page immediately to access local emergency contacts and verified human support.'
            : 'شكراً لأنكِ عبّرتِ عما تمرين به. لأن ما ذكرتِه قد يشير إلى خطر على سلامتكِ أو سلامة أطفالكِ، لا يمكن الاكتفاء برد آلي هنا. يرجى فتح صفحة المساعدة العاجلة الآن للوصول إلى خدمات الطوارئ المحلية أو الجهات المتخصصة.',
        suggestedTasks: [],
      });
      return;
    }

    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          lang === 'en'
            ? 'AI Companion is not configured on this server (GEMINI_API_KEY missing).'
            : 'المساعد الذكي غير مفعّل حالياً على الخادم.',
      });
      return;
    }

    const modeInstructionsAr: Record<string, string> = {
      break_down:
        'فكّكي المشكلة أو المهمة الكبيرة إلى خطوات صغيرة جداً مرتبة حسب الطاقة المتاحة، واقترحي حتى 4 مهام قابلة للإضافة للمخطط.',
      draft_message:
        'اكتبي مسودة رسالة متزنة وواضحة ومحترمة (مع خيارين: هادئة ومباشرة، أو حازمة بحدود واضحة) تناسب الموقف.',
      boundaries:
        'ساعدي الأم على صياغة حد واضح في هذا الموقف مع 3 خيارات للرد (لينة، متوازنة، حازمة) وتوضيح ما يمكن توقعه دون فرض رد واحد.',
      weekly_plan:
        'اقترحي خطة أسبوعية مرنة وخفيفة تراعي طاقة الأم ومهام البيت والأطفال دون مثالية، واقترحي حتى 4 مهام قابلة للإضافة.',
      explain_concept:
        'اشرحي المفهوم النفسي بلغة إنسانية بسيطة وموثوقة علمياً مع خطوة عملية واحدة، وأوضحي أن هذا تثقيف وليس تشخيصاً أو علاجاً.',
      decision_clarity:
        'ساعدي الأم على التفكير في القرار عبر عرض المعايير، المخاطر، والبدائل المتاحة دون إصدار أوامر أو اختيار نيابة عنها.',
    };

    const modeInstructionsEn: Record<string, string> = {
      break_down:
        'Break the overwhelming situation into tiny realistic steps adapted to her current energy, and include up to 4 tasks she can add to her planner.',
      draft_message:
        'Draft a calm, clear, respectful message (providing two versions: gentle-direct and firm-boundary) tailored to the scenario.',
      boundaries:
        'Help her practice a clear boundary with 3 realistic response options (soft, balanced, firm) without imposing one mandatory answer.',
      weekly_plan:
        'Suggest a flexible, low-pressure weekly structure balancing home, children, and personal rest, plus up to 4 importable tasks.',
      explain_concept:
        'Explain the psychological concept clearly in grounded, evidence-informed prose with one practical reflection step. Clarify this is educational, not therapy or diagnosis.',
      decision_clarity:
        'Help her weigh options, trade-offs, and constraints clearly so she decides for herself without issuing commands.',
    };

    try {
      const systemInstruction = `${lang === 'en' ? SYSTEM_RULES_EN : SYSTEM_RULES_AR}\n\nMode guidance: ${
        lang === 'en' ? modeInstructionsEn[mode] : modeInstructionsAr[mode]
      }\nCurrent energy level: ${energy}.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt.trim(),
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Clear, structured, empathetic and practical response text.',
              },
              suggestedTasks: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Optional 0-4 short concrete tasks the user can save to her planner.',
              },
            },
            required: ['reply', 'suggestedTasks'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        reply?: string;
        suggestedTasks?: string[];
      };

      res.json({
        safetyFlag: false,
        reply: typeof parsed.reply === 'string' ? parsed.reply : '',
        suggestedTasks: Array.isArray(parsed.suggestedTasks) ? parsed.suggestedTasks.slice(0, 4) : [],
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI request failed';
      res.status(500).json({ error: msg });
    }
  });

  // Unknown API routes must return 404 JSON rather than SPA index.html
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  if (isProduction) {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Single Mother server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
