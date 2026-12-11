/* =========================================================
   TRIP · 공통 스크립트
   형식 변환, 사진·영상 태그, 출발일 계산, 예약 저장소, 헤더·메뉴·대화상자
   tools/build.js 도 이 파일을 읽어 정적 페이지를 만듭니다.
   그래서 파일을 읽는 순간에는 화면(DOM)을 건드리지 않습니다.
   ========================================================= */
(function () {
  'use strict';
  var GY = window.GY;

  /* ---------- 형식 ---------- */
  GY.WEEK = ['일', '월', '화', '수', '목', '금', '토'];

  GY.img = function (name, small) {
    return 'assets/img/' + name + (small ? '-sm' : '') + '.webp';
  };

  /* 여행지 상세 페이지 주소 */
  GY.destUrl = function (id) { return id + '.html'; };

  /* 사진 태그: 두 가지 크기(srcset), 원본 비율(width/height), 로딩 전 바탕색을 함께 씁니다.
     o.sizes  화면에서 차지하는 너비 (기본 100vw)
     o.cls, o.style, o.priority(첫 화면 사진), o.small(작은 파일을 기본으로) */
  GY.imgTag = function (name, alt, o) {
    o = o || {};
    var m = (GY.images || {})[name];
    var a = [];
    if (o.cls) a.push('class="' + o.cls + '"');
    a.push('src="' + GY.img(name, o.small) + '"');
    if (m) {
      a.push('srcset="' + GY.img(name, true) + ' ' + m.sw + 'w, ' + GY.img(name) + ' ' + m.w + 'w"');
      a.push('sizes="' + (o.sizes || '100vw') + '"');
      a.push('width="' + (o.small ? m.sw : m.w) + '" height="' + (o.small ? m.sh : m.h) + '"');
    }
    a.push('alt="' + GY.esc(alt || '') + '"');
    a.push(o.priority ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"');
    var style = (m ? 'background-color:' + m.color + ';' : '') + (o.style || '');
    if (style) a.push('style="' + style + '"');
    return '<img ' + a.join(' ') + '>';
  };

  /* 다섯 가지 결 표식 (48×48, 선 그림). 색은 글자색(currentColor)을 따릅니다. */
  GY.marks = {
    wind: '<path d="M6 17h21a5 5 0 1 0-5-5"/><path d="M6 25h31a5 5 0 1 1-5 5"/><path d="M12 33h13"/>',
    water: '<path d="M6 17c4-4 8-4 12 0s8 4 12 0 8-4 12 0"/><path d="M6 25c4-4 8-4 12 0s8 4 12 0 8-4 12 0"/><path d="M6 33c4-4 8-4 12 0s8 4 12 0 8-4 12 0"/>',
    wood: '<path d="M8 37c0-13 7-25 16-25s16 12 16 25"/><path d="M15 37c0-8 4-17 9-17s9 9 9 17"/><path d="M21 37c0-4 1.5-9 3-9s3 5 3 9"/>',
    /* 숨결: 논과 사원 위로 비스듬히 오르는 세 줄기 */
    breath: '<path d="M10 40c-4-5 2-9 6-12s6-9 2-13"/><path d="M22 40c-4-5 2-9 6-12s6-9 2-13"/><path d="M34 40c-4-5 2-9 6-12s6-9 2-13"/>',
    /* 흙결: 엇갈려 쌓은 흙벽돌 */
    earth: '<path d="M6 14h36M6 24h36M6 34h36"/><path d="M17 14v10M31 14v10"/><path d="M10 24v10M24 24v10M38 24v10"/>'
  };
  GY.mark = function (key, cls) {
    return '<svg class="mark' + (cls ? ' ' + cls : '') + '" data-mark="' + key + '" viewBox="0 0 48 48" aria-hidden="true">' + (GY.marks[key] || '') + '</svg>';
  };
  /* 여행지의 결 이름표: 표식 + 바람결 */
  GY.grainLabel = function (dest, cls) {
    var g = GY.grains && GY.grains[dest.grain];
    if (!g) return '';
    return '<span class="grain-label' + (cls ? ' ' + cls : '') + '" style="--tint:' + dest.tint + '">' + GY.mark(dest.grain) + g.name + '</span>';
  };

  /* 짧은 영상: 소리 없이 반복, 화면에 보일 때만 재생합니다(initFilms). */
  GY.filmTag = function (f, cls) {
    var v = (GY.videos || {})[f.video] || {};
    var base = 'assets/video/' + f.video;
    return '<figure class="film' + (cls ? ' ' + cls : '') + '" data-film>' +
      '<div class="film__frame">' +
        '<video class="film__video" muted loop playsinline preload="none" data-poster="' + base + '.webp"' +
          (v.w ? ' width="' + v.w + '" height="' + v.h + '"' : '') + ' aria-label="' + GY.esc(f.alt) + '">' +
          '<source src="' + base + '.mp4" type="video/mp4"></video>' +
        '<button class="film__toggle" type="button" data-film-toggle aria-label="영상 재생">' + GY.icons.play + GY.icons.pause + '</button>' +
      '</div>' +
      (f.caption ? '<figcaption class="film__cap"><span>' + GY.esc(f.caption) + '</span>' +
        '<span class="film__meta">' + (v.duration ? Math.round(v.duration) + '초 · ' : '') + '소리 없음</span></figcaption>' : '') +
      '</figure>';
  };

  GY.won = function (n) {
    return Number(n || 0).toLocaleString('ko-KR') + '원';
  };

  GY.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  /* 01012345678 → 010-1234-5678 */
  GY.formatPhone = function (v) {
    var d = String(v).replace(/\D/g, '').slice(0, 11);
    if (d.length < 4) return d;
    if (d.length < 8) return d.slice(0, 3) + '-' + d.slice(3);
    if (d.length === 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  };
  GY.isMobile = function (v) {
    return /^01[016789]\d{7,8}$/.test(String(v).replace(/\D/g, ''));
  };

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  GY.toISO = function (d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  };
  GY.parseISO = function (s) {
    var p = String(s || '').split('-');
    if (p.length !== 3) return null;
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return isNaN(d) ? null : d;
  };
  GY.today = function () {
    var d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  };
  GY.addDays = function (d, n) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  };
  GY.daysBetween = function (a, b) {
    return Math.round((b - a) / 86400000);
  };
  /* 2027.06.12 (토) */
  GY.fmtDate = function (d, withYear) {
    if (typeof d === 'string') d = GY.parseISO(d);
    if (!d) return '';
    var s = (withYear === false ? '' : d.getFullYear() + '.') + pad(d.getMonth() + 1) + '.' + pad(d.getDate());
    return s + ' (' + GY.WEEK[d.getDay()] + ')';
  };
  /* 6월 12일 (토) */
  GY.fmtDateShort = function (d) {
    if (typeof d === 'string') d = GY.parseISO(d);
    if (!d) return '';
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + GY.WEEK[d.getDay()] + ')';
  };
  GY.monthKey = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
  GY.fmtMonth = function (key) {
    var p = key.split('-');
    return p[0] + '년 ' + (+p[1]) + '월';
  };

  /* ---------- 출발일 ----------
     출발 21일 전에 예약을 마감하고, 1년 뒤까지의 출발일을 만듭니다.
     남은 자리는 날짜마다 고정된 값(시드)으로 계산해 새로고침해도 바뀌지 않습니다. */
  function seeded(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ((h >>> 0) % 10000) / 10000;
  }

  GY.BOOKING_CUTOFF = 21;

  GY.getDepartures = function (dest) {
    var today = GY.today();
    var start = GY.addDays(today, GY.BOOKING_CUTOFF);
    var end = GY.addDays(today, 365);
    var mine = {};
    GY.store.list().forEach(function (r) {
      if (r.destId === dest.id && r.status !== 'cancelled') {
        mine[r.date] = (mine[r.date] || 0) + r.adults + r.children;
      }
    });
    var out = [];
    for (var d = start; d <= end; d = GY.addDays(d, 1)) {
      if (dest.months.indexOf(d.getMonth() + 1) < 0) continue;
      if (dest.weekdays.indexOf(d.getDay()) < 0) continue;
      var iso = GY.toISO(d);
      var r = seeded(dest.id + iso);
      var booked = r < 0.1 ? dest.capacity : Math.floor(((r - 0.1) / 0.9) * dest.capacity);
      booked = Math.min(dest.capacity, booked + (mine[iso] || 0));
      var left = dest.capacity - booked;
      var status;
      if (left === 0) status = 'closed';
      else if (left <= 2) status = 'few';
      else if (!dest.privateTour && booked >= dest.minDepart) status = 'confirmed';
      else status = 'open';
      out.push({
        date: iso,
        dateObj: d,
        returnDate: GY.addDays(d, dest.days - 1),
        price: dest.priceFrom + (dest.peak[d.getMonth() + 1] || 0),
        booked: booked,
        left: left,
        status: status,
        month: GY.monthKey(d)
      });
    }
    return out;
  };

  GY.STATUS = {
    open: '예약 가능',
    confirmed: '출발 확정',
    few: '마감 임박',
    closed: '마감'
  };

  GY.statusBadge = function (dep) {
    return '<span class="badge badge--' + dep.status + '">' + GY.STATUS[dep.status] + '</span>';
  };

  GY.leftLabel = function (dest, dep) {
    if (dep.left === 0) return '남은 자리 없음';
    if (dest.privateTour) return '빌라 ' + Math.ceil(dep.left / 2) + '동 남음';
    return dep.left + '자리 남음';
  };

  GY.findDeparture = function (dest, iso) {
    return GY.getDepartures(dest).find(function (d) { return d.date === iso; }) || null;
  };

  /* 요금 계산 */
  GY.quote = function (dest, dep, adults, children, singles) {
    var price = dep ? dep.price : dest.priceFrom;
    var childPrice = Math.round((price * dest.childRate) / 1000) * 1000;
    var lines = [{ label: '성인 ' + adults + '명', amount: price * adults }];
    if (children) lines.push({ label: '아동 ' + children + '명', amount: childPrice * children });
    if (singles) lines.push({ label: '1인 1실 추가 ' + singles + '명', amount: dest.singleSupplement * singles });
    var total = lines.reduce(function (s, l) { return s + l.amount; }, 0);
    var deposit = dest.deposit * (adults + children);
    return { price: price, childPrice: childPrice, lines: lines, total: total, deposit: deposit, balance: total - deposit };
  };

  /* ---------- 예약 저장소 (이 브라우저의 localStorage) ---------- */
  var KEY = 'gyeol.reservations';
  GY.store = {
    list: function () {
      try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; }
    },
    get: function (no) {
      no = String(no || '').trim().toUpperCase();
      return GY.store.list().find(function (r) { return r.no === no; }) || null;
    },
    save: function (res) {
      var all = GY.store.list().filter(function (r) { return r.no !== res.no; });
      all.unshift(res);
      try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { /* 저장 공간이 없으면 무시 */ }
      return res;
    },
    update: function (no, patch) {
      var res = GY.store.get(no);
      if (!res) return null;
      Object.keys(patch).forEach(function (k) { res[k] = patch[k]; });
      return GY.store.save(res);
    }
  };

  GY.newReservationNo = function (iso) {
    var d = iso.replace(/-/g, '').slice(2);
    var n = Math.floor(1000 + Math.random() * 9000);
    return 'TR' + d + '-' + n;
  };

  GY.RES_STATUS = {
    pending: '예약금 입금 대기',
    cancelled: '취소 완료'
  };

  /* ---------- 알림 메시지 ---------- */
  GY.toast = function (msg) {
    var el = document.querySelector('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('is-visible'); }, 3200);
  };

  /* ---------- 인원 선택(스테퍼) ---------- */
  GY.stepper = function (root, opts) {
    var input = root.querySelector('input, output');
    var minus = root.querySelector('[data-step="-1"]');
    var plus = root.querySelector('[data-step="1"]');
    var api = {
      min: opts.min, max: opts.max,
      get value() { return +input.value; },
      set: function (v, silent) {
        v = Math.max(api.min, Math.min(api.max, v));
        input.value = v;
        minus.disabled = v <= api.min;
        plus.disabled = v >= api.max;
        if (!silent && opts.onChange) opts.onChange(v);
      },
      setRange: function (min, max) {
        api.min = min; api.max = Math.max(min, max);
        api.set(+input.value, true);
      }
    };
    minus.addEventListener('click', function () { api.set(api.value - 1); });
    plus.addEventListener('click', function () { api.set(api.value + 1); });
    api.set(opts.value != null ? opts.value : +input.value, true);
    return api;
  };

  /* ---------- 약관 대화상자 ---------- */
  function fullLink(href, label) {
    return '<p class="dialog__more"><a class="text-link" href="' + href + '" target="_blank" rel="noopener">' + label + ' ' + GY.icons.external + '<span class="sr-only">(새 창)</span></a></p>';
  }
  var POLICIES = {
    terms: { title: '이용약관', body: function () {
      return '<p>이 약관은 ' + GY.company.legalName + '(이하 회사)이 운영하는 웹사이트에서 제공하는 여행 정보 및 예약 서비스의 이용 조건을 정합니다.</p>' +
        '<p>회원 가입 없이 예약할 수 있으며, 예약 내역은 예약자가 입력한 정보와 예약번호로 확인합니다. 회사는 예약 확인을 위해 영업일 기준 하루 안에 예약자에게 연락합니다.</p>' +
        fullLink('terms.html', '이용약관 전문 보기');
    } },
    privacy: { title: '개인정보 수집·이용 안내', body: function () {
      return '<table class="table"><tbody>' +
        '<tr><th scope="row">수집 항목</th><td>상담: 이름, 휴대폰 번호, 관심 여행지·시기<br>예약: 예약자 이름·휴대폰·이메일, 여행자 한글·영문 이름, 생년월일, 성별</td></tr>' +
        '<tr><th scope="row">이용 목적</th><td>상담 연락, 항공권 발권, 숙소 예약, 여행자 보험 가입, 예약 안내</td></tr>' +
        '<tr><th scope="row">보유 기간</th><td>상담: 상담 종료 후 1년<br>예약: 계약 기록 5년 (전자상거래법)</td></tr>' +
        '</tbody></table>' +
        '<p>동의를 거부할 수 있으며, 거부하면 상담과 예약을 진행할 수 없습니다.</p>' +
        fullLink('privacy.html', '개인정보 처리방침 전문 보기');
    } },
    travel: { title: '여행약관', body: function () {
      return '<p>회사는 공정거래위원회 국외여행 표준약관을 따릅니다.</p>' +
        '<p>최소 출발 인원이 모이지 않아 회사가 여행을 취소하면, 출발 21일 전까지 알려 드리고 받은 금액을 모두 돌려 드립니다.</p>' +
        fullLink('terms.html#overseas', '여행약관 전문 보기');
    } },
    business: { title: '사업자 정보', body: function () {
      var c = GY.company;
      return '<dl class="dl-list">' +
        '<div><dt>상호</dt><dd>' + c.legalName + '</dd></div>' +
        '<div><dt>대표</dt><dd>' + c.ceo + '</dd></div>' +
        '<div><dt>사업자등록번호</dt><dd>' + c.bizNo + '</dd></div>' +
        '<div><dt>통신판매업신고</dt><dd>' + c.mailOrderNo + '</dd></div>' +
        '<div><dt>관광사업등록</dt><dd>' + c.tourNo + ' (종합여행업)</dd></div>' +
        '<div><dt>주소</dt><dd>' + c.address + '</dd></div>' +
        '<div><dt>고객센터</dt><dd>' + c.phone + ', ' + c.email + '</dd></div>' +
        '<div><dt>소비자 피해 보상</dt><dd>' + c.insurance + ', ' + c.planInsurance + '</dd></div>' +
        '</dl>' +
        fullLink(c.ftcUrl, '공정거래위원회 사업자 정보 확인');
    } }
  };

  GY.openPolicy = function (key) {
    var p = POLICIES[key];
    if (!p) return;
    var dlg = document.getElementById('policy-dialog');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'policy-dialog';
      dlg.className = 'dialog';
      dlg.setAttribute('aria-labelledby', 'policy-dialog-title');
      dlg.innerHTML =
        '<div class="dialog__head"><h2 class="dialog__title" id="policy-dialog-title"></h2>' +
        '<button type="button" class="icon-btn" data-close aria-label="닫기">' + GY.icons.close + '</button></div>' +
        '<div class="dialog__body prose"></div>';
      document.body.appendChild(dlg);
      dlg.addEventListener('click', function (e) {
        if (e.target === dlg || e.target.closest('[data-close]')) dlg.close();
      });
    }
    dlg.querySelector('.dialog__title').textContent = p.title;
    dlg.querySelector('.dialog__body').innerHTML = typeof p.body === 'function' ? p.body() : p.body;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  };

  /* ---------- 아이콘 ---------- */
  GY.icons = {
    close: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    check: '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    minus: '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M5 10h10" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    prev: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    next: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    play: '<svg class="i-play" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>',
    pause: '<svg class="i-pause" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="1.8"/></svg>',
    external: '<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M8 4H4v12h12v-4M11 4h5v5M16 4l-7 7" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>'
  };

  /* ---------- 헤더와 모바일 메뉴 ---------- */
  function initHeader() {
    var header = document.querySelector('[data-header]');
    if (!header) return;
    var overlay = header.classList.contains('site-header--overlay');
    function onScroll() {
      header.classList.toggle('is-solid', !overlay || window.scrollY > 40);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    var toggle = document.querySelector('.menu-toggle');
    var menu = document.getElementById('mobile-menu');
    if (!toggle || !menu) return;
    function setOpen(open) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
      menu.hidden = !open;
      document.body.classList.toggle('menu-open', open);
      header.classList.toggle('is-menu-open', open);
    }
    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) { setOpen(false); toggle.focus(); }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1024 && !menu.hidden) setOpen(false);
    });
  }

  function initPolicies() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-policy]');
      if (!t) return;
      e.preventDefault();
      GY.openPolicy(t.getAttribute('data-policy'));
    });
  }

  /* 오류가 표시된 입력칸을 고치기 시작하면 오류 문구를 지웁니다 */
  function initLiveErrors() {
    function clear(e) {
      var t = e.target;
      var field = t.closest && t.closest('.field--error');
      if (!field) {
        /* 라디오(성별) 묶음은 바깥 fieldset 의 오류 문구를 지움 */
        if (t.type === 'radio' && t.closest('fieldset.field')) {
          var err = t.closest('fieldset.field').querySelector('.field__error');
          if (err) err.textContent = '';
        }
        return;
      }
      field.classList.remove('field--error');
      var msg = field.querySelector('.field__error');
      if (msg) msg.textContent = '';
      t.removeAttribute('aria-invalid');
      t.removeAttribute('aria-describedby');
    }
    document.addEventListener('input', clear);
    document.addEventListener('change', clear);
  }

  /* 영상: 화면에 60% 이상 보이면 재생, 벗어나면 멈춤.
     움직임 줄이기 설정이나 데이터 절약 모드에서는 자동 재생하지 않습니다.
     직접 멈춘 영상은 다시 보이더라도 자동으로 재생하지 않습니다. */
  function playVideo(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  function initFilms() {
    var films = document.querySelectorAll('[data-film]');
    if (!films.length) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var save = navigator.connection && navigator.connection.saveData;
    var auto = !reduce && !save;
    films.forEach(function (f) {
      var v = f.querySelector('video');
      var btn = f.querySelector('[data-film-toggle]');
      function sync() {
        var playing = !v.paused;
        f.classList.toggle('is-playing', playing);
        btn.setAttribute('aria-label', playing ? '영상 멈추기' : '영상 재생');
      }
      v.addEventListener('play', sync);
      v.addEventListener('pause', sync);
      btn.addEventListener('click', function () {
        if (v.paused) { f._userPaused = false; f._wanted = true; playVideo(v); }
        else { f._userPaused = true; v.pause(); }
      });
      sync();
    });
    /* 포스터(첫 장면 사진)도 가까이 왔을 때 받습니다 */
    function setPoster(v) { if (v.dataset.poster && !v.poster) v.poster = v.dataset.poster; }
    if (!('IntersectionObserver' in window)) {
      films.forEach(function (f) { setPoster(f.querySelector('video')); });
      return;
    }
    var near = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        setPoster(en.target.querySelector('video'));
        near.unobserve(en.target);
      });
    }, { rootMargin: '600px' });
    films.forEach(function (f) { near.observe(f); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var f = en.target, v = f.querySelector('video');
        if (en.isIntersecting) { if ((auto || f._wanted) && !f._userPaused) playVideo(v); }
        else if (!v.paused) v.pause();
      });
    }, { threshold: 0.6 });
    films.forEach(function (f) { io.observe(f); });
  }
  GY.initFilms = initFilms;

  /* 화면 아래 구역은 처음에 배치 계산을 미뤄 둡니다(style.css 13번, content-visibility).
     #링크로 이동하기 전에는 모두 그려야 정확한 위치에 도착하므로, 이동 직전에 한 번 다 그립니다. */
  GY.renderAll = function () {
    var root = document.documentElement;
    if (root.classList.contains('cv-all')) return;
    root.classList.add('cv-all');
    void document.body.offsetHeight;
  };
  function initAnchors() {
    if (location.hash.length > 1) {
      GY.renderAll();
      var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (target) target.scrollIntoView();
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href*="#"]');
      if (!a || a.hash.length < 2) return;
      if (a.pathname.replace(/^\//, '') !== location.pathname.replace(/^\//, '')) return;
      GY.renderAll();
    }, true);
    window.addEventListener('hashchange', GY.renderAll);
  }

  function initYear() {
    document.querySelectorAll('[data-year]').forEach(function (el) {
      el.textContent = new Date().getFullYear();
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initHeader();
    initPolicies();
    initLiveErrors();
    initYear();
    initFilms();
    initAnchors();
  });
})();
