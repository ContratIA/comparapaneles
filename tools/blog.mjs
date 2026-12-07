import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parseFront, mdToHtml, wordCount, inline } from './md.mjs';
import { articlePhotos, homePhotos } from './photos.mjs';
import { dateEs, esc } from './layout.mjs';

const DIR = join(dirname(fileURLToPath(import.meta.url)), 'content/blog');

// Orden de aparición y categoría de cada artículo
const ORDER = [
  ['si-compensa-instalar-placas-2026', 'Decidir'],
  ['deduccion-irpf-placas-solares-2026', 'Ayudas e impuestos'],
  ['cuanto-produce-1-kwp-espana', 'Datos solares'],
  ['leer-factura-luz-dimensionar-instalacion', 'Decidir'],
  ['baterias-solares-cuando-compensan', 'Decidir'],
  ['errores-al-comparar-presupuestos-placas-solares', 'Decidir'],
  ['autoconsumo-con-excedentes-compensacion-simplificada', 'Normativa'],
  ['tramites-instalar-placas-solares', 'Normativa'],
  ['bonificacion-ibi-icio-placas-solares', 'Ayudas e impuestos'],
  ['autoconsumo-colectivo-rdl-7-2026', 'Normativa'],
  ['produccion-solar-mes-a-mes-madrid-barcelona', 'Datos solares'],
  ['bateria-virtual-que-es-y-cuando-compensa', 'Decidir'],
  ['produccion-solar-por-provincia-capitales', 'Datos solares'],
  ['ayudas-placas-solares-pais-vasco-eguzki-hotz-2026', 'Ayudas e impuestos'],
  ['ayudas-placas-solares-andalucia-2026-convocatoria-inea', 'Ayudas e impuestos'],
  ['ayudas-placas-solares-castilla-la-mancha-comunidades-propietarios-2026', 'Ayudas e impuestos'],
  ['deducciones-autonomicas-placas-solares-irpf-valencia-murcia-baleares', 'Ayudas e impuestos'],
  ['iva-luz-10-por-ciento-noviembre-diciembre-2026', 'Ayudas e impuestos'],
  ['placas-solares-subvencionadas', 'Ayudas e impuestos'],
  ['bonificacion-ibi-placas-solares-madrid-sevilla-zaragoza', 'Ayudas e impuestos'],
  ['ayudas-baterias-comunitat-valenciana-ivace-2026', 'Ayudas e impuestos'],
];

// Preguntas frecuentes: sección «## Preguntas frecuentes» con «### pregunta» y la respuesta debajo.
// Se muestran en la página y se publican también como datos estructurados FAQPage.
function extractFaq(body) {
  const m = body.match(/^## Preguntas frecuentes\s*\n([\s\S]*?)(?=^## |$(?![\s\S]))/m);
  if (!m) return [];
  return m[1].split(/^### /m).slice(1).map((blk) => {
    const [q, ...rest] = blk.split('\n');
    const a = rest.join(' ').replace(/\s+/g, ' ').trim();
    return [q.trim(), inline(a)];
  }).filter(([q, a]) => q && a);
}

export const articles = ORDER.map(([slug, cat]) => {
  const { meta, body } = parseFront(readFileSync(join(DIR, slug + '.md'), 'utf8'));
  const { html, toc } = mdToHtml(body);
  return { slug, cat, meta, html, toc, faq: extractFaq(body), words: wordCount(html), photo: articlePhotos[slug], url: `/blog/${slug}/` };
});
const bySlug = Object.fromEntries(articles.map((a) => [a.slug, a]));

export const card = (a) => `<a class="gc" href="${a.url}"><div class="gc-b"><div class="gc-k">${a.cat}</div><h3>${esc(a.meta.title)}</h3><p>${esc(a.meta.description)}</p><span class="go">Leer artículo →</span></div></a>`;

function figure(a) {
  const p = a.photo;
  const w = p.w || 1200, h = Math.round(w * 2 / 3);
  return `<figure class="photo"><img src="/assets/img/blog/${a.slug}-${w}.webp" srcset="/assets/img/blog/${a.slug}-640.webp 640w, /assets/img/blog/${a.slug}-${w}.webp ${w}w" sizes="(max-width:800px) 100vw, 760px" width="${w}" height="${h}" alt="${esc(p.alt)}" title="Imagen ilustrativa. Foto: ${esc(p.author)}, vía Pexels" fetchpriority="high"></figure>`;
}

