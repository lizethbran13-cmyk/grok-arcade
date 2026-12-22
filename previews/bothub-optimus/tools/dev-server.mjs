// Local dev server: static files + /api/* handlers with a tiny Vercel-style req/res shim (memory storage).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import url from 'node:url';
const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..'); const PORT = +process.env.PORT || 8787;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
http.createServer(async (req, res) => { const u = new URL(req.url, 'http://x');
  if (u.pathname.startsWith('/api/')) { const f = path.join(ROOT, 'api', u.pathname.slice(5).replace(/[^a-z0-9-]/gi, '') + '.js'); if (!fs.existsSync(f)) { res.writeHead(404); return res.end('{}'); }
    const mod = await import(url.pathToFileURL(f).href); req.query = Object.fromEntries(u.searchParams);
    if (req.method === 'POST') { let s = ''; for await (const c of req) s += c; try { req.body = JSON.parse(s || '{}'); } catch (e) { req.body = {}; } }
    res.status = (c) => { res.statusCode = c; return res; }; res.json = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); return res; };
    return mod.default(req, res); }
  let p = path.join(ROOT, decodeURIComponent(u.pathname)); if (p.endsWith('/')) p += 'index.html'; if (!p.startsWith(ROOT) || !fs.existsSync(p)) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
}).listen(PORT, () => console.log('bothub dev on http://localhost:' + PORT));
