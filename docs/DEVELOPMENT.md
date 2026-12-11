# 개발 문서

구조, 내용 바꾸는 법, 실제 운영 전에 할 일을 정리했습니다. 프로젝트 소개는 [README](../README.md)에 있습니다.

## 페이지

| 파일 | 내용 |
| --- | --- |
| `index.html` | 메인: 히어로(다섯 곳 사진과 탭), 출발일 찾기, 소개와 다섯 가지 결, 여행지, 상담 신청 |
| `how.html` `reviews.html` `faq.html` | 상단 메뉴의 여행 방식, 후기, 자주 묻는 질문 |
| `alps.html` `maldives.html` `ryokan.html` `bali.html` `marrakesh.html` | 여행지 상세: 일정, 숙소, 포함 사항, 출발일·요금, 예약 카드. 첫 화면 사진 위로 영상이 겹쳐 재생됩니다 |
| `booking.html?id=alps` | 예약 4단계: 일정 확인 → 여행자 정보 → 약관 동의 → 예약 완료 |
| `reservation.html` | 예약 확인: 예약번호와 이름으로 조회, 상세 보기, 취소 |
| `privacy.html` `terms.html` | 개인정보 처리방침, 이용약관 |
| `404.html` | 없는 주소 안내 |

## 폴더

```
css/style.css          모든 스타일. 맨 위 :root 에 색·글꼴·간격 토큰
js/data.js             여행지, 회사 정보, 다섯 가지 결  ← 내용 수정은 대부분 여기서
js/images.js           사진·영상 목록 (npm run images 가 만듦)
js/common.js           날짜·금액 형식, 출발일 계산, 예약 저장, 헤더, 약관 대화상자, 영상
js/destination-view.js 여행지 상세 화면을 data.js 로 그리는 코드 (브라우저와 빌드가 함께 사용)
js/destination.js      여행지 상세의 날짜별 동작 (출발월, 인원, 예약 카드, 첫 화면 영상)
js/home.js, booking.js, reservation.js   각 페이지 동작
partials/              모든 페이지가 함께 쓰는 헤더와 푸터 원본
templates/             여행지 상세 페이지 원본
assets/img/            웹용 사진 (WebP, 큰 사진과 -sm 작은 사진)
assets/video/          웹용 영상(소리 트랙 없음)과 첫 장면 이미지
assets/fonts/          글꼴 (이 사이트에 쓰는 글자만 남긴 파일)과 라이선스
assets/og/             링크 공유용 이미지 (1200×630)
tools/                 사진 변환, 빌드, 미리보기 서버
tests/e2e.js           브라우저 자동 점검
docs/                  이 문서와 README 스크린샷
```

저장소에 올리지 않는 폴더 (`.gitignore`):

