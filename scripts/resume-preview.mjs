// Dev-only Astro integration: live previews of the resume templates at
// /resume/<template>/. The hook never runs in `astro build`, so nothing here
// is deployed.
import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('../resume/', import.meta.url);

export default function resumePreview() {
  return {
    name: 'resume-preview',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use(async (req, res, next) => {
          const path = req.url?.split('?')[0] ?? '';
          const match = path.match(/^\/resume(?:\/([\w-]+))?(\/|\/index\.html)?$/);
          if (!match) return next();
          const [, name, slash] = match;
          try {
            const page = name && new URL(`${name}/index.html`, root);
            if (page && !existsSync(page)) return next();
            // Relative stylesheet links need the trailing slash.
            if (!slash) return res.writeHead(302, { Location: `${path}/` }).end();

            let html;
            if (page) {
              // Vite's client hot-swaps CSS and reloads on HTML edits.
              html = (await readFile(page, 'utf8')).replace('</head>', '<script type="module" src="/@vite/client"></script>\n</head>');
            } else {
              const names = (await readdir(root)).filter((entry) => existsSync(new URL(`${entry}/index.html`, root)));
              html = `<!doctype html><meta charset="utf-8"><title>Resumes</title><ul>${names.map((n) => `<li><a href="/resume/${n}/">${n}</a></li>`).join('')}</ul>`;
            }
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }).end(html);
          } catch (error) {
            next(error);
          }
        });

        const folder = fileURLToPath(root).replaceAll('\\', '/');
        server.watcher.on('change', (file) => {
          const changed = file.replaceAll('\\', '/');
          if (changed.startsWith(folder) && changed.endsWith('.html')) server.ws.send({ type: 'full-reload' });
        });
      },
    },
  };
}
