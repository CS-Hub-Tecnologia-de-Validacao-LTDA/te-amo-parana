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
  return context.next();
}
