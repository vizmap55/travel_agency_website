/* =========================================================
   TRIP · 빌드: npm run build
   사이트는 빌드 없이도 열립니다. 이 스크립트는 고친 내용을 여러 페이지에 한 번에 반영할 때 씁니다.

   하는 일
   1. 공통 조각 맞추기   partials/header.html, footer.html 을 모든 페이지의 표시 구간에 넣습니다.
                          <!-- @header -->…<!-- @/header -->, <!-- @footer -->…<!-- @/footer -->
   2. 페이지 머리 정보    제목, 설명, canonical, 공유(OG) 태그, 구조화 데이터(JSON-LD)를
                          아래 PAGES 표와 data.js 로 만들어 <!-- @head --> 구간에 넣습니다.
   3. 여행지 페이지       templates/destination.html + js/destination-view.js 로
                          alps.html, maldives.html, ryokan.html, bali.html, marrakesh.html 을 미리 만듭니다.
   4. 사진 태그 정리      assets/img 사진에 srcset·width·height·로딩 전 바탕색을 채웁니다.
   5. 검색 파일           sitemap.xml, robots.txt, site.webmanifest, 홈 화면 아이콘
   6. 글꼴                Pretendard·마루부리를 사이트에 쓰인 글자만 남겨 woff2 로 줄입니다.
   7. 점검                깨진 내부 링크, 빠진 대체 텍스트를 찾아 알려 줍니다.
   ========================================================= */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const rel = p => path.join(ROOT, p);
const read = p => fs.readFileSync(rel(p), 'utf8');
const changed = [];
function write(p, content) {
  const file = rel(p);
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === content) return;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  changed.push(p);
}

/* ---------- 사이트 데이터 읽기 (브라우저와 같은 파일을 그대로 실행) ---------- */
function loadSite() {
  const ctx = { console, navigator: {}, document: { addEventListener() {} } };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of ['js/data.js', 'js/images.js', 'js/common.js', 'js/destination-view.js']) {
    vm.runInContext(read(f), ctx, { filename: f });
  }
  return ctx.GY;
}
const GY = loadSite();
const C = GY.company;
const SITE = C.siteUrl.replace(/\/$/, '');
const abs = file => SITE + '/' + (file === 'index.html' ? '' : file);
const esc = GY.esc;

/* ---------- 페이지별 머리 정보 ----------
   header: overlay(사진 위 투명 헤더) | solid
   home:   같은 페이지 안의 #링크 앞에 붙일 주소 */
