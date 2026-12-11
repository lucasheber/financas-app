/**
 * Cloudflare Worker do Frontend (financas-app):
 * - Encaminha /api/* diretamente para o Worker separado `financas-api` via Service Binding (same-origin, 0 ms)
 * - Serve o bundle SPA (dist/) para todas as demais rotas
 */

interface Env {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
  API?: {
    fetch(request: Request): Promise<Response>;
  };
  API_ORIGIN?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/')) {
      if (env.API) {
        return env.API.fetch(request);
      }

      if (env.API_ORIGIN) {
        const target = `${env.API_ORIGIN.replace(/\/$/, '')}${url.pathname}${url.search}`;
        return fetch(
          new Request(target, {
            method: request.method,
            headers: request.headers,
            body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
            redirect: 'manual',
          })
        );
      }

      return new Response(JSON.stringify({ error: 'API binding não configurado' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return env.ASSETS.fetch(request);
  },
};
