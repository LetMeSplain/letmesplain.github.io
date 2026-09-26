// The check suite's server for dist/: node:http (listen backlog 511) instead of
// python's http.server (backlog 5), which reset connections once two Playwright
// workers loaded pages with many parallel asset requests. Preview (npm run serve)
// still uses python — one person, one tab.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';

const ROOT = join(process.cwd(), 'dist');
const PORT = Number(process.env.PORT ?? 8378);
const TYPES = {
    '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
    '.mp4': 'video/mp4', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon',
};

async function resolve(urlPath) {
    const clean = normalize(decodeURIComponent(urlPath.split('?')[0])).replace(/^[/\\]+/, '');
    let file = join(ROOT, clean);
    if (file !== ROOT && !file.startsWith(ROOT + sep)) return null;
    try {
        if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
        await stat(file);
        return file;
    } catch {
        return null;
    }
}

createServer(async (req, res) => {
    const file = await resolve(req.url ?? '/');
    if (!file) {
        res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('not found');
        return;
    }
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
}).listen(PORT, () => console.log(`serving dist/ on http://localhost:${PORT}`));