const PAGES = {
  'index.html': {
    header: 'overlay', home: '',
    title: 'TRIP | 스위스 알프스, 몰디브, 야마가타 료칸, 발리, 마라케시 소규모 여행',
    description: 'TRIP은 한 시즌에 다섯 곳만 준비하는 소규모 여행사입니다. 스위스 알프스, 몰디브 바 환초, 야마가타 온천 료칸, 발리 우붓, 마라케시 일정과 출발일을 확인하고 예약하세요.',
    ogTitle: 'TRIP | 이번 시즌, 다섯 곳만 엽니다',
    ogDescription: '스위스 알프스, 몰디브, 야마가타 료칸, 발리, 마라케시. 직접 걸어 보고 묵어 본 일정만 예약을 받습니다.',
    og: 'og-main', ogAlt: '맑은 아침 고산 호수에 비친 마테호른',
    hero: 'alps-matterhorn-reflection',
    jsonld: () => [organization(), website()]
  },
  'how.html': {
    header: 'solid', home: 'index.html',
    title: '여행 방식 | TRIP',
    description: 'TRIP은 한 팀 최대 8명, 쇼핑·선택 관광 없는 일정, 기획자가 먼저 묵어 본 숙소, 출발 2주 전 1:1 브리핑으로 여행을 준비합니다.',
    og: 'og-main', ogAlt: 'TRIP',
    jsonld: () => [breadcrumb([['홈', 'index.html'], ['여행 방식', 'how.html']])]
  },
  'reviews.html': {
    header: 'solid', home: 'index.html',
    title: '여행 후기 | TRIP',
    description: '스위스 알프스, 몰디브, 야마가타 료칸을 다녀온 분들께 귀국 일주일 뒤 전화로 여쭌 이야기를 옮겼습니다.',
    og: 'og-main', ogAlt: 'TRIP',
    jsonld: () => [breadcrumb([['홈', 'index.html'], ['후기', 'reviews.html']])]
  },
  'faq.html': {
    header: 'solid', home: 'index.html',
    title: '자주 묻는 질문 | TRIP',
    description: '혼자 여행, 최소 출발 인원, 예약금과 잔금, 좌석 변경, 식단 요청처럼 TRIP 여행을 예약하기 전에 자주 묻는 질문을 모았습니다.',
    og: 'og-main', ogAlt: 'TRIP',
    jsonld: () => [breadcrumb([['홈', 'index.html'], ['자주 묻는 질문', 'faq.html']])]
  },
  'privacy.html': {
    header: 'solid', home: 'index.html',
    title: '개인정보 처리방침 | TRIP',
    description: '(주)트립이 상담과 여행 예약을 위해 어떤 개인정보를 왜, 얼마 동안 보관하고 누구에게 제공하는지 알려 드립니다.',
    og: 'og-main', ogAlt: 'TRIP',
    jsonld: () => [breadcrumb([['홈', 'index.html'], ['개인정보 처리방침', 'privacy.html']])]
  },
  'terms.html': {
    header: 'solid', home: 'index.html',
    title: '이용약관·여행약관 | TRIP',
    description: 'TRIP 웹사이트 이용약관과 여행 계약에 적용하는 국외여행 표준약관, 특약, 소비자 보호 내용을 안내합니다.',
    og: 'og-main', ogAlt: 'TRIP',
    jsonld: () => [breadcrumb([['홈', 'index.html'], ['이용약관·여행약관', 'terms.html']])]
  },
  'booking.html': {
    header: 'solid', home: 'index.html', robots: 'noindex, nofollow',
    title: '예약하기 | TRIP',
    description: 'TRIP 여행 예약: 출발일과 인원을 확인하고 여행자 정보를 입력합니다.',
    og: 'og-main', ogAlt: 'TRIP'
  },
  'reservation.html': {
    header: 'solid', home: 'index.html', robots: 'noindex, nofollow',
    title: '예약 확인 | TRIP',
    description: '예약번호와 예약자 이름으로 TRIP 예약 내용을 확인하고 취소할 수 있습니다.',
    og: 'og-main', ogAlt: 'TRIP'
  },
  '404.html': {
    header: 'solid', home: 'index.html', robots: 'noindex, follow',
    title: '페이지를 찾을 수 없습니다 | TRIP',
    description: '주소가 바뀌었거나 판매가 끝난 여행입니다. TRIP 이번 시즌 여행지에서 다시 골라 주세요.',
    og: 'og-main', ogAlt: 'TRIP'
  }
};

for (const d of GY.destinations) {
  PAGES[GY.destUrl(d.id)] = {
    header: 'overlay', home: 'index.html', dest: d,
    title: `${d.title} | TRIP`,
    description: d.summary,
    ogTitle: `${d.title} | TRIP`,
    ogDescription: d.tagline + '. ' + d.departLabel + ' 출발, 1인 ' + GY.won(d.priceFrom) + '부터.',
    og: 'og-' + d.id, ogAlt: d.heroAlt,
    hero: d.hero,
    jsonld: () => [touristTrip(d), breadcrumb([['홈', 'index.html'], ['여행지', 'index.html#destinations'], [d.name, GY.destUrl(d.id)]])]
  };
}

