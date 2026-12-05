// Cloudflare Pages Function: forwards every /api/* request to the Django API on Render.
// In local dev the Vite proxy (vite.config.js) does the same job, so lib/api.js keeps using "/api".
// The browser only ever talks to the Pages site, so no CORS is needed.
export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  const target = new URL(url.pathname + url.search, env.BACKEND_ORIGIN);
  return fetch(new Request(target, request));
}
