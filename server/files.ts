import { existsSync, readdirSync } from 'node:fs';
import { extname } from 'node:path';
import express, { type RequestHandler } from 'express';

const TYPES: Record<string, string> = { '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.bin': 'application/octet-stream' };

/**
 * Serves the built client. Files that scripts/compress.mjs squeezed go out as Brotli, and anything whose
 * address changes with its content (?v=... or a build hash) is kept by the browser for good.
 */
export function clientFiles(root: string): RequestHandler[] {
  const small = new Set(existsSync(root) ? readdirSync(root, { recursive: true }).map((f) => `/${String(f).replaceAll('\\', '/')}`).filter((f) => f.endsWith('.br')) : []);
  return [
    (req, res, next) => {
      const path = req.path === '/' ? '/index.html' : req.path;
      if (req.query.v || /-[\w-]{8}\.(js|css|woff2?)$/.test(path)) res.locals.keep = true;
      if (!small.has(`${path}.br`)) { next(); return; }
      res.vary('Accept-Encoding');
      if (/\bbr\b/.test(String(req.headers['accept-encoding'] ?? ''))) {
        req.url = `${path}.br`;
        res.setHeader('Content-Encoding', 'br');
        res.setHeader('Content-Type', TYPES[extname(path)]);
      }
      next();
    },
    express.static(root, {
      setHeaders: (res, file) => {
        const keep = (res as unknown as { locals: { keep?: boolean } }).locals.keep;
        res.setHeader('Cache-Control', keep ? 'public, max-age=31536000, immutable' : /\.html(\.br)?$/.test(file) ? 'no-cache' : 'public, max-age=3600');
      },
    }),
  ];
}
