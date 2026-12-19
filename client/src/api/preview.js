// Static preview (GitHub Pages): answers API requests from a snapshot file, because there is no server.
// The snapshot is written by scripts/build-pages.mjs and holds public data only.
import { AxiosError } from 'axios';
import { PROJECT_FILTERS } from '../lib/utils';

let snapshot;
const load = () => {
  snapshot ||= fetch(`${import.meta.env.BASE_URL}preview-data.json`).then((r) => {
    if (!r.ok) throw new Error('Preview data is missing');
    return r.json();
  });
  return snapshot;
};

const limited = (list, limit) => list.slice(0, Number(limit) || 100);

function read(data, url, params) {
  const [, section, slug] = url.split('/');

  if (section === 'projects' && !slug) {
    let projects = data.projects;
    if (params.category) {
      projects = projects.filter((p) => p.category?.slug === params.category);
    } else if (params.filter && PROJECT_FILTERS.some(([key]) => key === params.filter)) {
      const slugs = data.categories.filter((c) => c.filters?.includes(params.filter)).map((c) => c.slug);
      projects = projects.filter((p) => slugs.includes(p.category?.slug));
    }
    if (String(params.featured) === 'true') projects = projects.filter((p) => p.featured);
    return { projects: limited(projects, params.limit) };
  }
  if (section === 'videos' && !slug) {
    let { videos } = data;
    if (data.videoCategories.includes(params.category)) videos = videos.filter((v) => v.category === params.category);
    if (String(params.featured) === 'true') videos = videos.filter((v) => v.featured);
    return { videos: limited(videos, params.limit), categories: data.videoCategories };
  }
  if (section === 'projects') return data.projectDetails[slug];
  if (section === 'videos') return data.videoDetails[slug];
  if (!slug && ['settings', 'services', 'categories'].includes(section)) return { [section]: data[section] };
  return undefined;
}

export async function previewAdapter(config) {
  const fail = (status, message) => {
    const response = { status, data: { message }, headers: {}, config };
    throw new AxiosError(message, AxiosError.ERR_BAD_REQUEST, config, null, response);
  };
  if ((config.method || 'get') !== 'get') fail(503, 'This is a preview of the website. Forms and sign-in are turned off here.');
  const body = read(await load(), config.url, config.params || {});
  if (!body) fail(404, 'Not found.');
  return { status: 200, statusText: 'OK', data: body, headers: {}, config };
}
