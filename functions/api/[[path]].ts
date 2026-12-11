/**
 * Cloudflare Pages Function — Proxy Same-Origin para a API separada (Cloudflare Worker).
 * Garante cookies HttpOnly + SameSite=Lax funcionando perfeitamente no Safari / iOS PWA
 * mesmo usando domínios gratuitos *.pages.dev e *.workers.dev.
 */

interface Env {
  API_ORIGIN?: string;
  API?: {
    fetch(request: Request): Promise<Response>;
  };
}

export const onRequest = async (context: { request: Request; env: Env }): Promise<Response> => {
  const { request, env } = context;

  // Preferência 1: Cloudflare Service Binding (zero latência de rede entre Pages e Worker)
  if (env.API) {
    return env.API.fetch(request);
  }

  // Preferência 2: Proxy HTTP usando variável de ambiente API_ORIGIN no Cloudflare Pages
  const apiOrigin = env.API_ORIGIN?.replace(/\/$/, '');
  if (!apiOrigin) {
    return new Response(
      JSON.stringify({
        error: 'API_ORIGIN não configurado nas variáveis de ambiente do Cloudflare Pages.',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const incomingUrl = new URL(request.url);
  const targetUrl = `${apiOrigin}${incomingUrl.pathname}${incomingUrl.search}`;

  const proxyRequest = new Request(targetUrl, {
    method: request.method,
    headers: request.headers,
    body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
    redirect: 'manual',
  });

  return fetch(proxyRequest);
};
