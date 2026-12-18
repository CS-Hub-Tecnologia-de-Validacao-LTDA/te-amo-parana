import { CIDADES_EM_PESQUISA_SLUGS } from './cidades-em-pesquisa-slugs.js';

// Fichas que mudaram de endereço: o link antigo continua funcionando com 301 para o novo (PT, EN e ES).
export const LUGARES_RENOMEADOS = {
  'cst-moinho-castrolanda': 'cst-centro-cultural-castrolanda',
};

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

  const mLugar = /^(?:\/te-amo-parana)?(\/(?:en|es))?\/lugar\/([a-z0-9-]+)\/?$/.exec(url.pathname);
  if (mLugar && Object.prototype.hasOwnProperty.call(LUGARES_RENOMEADOS, mLugar[2])) {
    return new Response(null, {
      status: 301,
      headers: {
        Location: `/te-amo-parana${mLugar[1] || ''}/lugar/${LUGARES_RENOMEADOS[mLugar[2]]}/${url.search}`,
        'Cache-Control': 'public, max-age=300',
      },
    });
  }

  const lugarParam = url.searchParams.get('lugar');
  if (lugarParam && Object.prototype.hasOwnProperty.call(LUGARES_RENOMEADOS, lugarParam) && /^(?:\/te-amo-parana)?\/?$/.test(url.pathname)) {
    url.searchParams.set('lugar', LUGARES_RENOMEADOS[lugarParam]);
    return new Response(null, {
      status: 301,
      headers: { Location: `/te-amo-parana/${url.search}`, 'Cache-Control': 'public, max-age=300' },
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
