import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import type { Plugin, ViteDevServer } from 'vite';

function attachTtsRoute(middlewares: ViteDevServer['middlewares']) {
  const cacheDir = path.resolve(process.cwd(), 'node_modules', '.cache', 'tts');
  fs.mkdirSync(cacheDir, { recursive: true });

  middlewares.use('/api/tts', (req, res, next) => {
    if (req.method !== 'POST') {
      next();
      return;
    }

    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', () => {
      try {
        const parsed = JSON.parse(body || '{}') as { text?: string; voice?: string };
        const text = (parsed.text ?? '').trim();
        if (!text) {
          res.statusCode = 400;
          res.end('Missing text');
          return;
        }
        const voice = parsed.voice || 'pt-BR-AntonioNeural';
        const hash = crypto.createHash('sha256').update(`${voice}:${text}`).digest('hex').slice(0, 20);
        const outPath = path.join(cacheDir, `${hash}.mp3`);

        if (fs.existsSync(outPath) && fs.statSync(outPath).size > 0) {
          res.setHeader('Content-Type', 'audio/mpeg');
          fs.createReadStream(outPath).pipe(res);
          return;
        }

        const tmpPath = `${outPath}.${process.pid}.${Date.now()}.tmp`;
        execFile(
          'python',
          ['-m', 'edge_tts', '--voice', voice, '--rate=+6%', '--text', text, '--write-media', tmpPath],
          { timeout: 30000 },
          (err) => {
            if (err || !fs.existsSync(tmpPath) || fs.statSync(tmpPath).size === 0) {
              try {
                if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
              } catch {
                // ignore cleanup error
              }
              res.statusCode = 500;
              res.end('TTS generation failed');
              return;
            }
            try {
              fs.renameSync(tmpPath, outPath);
            } catch {
              // ignore rename race if another request finished first
            }
            const servePath = fs.existsSync(outPath) ? outPath : tmpPath;
            res.setHeader('Content-Type', 'audio/mpeg');
            fs.createReadStream(servePath).pipe(res);
          }
        );
      } catch {
        res.statusCode = 400;
        res.end('Invalid JSON');
      }
    });
  });
}

export function edgeTtsDevPlugin(): Plugin {
  return {
    name: 'edge-tts-dev-plugin',
    configureServer(server) {
      attachTtsRoute(server.middlewares);
    },
    configurePreviewServer(server) {
      attachTtsRoute(server.middlewares);
    }
  };
}