/* ---------- 구조화 데이터 ---------- */
function organization() {
  return {
    '@context': 'https://schema.org', '@type': 'TravelAgency', '@id': SITE + '/#organization',
    name: C.name, alternateName: '트립', legalName: C.legalName,
    url: SITE + '/', logo: SITE + '/assets/icon-512.png', image: SITE + '/assets/og/og-main.jpg',
    telephone: '+82-' + C.phone, email: C.email,
    address: { '@type': 'PostalAddress', streetAddress: C.address.replace('서울특별시 중구 ', ''), addressLocality: '중구', addressRegion: '서울특별시', addressCountry: 'KR' },
    openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '09:00', closes: '18:00' }],
    makesOffer: GY.destinations.map(d => ({ '@type': 'Offer', name: d.title, url: abs(GY.destUrl(d.id)), price: d.priceFrom, priceCurrency: 'KRW' }))
  };
}
function website() {
  return { '@context': 'https://schema.org', '@type': 'WebSite', '@id': SITE + '/#website', name: C.name, url: SITE + '/', inLanguage: 'ko-KR', publisher: { '@id': SITE + '/#organization' } };
}
function breadcrumb(items) {
  return {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, file], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(file) }))
  };
}
function touristTrip(d) {
  const images = [d.hero].concat(d.highlights.filter(h => h.img).map(h => h.img)).map(n => SITE + '/' + GY.img(n));
  return {
    '@context': 'https://schema.org', '@type': 'TouristTrip',
    name: d.title, description: d.summary, url: abs(GY.destUrl(d.id)), image: images,
    touristType: d.privateTour ? '2인 단독 여행' : '소규모 그룹 여행 (' + d.groupLabel + ')',
    provider: { '@type': 'TravelAgency', '@id': SITE + '/#organization', name: C.name, url: SITE + '/' },
    itinerary: {
      '@type': 'ItemList', numberOfItems: d.itinerary.length,
      itemListElement: d.itinerary.map((day, i) => ({ '@type': 'ListItem', position: i + 1, name: `${i + 1}일차: ${day.title}`, description: day.text }))
    },
    offers: {
      '@type': 'Offer', price: d.priceFrom, priceCurrency: 'KRW', availability: 'https://schema.org/InStock',
      url: abs(GY.destUrl(d.id)) + '#departures', description: d.departLabel + ' 출발, 2인 1실 기준 1인 요금',
      seller: { '@id': SITE + '/#organization' }
    }
  };
}

