/**
 * Mini-proxy CORS pour l'export ICS Framagenda.
 * Déployé sur Cloudflare Workers (gratuit) : la page web l'interroge en
 * premier et lit Framagenda « en direct », là où le navigateur bloque
 * la lecture cross-origin faute d'en-tête CORS chez Framagenda.
 *
 * Sécurité : seuls les URL https://framagenda.org/... sont relayées
 * (pas un proxy ouvert), et seules les méthodes de lecture sont autorisées.
 */

const ALLOWED_HOST = 'framagenda.org';
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Cache-Control': 'no-store',
};

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Méthode non autorisée', { status: 405, headers: CORS_HEADERS });
    }

    // URL cible : paramètre ?url= (framagenda.org uniquement) ou cible par défaut
    const u = new URL(request.url);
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
