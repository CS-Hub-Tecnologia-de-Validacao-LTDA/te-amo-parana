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
