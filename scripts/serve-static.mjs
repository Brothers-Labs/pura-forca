// Minimal static server for the `expo export` output, used by E2E tests.
// Resolves dynamic route templates ([slug].html) the same way production rewrites do.
import { createReadStream, existsSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';

const root = resolve(process.argv[2] ?? 'dist');
const port = Number(process.argv[3] ?? process.env.PORT ?? 4173);

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

const isFile = (path) => existsSync(path) && statSync(path).isFile();
const isDynamic = (name) => /^\[.+\]$/.test(name.replace(/\.html$/, ''));

/** Walks the export tree, preferring exact segments and falling back to [param] templates. */
function resolveDynamic(directory, segments) {
  if (segments.length === 0) {
    const index = join(directory, 'index.html');
    return isFile(index) ? index : null;
  }
  const [segment, ...rest] = segments;
  const exactFile = join(directory, `${segment}.html`);
  if (rest.length === 0 && isFile(exactFile)) return exactFile;
  const exactDirectory = join(directory, segment);
  if (existsSync(exactDirectory) && statSync(exactDirectory).isDirectory()) {
    const found = resolveDynamic(exactDirectory, rest);
    if (found) return found;
  }
  if (!existsSync(directory)) return null;
  for (const entry of readdirSync(directory)) {
    if (!isDynamic(entry)) continue;
    const entryPath = join(directory, entry);
    if (rest.length === 0 && entry.endsWith('.html')) return entryPath;
    if (statSync(entryPath).isDirectory()) {
      const found = resolveDynamic(entryPath, rest);
      if (found) return found;
    }
  }
  return null;
}

function resolveRequest(urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0] ?? '/');
  const candidate = normalize(join(root, decoded));
  if (!candidate.startsWith(root + sep) && candidate !== root) return null;
  if (isFile(candidate)) return candidate;
  if (isFile(`${candidate}.html`)) return `${candidate}.html`;
  const segments = decoded.split('/').filter(Boolean);
  return resolveDynamic(root, segments) ?? join(root, '+not-found.html');
}

createServer((request, response) => {
  const filePath = resolveRequest(request.url ?? '/');
  if (!filePath || !isFile(filePath)) {
    response.writeHead(404).end('Not found');
    return;
  }
  const status = filePath.endsWith('+not-found.html') ? 404 : 200;
  response.writeHead(status, { 'Content-Type': contentTypes[extname(filePath)] ?? 'application/octet-stream' });
  createReadStream(filePath).pipe(response);
}).listen(port, () => console.log(`Serving ${root} at http://localhost:${port}`));
