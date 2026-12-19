/**
 * Builds the static preview for GitHub Pages into client/dist-pages.
 * The API must be running: API_URL=http://localhost:5000 npm run build:pages
 */
import { copyFile, writeFile } from 'node:fs/promises';
import { build } from 'vite';

const API = process.env.API_URL || 'http://localhost:5000';
const OUT = 'dist-pages';

async function get(path) {
  const res = await fetch(`${API}/api${path}`);
  if (!res.ok) throw new Error(`GET ${path} failed with ${res.status}`);
  return res.json();
}
const details = async (section, list) =>
  Object.fromEntries(await Promise.all(list.map(async ({ slug }) => [slug, await get(`/${section}/${slug}`)])));

const [{ settings }, { services }, { categories }, { projects }, { videos, categories: videoCategories }] =
  await Promise.all(['/settings', '/services', '/categories', '/projects', '/videos'].map(get));

const data = {
  settings,
  services,
  categories,
  projects,
  videos,
  videoCategories,
  projectDetails: await details('projects', projects),
  videoDetails: await details('videos', videos),
};

await build({ mode: 'pages', build: { outDir: OUT } });
await writeFile(`${OUT}/preview-data.json`, JSON.stringify(data));
await writeFile(`${OUT}/.nojekyll`, '');
// GitHub Pages serves 404.html for unknown paths, which lets links like /projects/some-slug open the app
await copyFile(`${OUT}/index.html`, `${OUT}/404.html`);
console.log(`Preview ready in ${OUT}: ${projects.length} projects, ${services.length} services, ${videos.length} videos`);