const credit = (a) => `<p class="src photo-credit">Imagen de cabecera ilustrativa. Foto: <a href="${a.photo.page}" rel="noopener">${esc(a.photo.author)}</a>, vía Pexels, recortada y redimensionada. <a href="/creditos-fotos/">Créditos</a>.</p>`;

// La sección «## Fuentes» del Markdown se muestra en una caja con la fecha de la última revisión
function withSources(a) {
  const i = a.html.indexOf('<h2 id="fuentes">');
  if (i < 0) throw new Error(`Falta la sección Fuentes en ${a.slug}`);
  return a.html.slice(0, i) + `<aside class="box fuentes" aria-labelledby="fuentes"><p class="rev-d">Última revisión: <time datetime="${a.meta.updated}">${dateEs(a.meta.updated)}</time></p>${a.html.slice(i)}</aside>` + credit(a);
}

export function articlePage(a) {
  const related = (a.meta.related || '').split(',').map((s) => bySlug[s.trim()]).filter(Boolean);
  const toc = `<nav class="toc" aria-label="Contenido"><strong>En este artículo</strong><ol>${a.toc.map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join('')}</ol></nav>`;
  const rel = related.length
    ? `<aside class="related"><h2 id="sigue-leyendo">Sigue leyendo</h2><ul>${related.map((r) => `<li><a href="${r.url}">${esc(r.meta.title)}</a></li>`).join('')}</ul><p><a href="/calculadora-ahorro-placas-solares/">Calculadora de ahorro</a> · <a href="/comparador-presupuestos-placas-solares/">Comparador de presupuestos</a> · <a href="/blog/deduccion-irpf-placas-solares-2026/">Deducción del IRPF</a> · <a href="/blog/">Todos los artículos</a></p></aside>`
    : '';
  return {
    url: a.url, kind: 'article', crumbs: [['Blog', '/blog/']],
    title: a.meta.seo_title ? `${a.meta.seo_title} | ComparaPaneles` : `${a.meta.title} | ComparaPaneles`, desc: a.meta.description, h1: esc(a.meta.title),
    date: a.meta.date, updated: a.meta.updated, words: a.words,
    image: `/assets/img/blog/${a.slug}-${a.photo.w || 1200}.webp`, faq: a.faq,
    body: figure(a) + toc + withSources(a) + rel,
  };
}

// Índice agrupado por categoría (sin JavaScript): chips que saltan a cada sección
const CAT_INTRO = {
  'Decidir': 'Si te compensa, cuánto instalar y cómo comparar ofertas.',
  'Datos solares': 'Cuánto produce 1 kWp según PVGIS, por ciudad, mes y capital de provincia.',
  'Normativa': 'Qué dice la ley sobre excedentes, trámites y autoconsumo colectivo.',
  'Ayudas e impuestos': 'Deducción del IRPF y bonificaciones de IBI e ICIO.',
};
const catId = (c) => 'cat-' + c.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-');
function blogBody() {
  const cats = [...new Set(articles.map((a) => a.cat))];
  const chips = cats.map((c) => `<a class="chip" href="#${catId(c)}">${esc(c)} <span>${articles.filter((a) => a.cat === c).length}</span></a>`).join('');
  const secs = cats.map((c) => `<section class="cat-sec" id="${catId(c)}"><div class="cat-h"><h2>${esc(c)}</h2><p>${esc(CAT_INTRO[c] || '')}</p></div><div class="guide-grid">${articles.filter((a) => a.cat === c).map(card).join('')}</div></section>`).join('');
  return `<div class="pbody"><nav class="chips" aria-label="Categorías del blog">${chips}</nav>${secs}<p class="more-l"><a href="/noticias/">Ver las noticias</a></p></div>`;
}

export const blogIndex = () => ({
  url: '/blog/', kind: 'article', wide: true,
  title: 'Blog sobre placas solares y autoconsumo en España | ComparaPaneles',
  desc: 'Guías con datos oficiales sobre placas solares: ayudas, IRPF, IBI, baterías, permisos y producción por ciudad. Actualizadas en 2026.',
  h1: 'Blog: placas solares y autoconsumo',
  lede: 'Artículos con fuentes oficiales enlazadas al final de cada uno. Lo que no se puede comprobar, no se escribe.',
  noMeta: true,
  body: blogBody(),
});

