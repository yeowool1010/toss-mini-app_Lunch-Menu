/** Node(http) 요청을 server/app.ts 의 웹 표준 핸들러로 넘겨요. (Vite 개발 서버, npm run server 공용) */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleApi } from './app.ts';

const MAX_BODY = 8 * 1024;

async function readBody(req: IncomingMessage): Promise<Buffer | null> {
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    const buf = chunk as Buffer;
    size += buf.length;
    if (size > MAX_BODY) return null;
    chunks.push(buf);
  }
  return Buffer.concat(chunks);
}

export async function handleRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (typeof v === 'string') headers.set(k, v);
    else if (Array.isArray(v)) headers.set(k, v.join(', '));
  }

  let body: Buffer | null = null;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    body = await readBody(req);
    if (body === null) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' }).end('{"error":"bad_request"}');
      return;
    }
  }

  const request = new Request(new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`), {
    method: req.method,
    headers,
    body: body && body.length ? new Uint8Array(body) : undefined,
  });

  const forwarded = req.headers['x-forwarded-for'];
  const ip = (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : '') || req.socket.remoteAddress || '';

  const response = await handleApi(request, process.env, ip);
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}
