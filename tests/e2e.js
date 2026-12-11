/* =========================================================
   TRIP · 화면 동작 테스트: npm test
   설치된 Chrome을 띄워 실제 사용자처럼 클릭하고 결과를 확인합니다.
   Chrome 위치가 다르면 CHROME_PATH 환경 변수로 알려 주세요.
   ========================================================= */
const fs = require('fs');
const puppeteer = require('puppeteer-core');
const { start } = require('../tools/serve');

const CHROME = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium']
  .find(p => p && fs.existsSync(p));

let ROOT, browser, page, errors = [];
const results = [];
const wait = ms => new Promise(r => setTimeout(r, ms));
function assert(cond, msg) { if (!cond) throw new Error(msg); }
const text = sel => page.$eval(sel, e => e.textContent.trim());
/* 화면 아래 구역은 가까이 와야 그려지므로(content-visibility), 스크롤한 뒤 한 프레임 기다렸다가 누릅니다 */
async function click(sel) {
  await page.$eval(sel, el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.click(sel);
}
async function go(url, opts) {
  await page.goto(ROOT + url, Object.assign({ waitUntil: 'networkidle0' }, opts));
}
async function test(name, fn) {
  errors = [];
  try {
    await fn();
    assert(!errors.length, '콘솔 오류: ' + errors.join(' | '));
    results.push(['통과', name]);
    console.log('  ✓ ' + name);
  } catch (e) {
    results.push(['실패', name, e.message]);
    console.log('  ✗ ' + name + '\n      ' + e.message);
  }
}

const DESTS = ['alps', 'maldives', 'ryokan', 'bali', 'marrakesh'];
const PAGES = ['index.html', 'how.html', 'reviews.html', 'faq.html', ...DESTS.map(id => id + '.html'), 'booking.html?id=alps', 'booking.html?id=marrakesh', 'reservation.html', 'privacy.html', 'terms.html', '404.html'];

(async () => {
  if (!CHROME) { console.error('Chrome을 찾지 못했습니다. CHROME_PATH 를 지정해 주세요.'); process.exit(1); }
  const server = await start(0);
  ROOT = `http://localhost:${server.address().port}/`;
  browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--autoplay-policy=no-user-gesture-required'] });
  page = await browser.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push(m.text()); });
  page.on('dialog', d => d.accept());
  await page.setViewport({ width: 1440, height: 900 });
  console.log('TRIP 화면 테스트 (' + ROOT + ')\n');

  /* ---------- 모든 페이지 기본 점검 ---------- */
  for (const url of PAGES) {
    await test(`${url}: 제목·설명·h1·대체 텍스트·버튼 이름`, async () => {
      await go(url);
      const r = await page.evaluate(() => ({
        title: document.title,
        desc: (document.querySelector('meta[name=description]') || {}).content,
        h1: document.querySelectorAll('h1').length,
        noAlt: [...document.images].filter(i => !i.hasAttribute('alt')).length,
        noName: [...document.querySelectorAll('button, a[href]')].filter(b => {
          const vis = b.offsetParent !== null || getComputedStyle(b).position === 'fixed';
          return vis && !(b.textContent.trim() || b.getAttribute('aria-label') || b.querySelector('img[alt]:not([alt=""])'));
        }).length,
        lang: document.documentElement.lang
      }));
      assert(r.title && r.title.includes('TRIP'), '제목 없음');
      assert(r.desc && r.desc.length > 20, '설명 없음');
      assert(r.h1 === 1, 'h1 개수 ' + r.h1);
      assert(r.noAlt === 0, 'alt 없는 사진 ' + r.noAlt);
      assert(r.noName === 0, '이름 없는 버튼·링크 ' + r.noName);
      assert(r.lang === 'ko', 'lang 속성');
    });
  }

  await test('검색: canonical·공유 이미지·구조화 데이터', async () => {
    for (const url of ['index.html', 'alps.html', 'ryokan.html', 'bali.html', 'marrakesh.html']) {
      await go(url);
      const r = await page.evaluate(() => ({
        canonical: (document.querySelector('link[rel=canonical]') || {}).href,
        og: (document.querySelector('meta[property="og:image"]') || {}).content,
        ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => JSON.parse(s.textContent)['@type'])
      }));
      assert(/^https:\/\//.test(r.canonical), url + ' canonical');
      assert(/^https:\/\/.+\.jpg$/.test(r.og), url + ' og:image');
      assert(r.ld.length >= 1, url + ' JSON-LD');
      if (url !== 'index.html') assert(r.ld.includes('TouristTrip') && r.ld.includes('BreadcrumbList'), url + ' TouristTrip');
    }
    await go('booking.html?id=alps');
    assert(await page.$eval('meta[name=robots]', m => m.content.includes('noindex')), '예약 페이지 noindex');
  });

  /* ---------- 메인 ---------- */
  await test('메인: 출발일 찾기 → 여행지 출발일 표', async () => {
    await go('index.html');
    await page.select('#finder-dest', 'maldives');
    assert(await page.$eval('#finder-people option[value="1"]', o => o.disabled), '몰디브 1명이 막히지 않음');
    const month = await page.$eval('#finder-month option:nth-child(2)', o => o.value);
    await page.select('#finder-month', month);
    await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), page.click('.finder__submit')]);
    assert(page.url().includes('maldives.html?month=' + month), '주소 ' + page.url());
    assert(await page.$eval(`.month-chip[data-month="${month}"]`, b => b.getAttribute('aria-pressed') === 'true'), '고른 달이 선택되지 않음');
  });

  await test('메인: 상담 신청 확인과 접수', async () => {
    await go('index.html');
    await click('.consult__form button[type=submit]');
    const errs = await page.$$eval('.consult__form .field__error', es => es.filter(e => e.textContent).length);
    assert(errs >= 3, '빈 제출 오류 ' + errs);
    await page.type('#c-name', '김결');
    await page.type('#c-phone', '01012345678');
    await click('.consult__form input[name=agree]');
    await click('.consult__form button[type=submit]');
    assert((await text('[data-consult-msg]')).length > 10, '완료 문구 없음');
  });

  await test('메인: 히어로 탭과 자동 넘김 멈춤', async () => {
    await go('index.html');
    await page.click('.hero__tab[data-index="2"]');
    assert(await page.$eval('#hero-slide-2', s => s.classList.contains('is-active')), '료칸 사진으로 바뀌지 않음');
    assert((await page.$eval('[data-hero-link]', a => a.getAttribute('href'))) === 'ryokan.html', '버튼 링크');
    assert((await page.$$('.hero__tab')).length === 5 && (await page.$$('.hero__slide')).length === 5, '탭·사진 다섯 개');
    await page.click('.hero__tab[data-index="4"]');
    assert(await page.$eval('#hero-slide-4', s => s.classList.contains('is-active')), '마라케시 사진으로 바뀌지 않음');
    assert((await page.$eval('[data-hero-link]', a => a.getAttribute('href'))) === 'marrakesh.html', '마라케시 버튼 링크');
    await page.click('[data-hero-pause]');
    assert(await page.$eval('[data-hero]', h => h.classList.contains('is-paused')), '멈춤 안 됨');
  });

  await test('메인: 다섯 여행지가 모두 있고, 일정표 사이의 시간 구역은 없음', async () => {
    await go('index.html');
    const r = await page.evaluate(() => ({
      moments: !!document.querySelector('.moments, [data-track]') || document.body.innerText.includes('일정표 사이의 시간'),
      spreads: [...document.querySelectorAll('.spread')].map(a => a.dataset.dest),
      finder: [...document.querySelectorAll('#finder-dest option')].map(o => o.value),
      grains: [...document.querySelectorAll('.grain')].map(g => g.dataset.dest),
      menu: [...document.querySelectorAll('.gnb__card')].map(a => a.getAttribute('href')),
      emptyMarks: [...document.querySelectorAll('svg.mark')].filter(m => !m.querySelector('path')).length
    }));
    const all = ['alps', 'maldives', 'ryokan', 'bali', 'marrakesh'];
    assert(!r.moments, '일정표 사이의 시간이 남음');
    for (const k of ['spreads', 'finder', 'grains']) assert(r[k].join() === all.join(), k + ' ' + r[k].join());
    assert(r.menu.join() === all.map(id => id + '.html').join(), '여행지 메뉴 ' + r.menu.join());
    assert(r.emptyMarks === 0, '그림 없는 결 표식 ' + r.emptyMarks);
  });

  await test('#링크 이동: 미뤄 둔 구역이 있어도 정확한 위치에 도착', async () => {
    const landed = async id => {
      await wait(1800);
      return page.$eval('#' + id, el => Math.round(el.getBoundingClientRect().top));
    };
    await go('index.html');
    await page.click('.site-header__util a[href="#consult"]');
    let top = await landed('consult');
    assert(top >= 0 && top < 140, '상담 신청 위치 ' + top);
    await go('ryokan.html');
    await page.click('.d-subnav__link[href="#included"]');
    top = await landed('included');
    assert(top >= 0 && top < 200, '포함 사항 위치 ' + top);
    await go('ryokan.html?month=2027-03#departures');
    top = await landed('departures');
    assert(top >= 0 && top < 200, '주소의 #departures 위치 ' + top);
  });

  await test('메뉴: 여행 방식·후기·자주 묻는 질문은 각각 따로 된 페이지', async () => {
    await go('index.html');
    for (const id of ['how', 'reviews', 'faq']) assert(!(await page.$('#' + id + ', .' + id + '.section')), '메인에 남은 구역 ' + id);
    for (const [label, file, h1] of [['여행 방식', 'how.html', 'TRIP이 여행을'], ['후기', 'reviews.html', '다녀온 분들의 이야기'], ['자주 묻는 질문', 'faq.html', '자주 묻는 질문']]) {
      await go('index.html');
      await page.$$eval('.gnb__link', (as, label) => as.find(a => a.textContent.trim() === label).click(), label);
      await page.waitForFunction(f => location.pathname.endsWith('/' + f), {}, file);
      assert((await text('h1')).replace(/\s+/g, ' ').includes(h1), file + ' 제목');
      assert(await page.$eval('.gnb__link[aria-current="page"]', a => a.textContent.trim()) === label, file + ' 현재 메뉴 표시');
    }
  });

  await test('브랜드: 로고와 회사 이름이 TRIP', async () => {
    for (const url of ['index.html', 'terms.html', 'privacy.html', 'alps.html']) {
      await go(url);
      const r = await page.evaluate(() => ({ logo: document.querySelector('.logo__mark').textContent, body: document.body.innerText }));
      assert(r.logo === 'TRIP', url + ' 로고 ' + r.logo);
      assert(!/결 ?트래블|gyeol/i.test(r.body), url + ' 예전 브랜드 이름이 남음');
    }
  });

  await test('유의 사항·취소 수수료: 사이트 어디에도 없음', async () => {
    for (const url of ['index.html', 'how.html', 'reviews.html', 'faq.html', ...DESTS.map(id => id + '.html'), 'terms.html', 'booking.html?id=alps']) {
      await go(url);
      const body = await page.evaluate(() => { document.querySelectorAll('details').forEach(d => { d.open = true; }); return document.body.innerText; });
      assert(!/수수료|유의 사항/.test(body), url + ' 문구가 남음');
    }
    assert(!(await page.$('#notes')), '#notes 구역');
  });

  await test('여행지: 다섯 곳 모두 첫 화면 사진 위로 영상이 겹쳐 재생', async () => {
    const want = { alps: 'alps-train', maldives: 'maldives-manta', ryokan: 'ryokan-street', bali: 'bali-market', marrakesh: 'marrakesh-palace' };
    for (const id of DESTS) {
      await go(id + '.html');
      await page.waitForFunction(() => document.querySelector('.d-hero').classList.contains('is-live'), { timeout: 10000 });
      const r = await page.$eval('.d-hero', h => {
        const v = h.querySelector('video');
        return { playing: h.classList.contains('is-playing'), muted: v.muted, src: v.getAttribute('src'), h1: !!h.querySelector('h1'), inline: document.querySelectorAll('.d-film').length };
      });
      assert(r.playing && r.muted && r.h1, id + ' 재생·소리 끔·제목 ' + JSON.stringify(r));
      assert(r.src === 'assets/video/' + want[id] + '.mp4', id + ' 영상 ' + r.src);
      assert(r.inline === 0, id + ' 본문에 같은 영상이 또 있음');
    }
  });

  await test('첫 화면 영상: 버튼으로 멈춤과 다시 재생', async () => {
    await go('ryokan.html');
    await page.waitForFunction(() => document.querySelector('.d-hero').classList.contains('is-live'), { timeout: 10000 });
    await page.click('[data-hero-toggle]');
    await wait(200);
    assert(await page.$eval('.d-hero video', v => v.paused), '멈추지 않음');
    assert((await page.$eval('[data-hero-toggle]', b => b.getAttribute('aria-label'))) === '배경 영상 재생', '버튼 이름');
    await page.click('[data-hero-toggle]');
    await wait(300);
    assert(!(await page.$eval('.d-hero video', v => v.paused)), '다시 재생되지 않음');
    assert((await page.$eval('[data-hero-toggle]', b => b.getAttribute('aria-label'))) === '배경 영상 멈추기', '버튼 이름 2');
  });

  await test('모바일 메뉴: 열기와 Esc 닫기', async () => {
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await go('index.html');
    await page.click('.menu-toggle');
    assert(!(await page.$eval('#mobile-menu', m => m.hidden)), '메뉴가 열리지 않음');
    await page.keyboard.press('Escape');
    assert(await page.$eval('#mobile-menu', m => m.hidden), 'Esc로 닫히지 않음');
    await page.setViewport({ width: 1440, height: 900 });
  });

  /* 웹사이트에서는 소리가 나면 안 됩니다: 파일에 소리 트랙이 없고, 화면의 모든 영상이 소리 끔 상태인지 확인 */
  await test('영상: 소리 트랙 없음, 모든 영상 소리 끔', async () => {
    const dir = require('path').join(__dirname, '../assets/video');
    const handlers = file => {
      const b = fs.readFileSync(file), found = [];
      const walk = (s, e) => {
        for (let p = s; p + 8 <= e;) {
          let size = b.readUInt32BE(p), h = 8;
          const type = b.toString('latin1', p + 4, p + 8);
          if (size === 1) { size = Number(b.readBigUInt64BE(p + 8)); h = 16; }
          if (size === 0) size = e - p;
          if (size < 8) break;
          if (['moov', 'trak', 'mdia'].includes(type)) walk(p + h, p + size);
          if (type === 'hdlr') found.push(b.toString('latin1', p + h + 8, p + h + 12));
          p += size;
        }
      };
      walk(0, b.length);
      return found;
    };
    const mp4s = fs.readdirSync(dir).filter(f => f.endsWith('.mp4'));
    assert(mp4s.length >= 5, '영상 파일 수 ' + mp4s.length);
    for (const f of mp4s) {
      const h = handlers(require('path').join(dir, f));
      assert(h.includes('vide') && !h.includes('soun'), f + ' 트랙: ' + h.join(','));
    }
    for (const url of ['index.html', ...DESTS.map(id => id + '.html')]) {
      await go(url);
      const loud = await page.$$eval('video', vs => vs.filter(v => !v.muted || v.controls).length);
      assert(loud === 0, url + ' 소리 켜진 영상 ' + loud);
    }
  });

  await test('영상: 움직임 줄이기 설정이면 자동 재생하지 않음', async () => {
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    for (const id of ['alps', 'bali']) {
      await go(id + '.html');
      await wait(1500);
      const r = await page.$eval('.d-hero', h => ({ src: h.querySelector('video').getAttribute('src'), live: h.classList.contains('is-live') }));
      assert(!r.src && !r.live, id + ' 첫 화면 영상을 받음 ' + JSON.stringify(r));
    }
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
  });

  /* ---------- 여행지 ---------- */
  await test('여행지: 미리 만든 페이지가 지금 데이터와 같음', async () => {
    for (const id of DESTS) {
      await go(id + '.html');
      const same = await page.evaluate(() => {
        const main = document.querySelector('[data-destination]');
        return main.dataset.view === GY.view.hash(GY.findDestination(main.dataset.destination));
      });
      assert(same, id + '.html 이 data.js 와 다릅니다. npm run build 를 실행하세요.');
    }
  });

  await test('예약: 여행지 없이 들어오면 안내만 보이고, 있으면 단계와 양식', async () => {
    const state = () => page.evaluate(() => {
      const shown = el => !!el && el.getClientRects().length > 0;
      return { steps: shown(document.querySelector('.steps')), empty: shown(document.querySelector('.bk-empty')),
        form: !!document.querySelector('.bk-main.is-ready') };
    });
    for (const url of ['booking.html', 'booking.html?id=nope']) {
      await go(url);
      const s = await state();
      assert(!s.steps && s.empty && !s.form, url + ' ' + JSON.stringify(s));
    }
    await go('booking.html?id=ryokan');
    const s = await state();
    assert(s.steps && !s.empty && s.form, 'ryokan ' + JSON.stringify(s));
  });

  let reservationNo;
  await test('예약: 출발일 선택부터 예약 완료까지', async () => {
    await go('alps.html');
    await page.click('[data-bk-go]');
    assert(!(await page.$eval('[data-bk-error]', e => e.hidden)), '날짜 없이 예약하기 오류 없음');
    const date = await page.$eval('.dep-select:not([disabled])', b => b.dataset.date);
    await click(`.dep-select[data-date="${date}"]`);
    assert((await text('[data-day-date="0"]')).length > 0, '일정에 날짜 표시 안 됨');
    await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), page.click('[data-bk-go]')]);
    assert(page.url().includes('booking.html?id=alps&date=' + date), '예약 페이지 주소');

    await page.click('[data-next]');
    await page.waitForSelector('#c-name');
    await page.click('[data-next]');
    assert(await page.$$eval('.field__error', es => es.filter(e => e.textContent).length) > 3, '2단계 빈 제출 오류');
    await page.type('#c-name', '김결');
    await page.type('#c-phone', '01012345678');
    await page.type('#c-email', 'gyeol@example.com');
    await page.click('[data-copy-contact]');
    const n = await page.$$eval('[data-traveler]', x => x.length);
    for (let i = 0; i < n; i++) {
      if (i > 0) await page.type(`#t${i}-nameKo`, '이도윤');
      await page.type(`#t${i}-lastEn`, i ? 'lee' : 'kim');
      await page.type(`#t${i}-firstEn`, i ? 'do yun' : 'gyeol');
      await page.$eval(`#t${i}-birth`, el => { el.value = '1988-04-12'; });
      await page.click(`[name="t${i}-gender"][value="${i ? '남' : '여'}"]`);
    }
    assert((await page.$eval('#t0-firstEn', e => e.value)) === 'GYEOL', '영문 대문자 변환');
    await page.click('[data-next]');

    await page.waitForSelector('[data-agree-all]');
    await page.click('[data-next]');
    assert((await text('[data-agree-error]')).length > 0, '약관 미동의 오류');
    await page.click('[data-agree-all]');
    await page.click('[data-next]');
    await page.waitForSelector('.complete__no strong');
    reservationNo = await text('.complete__no strong');
    assert(/^TR\d{6}-\d{4}$/.test(reservationNo), '예약번호 ' + reservationNo);
  });

  await test('예약 확인: 취소, 이름 확인 조회', async () => {
    assert(reservationNo, '앞 테스트의 예약번호 없음');
    await go('reservation.html');
    await page.click(`[data-open="${reservationNo}"]`);
    await page.waitForSelector('#res-title');
    await page.click('[data-cancel]');
    await page.waitForSelector('#cancel-dialog[open]');
    await page.click('#cancel-dialog [data-confirm]');
    assert((await text('.res-detail__top .badge')) === '취소 완료', '취소 상태');
    await go('reservation.html');
    await page.type('#l-no', reservationNo.toLowerCase());
    await page.type('#l-name', '다른사람');
    await page.click('[data-lookup] button[type=submit]');
    assert(!(await page.$eval('[data-lookup-error]', e => e.hidden)), '이름 불일치 오류');
    await page.$eval('#l-name', e => { e.value = ''; });
    await page.type('#l-name', '김결');
    await page.click('[data-lookup] button[type=submit]');
    await page.waitForSelector('#res-title');
  });

  await test('혼자 여행: 1인 1실 요금 자동 포함', async () => {
    await go('booking.html?id=ryokan&adults=1');
    assert((await text('[data-stepper="singles"] output')) === '1', '1인 1실 1');
    assert(await page.$eval('[data-stepper="singles"] [data-step="-1"]', b => b.disabled), '빼기 버튼이 막히지 않음');
    await go('ryokan.html?adults=1');
    assert((await text('[data-bk-deposit]')).includes('1인 1실'), '상세 페이지 안내 문구');
  });

  await test('약관 페이지: 목차 링크', async () => {
    await go('terms.html');
    assert(!(await page.$('#cancel')), '취소 수수료 구역이 남음');
    const broken = await page.$$eval('.doc__toc a', as => as.filter(a => !document.querySelector(a.getAttribute('href'))).length);
    assert(broken === 0, '목차 링크');
  });

  await browser.close();
  server.close();
  const failed = results.filter(r => r[0] === '실패');
  console.log(`\n${results.length}개 중 ${results.length - failed.length}개 통과` + (failed.length ? `, ${failed.length}개 실패` : ''));
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
