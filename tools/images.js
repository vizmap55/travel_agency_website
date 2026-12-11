/* =========================================================
   이미지 변환: npm run images
   - 원본 PNG(pictures/{여행지}/{이름}.png)를 웹용 WebP 두 크기로 변환
       assets/img/{이름}.webp      원본 크기
       assets/img/{이름}-sm.webp   긴 변 760px
   - 사진마다 크기와 대표 색을 js/images.js 에 기록 (로딩 중 바탕색, srcset 크기)
   - 링크 공유용 이미지 1200×630 JPEG를 assets/og/ 에 생성
   - 영상(mp4)은 소리 트랙을 빼고 assets/video/ 에 저장한 뒤 첫 장면을 포스터(WebP)로 저장
     (웹사이트에서는 소리가 나면 안 되므로 소리 트랙 자체를 없앱니다.
      화면 데이터는 다시 압축하지 않고 그대로 옮겨 화질은 원본과 같습니다. ffmpeg-static 필요)
     (포스터는 설치된 Chrome으로 첫 프레임을 읽어 만듭니다. Chrome이 없으면 건너뜀)
   새 사진은 pictures/{여행지}/ 에 웹에서 쓸 이름(예: alps-fondue.png)으로 넣고,
   아래 PHOTOS(영상은 VIDEOS)에 그 이름을 더한 뒤 다시 실행합니다.
   원본 폴더(pictures/)는 용량이 커서 저장소에 올리지 않습니다. 만든 결과물은 assets/ 에 들어 있습니다.
   ========================================================= */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'assets/img');
const OG_OUT = path.join(ROOT, 'assets/og');
const SMALL = 760;

/* 사진: 웹에서 쓸 이름. 원본은 pictures/{여행지}/{이름}.png 이고, 여행지 폴더는 이름의 앞부분(alps-…)입니다. */
const PHOTOS = [
  'alps-chalet-exterior', 'alps-matterhorn-reflection', 'alps-train-window', 'alps-fondue', 'alps-meadow-path', 'alps-lauterbrunnen', 'alps-chalet-room', 'alps-aletsch-glacier',
  'maldives-villa-bedroom', 'maldives-aerial', 'maldives-breakfast', 'maldives-old-friday-mosque', 'maldives-dhoni-sunset', 'maldives-manta', 'maldives-arrival-pier-a', 'maldives-arrival-pier-b', 'maldives-sandbar',
  'ryokan-village-street', 'ryokan-kaiseki', 'ryokan-garden-room', 'ryokan-rock-bath', 'ryokan-dusk-street', 'ryokan-waterfall', 'ryokan-stone-bridge', 'ryokan-yubatake',
  'bali-villa-pool-room', 'bali-rice-terrace', 'bali-nasi-campur', 'bali-batik-market', 'bali-villa-gate', 'bali-tanah-lot', 'bali-ulun-danu', 'bali-jungle-waterfall',
  'marrakesh-brass-artisan', 'marrakesh-riad-room', 'marrakesh-jemaa-dusk', 'marrakesh-riad-courtyard', 'marrakesh-majorelle', 'marrakesh-bahia-palace', 'marrakesh-tagine', 'marrakesh-atlas-village'
];

/* 영상에서 화면 트랙만 남깁니다: 소리(-an)·자막·데이터 트랙을 빼고, 화면은 다시 압축하지 않고 복사(-c:v copy).
   faststart: 재생 정보를 파일 앞에 두어 다 받기 전에도 재생을 시작합니다. */
function muteVideo(src, out) {
  let ffmpeg;
  try { ffmpeg = require('ffmpeg-static'); } catch (e) { ffmpeg = null; }
  if (!ffmpeg || !fs.existsSync(ffmpeg)) {
    throw new Error('영상 변환에 ffmpeg-static이 필요합니다. npm install 을 먼저 실행하세요.');
  }
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', src,
    '-map', '0:v:0', '-c:v', 'copy', '-an', '-sn', '-dn', '-movflags', '+faststart', out]);
}

/* 영상: 원본은 pictures/{여행지}/{이름}.mp4 */
const VIDEOS = [
  'alps-train',
  'maldives-manta',
  'ryokan-street',
  'bali-market',
  'marrakesh-palace'
];

/* 링크 공유 이미지: [파일 이름, 사진, 자를 위치] */
const OG = [
  ['og-main', 'alps-matterhorn-reflection', 'centre'],
  ['og-alps', 'alps-matterhorn-reflection', 'centre'],
  ['og-maldives', 'maldives-aerial', 'centre'],
  ['og-ryokan', 'ryokan-dusk-street', 'centre'],
  ['og-bali', 'bali-ulun-danu', 'centre'],
  ['og-marrakesh', 'marrakesh-jemaa-dusk', 'centre']
];

