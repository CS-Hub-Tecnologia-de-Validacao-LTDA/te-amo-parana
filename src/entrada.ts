import '@fontsource/fraunces/latin-700.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import './styles/capa.css';

// As páginas de compartilhamento já chegam com título, foto e texto no HTML.
// Só o atlas usa o motor de mapas. As capas e as histórias funcionam sem ele.
let rota = document.querySelector<HTMLMetaElement>('meta[name="destino"]')?.content;
const url = new URL(location.href);
const caminho = /^\/(lugar|roteiro|foto|viagem|olhares|aula)\/([a-z0-9_-]+)\/(verso\/)?$/.exec(url.pathname);
if (!rota && caminho) rota = caminho[1]+'='+caminho[2]+(caminho[3] ? '&verso=1' : '');
if (rota) {
  url.pathname = '/';
  for (const [k,v] of new URLSearchParams(rota)) url.searchParams.set(k,v);
  history.replaceState(history.state,'',url);
}
const paginas = ['mapa','viagem','lugar','regiao','roteiro','satelite','origem','cidade','olhares','foto','galeria','aula','escola','xr'];
if (rota || paginas.some(chave=>url.searchParams.has(chave))) {
  document.getElementById('edicao')?.remove();
  const app = document.getElementById('app')!;
  const carregando = document.createElement('div');
  carregando.className = 'preparar-guia';
  carregando.setAttribute('role','status');
  carregando.textContent = document.title.split(' — ')[0];
  app.before(carregando);
  import('./main').catch(() => {
    const aviso = document.createElement('p');
    aviso.className = 'erro-carregar';
    aviso.textContent = 'Não foi possível carregar o guia. ';
    const tentar = document.createElement('a');
    tentar.href = location.href;
    tentar.textContent = 'Reabrir a página';
    aviso.append(tentar);
    carregando.remove();
    app.replaceWith(aviso);
  });
} else {
  document.getElementById('app')?.remove();
  const compartilhar = document.querySelector<HTMLButtonElement>('#enviar');
  const mensagem = document.getElementById('aviso-envio');
  if (compartilhar && mensagem && (navigator.share || navigator.clipboard)) {
    compartilhar.hidden = false;
    compartilhar.addEventListener('click',async()=>{
      const link = document.querySelector<HTMLLinkElement>('link[rel=canonical]')!.href;
      try {
        if (navigator.share) await navigator.share({title: document.title, url:link});
        else {
          await navigator.clipboard.writeText(link);
          mensagem.textContent = 'Link copiado!';
        }
      } catch (e) {
        if (!(e instanceof Error && e.name === 'AbortError')) mensagem.textContent = link;
      }
    });
  }
}
