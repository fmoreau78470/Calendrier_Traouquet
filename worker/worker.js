/**
 * Mini-proxy CORS pour Framagenda.
 * Déployé sur Cloudflare Workers (gratuit) :
 * - GET  ?url=…  : lecture de l'export ICS public (page web, CORS)
 * - /caldav/…    : relayage CalDAV (PROPFIND, REPORT, GET, PUT) pour
 *                  l'édition des occurrences depuis la page web. Le
 *                  chemin suit /caldav (ex. /caldav/remote.php/dav/…),
 *                  l'en-tête Authorization (Basic, mot de passe
 *                  d'application) est transmis tel quel — le worker ne
 *                  stocke aucun identifiant.
 *
 * Sécurité : seules les URL https://framagenda.org/... sont relayées
 * (pas un proxy ouvert).
 */

const ALLOWED_HOST = 'framagenda.org';
const CALDAV_METHODS = ['PROPFIND', 'REPORT', 'GET', 'HEAD', 'PUT', 'OPTIONS'];
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS, PROPFIND, REPORT, PUT',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, Depth, Prefer, If-Match',
  'Cache-Control': 'no-store',
};

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    const u = new URL(request.url);

    // --- relayage CalDAV : /caldav/<chemin Framagenda> ---
    if (u.pathname === '/caldav' || u.pathname.startsWith('/caldav/')) {
      if (!CALDAV_METHODS.includes(request.method)) {
        return new Response('Méthode non autorisée', { status: 405, headers: CORS_HEADERS });
      }
      const path = u.pathname.slice('/caldav'.length) || '/';
      const target = 'https://' + ALLOWED_HOST + path + u.search;
      // on ne transmet que les en-têtes utiles à CalDAV
      const headers = new Headers();
      for (const h of ['Authorization', 'Content-Type', 'Depth', 'Prefer', 'If-Match']) {
        const v = request.headers.get(h);
        if (v) headers.set(h, v);
      }
      const upstream = await fetch(target, {
        method: request.method,
        headers,
        body: (request.method === 'GET' || request.method === 'HEAD') ? undefined : request.body,
        redirect: 'follow',
        cf: { cacheTtl: 0, cacheEverything: false },
      });
      const resHeaders = new Headers(CORS_HEADERS);
      const ct = upstream.headers.get('Content-Type');
      if (ct) resHeaders.set('Content-Type', ct);
      return new Response(upstream.body, { status: upstream.status, headers: resHeaders });
    }

    // --- lecture ICS : ?url= (framagenda.org uniquement) ---
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Méthode non autorisée', { status: 405, headers: CORS_HEADERS });
    }
    const q = u.searchParams.get('url');
    let target;
    if (q) {
      const parsed = new URL(q);
      if (parsed.protocol !== 'https:' || parsed.host !== ALLOWED_HOST) {
        return new Response('URL non autorisée', { status: 403, headers: CORS_HEADERS });
      }
      target = parsed.toString();
    } else {
      return new Response('Paramètre ?url= manquant', { status: 400, headers: CORS_HEADERS });
    }

    // cacheTtl: 0 -> jamais servi depuis le cache Cloudflare : toujours frais
    const upstream = await fetch(target, {
      redirect: 'follow',
      cf: { cacheTtl: 0, cacheEverything: false },
    });

    const headers = new Headers(CORS_HEADERS);
    const ct = upstream.headers.get('Content-Type');
    if (ct) headers.set('Content-Type', ct);
    return new Response(upstream.body, { status: upstream.status, headers });
  },
};