function findSource(name, ext) {
  const file = path.join(ROOT, 'pictures', name.split('-')[0], `${name}.${ext}`);
  if (!fs.existsSync(file)) throw new Error(`원본이 없습니다: ${path.relative(ROOT, file)}\n원본 사진과 영상은 저장소에 들어 있지 않습니다. pictures/ 에 넣은 뒤 다시 실행하세요.`);
  return file;
}

/* 영상 첫 프레임 → WebP 포스터. Blob URL로 읽어 캔버스 보안 제한을 피합니다. */
async function grabPosters(list) {
  let puppeteer;
  try { puppeteer = require('puppeteer-core'); } catch { return console.warn('puppeteer-core 없음: 포스터를 건너뜁니다.'); }
  const chrome = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(p => p && fs.existsSync(p));
  if (!chrome) return console.warn('Chrome을 찾지 못했습니다(CHROME_PATH 지정 가능): 포스터를 건너뜁니다.');
  const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new' });
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><title>poster</title>');
    for (const { src, name } of list) {
      const b64 = fs.readFileSync(src).toString('base64');
      const jpeg = await page.evaluate(b64 => new Promise((resolve, reject) => {
        const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
        const v = document.createElement('video');
        v.muted = true; v.preload = 'auto';
        v.src = URL.createObjectURL(new Blob([bytes], { type: 'video/mp4' }));
        v.onerror = () => reject(new Error('영상을 읽지 못했습니다'));
        v.onloadeddata = () => { v.currentTime = 0.01; };
        v.onseeked = () => {
          const c = document.createElement('canvas');
          c.width = v.videoWidth; c.height = v.videoHeight;
          c.getContext('2d').drawImage(v, 0, 0);
          resolve({ data: c.toDataURL('image/png'), w: v.videoWidth, h: v.videoHeight, d: v.duration });
        };
      }), b64);
      await sharp(Buffer.from(jpeg.data.split(',')[1], 'base64')).webp({ quality: 80 }).toFile(path.join(VIDEO_OUT, `${name}.webp`));
      Object.assign(videoManifest[name], { w: jpeg.w, h: jpeg.h, duration: +jpeg.d.toFixed(1) });
    }
  } finally { await browser.close(); }
}
const VIDEO_OUT = path.join(ROOT, 'assets/video');
const videoManifest = {};

const hex = c => '#' + [c.r, c.g, c.b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(OG_OUT, { recursive: true });
  const manifest = {};
  const sourceOf = {};

  for (const name of PHOTOS) {
    const src = findSource(name, 'png');
    sourceOf[name] = src;
    const meta = await sharp(src).metadata();
    /* 대표 색: 사진 전체의 평균색(1×1로 줄인 값). 로딩 중 바탕색으로 씁니다. */
    const { data: avg } = await sharp(src).resize(1, 1, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const dominant = { r: avg[0], g: avg[1], b: avg[2] };
    await sharp(src).webp({ quality: 82, effort: 6 }).toFile(path.join(OUT, `${name}.webp`));
    const small = await sharp(src)
      .resize({ width: meta.width >= meta.height ? SMALL : undefined, height: meta.height > meta.width ? SMALL : undefined })
      .webp({ quality: 80, effort: 6 })
      .toFile(path.join(OUT, `${name}-sm.webp`));
    manifest[name] = { w: meta.width, h: meta.height, sw: small.width, sh: small.height, color: hex(dominant) };
    console.log(`${name.padEnd(30)} ${meta.width}×${meta.height}  ${manifest[name].color}`);
  }

  for (const [file, name, position] of OG) {
    await sharp(sourceOf[name]).resize(1200, 630, { fit: 'cover', position }).jpeg({ quality: 82, mozjpeg: true })
      .toFile(path.join(OG_OUT, `${file}.jpg`));
  }

  fs.mkdirSync(VIDEO_OUT, { recursive: true });
  const posters = [];
  for (const name of VIDEOS) {
    const src = findSource(name, 'mp4');
    const out = path.join(VIDEO_OUT, `${name}.mp4`);
    muteVideo(src, out);
    videoManifest[name] = { bytes: fs.statSync(out).size };
    posters.push({ src, name });
  }
  await grabPosters(posters);
  for (const [name, v] of Object.entries(videoManifest)) {
    console.log(`video ${name.padEnd(24)} ${v.w || '?'}×${v.h || '?'}  ${(v.bytes / 1e6).toFixed(1)}MB`);
  }

  const js = '/* npm run images 가 만드는 파일입니다. 직접 고치지 마세요. */\n' +
    'window.GY = window.GY || {};\n' +
    'GY.images = ' + JSON.stringify(manifest, null, 2) + ';\n' +
    'GY.videos = ' + JSON.stringify(videoManifest, null, 2) + ';\n';
  fs.writeFileSync(path.join(ROOT, 'js/images.js'), js);
  console.log(`\n사진 ${PHOTOS.length}장, 영상 ${VIDEOS.length}개, 공유 이미지 ${OG.length}장을 만들었습니다.`);
})().catch(err => { console.error(err.message); process.exit(1); });
