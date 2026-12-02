/**
 * Dev-only API for the portfolio admin (admin.html).
 *
 * Runs inside `npm run dev` and is never part of the production build.
 * It reads/writes the content JSON in src/data and stores uploads in public/.
 *
 *   GET    /__admin/data                 → { projects, caseStudies, motion }
 *   PUT    /__admin/data/:name           → overwrite src/data/<name>.json
 *   GET    /__admin/files?dir=/covers    → list a folder inside public/
 *   POST   /__admin/upload?path=/a/b.jpg → save request body to public/a/b.jpg
 *   DELETE /__admin/file?path=/a/b.jpg   → delete public/a/b.jpg
 */
import fs from 'fs';
import path from 'path';
import type { IncomingMessage, ServerResponse } from 'http';
import type { Plugin } from 'vite';

const DATA_FILES = ['projects', 'caseStudies', 'motion'] as const;
type DataName = (typeof DATA_FILES)[number];

export default function adminPlugin(): Plugin {
  let root = process.cwd();

  const dataPath = (name: DataName) => path.join(root, 'src', 'data', `${name}.json`);
  const publicDir = () => path.join(root, 'public');

  /** Resolve a site path like "/projects/x.jpg" to a file inside public/, refusing anything outside it. */
  const resolvePublic = (sitePath: string | null) => {
    if (!sitePath) throw new HttpError(400, 'Missing path');
    const base = publicDir();
    const target = path.resolve(base, '.' + path.posix.normalize('/' + sitePath.replace(/\\/g, '/')));
    if (target !== base && !target.startsWith(base + path.sep)) throw new HttpError(400, 'Path outside public/');
    return target;
  };

  const toSitePath = (abs: string) => '/' + path.relative(publicDir(), abs).split(path.sep).join('/');

  return {
    name: 'portfolio-admin',
    apply: 'serve',
    configResolved(config) {
      root = config.root;
    },
    configureServer(server) {
      server.middlewares.use('/__admin', async (req, res) => {
        try {
          const url = new URL(req.url || '/', 'http://local');
          const route = url.pathname.replace(/\/+$/, '') || '/';

          if (req.method === 'GET' && route === '/data') {
            const out: Record<string, unknown> = {};
            for (const name of DATA_FILES) out[name] = JSON.parse(fs.readFileSync(dataPath(name), 'utf8'));
            return send(res, 200, out);
          }

          const dataMatch = route.match(/^\/data\/(\w+)$/);
          if (req.method === 'PUT' && dataMatch) {
            const name = dataMatch[1] as DataName;
            if (!DATA_FILES.includes(name)) throw new HttpError(404, 'Unknown data file');
            const body = JSON.parse((await readBody(req)).toString('utf8'));
            fs.writeFileSync(dataPath(name), JSON.stringify(body, null, 2) + '\n');
            return send(res, 200, { ok: true });
          }

          if (req.method === 'GET' && route === '/files') {
            const dir = resolvePublic(url.searchParams.get('dir') || '/');
            if (!fs.existsSync(dir)) return send(res, 200, { dir: toSitePath(dir), entries: [] });
            const entries = fs
              .readdirSync(dir, { withFileTypes: true })
              .filter((e) => !e.name.startsWith('.'))
              .map((e) => {
                const abs = path.join(dir, e.name);
                return {
                  name: e.name,
                  path: toSitePath(abs),
                  dir: e.isDirectory(),
                  size: e.isDirectory() ? 0 : fs.statSync(abs).size,
                };
              })
              .sort((a, b) => Number(b.dir) - Number(a.dir) || a.name.localeCompare(b.name, undefined, { numeric: true }));
            return send(res, 200, { dir: toSitePath(dir), entries });
          }

          if (req.method === 'POST' && route === '/upload') {
            let target = resolvePublic(url.searchParams.get('path'));
            const overwrite = url.searchParams.get('overwrite') === '1';
            if (!overwrite) target = uniquePath(target);
            fs.mkdirSync(path.dirname(target), { recursive: true });
            await new Promise<void>((resolve, reject) => {
              const out = fs.createWriteStream(target);
              req.pipe(out);
              out.on('finish', () => resolve());
              out.on('error', reject);
              req.on('error', reject);
            });
            return send(res, 200, { path: toSitePath(target) });
          }

          if (req.method === 'DELETE' && route === '/file') {
            const target = resolvePublic(url.searchParams.get('path'));
            if (fs.existsSync(target) && fs.statSync(target).isFile()) fs.unlinkSync(target);
            return send(res, 200, { ok: true });
          }

          throw new HttpError(404, 'Not found');
        } catch (err) {
          const status = err instanceof HttpError ? err.status : 500;
          send(res, status, { error: err instanceof Error ? err.message : String(err) });
        }
      });

      server.httpServer?.once('listening', () => {
        setTimeout(() => server.config.logger.info('  ➜  Admin:   /admin.html'), 50);
      });
    },
  };
}

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

function readBody(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

/** foo.jpg → foo-2.jpg → foo-3.jpg … when the name is taken. */
function uniquePath(target: string) {
  if (!fs.existsSync(target)) return target;
  const { dir, name, ext } = path.parse(target);
  for (let i = 2; ; i++) {
    const candidate = path.join(dir, `${name}-${i}${ext}`);
    if (!fs.existsSync(candidate)) return candidate;
  }
}
