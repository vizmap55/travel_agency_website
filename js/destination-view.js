/* =========================================================
   TRIP · 여행지 상세 페이지 마크업
   data.js 의 여행지 정보를 HTML 문자열로 바꾸는 함수만 둡니다.
   - npm run build 가 이 함수로 alps.html 같은 정적 페이지를 미리 만들고 (검색·공유용)
   - 브라우저에서는 data.js 가 바뀌었는데 아직 빌드하지 않았을 때 같은 함수로 다시 그립니다.
   날짜에 따라 달라지는 부분(출발 월, 출발일 표, 예약 카드 금액)은 destination.js 가 채웁니다.
   ========================================================= */
(function () {
  'use strict';
  var GY = window.GY;
  var esc = GY.esc;

  /* 마크업 형식을 바꾸면 이 숫자를 올립니다. 미리 만든 페이지와 다르면 브라우저가 다시 그립니다. */
  var VIEW_VERSION = 4;

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  }

  function media(name, alt, o) {
    o = o || {};
    var crop = o.crop;
    var style = crop ? ' style="--crop-pos:' + crop.pos + ';--crop-scale:' + crop.scale + '"' : '';
    return '<div class="' + o.cls + (crop ? ' crop' : '') + '"' + style + '>' +
      GY.imgTag(name, alt, { sizes: o.sizes, style: o.pos ? 'object-position:' + o.pos : '' }) + '</div>';
  }

  function sections(dest) {
    var list = [
      { id: 'overview', label: '여행 소개' },
      { id: 'itinerary', label: '일정' },
      { id: 'stays', label: '숙소' }
    ];
    (dest.extras || []).forEach(function (x, i) {
      if (i === 0) list.push({ id: 'extra-0', label: x.title.replace('에서 보내는 하루', '의 하루') });
    });
    list.push({ id: 'included', label: '포함 사항' }, { id: 'departures', label: '출발일·요금' });
    return list;
  }

  /* 첫 화면 영상(heroFilm): 사진을 먼저 보여 주고, 페이지를 다 받은 뒤 영상을 받아 사진 위로 서서히 겹칩니다.
     재생과 멈춤은 destination.js 의 initHeroFilm 이 맡습니다. 장식용이라 화면 낭독기에는 숨깁니다. */
  function heroFilm(f) {
    if (!f) return '';
    return '<video class="d-hero__video" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1" ' +
      'data-hero-video data-src="assets/video/' + f.video + '.mp4"></video>';
  }
  function hero(dest) {
    var f = dest.heroFilm;
    return '<section class="d-hero' + (f ? ' d-hero--film' : '') + '"' + (f ? ' data-hero-film' : '') + '>' +
      GY.imgTag(dest.hero, dest.heroAlt, {
        cls: 'd-hero__img', priority: true, sizes: '100vw',
        style: '--pos:' + dest.heroPos + ';--pos-m:' + (dest.heroPosM || dest.heroPos)
      }) + heroFilm(f) +
      '<div class="d-hero__inner container">' +
        '<nav class="breadcrumb" aria-label="현재 위치"><ol>' +
          '<li><a href="index.html">홈</a></li>' +
          '<li><a href="index.html#destinations">여행지</a></li>' +
          '<li aria-current="page">' + esc(dest.name) + '</li>' +
        '</ol></nav>' +
        GY.grainLabel(dest, 'd-hero__grain') +
        '<h1 class="d-hero__title">' + esc(dest.name) + '<span class="d-hero__days">' + dest.nights + '박 ' + dest.days + '일</span></h1>' +
        '<p class="d-hero__tagline">' + esc(dest.tagline) + '</p>' +
      '</div>' +
      (f ? '<button class="film__toggle d-hero__toggle" type="button" data-hero-toggle aria-label="배경 영상 멈추기" hidden>' + GY.icons.play + GY.icons.pause + '</button>' : '') +
      '</section>';
  }

  function facts(dest) {
    return '<div class="d-facts"><div class="container"><dl>' +
      '<div><dt>여행 기간</dt><dd>' + dest.nights + '박 ' + dest.days + '일</dd></div>' +
      '<div><dt>출발</dt><dd>' + esc(dest.departLabel) + '</dd></div>' +
      '<div><dt>인원</dt><dd>' + esc(dest.groupLabel) + '</dd></div>' +
      '<div><dt>항공</dt><dd>' + esc(dest.flight) + '</dd></div>' +
      '<div><dt>1인 요금 (2인 1실 기준)</dt><dd>' + GY.won(dest.priceFrom) + '부터</dd></div>' +
      '</dl></div></div>';
  }

  function subnav(dest) {
    return '<nav class="d-subnav" aria-label="여행지 안내"><div class="container"><div class="d-subnav__list">' +
      sections(dest).map(function (s) {
        return '<a class="d-subnav__link" href="#' + s.id + '">' + s.label + '</a>';
      }).join('') + '</div></div></nav>';
  }

  function overview(dest) {
    var g = GY.grains && GY.grains[dest.grain];
    var hl = dest.highlights.map(function (h) {
      var cls = 'highlight' + (h.img ? '' : ' highlight--text') + (h.tall || h.feature ? ' highlight--tall' : '') + (h.feature ? ' highlight--feature' : '');
      return '<article class="' + cls + '">' +
        (h.img ? media(h.img, h.alt, { cls: 'highlight__media', crop: h.crop, pos: h.pos, sizes: '(max-width: 720px) 100vw, (max-width: 1200px) 45vw, 400px' }) : '') +
        '<h3 class="highlight__title">' + esc(h.title) + '</h3>' +
        '<p class="highlight__text">' + esc(h.text) + '</p></article>';
    }).join('');
    return '<section class="d-section" id="overview" aria-labelledby="overview-title">' +
      '<h2 class="d-section__title" id="overview-title">여행 소개</h2>' +
      '<div class="d-intro">' + dest.intro.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
        (g ? '<p class="d-intro__grain" style="--tint:' + dest.tint + '">' + GY.mark(dest.grain) +
          '<span><strong>' + g.name + '</strong> ' + esc(g.text) + '</span></p>' : '') +
      '</div>' +
      (dest.film ? GY.filmTag(dest.film, 'd-film') : '') +
      '<div class="highlights">' + hl + '</div></section>';
  }

  function itinerary(dest) {
    var meals = ['조식', '중식', '석식'];
    var days = dest.itinerary.map(function (d, i) {
      var open = i < 2;
      var bodyId = 'day-' + (i + 1);
      return '<li class="itin__day">' +
        '<button class="itin__head" type="button" aria-expanded="' + open + '" aria-controls="' + bodyId + '">' +
          '<span class="itin__num">' + (i + 1) + '일차<small data-day-date="' + i + '"></small></span>' +
          '<span class="itin__title">' + esc(d.title) + '</span>' +
          '<span class="itin__route">' + esc(d.route) + '</span>' +
          '<span class="itin__icon">' + GY.icons.chevron + '</span>' +
        '</button>' +
        '<div class="itin__body" id="' + bodyId + '"' + (open ? '' : ' hidden') + '>' +
          '<p>' + esc(d.text) + '</p>' +
          '<dl class="itin__meta">' +
            '<div><dt>식사</dt><dd>' + d.meals.map(function (m, k) { return meals[k] + ' ' + esc(m); }).join(', ') + '</dd></div>' +
            (d.stay ? '<div><dt>숙소</dt><dd>' + esc(d.stay) + '</dd></div>' : '') +
          '</dl>' +
        '</div></li>';
    }).join('');
    return '<section class="d-section" id="itinerary" aria-labelledby="itinerary-title">' +
      '<h2 class="d-section__title" id="itinerary-title">일정</h2>' +
      '<div class="itin__toolbar"><p data-itin-note>출발일을 고르면 날짜가 함께 표시됩니다.</p>' +
      '<button type="button" data-itin-all>모두 펼치기</button></div>' +
      '<ol class="itin">' + days + '</ol></section>';
  }

  function stays(dest) {
    return '<section class="d-section" id="stays" aria-labelledby="stays-title">' +
      '<h2 class="d-section__title" id="stays-title">숙소</h2>' +
      '<div class="stays">' + dest.stays.map(function (s) {
        return '<article class="stay' + (s.img ? '' : ' stay--text') + '">' +
          (s.img ? media(s.img, s.alt, { cls: 'stay__media', crop: s.crop, sizes: '(max-width: 720px) 100vw, (max-width: 1200px) 45vw, 400px' }) : '') +
          '<h3 class="stay__name">' + esc(s.name) + (s.nights ? '<span class="stay__nights">' + s.nights + '</span>' : '') + '</h3>' +
          '<p class="stay__text">' + esc(s.text) + '</p></article>';
      }).join('') + '</div></section>';
  }

  function extras(dest) {
    return (dest.extras || []).map(function (x, i) {
      var body;
      if (x.type === 'timeline') {
        body = '<ol class="timeline">' + x.items.map(function (it) {
          return '<li class="timeline__item"><span class="timeline__time">' + it.time + '</span>' +
            '<div><p class="timeline__title">' + esc(it.title) + '</p><p class="timeline__text">' + esc(it.text) + '</p></div></li>';
        }).join('') + '</ol>';
      } else {
        body = '<ol class="course">' + x.items.map(function (it, k) {
          return '<li class="course__item"><span class="course__num">' + (k + 1) + '</span>' +
            '<p class="course__title">' + esc(it.title) + '</p><p class="course__text">' + esc(it.text) + '</p></li>';
        }).join('') + '</ol>';
      }
      return '<section class="d-section" id="extra-' + i + '" aria-labelledby="extra-' + i + '-title">' +
        '<h2 class="d-section__title" id="extra-' + i + '-title">' + esc(x.title) + '</h2>' +
        '<p class="d-section__lead">' + esc(x.lead) + '</p>' + body + '</section>';
    }).join('');
  }

  function included(dest) {
    function list(items, icon, cls) {
      return '<ul class="incl__list ' + cls + '">' + items.map(function (t) {
        return '<li>' + icon + '<span>' + esc(t) + '</span></li>';
      }).join('') + '</ul>';
    }
    return '<section class="d-section" id="included" aria-labelledby="included-title">' +
      '<h2 class="d-section__title" id="included-title">포함 사항</h2>' +
      '<div class="incl">' +
        '<div><h3 class="incl__title">요금에 포함</h3>' + list(dest.included, GY.icons.check, '') + '</div>' +
        '<div><h3 class="incl__title">요금에 포함되지 않음</h3>' + list(dest.excluded, GY.icons.minus, 'incl__list--out') + '</div>' +
      '</div></section>';
  }

  function departures(dest) {
    return '<section class="d-section" id="departures" aria-labelledby="departures-title">' +
      '<h2 class="d-section__title" id="departures-title">출발일·요금</h2>' +
      '<p class="d-section__lead">' + esc(dest.departLabel) + ' 출발합니다. 1인 요금은 2인 1실 기준이며 유류할증료와 세금을 포함합니다. 출발 ' + GY.BOOKING_CUTOFF + '일 전까지 예약할 수 있습니다.</p>' +
      '<div class="deps__months" role="group" aria-label="출발 월 선택" data-deps-months></div>' +
      '<div data-deps-table><p class="deps__empty">출발일 표를 불러오는 중입니다. 화면이 계속 비어 있으면 <a href="tel:' + GY.company.phone.replace(/\D/g, '') + '">' + GY.company.phone + '</a>으로 문의해 주세요.</p></div>' +
      '<p class="deps__note">' + (dest.privateTour
        ? '몰디브는 두 분만 따로 진행하며, 남은 수상 빌라 수를 표시합니다.'
        : '출발 확정은 최소 출발 인원 ' + dest.minDepart + '명이 모인 날짜입니다.') + '</p>' +
      '</section>';
  }

  function stepper(key, label, sub) {
    return '<div class="stepper-row">' +
      '<span class="stepper-row__label" id="lbl-' + key + '">' + label + '<small>' + sub + '</small></span>' +
      '<div class="stepper" data-stepper="' + key + '" role="group" aria-labelledby="lbl-' + key + '">' +
        '<button type="button" data-step="-1" aria-label="' + label + ' 한 명 빼기">−</button>' +
        '<output aria-live="polite">0</output>' +
        '<button type="button" data-step="1" aria-label="' + label + ' 한 명 더하기">+</button>' +
      '</div></div>';
  }

  function bookCard(dest) {
    var tel = GY.company.phone;
    return '<aside class="d-aside" aria-label="예약">' +
      '<div class="book-card">' +
        '<p class="book-card__from"><span>1인</span><strong data-bk-price>' + GY.won(dest.priceFrom) + '</strong><span data-bk-from>부터</span></p>' +
        '<p class="book-card__basis">2인 1실 기준, 유류할증료 포함</p>' +
        '<div class="field book-card__field">' +
          '<label class="field__label" for="bk-date">출발일</label>' +
          '<select class="select" id="bk-date"><option value="">출발일을 골라 주세요</option></select>' +
          '<div class="book-card__status" data-bk-status></div>' +
        '</div>' +
        '<div class="book-card__people">' +
          stepper('adults', '성인', '만 12세 이상') +
          stepper('children', '아동', '만 12세 미만, 성인 요금의 ' + Math.round(dest.childRate * 100) + '%') +
        '</div>' +
        '<dl class="book-card__total"><dt>총 금액</dt><dd data-bk-total></dd></dl>' +
        '<p class="book-card__deposit" data-bk-deposit></p>' +
        '<button class="btn btn--primary btn--block" type="button" data-bk-go>예약하기</button>' +
        '<p class="book-card__error" data-bk-error hidden></p>' +
        '<p class="book-card__help">상담이 먼저 필요하면 <a href="tel:' + tel.replace(/\D/g, '') + '">' + tel + '</a></p>' +
      '</div></aside>';
  }

  /* 여행지 카드 (다른 여행지, 404 페이지) */
  function cards(list, headingLevel) {
    var h = 'h' + (headingLevel || 3);
    return list.map(function (d) {
        return '<a class="dest-card" href="' + GY.destUrl(d.id) + '">' +
          '<div class="dest-card__media">' + GY.imgTag(d.card, d.cardAlt, { small: true, sizes: '(max-width: 720px) 100vw, 300px' }) + '</div>' +
          '<div class="dest-card__body">' +
            GY.grainLabel(d, 'dest-card__grain') +
            '<' + h + ' class="dest-card__name">' + esc(d.name) + '</' + h + '>' +
            '<p class="dest-card__area">' + esc(d.area) + '</p>' +
            '<p class="dest-card__text">' + esc(d.tagline) + '</p>' +
            '<p class="dest-card__price">' + d.nights + '박 ' + d.days + '일, 1인 ' + GY.won(d.priceFrom) + '부터</p>' +
          '</div></a>';
      }).join('');
  }

  function others(dest) {
    var list = GY.destinations.filter(function (d) { return d.id !== dest.id; });
    return '<section class="other section" aria-labelledby="other-title"><div class="container">' +
      '<header class="section-head"><h2 class="display-2" id="other-title">다른 여행지</h2></header>' +
      '<div class="other__list">' + cards(list) + '</div></div></section>';
  }

  function mbar() {
    return '<div class="mbar" data-mbar>' +
      '<div class="mbar__info"><span class="mbar__date" data-mbar-date>출발일을 골라 주세요</span>' +
      '<strong class="mbar__price" data-mbar-price></strong></div>' +
      '<button class="btn btn--primary" type="button" data-mbar-go>출발일 고르기</button></div>';
  }

  GY.view = {
    sections: sections,
    cards: cards,
    /* 미리 만든 페이지가 지금 데이터와 같은지 확인하는 값 */
    hash: function (dest) { return VIEW_VERSION + '-' + hash(JSON.stringify(dest) + JSON.stringify(GY.grains || {})); },
    page: function (dest) {
      return hero(dest) + facts(dest) + subnav(dest) +
        '<div class="container d-layout"><div class="d-main">' +
          overview(dest) + itinerary(dest) + stays(dest) + extras(dest) + included(dest) + departures(dest) +
        '</div>' + bookCard(dest) + '</div>' +
        others(dest) + mbar();
    }
  };
})();