// Noticias: solo fuentes oficiales, con fecha, enlace al original y resumen con palabras propias
export const noticias = [
  {
    date: '2026-11-30', fuente: 'DOGV nº 10504 e IVACE', url: 'https://www.ivace.es/index.php/es/ayudas/energia/ayudas-ahorro-y-eficiencia-energetica-energias-renovables-y-autoconsumo-solicitud-abierta/60315-ayudas-para-instalaciones-de-almacenamiento-de-energia-electrica-procedente-de-fuentes-de-energia-renovables',
    title: 'El IVACE convoca ayudas para baterías en instalaciones de autoconsumo de pymes',
    text: 'El DOGV del 30 de noviembre de 2026 publica la convocatoria del IVACE para añadir baterías a instalaciones de autoconsumo ya legalizadas. Solo pueden pedirla pymes de la Comunitat Valenciana, del 1 de diciembre de 2026 al 13 de enero de 2027. La ayuda va del 15 % al 25 % según la capacidad, con hasta 10 puntos más en municipios pequeños y un máximo de 50.000 euros por proyecto.',
  },
  {
    date: '2026-11-13', fuente: 'Agencia Tributaria: medidas del Real Decreto-ley 25/2026 en el IVA', url: 'https://sede.agenciatributaria.gob.es/Sede/iva/novedades-iva/novedades-normativa-2026/medidas-tributarias-real-decreto-ley-2026_.html',
    title: 'La rebaja del IVA de la luz al 10 % dependía del IPC de la electricidad',
    text: 'El Real Decreto-ley 25/2026 condiciona la rebaja del IVA de la luz del 21 % al 10 % en noviembre y diciembre de 2026 a que el IPC de la electricidad y del gas natural de septiembre y de octubre supere en 15 puntos el del año anterior. Solo se aplica con una potencia contratada de hasta 10 kW o con bono social. El INE publicó el IPC de octubre el 13 de noviembre. En el blog explicamos cómo comprobar en tu factura qué tipo te han aplicado.',
  },
  {
    date: '2026-11-04', fuente: 'BOPV nº 211, Ente Vasco de la Energía (programa Eguzki Hotz)', url: 'https://www.euskadi.eus/bopv2/datos/2026/11/2604653a.shtml',
    title: 'El País Vasco publica las bases y la convocatoria de Eguzki Hotz',
    text: 'El BOPV del 4 de noviembre de 2026 publica el programa Eguzki Hotz, con ayudas directas para instalar placas solares y baterías. El plazo de solicitudes se abrió el 5 de noviembre y las ayudas se conceden por orden de llegada mientras quede crédito.',
  },
  {
    date: '2026-10-29', fuente: 'BOJA nº 210 complementario 2, Agencia Andaluza de la Energía', url: 'https://www.juntadeandalucia.es/boja/2026/221002/1',
    title: 'Andalucía suspende parte de las solicitudes de la convocatoria residencial',
    text: 'La Dirección Gerencia de la Agencia Andaluza de la Energía suspende el 29 de octubre de 2026 la presentación de solicitudes del Programa 1 para las actuaciones ligadas a dos partidas presupuestarias, porque las solicitudes ya presentadas agotan su crédito. La convocatoria se había abierto el 22 de octubre.',
  },
  {
    date: '2026-10-13', fuente: 'La Moncloa, referencia del Consejo de Ministros', url: 'https://www.lamoncloa.gob.es/consejodeministros/referencias/paginas/2026/20261013-referencia-rueda-de-prensa-ministros.aspx',
    title: 'El Gobierno acelera dos reales decretos sobre autoconsumo y comunidades energéticas',
    text: 'El Consejo de Ministros del 13 de octubre de 2026 autorizó tramitar por vía de urgencia dos proyectos de real decreto del Ministerio para la Transición Ecológica: uno que desarrolla las comunidades de energías renovables y las comunidades ciudadanas de energía, y otro que modifica aspectos del autoconsumo eléctrico e impulsa el almacenamiento distribuido. Son proyectos: el texto definitivo no se conoce y las reglas actuales siguen vigentes hasta que se publiquen.',
  },
  {
    date: '2026-09-08', fuente: 'DOCM nº 172, Consejería de Desarrollo Sostenible de Castilla-La Mancha (BDNS 927526)', url: 'https://energia.castillalamancha.es/sites/default/files/2026-09/2026_6455.pdf',
    title: 'Castilla-La Mancha convoca ayudas para renovables en comunidades de propietarios',
    text: 'El DOCM del 8 de septiembre de 2026 publica la convocatoria de ayudas para instalaciones solares fotovoltaicas, con o sin almacenamiento, de comunidades energéticas y comunidades de propietarios. El presupuesto máximo es de 10.668.240,50 euros y las solicitudes se resuelven por orden de entrada.',
  },
  {
    date: '2026-03-28', fuente: 'BOE, resolución del Congreso de los Diputados (BOE-A-2026-7125)', url: 'https://www.boe.es/buscar/doc.php?id=BOE-A-2026-7125',
    title: 'El Congreso convalida el Real Decreto-ley 7/2026',
    text: 'El BOE publica el 28 de marzo de 2026 el acuerdo de convalidación del Real Decreto-ley 7/2026, de 20 de marzo. Con ello se mantiene la deducción en el IRPF por instalar autoconsumo en 2026 y el cambio en las reglas de distancia del autoconsumo colectivo.',
  },
  {
    date: '2026-03-21', fuente: 'BOE, Real Decreto-ley 7/2026 (BOE-A-2026-6544)', url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2026-6544',
    title: 'Se publica el Real Decreto-ley 7/2026: nueva deducción por autoconsumo y distancia de 5 km',
    text: 'El 21 de marzo de 2026 el BOE publica el Real Decreto-ley 7/2026. Entre otras medidas, crea una deducción en el IRPF del 10 % o el 20 % por instalar autoconsumo renovable en 2026, con base máxima de 5.000 euros, y amplía a 5 kilómetros la distancia máxima entre generación y consumo en el autoconsumo colectivo. La Agencia Tributaria publicó el resumen de sus novedades tributarias.',
  },
];

