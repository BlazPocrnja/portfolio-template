// Prints each resume/<template>/index.html to resume/dist/<template>.pdf using
// the locally installed Chrome or Edge, then copies the ones the site links to
// into public/.   npm run resume [template ...]
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, mkdtemp, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../resume/', import.meta.url));
const outDir = resolve(process.env.RESUME_OUT ?? join(root, 'dist'));

// Download names used by the site. Skipped when RESUME_OUT redirects the output.
const published = { sidebar: 'blaz-pocrnja-resume.pdf', art: 'blaz-pocrnja-art-cv.pdf' };

const browser = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((path) => path && existsSync(path));
if (!browser) throw new Error('Chrome or Edge not found. Set CHROME_PATH.');

const all = (await readdir(root, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory() && existsSync(join(root, entry.name, 'index.html')))
  .map((entry) => entry.name);
const names = process.argv.length > 2 ? process.argv.slice(2) : all;
const unknown = names.filter((name) => !all.includes(name));
if (unknown.length) throw new Error(`Unknown template: ${unknown.join(', ')}. Available: ${all.join(', ')}`);

async function print(name) {
  const pdf = join(outDir, `${name}.pdf`);
  const profile = await mkdtemp(join(tmpdir(), 'resume-'));
  await rm(pdf, { force: true });
  try {
    await new Promise((done, fail) => {
      const child = spawn(browser, [
        '--headless',
        '--disable-gpu',
        '--no-first-run',
        '--no-pdf-header-footer',
        `--user-data-dir=${profile}`,
        `--print-to-pdf=${pdf}`,
        pathToFileURL(join(root, name, 'index.html')).href,
      ], { stdio: 'ignore', timeout: 45_000 });
      child.on('error', fail);
      child.on('exit', (code, signal) => (code === 0 ? done() : fail(new Error(`${name}: browser exited with ${code ?? signal}`))));
    });
    const { size } = await stat(pdf);
    console.log(`${pdf} (${Math.round(size / 1024)} KB)`);
    if (published[name] && !process.env.RESUME_OUT) {
      await copyFile(pdf, fileURLToPath(new URL(`../public/${published[name]}`, import.meta.url)));
    }
  } finally {
    await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
}

await mkdir(outDir, { recursive: true });
await Promise.all(names.map(print));
