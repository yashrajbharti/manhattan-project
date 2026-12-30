/// <reference lib="webworker" />

import { env, pipeline } from '@huggingface/transformers';

// Always fetch quantized ONNX weights from Hugging Face CDN and cache in browser storage.
env.allowLocalModels = false;
env.useBrowserCache = true;

const MODEL_ID = 'HuggingFaceTB/SmolLM2-360M-Instruct';

type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };

type WorkerRequest =
  | { type: 'init' }
  | {
      type: 'generate';
      requestId: string;
      messages: ChatMessage[];
      maxNewTokens?: number;
    }
  | {
      type: 'translate';
      requestId: string;
      text: string;
      source: 'en' | 'uk';
      target: 'en' | 'uk';
    };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let generatorPromise: Promise<any> | null = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const translatorPromises = new Map<string, Promise<any>>();
let loadedDevice: 'webgpu' | 'wasm' = 'wasm';

async function detectDevice(): Promise<'webgpu' | 'wasm'> {
  try {
    const nav = self.navigator as Navigator & {
      gpu?: { requestAdapter?: () => Promise<unknown | null> };
    };
    if (nav?.gpu?.requestAdapter) {
      const adapter = await nav.gpu.requestAdapter();
      if (adapter) return 'webgpu';
    }
  } catch {
    // Fall back to WASM silently
  }
  return 'wasm';
}

async function getGenerator() {
  if (!generatorPromise) {
    generatorPromise = (async () => {
      loadedDevice = await detectDevice();
      self.postMessage({
        type: 'progress',
        percent: 2,
        status: `Loading small AI model (${loadedDevice.toUpperCase()})...`,
      });

      const fileProgress = new Map<string, { loaded: number; total: number }>();

      const pipe = await pipeline('text-generation', MODEL_ID, {
        dtype: 'q4',
        device: loadedDevice,
        progress_callback: (info: {
          status?: string;
          file?: string;
          loaded?: number;
          total?: number;
          progress?: number;
        }) => {
          if (info.file && typeof info.loaded === 'number' && typeof info.total === 'number' && info.total > 0) {
            fileProgress.set(info.file, { loaded: info.loaded, total: info.total });
            let sumLoaded = 0;
            let sumTotal = 0;
            for (const entry of fileProgress.values()) {
              sumLoaded += entry.loaded;
              sumTotal += entry.total;
            }
            const pct = Math.max(2, Math.min(99, Math.round((sumLoaded / sumTotal) * 100)));
            self.postMessage({
              type: 'progress',
              percent: pct,
              status: `Downloading small AI (${pct}%)...`,
            });
          } else if (typeof info.progress === 'number') {
            const pct = Math.max(2, Math.min(99, Math.round(info.progress)));
            self.postMessage({
              type: 'progress',
              percent: pct,
              status: `Loading small AI (${pct}%)...`,
            });
          }
        },
      });

      self.postMessage({
        type: 'ready',
        model: MODEL_ID,
        device: loadedDevice,
      });
      return pipe;
    })().catch((err) => {
      generatorPromise = null;
      throw err;
    });
  }
  return generatorPromise;
}

self.addEventListener('message', async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  if (!msg) return;

  if (msg.type === 'init') {
    try {
      await getGenerator();
    } catch (err) {
      self.postMessage({
        type: 'init-error',
        error: err instanceof Error ? err.message : 'Failed to initialize in-browser AI model.',
      });
    }
    return;
  }

  if (msg.type === 'generate') {
    try {
      const pipe = await getGenerator();
      self.postMessage({
        type: 'generating',
        requestId: msg.requestId,
      });

      const output = await pipe(msg.messages, {
        max_new_tokens: msg.maxNewTokens ?? 220,
        do_sample: true,
        temperature: 0.45,
        top_p: 0.9,
        repetition_penalty: 1.12,
        return_full_text: false,
      });

      let text = '';
      const first = Array.isArray(output) ? output[0] : output;
      const generated = first?.generated_text;
      if (typeof generated === 'string') {
        text = generated;
      } else if (Array.isArray(generated) && generated.length > 0) {
        const last = generated[generated.length - 1];
        text = typeof last?.content === 'string' ? last.content : String(last ?? '');
      }

      self.postMessage({
        type: 'result',
        requestId: msg.requestId,
        text: text.trim(),
      });
    } catch (err) {
      self.postMessage({
        type: 'error',
        requestId: msg.requestId,
        error: err instanceof Error ? err.message : 'In-browser AI generation failed.',
      });
    }
    return;
  }

  if (msg.type === 'translate') {
    try {
      const pairKey = `${msg.source}-${msg.target}`;
      const modelId =
        pairKey === 'en-uk'
          ? 'Xenova/opus-mt-en-uk'
          : pairKey === 'uk-en'
            ? 'Xenova/opus-mt-uk-en'
            : 'Xenova/opus-mt-en-uk';

      let translatorPromise = translatorPromises.get(pairKey);
      if (!translatorPromise) {
        translatorPromise = (async () => {
          self.postMessage({
            type: 'progress',
            percent: 5,
            status: `Loading Transformers.js translator (${pairKey})...`,
          });
          const pipe = await pipeline('translation', modelId, {
            dtype: 'q8',
            device: 'wasm',
            progress_callback: (info: { status?: string; progress?: number }) => {
              if ('progress' in info && typeof info.progress === 'number') {
                const pct = Math.max(5, Math.min(99, Math.round(info.progress)));
                self.postMessage({
                  type: 'progress',
                  percent: pct,
                  status: `Downloading translator (${pct}%)...`,
                });
              }
            },
          });
          self.postMessage({
            type: 'ready',
            model: modelId,
            device: 'wasm',
          });
          return pipe;
        })().catch((err) => {
          translatorPromises.delete(pairKey);
          throw err;
        });
        translatorPromises.set(pairKey, translatorPromise);
      }

      const pipe = await translatorPromise;
      self.postMessage({
        type: 'generating',
        requestId: msg.requestId,
      });

      const out = await pipe(msg.text, { max_length: 512 });
      const first = Array.isArray(out) ? out[0] : out;
      const translatedText =
        typeof first?.translation_text === 'string' ? first.translation_text : msg.text;

      self.postMessage({
        type: 'result',
        requestId: msg.requestId,
        text: translatedText.trim(),
      });
    } catch (err) {
      self.postMessage({
        type: 'error',
        requestId: msg.requestId,
        error: err instanceof Error ? err.message : 'Transformers.js translation failed.',
      });
    }
  }
});
