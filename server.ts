import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ImageTask, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const ALLOWED_ASPECT_RATIOS = new Set(['16:9', '4:3', '1:1', '3:2', '2:3']);
const ALLOWED_TTS_VOICES = new Set(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);

function getConfiguredApiKey(): string | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return apiKey;
}

function getStandardClient() {
  const apiKey = getConfiguredApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 25_000,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getTtsBetaClient() {
  const apiKey = getConfiguredApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      timeout: 25_000,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getImageBetaClient() {
  const apiKey = getConfiguredApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      apiVersion: 'v1beta',
      timeout: 300_000,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', hasApiKey: Boolean(getConfiguredApiKey()) });
  });

  app.post('/api/assistant/chat', async (req, res) => {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];
    const desktopState = req.body?.desktopState ?? {};

    if (!message) {
      res.status(400).json({
        error: 'Please say or type a message for your Linux desktop avatar assistant.',
        code: 'EMPTY_MESSAGE',
      });
      return;
    }

    if (message.length > 2000) {
      res.status(400).json({
        error: 'Message must be 2000 characters or fewer.',
        code: 'MESSAGE_TOO_LONG',
      });
      return;
    }

    const ai = getStandardClient();
    if (!ai) {
      res.status(403).json({
        error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
        code: 'API_KEY_MISSING',
      });
      return;
    }

    const formattedHistory = (history as unknown[])
      .filter(
        (item): item is { role: string; text: string } =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as { role?: unknown }).role === 'string' &&
          typeof (item as { text?: unknown }).text === 'string'
      )
      .map((item: { role: string; text: string }) => `${item.role === 'user' ? 'User' : 'Assistant'}: ${item.text}`)
      .join('\n');

    const systemInstruction = [
      'You are AvatarOS, the built-in 3D avatar virtual assistant and system shell companion for a modern Linux desktop distribution.',
      'Be concise, helpful, and conversational (2 to 4 natural sentences ideal for spoken voice playback). Avoid markdown asterisks or bullet lists in your spoken reply.',
      `Current Linux Desktop State: desktop=${String(desktopState.desktopName ?? 'KDE Plasma')}, compositor=${String(desktopState.windowSystem ?? 'KWin')}, protocol=${String(desktopState.protocol ?? 'wayland')}, avatarModel=${String(desktopState.avatarName ?? 'Kernel Companion')}.`,
      'When the user asks to change protocol (Wayland or X11), switch desktop environment (KDE, GNOME, Xfce, Sway), open the terminal, or inspect system info (os-release, session type, kernel, display manager, GPU), set the matching desktopAction and suggestedCommand.',
    ].join(' ');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: formattedHistory
          ? `Recent conversation:\n${formattedHistory}\n\nUser: ${message}`
          : message,
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Spoken conversational response to the user without markdown syntax.',
              },
              mood: {
                type: Type.STRING,
                enum: ['ready', 'happy', 'focused', 'alert'],
              },
              desktopAction: {
                type: Type.STRING,
                enum: [
                  'none',
                  'switch_wayland',
                  'switch_x11',
                  'select_kde',
                  'select_gnome',
                  'select_xfce',
                  'select_sway',
                  'open_terminal',
                  'open_stack_sim',
                ],
              },
              suggestedCommand: {
                type: Type.STRING,
                enum: [
                  'none',
                  'os-release',
                  'current-desktop',
                  'session-type',
                  'display-manager',
                  'graphics-hardware',
                  'kernel',
                ],
              },
            },
            required: ['reply', 'mood', 'desktopAction', 'suggestedCommand'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      const parsed = JSON.parse(rawText || '{}');
      res.json({
        reply: typeof parsed.reply === 'string' ? parsed.reply : 'System ready.',
        mood: parsed.mood ?? 'ready',
        desktopAction: parsed.desktopAction ?? 'none',
        suggestedCommand: parsed.suggestedCommand ?? 'none',
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Assistant request failed.';
      const lower = msg.toLowerCase();
      if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
        res.status(429).json({
          error: 'Assistant quota limit reached. Check your Gemini API key quota in Settings > Secrets.',
          code: 'RESOURCE_EXHAUSTED',
        });
        return;
      }
      if (lower.includes('403') || lower.includes('permission_denied') || lower.includes('api_key_invalid')) {
        res.status(403).json({
          error: 'Invalid or unauthorized Gemini API key. Check Settings > Secrets.',
          code: 'API_KEY_INVALID',
        });
        return;
      }
      res.status(500).json({ error: msg, code: 'CHAT_FAILED' });
    }
  });

  app.post('/api/assistant/speak', async (req, res) => {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const requestedVoice =
      typeof req.body?.voiceName === 'string' ? req.body.voiceName.trim() : 'Kore';
    const voiceName = ALLOWED_TTS_VOICES.has(requestedVoice) ? requestedVoice : 'Kore';

    if (!text) {
      res.status(400).json({ error: 'Text is required for speech synthesis.', code: 'EMPTY_TEXT' });
      return;
    }

    const ttsAi = getTtsBetaClient();
    if (!ttsAi) {
      res.status(403).json({
        error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
        code: 'API_KEY_MISSING',
      });
      return;
    }

    try {
      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: text.slice(0, 1200),
                speechMetadata: {
                  style: 'Friendly, articulate Linux desktop assistant',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(502).json({
          error: 'Speech model returned no audio data.',
          code: 'EMPTY_AUDIO',
        });
        return;
      }

      res.json({
        audioDataUrl: `data:audio/wav;base64,${base64Audio}`,
        voiceName,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'TTS request failed.';
      const lower = msg.toLowerCase();
      if (lower.includes('429') || lower.includes('resource_exhausted')) {
        res.status(429).json({
          error: 'Voice synthesis quota reached. Switch to Browser Voice or check Settings > Secrets.',
          code: 'RESOURCE_EXHAUSTED',
        });
        return;
      }
      res.status(500).json({ error: msg, code: 'TTS_FAILED' });
    }
  });

  app.post('/api/generate-layered-svg', async (req, res) => {
    const rawPrompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const requestedAspectRatio =
      typeof req.body?.aspectRatio === 'string' ? req.body.aspectRatio.trim() : '16:9';
    const thinking = req.body?.thinkingLevel === 'HIGH' ? ThinkingLevel.HIGH : ThinkingLevel.MEDIUM;

    if (!rawPrompt) {
      res.status(400).json({
        error: 'Please enter a diagram prompt describing the Linux architecture or layered graphic you want to generate.',
        code: 'INVALID_PROMPT',
      });
      return;
    }

    if (rawPrompt.length > 1000) {
      res.status(400).json({
        error: 'Prompt must be 1000 characters or fewer.',
        code: 'PROMPT_TOO_LONG',
      });
      return;
    }

    const aspectRatio = ALLOWED_ASPECT_RATIOS.has(requestedAspectRatio)
      ? requestedAspectRatio
      : '16:9';

    const imageBetaAi = getImageBetaClient();
    if (!imageBetaAi) {
      res.status(403).json({
        error:
          'A paid Gemini API key is required for Nano Banana 3 layered SVG generation. Configure GEMINI_API_KEY in Settings > Secrets, or continue editing the built-in Linux stack SVG presets.',
        code: 'API_KEY_MISSING',
        requiresPaidKey: true,
      });
      return;
    }

    try {
      const response = await imageBetaAi.models.generateContent({
        model: 'gemini-nano-banana-3',
        contents: {
          parts: [
            {
              text: `Clean technical architectural SVG diagram with clearly grouped <g> layers and editable <text> labels: ${rawPrompt}`,
            },
          ],
        },
        config: {
          imageConfig: {
            task: ImageTask.SVG_LAYERING,
            aspectRatio,
          },
          thinkingConfig: {
            thinkingLevel: thinking,
          },
        },
      });

      let svgMarkup = '';
      let previewPngDataUrl: string | null = null;

      const parts = response.candidates?.[0]?.content?.parts ?? [];
      for (const part of parts) {
        if (part.thought) continue;
        const mime = part.inlineData?.mimeType ?? '';
        const data = part.inlineData?.data;
        if (!data) continue;

        if (mime === 'image/svg+xml' || mime.includes('svg')) {
          svgMarkup = Buffer.from(data, 'base64').toString('utf-8');
        } else if (mime.startsWith('image/')) {
          previewPngDataUrl = `data:${mime};base64,${data}`;
        }
      }

      if (!svgMarkup) {
        res.status(502).json({
          error: 'The model did not return an SVG layer payload. Try refining your prompt to describe discrete visual layers and labels.',
          code: 'EMPTY_SVG_OUTPUT',
        });
        return;
      }

      res.json({
        svg: svgMarkup,
        previewPngDataUrl,
        aspectRatio,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected server error while generating layered SVG.';
      const lower = message.toLowerCase();
      if (lower.includes('permission_denied') || lower.includes('403') || lower.includes('api_key_invalid') || lower.includes('api key')) {
        res.status(403).json({
          error: 'Invalid or unauthorized Gemini API key. Check your paid key in Settings > Secrets.',
          code: 'API_KEY_INVALID',
          requiresPaidKey: true,
        });
        return;
      }
      if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
        res.status(429).json({
          error: 'Quota exceeded for Nano Banana 3. Verify billing is enabled on your API key in Settings > Secrets.',
          code: 'RESOURCE_EXHAUSTED',
          requiresPaidKey: true,
        });
        return;
      }
      res.status(500).json({
        error: message,
        code: 'GENERATION_FAILED',
      });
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
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Linux Desktop Stack Explorer running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
