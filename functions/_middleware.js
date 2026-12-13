export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === 'teamoparana.com.br' || url.hostname === 'www.teamoparana.com.br') {
    const path = url.pathname === '/' ? '/' : url.pathname;
    return Response.redirect('https://ncs.org.br/te-amo-parana' + path + url.search, 301);
  }
  return context.next();
}
