import type { IncomingMessage, ServerResponse } from 'node:http';
import type { ViteDevServer } from 'vite';
import { ReviewError } from '../src/lib/reviewFile.ts';

/* Shared by the parts of the dev server that save files. They run only in `npm run dev`. */

const MAX_BODY = 500_000;

/** The address after the part that the plugin is mounted on, split at each slash. */
export const pathOf = (req: IncomingMessage) => (req.url ?? '/').split('?')[0].split('/').filter(Boolean).map(decodeURIComponent);

/** Reads what the page sent. Only this website may write: a page on another site can't send JSON here with a matching origin. */
export async function readChange(req: IncomingMessage): Promise<Record<string, unknown>> {
  const { origin, host } = req.headers;
  if (!origin || new URL(origin).host !== host || !req.headers['content-type']?.startsWith('application/json')) {
    throw new ReviewError('Reviews can only be changed from the GeoExplore page.');
  }
  let raw = '';
  for await (const chunk of req) {
    raw += String(chunk);
    if (raw.length > MAX_BODY) throw new ReviewError('That is too much to save at once.');
  }
  return JSON.parse(raw || '{}') as Record<string, unknown>;
}

export function serve(server: ViteDevServer, path: string, handle: (req: IncomingMessage) => Promise<unknown>) {
  server.middlewares.use(path, (req: IncomingMessage, res: ServerResponse) => {
    const send = (code: number, value: unknown) => {
      res.statusCode = code;
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify(value));
    };
    handle(req).then((v) => send(200, v), (e: unknown) =>
      send(e instanceof ReviewError ? 400 : 500, { error: e instanceof Error ? e.message : String(e) }));
  });
}
