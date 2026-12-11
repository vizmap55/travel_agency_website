# TRIP · 소규모 여행사 웹사이트

한 시즌에 다섯 곳(스위스 알프스, 몰디브, 야마가타 료칸, 발리, 마라케시)만 판매하는 가상의 여행사 웹사이트입니다.
프레임워크 없이 HTML, CSS, JavaScript로 만들었고, 빌드 없이 `index.html`을 열기만 해도 동작합니다.

![메인 첫 화면](docs/screenshots/home.jpg)

![여행지 상세: 첫 화면 영상](docs/screenshots/destination.jpg)

![출발일·요금과 예약 카드](docs/screenshots/booking.png)

## 주요 기능

- **여행지 상세**: 제목이 있는 첫 화면 사진 위로 영상이 서서히 겹쳐 재생됩니다. 소리는 나지 않고, 움직임 줄이기 설정이면 사진만 보여 줍니다.
- **출발일과 요금**: 오늘 날짜를 기준으로 출발일 표를 만들고, 인원과 성수기 요금에 따라 총액을 계산합니다.
- **예약**: 4단계 예약과 예약 확인·취소. 브라우저의 `localStorage`에 저장합니다.
- **반응형과 접근성**: 모바일 메뉴, 키보드 조작, 스크린 리더용 설명. Lighthouse 접근성·권장사항·SEO 100점.
- **속도**: 사이트에 쓰는 글자만 남긴 글꼴, WebP 사진, 차례가 올 때 받는 히어로 사진.

## 실행

`index.html`을 브라우저로 엽니다. 미리보기 서버로 보려면:

```bash
npm install
npm run serve   # http://localhost:5173
```

| 명령 | 하는 일 |
| --- | --- |
| `npm run build` | 공통 헤더·푸터와 여행지 페이지를 데이터(`js/data.js`)로 만들고 링크를 점검합니다 |
| `npm test` | Chrome으로 모든 페이지와 예약 흐름을 자동 점검합니다 |

## 폴더 구조

```
├─ index.html  how.html  reviews.html  faq.html   메인과 메뉴 페이지
├─ alps.html … marrakesh.html                     여행지 상세 (빌드가 만듦)
├─ booking.html  reservation.html                 예약, 예약 확인
├─ css/          스타일
├─ js/           여행지 데이터(data.js)와 페이지별 동작
├─ partials/     공통 헤더·푸터
├─ templates/    여행지 상세 페이지 원본
├─ assets/       사진, 영상, 글꼴, 공유 이미지
├─ tools/        빌드, 이미지 변환, 미리보기 서버 (Node.js)
├─ tests/        브라우저 자동 점검
└─ docs/         개발 문서, 스크린샷
```

구조와 내용 바꾸는 법은 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)에 정리했습니다.

## 참고

- 가상의 여행사입니다. 요금, 일정, 후기, 회사 정보는 모두 예시입니다.
- 글꼴: [Pretendard](https://github.com/orioncactus/pretendard), 마루 부리(네이버). 둘 다 SIL 오픈 폰트 라이선스입니다.
