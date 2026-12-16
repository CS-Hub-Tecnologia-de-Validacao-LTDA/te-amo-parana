import { CIDADES_EM_PESQUISA_SLUGS } from './cidades-em-pesquisa-slugs.js';

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === 'teamoparana.com.br' || url.hostname === 'www.teamoparana.com.br') {
    const path = url.pathname === '/' ? '/' : url.pathname;
    return new Response(null, {
      status: 301,
      headers: {
        Location: 'https://ncs.org.br/te-amo-parana' + path + url.search,
        'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
      },
    });
  }

  // Redirecionamento 301 determinístico para qualquer município fora da rede (com ou sem barra final, sem limite de 100 linhas do _redirects)
  const mCidade = /^(?:\/te-amo-parana)?\/cidade\/([a-z0-9-]+)\/?$/.exec(url.pathname);
  if (mCidade && CIDADES_EM_PESQUISA_SLUGS.has(mCidade[1])) {
    return new Response(null, {
      status: 301,
      headers: {
        Location: `/te-amo-parana/cidades-em-pesquisa/#${mCidade[1]}`,
        'Cache-Control': 'public, max-age=300',
      },
    });
  }

  const response = await context.next();
  if (url.hostname.endsWith('.pages.dev')) {
    const headers = new Headers(response.headers);
    headers.set('X-Robots-Tag', 'noindex, nofollow');
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }
  return response;
}