export const noticiasPage = () => ({
  url: '/noticias/', kind: 'plain',
  title: 'Noticias sobre autoconsumo solar en España | ComparaPaneles',
  desc: 'Novedades oficiales sobre autoconsumo y placas solares en España, con fecha, resumen y enlace a la fuente original (BOE, La Moncloa, Agencia Tributaria).',
  h1: 'Noticias sobre autoconsumo solar',
  body: `<p class="lead">Solo publicamos novedades con fuente oficial. Cada una lleva su fecha, un resumen con palabras propias y el enlace al documento original.</p>
${noticias.map((n) => `<article class="news" id="n-${n.date}"><p class="news-d"><time datetime="${n.date}">${dateEs(n.date)}</time></p><h2>${esc(n.title)}</h2><p>${esc(n.text)}</p><p class="src">Fuente: <a href="${n.url}" rel="noopener">${esc(n.fuente)}</a></p></article>`).join('')}
<p class="src">Esta sección se actualiza cuando hay novedades verificables. Si ves una que falte, escríbenos desde la <a href="/contacto/">página de contacto</a> con el enlace oficial.</p>`,
});

export const creditosPage = () => ({
  url: '/creditos-fotos/', kind: 'plain',
  title: 'Créditos de las fotografías | ComparaPaneles',
  desc: 'Autor y enlace de origen de las fotografías de Pexels y Unsplash usadas en ComparaPaneles.',
  h1: 'Créditos de las imágenes',
  body: `<p class="lead">Las fotografías se publican con las licencias de <a href="https://www.pexels.com/license/" rel="noopener">Pexels</a> y <a href="https://unsplash.com/license" rel="noopener">Unsplash</a>. Las hemos recortado y redimensionado para la web.</p>
<p>Son imágenes ilustrativas: no muestran instalaciones ni clientes de ComparaPaneles.</p>
<h2>Artículos del blog</h2>
<div class="tablewrap"><table><thead><tr><th>Artículo</th><th>Autor</th><th>Foto original</th></tr></thead><tbody>
${articles.map((a) => `<tr><td><a href="${a.url}">${esc(a.meta.title)}</a></td><td>${esc(a.photo.author)}</td><td><a href="${a.photo.page}" rel="noopener">Pexels, n.º ${a.photo.id}</a></td></tr>`).join('')}
</tbody></table></div>
<h2>Portada</h2>
<div class="tablewrap"><table><thead><tr><th>Uso</th><th>Autor</th><th>Foto original</th></tr></thead><tbody>
${homePhotos.map((p) => `<tr><td>${esc(p.use)}</td><td>${esc(p.author)}</td><td><a href="${p.page}" rel="noopener">${p.source || 'Pexels'}, n.º ${p.id}</a></td></tr>`).join('')}
</tbody></table></div>`,
});