/* ---------- 조각 만들기 ---------- */
function fill(tpl, vars) {
  return tpl.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));
}
function companyVars(p) {
  return {
    home: p.home, tel: C.phone.replace(/\D/g, ''), phone: C.phone, email: C.email, hours: C.hours,
    emergency: esc(C.emergency).replace(' +', '<br>+'), legalName: C.legalName, ceo: C.ceo, bizNo: C.bizNo,
    mailOrderNo: C.mailOrderNo, tourNo: C.tourNo, address: C.address, insurance: C.insurance,
    planInsurance: C.planInsurance, year: new Date().getFullYear()
  };
}
function headerHTML(file, p) {
  const cur = u => (u === file ? ' aria-current="page"' : '');
  const gnbCards = GY.destinations.map(d => {
    const u = GY.destUrl(d.id);
    return `              <a class="gnb__card" href="${u}"${cur(u)}>\n` +
      `                ${GY.imgTag(d.card, '', { small: true, sizes: '160px' })}\n` +
      `                <span class="gnb__card-name">${esc(d.name)}</span><span class="gnb__card-meta">${GY.grains[d.grain].name} · ${d.nights}박 ${d.days}일</span>\n` +
      `              </a>`;
  }).join('\n');
  const mobileDests = GY.destinations.map(d => {
    const u = GY.destUrl(d.id);
    return `      <a class="mobile-menu__dest" href="${u}"${cur(u)}>${GY.imgTag(d.card, '', { small: true, sizes: '96px' })}<span>${esc(d.name)}<small>${d.nights}박 ${d.days}일</small></span></a>`;
  }).join('\n');
  return fill(read('partials/header.html'), Object.assign(companyVars(p), {
    headerClass: p.header === 'overlay' ? ' site-header--overlay' : '', gnbCards, mobileDests,
    curHow: cur('how.html'), curReviews: cur('reviews.html'), curFaq: cur('faq.html'), curRes: cur('reservation.html')
  }));
}
function footerHTML(file, p) {
  const footerDests = GY.destinations.map(d =>
    `              <li><a href="${GY.destUrl(d.id)}">${esc(d.name)}</a></li>`).join('\n');
  const footerGrains = GY.destinations.map(d =>
    `            <li style="--tint:${d.tint}">${GY.mark(d.grain)}<span>${GY.grains[d.grain].name}</span></li>`).join('\n');
  return fill(read('partials/footer.html'), Object.assign(companyVars(p), { footerDests, footerGrains }));
}
function headHTML(file, p) {
  const url = abs(p.canonical || file);
  const og = `${SITE}/assets/og/${p.og}.jpg`;
  const lines = [
    '<meta charset="UTF-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${esc(p.title)}</title>`,
    `<meta name="description" content="${esc(p.description)}">`,
    p.robots ? `<meta name="robots" content="${p.robots}">` : '',
    !/noindex/.test(p.robots || '') || p.canonical ? `<link rel="canonical" href="${url}">` : '',
    '<meta property="og:type" content="website">',
    `<meta property="og:site_name" content="${C.name}">`,
    '<meta property="og:locale" content="ko_KR">',
    `<meta property="og:title" content="${esc(p.ogTitle || p.title)}">`,
    `<meta property="og:description" content="${esc(p.ogDescription || p.description)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${og}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${esc(p.ogAlt)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="theme-color" content="#14262E">',
    '<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">',
    '<link rel="apple-touch-icon" href="assets/icon-180.png">',
    '<link rel="manifest" href="site.webmanifest">'
  ];
  if (p.hero) {
    const m = GY.images[p.hero];
    lines.push(`<link rel="preload" as="image" href="${GY.img(p.hero)}" imagesrcset="${GY.img(p.hero, true)} ${m.sw}w, ${GY.img(p.hero)} ${m.w}w" imagesizes="100vw" fetchpriority="high">`);
  }
  (p.fonts || []).forEach(w => lines.push(`<link rel="preload" as="font" href="assets/fonts/maruburi-${w}.woff2" type="font/woff2" crossorigin>`));
  /* 사이트 글자는 style.css 의 Pretendard GY 가 맡고, 이 파일은 입력한 이름처럼 그 밖의 글자만 맡으므로 늦게 읽어도 됩니다 */
  lines.push('<link rel="stylesheet" href="assets/fonts/pretendard/pretendardvariable-dynamic-subset.css" media="print" onload="this.media=\'all\'">');
  lines.push('<noscript><link rel="stylesheet" href="assets/fonts/pretendard/pretendardvariable-dynamic-subset.css"></noscript>');
  lines.push('<link rel="stylesheet" href="css/style.css">');
  if (p.jsonld) {
    p.jsonld().forEach(obj => lines.push('<script type="application/ld+json">' + JSON.stringify(obj).replace(/</g, '\\u003c') + '</script>'));
  }
  return lines.filter(Boolean).map(l => '  ' + l).join('\n');
}

function region(html, name, content, file, optional) {
  const re = new RegExp(`(<!-- @${name}(?: [^>]*)? -->)[\\s\\S]*?(<!-- @/${name} -->)`);
  if (!re.test(html)) { if (!optional) console.warn(`  ! ${file}: <!-- @${name} --> 구간이 없습니다`); return html; }
  return html.replace(re, (m, a, b) => `${a}\n${content.replace(/\s+$/, '')}\n  ${b}`);
}

/* 사진 태그 정리: assets/img/이름(-sm).webp 를 쓰는 <img> 에 srcset 등을 채웁니다. 몇 번 돌려도 결과가 같습니다. */
function imagePass(html) {
  return html.replace(/<img\b[^>]*>/g, tag => {
    const src = /\bsrc="assets\/img\/([\w-]+?)(-sm)?\.webp"/.exec(tag);
    if (!src || !GY.images[src[1]]) return tag;
    const m = GY.images[src[1]];
    const small = !!src[2];
    const attrs = [];
    const re = /([\w:-]+)(?:="([^"]*)")?/g;
    let a, inner = tag.replace(/^<img\s*|\s*\/?>$/g, '');
    const map = {};
    while ((a = re.exec(inner))) map[a[1]] = a[2] === undefined ? null : a[2];
    const style = (map.style || '').replace(/background-color:[^;]*;?/g, '').trim();
    for (const k of Object.keys(map)) {
      if (['srcset', 'width', 'height', 'style', 'decoding'].includes(k)) continue;
      attrs.push(map[k] === null ? k : `${k}="${map[k]}"`);
    }
    if (!('sizes' in map)) attrs.push('sizes="100vw"');
    attrs.splice(attrs.findIndex(x => x.startsWith('src=')) + 1, 0, `srcset="${GY.img(src[1], true)} ${m.sw}w, ${GY.img(src[1])} ${m.w}w"`);
    attrs.push(`width="${small ? m.sw : m.w}" height="${small ? m.sh : m.h}"`);
    if (!('fetchpriority' in map)) attrs.push('decoding="async"');
    attrs.push(`style="background-color:${m.color};${style}"`);
    return '<img ' + attrs.join(' ') + '>';
  });
}
/* 결 표식: <svg ... data-mark="wind"> 안의 그림을 common.js 의 GY.marks 로 맞춥니다. */
function markPass(html) {
  return html.replace(/(<svg\b[^>]*\bdata-mark="(\w+)"[^>]*>)[\s\S]*?(<\/svg>)/g, (m, open, key, close) => open + (GY.marks[key] || '') + close);
}

function buildPage(file, html) {
  const p = PAGES[file];
  html = region(html, 'head', headHTML(file, p), file);
  html = region(html, 'header', headerHTML(file, p), file);
  html = region(html, 'footer', footerHTML(file, p), file);
  /* 페이지 안에서 데이터로 채우는 구간 (있을 때만) */
  html = region(html, 'destcards', '        ' + GY.view.cards(GY.destinations, 2), file, true);
  html = imagePass(markPass(html));
  write(file, html);
}

/* ---------- 1~4. 페이지 ---------- */
function pages() {
  const tpl = read('templates/destination.html');
  for (const d of GY.destinations) {
    const file = GY.destUrl(d.id);
    const html = fill(tpl, { id: d.id, tint: d.tint, view: GY.view.hash(d), content: GY.view.page(d) });
    buildPage(file, html);
  }
  for (const file of Object.keys(PAGES)) {
    if (PAGES[file].dest) continue;
    if (!fs.existsSync(rel(file))) { console.warn(`  ! ${file} 파일이 없습니다`); continue; }
    buildPage(file, read(file));
  }
}

/* ---------- 5. 검색 파일과 아이콘 ---------- */
async function seoFiles() {
  const today = new Date().toISOString().slice(0, 10);
  const indexable = Object.keys(PAGES).filter(f => !PAGES[f].robots);
  write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    indexable.map(f => `  <url><loc>${abs(f)}</loc><lastmod>${today}</lastmod><changefreq>${PAGES[f].dest || f === 'index.html' ? 'weekly' : 'yearly'}</changefreq></url>`).join('\n') +
    '\n</urlset>\n');
  write('robots.txt', [
    'User-agent: *',
    'Disallow: /booking.html',
    'Disallow: /reservation.html',
    '',
    `Sitemap: ${SITE}/sitemap.xml`,
    ''
  ].join('\n'));
  write('site.webmanifest', JSON.stringify({
    name: C.name, short_name: C.name, lang: 'ko', start_url: './', display: 'browser',
    theme_color: '#14262E', background_color: '#FFFFFF',
    icons: [
      { src: 'assets/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'assets/icon-512.png', sizes: '512x512', type: 'image/png' }
    ]
  }, null, 2) + '\n');
  const sharp = require('sharp');
  const svg = fs.readFileSync(rel('assets/favicon.svg'));
  for (const size of [180, 192, 512]) {
    const out = rel(`assets/icon-${size}.png`);
    if (fs.existsSync(out) && fs.statSync(out).mtimeMs > fs.statSync(rel('assets/favicon.svg')).mtimeMs) continue;
    await sharp(svg, { density: Math.ceil(72 * size / 64) }).resize(size, size).png().toFile(out);
    changed.push(`assets/icon-${size}.png`);
  }
}

/* ---------- 6. 글꼴 ----------
   첫 화면을 빨리 그리려고, 사이트에 쓰인 글자만 남긴 작은 글꼴 파일을 만듭니다.
   - Pretendard GY   본문 글꼴. 사이트 글자만 담은 한 파일(굵기 400~700).
                     이용자가 입력한 이름처럼 이 파일에 없는 글자는
                     원래 Pretendard 나눔 파일(assets/fonts/pretendard)에서 그 글자 묶음만 받습니다.
   - MaruBuri 400    제목 글꼴. 사이트 글자 전체
   - MaruBuri 300    큰 제목(h1)에 쓰인 글자만
   - MaruBuri 600    로고 글자만
   만든 @font-face 규칙은 css/style.css 의 @fonts 표시 구간에 넣습니다. */
function textOf(html) { return html.replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/g, ' '); }
function unicodeRange(chars) {
  const cps = [...new Set([...chars].map(c => c.codePointAt(0)))].sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < cps.length; i++) {
    let j = i;
    while (j + 1 < cps.length && cps[j + 1] === cps[j] + 1) j++;
    const hex = n => n.toString(16);
    out.push(i === j ? 'U+' + hex(cps[i]) : `U+${hex(cps[i])}-${hex(cps[j])}`);
    i = j;
  }
  return out.join(', ');
}
async function fonts() {
  /* 원래 Pretendard 나눔 파일 (없는 글자 대비) */
  const pSrc = path.join(ROOT, 'node_modules/pretendard/dist/web/variable');
  const pOut = rel('assets/fonts/pretendard');
  if (fs.existsSync(pSrc)) {
    fs.mkdirSync(path.join(pOut, 'woff2-dynamic-subset'), { recursive: true });
    write('assets/fonts/pretendard/pretendardvariable-dynamic-subset.css', fs.readFileSync(path.join(pSrc, 'pretendardvariable-dynamic-subset.css'), 'utf8'));
    for (const f of fs.readdirSync(path.join(pSrc, 'woff2-dynamic-subset'))) {
      const dst = path.join(pOut, 'woff2-dynamic-subset', f);
      if (!fs.existsSync(dst)) fs.copyFileSync(path.join(pSrc, 'woff2-dynamic-subset', f), dst);
    }
  } else if (!fs.existsSync(pOut)) {
    console.warn('  ! node_modules/pretendard 가 없습니다. npm install 을 먼저 실행하세요.');
  }

  /* 글자 모으기 */
  const htmlFiles = fs.readdirSync(ROOT).filter(f => f.endsWith('.html'));
  const files = htmlFiles.concat(fs.readdirSync(rel('js')).map(f => 'js/' + f), fs.readdirSync(rel('partials')).map(f => 'partials/' + f));
  const ascii = Array.from({ length: 0x7f - 0x20 }, (_, i) => String.fromCharCode(0x20 + i)).join('');
  const extra = '‘’“”·…–—×→←↑↓○●★☆①②③④⑤₩%℃';
  const all = new Set(ascii + extra);
  for (const f of files) for (const ch of read(f)) if (ch.codePointAt(0) >= 0x20) all.add(ch);
  const h1 = new Set(' 0123456789,.·-–');
  for (const f of htmlFiles) for (const m of read(f).matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)) for (const ch of textOf(m[1])) h1.add(ch);
  for (const d of GY.destinations) for (const ch of d.name + d.title) h1.add(ch);
  const logo = new Set(' ');
  for (const f of htmlFiles) for (const m of read(f).matchAll(/class="logo__mark">([^<]*)</g)) for (const ch of m[1]) logo.add(ch);
  const sets = {
    'pretendard-gy': { src: 'node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2', chars: all, opts: { variationAxes: { wght: { min: 400, max: 700 } } } },
    'maruburi-300': { src: 'tools/fonts-src/MaruBuri-Light.ttf', chars: h1 },
    'maruburi-400': { src: 'tools/fonts-src/MaruBuri-Regular.ttf', chars: all },
    'maruburi-600': { src: 'tools/fonts-src/MaruBuri-SemiBold.ttf', chars: logo }
  };
  const subset = require('subset-font');
  const stampFile = rel('assets/fonts/fonts.stamp');
  const stamps = fs.existsSync(stampFile) ? JSON.parse(fs.readFileSync(stampFile, 'utf8')) : {};
  for (const [name, f] of Object.entries(sets)) {
    const chars = [...f.chars].sort().join('');
    const key = crypto.createHash('sha1').update(chars + JSON.stringify(f.opts || {})).digest('hex').slice(0, 12);
    const out = rel(`assets/fonts/${name}.woff2`);
    f.range = unicodeRange(chars);
    if (stamps[name] === key && fs.existsSync(out)) continue;
    if (!fs.existsSync(rel(f.src))) { console.warn(`  ! 글꼴 원본이 없습니다: ${f.src}`); continue; }
    const buf = await subset(fs.readFileSync(rel(f.src)), chars, Object.assign({ targetFormat: 'woff2' }, f.opts));
    fs.writeFileSync(out, buf);
    stamps[name] = key;
    console.log(`  ${name}: ${(buf.length / 1024).toFixed(0)}KB (${f.chars.size}자)`);
    changed.push(`assets/fonts/${name}.woff2`);
  }
  fs.writeFileSync(stampFile, JSON.stringify(stamps, null, 2));
  for (const old of ['maruburi.stamp']) if (fs.existsSync(rel('assets/fonts/' + old))) fs.unlinkSync(rel('assets/fonts/' + old));

  const face = (family, weight, file, range) =>
    `@font-face { font-family: '${family}'; font-style: normal; font-weight: ${weight}; font-display: swap; src: url('../assets/fonts/${file}.woff2') format('woff2')${range ? `; unicode-range: ${range}` : ''}; }`;
  const css = read('css/style.css').replace(/(\/\* @fonts \*\/)[\s\S]*?(\/\* @\/fonts \*\/)/, (m, a, b) => [
    a,
    face('Pretendard GY', '400 700', 'pretendard-gy', sets['pretendard-gy'].range),
    face('MaruBuri', 300, 'maruburi-300'),
    face('MaruBuri', 400, 'maruburi-400'),
    face('MaruBuri', 600, 'maruburi-600'),
    b
  ].join('\n'));
  write('css/style.css', css);
}

/* 여행지 색: data-dest="alps" 가 붙은 요소의 --tint 를 data.js 값으로 채웁니다 */
function tints() {
  const css = read('css/style.css').replace(/(\/\* @tints \*\/)[\s\S]*?(\/\* @\/tints \*\/)/, (m, a, b) =>
    [a].concat(GY.destinations.map(d => `[data-dest="${d.id}"] { --tint: ${d.tint}; }`), b).join('\n'));
  write('css/style.css', css);
}

/* ---------- 7. 점검 ---------- */
function check() {
  const problems = [];
  for (const f of fs.readdirSync(ROOT).filter(x => x.endsWith('.html'))) {
    const html = read(f);
    const refs = [...html.matchAll(/\b(?:href|src|poster)="([^"]+)"/g)].map(m => m[1])
      .concat([...html.matchAll(/\bsrcset="([^"]+)"/g)].flatMap(m => m[1].split(',').map(s => s.trim().split(' ')[0])));
    for (const r of refs) {
      if (/^(https?:|mailto:|tel:|#|data:|javascript:)/.test(r) || r.includes('{{')) continue;
      const target = r.split(/[?#]/)[0];
      if (target && !fs.existsSync(rel(decodeURI(target)))) problems.push(`${f}: 없는 파일 ${r}`);
      const hash = r.split('#')[1];
      if (hash && target && target.endsWith('.html') && fs.existsSync(rel(target))) {
        const t = read(target);
        if (!new RegExp(`id="${hash}"`).test(t)) problems.push(`${f}: ${target} 안에 #${hash} 가 없습니다`);
      }
    }
    for (const m of html.matchAll(/<img\b(?![^>]*\balt=)[^>]*>/g)) problems.push(`${f}: alt 없는 사진 ${m[0].slice(0, 80)}`);
  }
  return problems;
}

(async () => {
  tints();
  pages();
  await seoFiles();
  await fonts();
  const problems = check();
  console.log(changed.length ? '바뀐 파일:\n  ' + changed.join('\n  ') : '바뀐 파일 없음');
  if (problems.length) {
    console.log('\n확인이 필요한 곳:\n  ' + problems.join('\n  '));
    process.exitCode = 1;
  } else {
    console.log('\n링크와 대체 텍스트 점검: 문제 없음');
  }
})().catch(err => { console.error(err); process.exit(1); });