- `pictures/`: 원본 사진과 영상. `pictures/{여행지}/{웹에서 쓸 이름}.png` 형식입니다 (예: `pictures/alps/alps-fondue.png`, `pictures/bali/bali-market.mp4`).
- `tools/fonts-src/`: 마루 부리 원본 TTF (Light, Regular, SemiBold). [네이버 한글한글 아름답게](https://hangeul.naver.com)에서 받을 수 있습니다.
- `node_modules/`: `npm install`로 받습니다.

## 실행과 명령

- `index.html`을 브라우저로 바로 열어도 됩니다. 글꼴, 사진, 영상이 모두 폴더 안에 있습니다.
  - 이때 콘솔에 `site.webmanifest` 오류가 하나 보이는데, 브라우저가 file:// 에서 이 파일을 읽지 않기 때문입니다. 서버로 열면 사라집니다.
- Node.js 도구는 선택 사항입니다. 처음 한 번 `npm install`을 실행합니다.

| 명령 | 하는 일 |
| --- | --- |
| `npm run serve` | 미리보기 서버 (http://localhost:5173, gzip 압축과 404 처리) |
| `npm run build` | 헤더·푸터와 여행지 페이지를 만들고 깨진 링크와 대체 텍스트 누락을 점검합니다 |
| `npm test` | Chrome으로 모든 페이지와 예약 흐름을 자동 점검합니다 |
| `npm run images` | `pictures/`의 원본으로 웹용 사진(WebP), 소리를 뺀 영상, 공유 이미지를 만들고 `js/images.js`를 씁니다 |

`npm run build`가 하는 작업:

- `partials/`의 헤더·푸터를 모든 페이지에 넣습니다.
- `data.js`로 여행지 상세 페이지, 검색용 정보, 구조화 데이터, `sitemap.xml`을 만듭니다.
- 글꼴을 이 사이트에 쓰는 글자만 남기도록 다시 만듭니다 (`tools/fonts-src/`가 있을 때).

빌드가 고치는 부분은 HTML의 `<!-- @header -->` … `<!-- @/header -->`, CSS의 `/* @fonts */` … `/* @/fonts */`처럼 표시된 구역뿐입니다.
이 구역을 직접 고치면 다음 빌드 때 덮어쓰이니 원본(`partials/`, `templates/`, `data.js`)을 고치세요.

## 내용 바꾸기

- **요금, 일정, 숙소, 포함 사항**: `js/data.js`의 각 여행지 항목
- **출발 요일과 판매 월**: `weekdays`(0=일요일 … 6=토요일), `months`
- **성수기 추가 요금**: `peak` (예: `{ 7: 600000 }`은 7월 출발에 1인 60만 원 추가)
- **예약 마감 시점**: `js/common.js`의 `GY.BOOKING_CUTOFF`
- **회사 정보와 브랜드 이름**: `js/data.js`의 `GY.company`. 바꾼 뒤 `npm run build`
- **첫 화면 영상**: 여행지 항목의 `heroFilm: { video: 'alps-train', alt: '...' }`
  - 사진이 먼저 보이고, 페이지를 다 받은 뒤 영상을 받아 1.8초 동안 겹칩니다.
  - 움직임 줄이기·데이터 절약 설정이면 사진만 보여 주고, 오른쪽 아래 버튼으로 멈출 수 있습니다.
- **사진 교체**: `pictures/{여행지}/`의 원본을 같은 이름으로 바꾼 뒤 `npm run images` → `npm run build`
- **여행지 추가**:
  1. 원본을 `pictures/{아이디}/{아이디}-이름.png`(영상은 `.mp4`)로 넣고, `tools/images.js`의 `PHOTOS`, `VIDEOS`, `OG`에 이름을 더합니다.
  2. `npm run images`를 실행합니다. 영상의 소리 트랙은 여기서 빠집니다.
  3. `js/data.js`의 `GY.destinations`에 항목을 더합니다. 새 결이 필요하면 `GY.grains`에 이름을, `js/common.js`의 `GY.marks`에 48×48 선 그림을 더합니다.
  4. `npm run build`: 상세 페이지, 헤더·모바일 메뉴, 푸터, 여행지 색, sitemap이 자동으로 만들어집니다.
  5. 직접 고칠 곳: `index.html`의 히어로 사진·탭, 출발일 찾기 목록, 결 목록, 여행지 펼침면, 상담 신청 칩. `faq.html`, `terms.html`의 여행지별 규칙, `privacy.html`의 국외 이전 표.
  6. `tests/e2e.js`의 `DESTS`에 아이디를 더하고 `npm test`로 확인합니다.

## 알아 둘 점

- **소리 없음**: 사이트의 영상은 소리가 나지 않아야 합니다.
  - `npm run images`가 원본에서 소리 트랙을 뺍니다 (`tools/images.js`의 `muteVideo`). 화면은 다시 압축하지 않습니다.
  - `npm test`가 영상 파일에 소리 트랙이 없는지, 페이지의 모든 영상이 소리 끔 상태인지 확인합니다.
  - 영상을 `assets/video/`에 직접 넣지 말고 `pictures/`에 넣은 뒤 `npm run images`로 만드세요.
- **첫 화면 속도**: 화면 아래 구역은 스크롤해서 가까이 갈 때까지 그리지 않습니다 (`content-visibility`).
  - 메인 히어로 사진은 차례가 온 사진과 다음 사진만 받습니다 (`home.js`).
  - `#` 링크로 이동할 때는 `GY.renderAll()`이 먼저 모두 그린 뒤 이동합니다. 스크립트로 스크롤할 때도 먼저 부르세요.
- **글꼴**: Pretendard(길형진)와 마루 부리(네이버)는 SIL 오픈 폰트 라이선스 1.1입니다. 라이선스 사본은 `assets/fonts/OFL-*.txt`에 있습니다.
- **사진 크기**: 원본이 가로 1376px, 영상이 640px이라 아주 큰 화면에서는 조금 흐립니다.

## 실제 운영 전에 할 일

지금은 서버 없이 브라우저 안에서만 동작하는 시연용입니다.

- **자리표시 값** (`js/data.js`의 `GY.company`): `siteUrl`과 이메일, 사업자등록번호 등 `000` 번호, 보증보험 금액, 대표자, 주소. `siteUrl`을 바꾸면 canonical, 공유 미리보기, `sitemap.xml`, `robots.txt`에 반영됩니다.
- **예약과 상담 신청**은 `localStorage`에 저장됩니다. 서버에 저장하려면 `js/booking.js`의 `submit()`, `js/home.js`의 `initConsult()`, `js/reservation.js`를 고치세요.
- **남은 자리**: 출발일별 값은 시연용입니다. `js/common.js`의 `GY.getDepartures()`를 실제 재고 API로 바꿔야 합니다.
- **결제**: 하지 않습니다. 예약 후 담당자가 결제 링크를 보내는 흐름입니다.
- **예시 문구**: 요금, 일정, 후기, 회사 정보는 실제 내용이 아닙니다.
- **법률 검토**: 개인정보 처리방침과 이용약관은 초안입니다. 유의 사항과 취소 수수료 안내는 넣지 않았으니, 실제로 판매한다면 검토 때 함께 확인하세요.
