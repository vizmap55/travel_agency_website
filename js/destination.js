/* =========================================================
   TRIP · 여행지 상세 페이지 동작
   alps.html, maldives.html, ryokan.html, bali.html, marrakesh.html 은 npm run build 가 미리 만든 페이지입니다.
   이 스크립트는 출발 월·출발일 표·예약 카드처럼 오늘 날짜에 따라 바뀌는 부분을 채웁니다.
   주소 예: alps.html?month=2027-07&adults=2#departures
   ========================================================= */
(function () {
  'use strict';
  var GY = window.GY;
  var main = document.querySelector('[data-destination]');
  var params = new URLSearchParams(location.search);
  var dest = GY.findDestination(main.getAttribute('data-destination'));
  if (!dest) return;

  /* data.js 를 고친 뒤 아직 빌드하지 않았다면, 같은 함수로 화면에서 다시 그립니다 */
  if (main.getAttribute('data-view') !== GY.view.hash(dest)) {
    main.innerHTML = GY.view.page(dest);
    document.documentElement.style.setProperty('--tint', dest.tint);
  }

  /* ---------- 첫 화면 영상 (data.js 의 heroFilm) ----------
     제목이 있는 사진을 먼저 그리고, 페이지를 다 받은 뒤에 영상을 받아 사진 위로 서서히 겹칩니다(style.css .d-hero--film).
     움직임 줄이기·데이터 절약 설정이거나 연결이 아주 느리면 사진만 보여 줍니다.
     화면에서 벗어나면 멈추고, 버튼으로 언제든 멈출 수 있습니다. */
  (function initHeroFilm() {
    var hero = main.querySelector('[data-hero-film]');
    if (!hero) return;
    var v = hero.querySelector('[data-hero-video]');
    var btn = hero.querySelector('[data-hero-toggle]');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var conn = navigator.connection || {};
    if (reduce || conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '')) return;
    var userPaused = false, visible = true;
    function play() { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    function sync() {
      var playing = !v.paused;
      hero.classList.toggle('is-playing', playing);
      btn.setAttribute('aria-label', playing ? '배경 영상 멈추기' : '배경 영상 재생');
    }
    v.addEventListener('playing', function () { hero.classList.add('is-live'); });
    v.addEventListener('play', sync);
    v.addEventListener('pause', sync);
    btn.addEventListener('click', function () {
      if (v.paused) { userPaused = false; play(); } else { userPaused = true; v.pause(); }
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (!v.getAttribute('src')) return;
        if (visible && !userPaused) play();
        else if (!visible && !v.paused) v.pause();
      }, { threshold: 0.2 }).observe(hero);
    }
    function start() {
      v.src = v.getAttribute('data-src');
      btn.hidden = false;
      if (visible) play();
    }
    function later() { setTimeout(start, 300); }
    if (document.readyState === 'complete') later();
    else window.addEventListener('load', later);
  })();

  var deps = GY.getDepartures(dest);
  var MAX_PER_BOOKING = 8;
  var sections = GY.view.sections(dest);

  var state = {
    date: null,
    adults: Math.max(dest.minPeople, parseInt(params.get('adults'), 10) || 2),
    children: 0,
    month: null
  };
  var preset = params.get('date');
  if (preset) {
    var pd = deps.find(function (d) { return d.date === preset && d.left > 0; });
    if (pd) state.date = pd.date;
  }
  var months = [];
  deps.forEach(function (d) { if (months.indexOf(d.month) < 0) months.push(d.month); });
  var wantMonth = params.get('month');
  if (state.date) state.month = state.date.slice(0, 7);
  else if (wantMonth && months.indexOf(wantMonth) >= 0) state.month = wantMonth;
  else {
    var firstOpen = deps.find(function (d) { return d.left > 0; });
    state.month = firstOpen ? firstOpen.month : months[0];
  }

  /* 출발 월 버튼 */
  main.querySelector('[data-deps-months]').innerHTML = months.map(function (m) {
    var p = m.split('-');
    return '<button class="month-chip" type="button" data-month="' + m + '" aria-pressed="false">' +
      (+p[1]) + '월<small>' + p[0] + '</small></button>';
  }).join('');

  /* ---------- 동작 ---------- */
  var $ = function (s) { return main.querySelector(s); };
  var dateSel = $('#bk-date');
  var tableWrap = $('[data-deps-table]');

  function currentDep() {
    return state.date ? deps.find(function (d) { return d.date === state.date; }) : null;
  }
  function maxTotal() {
    var dep = currentDep();
    return dep ? Math.min(dep.left, MAX_PER_BOOKING) : MAX_PER_BOOKING;
  }

  /* 출발일 선택 상자 */
  function fillDateSelect() {
    var groups = {};
    deps.forEach(function (d) { (groups[d.month] = groups[d.month] || []).push(d); });
    dateSel.innerHTML = '<option value="">출발일을 골라 주세요</option>' + Object.keys(groups).map(function (m) {
      return '<optgroup label="' + GY.fmtMonth(m) + '">' + groups[m].map(function (d) {
        var closed = d.left === 0;
        return '<option value="' + d.date + '"' + (closed ? ' disabled' : '') + '>' +
          GY.fmtDateShort(d.dateObj) + (closed ? ' 마감' : ', ' + GY.won(d.price)) + '</option>';
      }).join('') + '</optgroup>';
    }).join('');
    dateSel.value = state.date || '';
  }

  /* 출발일 표 */
  function renderTable() {
    main.querySelectorAll('.month-chip').forEach(function (c) {
      var on = c.dataset.month === state.month;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-pressed', String(on));
    });
    var rows = deps.filter(function (d) { return d.month === state.month; });
    if (!rows.length) {
      tableWrap.innerHTML = '<p class="deps__empty">이 달에는 출발일이 없습니다. 다른 달을 골라 주세요.</p>';
      return;
    }
    tableWrap.innerHTML = '<table class="deps__table"><caption class="sr-only">' + GY.fmtMonth(state.month) + ' 출발일</caption>' +
      '<thead><tr><th scope="col">출발일</th><th scope="col">1인 요금</th><th scope="col">예약 상태</th><th scope="col"><span class="sr-only">선택</span></th></tr></thead><tbody>' +
      rows.map(function (d) {
        var sel = d.date === state.date;
        var closed = d.left === 0;
        var label = closed ? '마감' : sel ? '선택됨' : '선택';
        return '<tr class="dep-row' + (sel ? ' is-selected' : '') + (closed ? ' is-closed' : '') + '">' +
          '<td><span class="dep-row__date">' + GY.fmtDate(d.dateObj, false) + '</span>' +
            '<span class="dep-row__return">' + GY.fmtDate(d.returnDate, false) + ' 귀국</span></td>' +
          '<td><span class="dep-row__price">' + GY.won(d.price) + '</span></td>' +
          '<td><span class="dep-row__status">' + GY.statusBadge(d) + '</span><span class="dep-row__left">' + GY.leftLabel(dest, d) + '</span></td>' +
          '<td><button class="dep-select" type="button" data-date="' + d.date + '"' + (closed ? ' disabled' : '') +
            ' aria-pressed="' + sel + '" aria-label="' + GY.fmtDateShort(d.dateObj) + ' 출발 ' + label + '">' + label + '</button></td>' +
          '</tr>';
      }).join('') + '</tbody></table>';
  }

  /* 일정의 날짜 표시 */
  function renderItinDates() {
    var dep = currentDep();
    main.querySelectorAll('[data-day-date]').forEach(function (el) {
      el.textContent = dep ? GY.fmtDateShort(GY.addDays(dep.dateObj, +el.dataset.dayDate)) : '';
    });
    $('[data-itin-note]').textContent = dep
      ? GY.fmtDate(dep.dateObj) + ' 출발 기준 날짜입니다.'
      : '출발일을 고르면 날짜가 함께 표시됩니다.';
  }

  /* 예약 카드와 모바일 바 */
  var adultStep, childStep;
  function renderCard() {
    var dep = currentDep();
    var solo = state.adults + state.children === 1;
    var q = GY.quote(dest, dep, state.adults, state.children, solo ? 1 : 0);
    $('[data-bk-price]').textContent = GY.won(dep ? dep.price : dest.priceFrom);
    $('[data-bk-from]').textContent = dep ? '' : '부터';
    $('[data-bk-status]').innerHTML = dep
      ? GY.statusBadge(dep) + '<span>' + GY.fmtDate(dep.dateObj) + ' – ' + GY.fmtDate(dep.returnDate, false) + ', ' + GY.leftLabel(dest, dep) + '</span>'
      : '';
    $('[data-bk-total]').textContent = GY.won(q.total);
    $('[data-bk-deposit]').textContent = '예약금 ' + GY.won(q.deposit) + '을 먼저 내고, 잔금은 출발 30일 전까지 냅니다.' +
      (solo ? ' 혼자 여행하면 1인 1실 요금 ' + GY.won(dest.singleSupplement) + '이 포함됩니다.' : '') +
      (dep ? '' : ' 출발일에 따라 요금이 달라질 수 있습니다.');
    $('[data-bk-error]').hidden = true;

    $('[data-mbar-date]').textContent = dep
      ? GY.fmtDateShort(dep.dateObj) + ' 출발, ' + (state.adults + state.children) + '명'
      : '출발일을 골라 주세요';
    $('[data-mbar-price]').textContent = dep ? '총 ' + GY.won(q.total) : '1인 ' + GY.won(dest.priceFrom) + '부터';
    $('[data-mbar-go]').textContent = dep ? '예약하기' : '출발일 고르기';
  }

  function syncSteppers() {
    var max = maxTotal();
    if (state.adults + state.children > max) {
      state.children = Math.max(0, Math.min(state.children, max - state.adults));
      state.adults = Math.max(dest.minPeople, Math.min(state.adults, max - state.children));
    }
    adultStep.setRange(dest.minPeople, max - state.children);
    childStep.setRange(0, Math.max(0, max - state.adults));
    adultStep.set(state.adults, true);
    childStep.set(state.children, true);
  }

  function selectDate(iso) {
    state.date = iso || null;
    if (state.date) state.month = state.date.slice(0, 7);
    var before = state.adults + state.children;
    syncSteppers();
    var after = state.adults + state.children;
    dateSel.value = state.date || '';
    renderTable();
    renderItinDates();
    renderCard();
    if (after < before) GY.toast('이 날짜는 ' + after + '자리까지 예약할 수 있어 인원을 줄였습니다.');
  }

  function goBooking(source) {
    if (!state.date) {
      var err = $('[data-bk-error]');
      if (source === 'card') { err.textContent = '출발일을 먼저 골라 주세요.'; err.hidden = false; dateSel.focus(); return; }
      GY.renderAll();
      document.getElementById('departures').scrollIntoView({ behavior: 'smooth' });
      return;
    }
    var q = new URLSearchParams({ id: dest.id, date: state.date, adults: state.adults, children: state.children });
    location.href = 'booking.html?' + q.toString();
  }

  /* 연결 */
  adultStep = GY.stepper($('[data-stepper="adults"]'), {
    min: dest.minPeople, max: MAX_PER_BOOKING, value: state.adults,
    onChange: function (v) { state.adults = v; syncSteppers(); renderCard(); }
  });
  childStep = GY.stepper($('[data-stepper="children"]'), {
    min: 0, max: MAX_PER_BOOKING, value: 0,
    onChange: function (v) { state.children = v; syncSteppers(); renderCard(); }
  });

  fillDateSelect();
  dateSel.addEventListener('change', function () { selectDate(dateSel.value); });

  main.querySelector('.deps__months').addEventListener('click', function (e) {
    var chip = e.target.closest('.month-chip');
    if (!chip) return;
    state.month = chip.dataset.month;
    renderTable();
  });
  tableWrap.addEventListener('click', function (e) {
    var b = e.target.closest('.dep-select');
    if (!b || b.disabled) return;
    selectDate(b.dataset.date);
    var btn = tableWrap.querySelector('.dep-select[data-date="' + b.dataset.date + '"]');
    if (btn) btn.focus();
  });

  $('[data-bk-go]').addEventListener('click', function () { goBooking('card'); });
  $('[data-mbar-go]').addEventListener('click', function () { goBooking('bar'); });

  /* 일정 펼치기 */
  var itinAll = $('[data-itin-all]');
  function setDay(btn, open) {
    btn.setAttribute('aria-expanded', String(open));
    document.getElementById(btn.getAttribute('aria-controls')).hidden = !open;
  }
  function syncAllLabel() {
    var heads = main.querySelectorAll('.itin__head');
    var allOpen = Array.prototype.every.call(heads, function (h) { return h.getAttribute('aria-expanded') === 'true'; });
    itinAll.textContent = allOpen ? '모두 접기' : '모두 펼치기';
    return allOpen;
  }
  main.querySelector('.itin').addEventListener('click', function (e) {
    var h = e.target.closest('.itin__head');
    if (!h) return;
    setDay(h, h.getAttribute('aria-expanded') !== 'true');
    syncAllLabel();
  });
  itinAll.addEventListener('click', function () {
    var open = !syncAllLabel();
    main.querySelectorAll('.itin__head').forEach(function (h) { setDay(h, open); });
    syncAllLabel();
  });

  /* 하위 메뉴: 지금 보고 있는 구역 표시 */
  var links = main.querySelectorAll('.d-subnav__link');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (l) {
          var on = l.getAttribute('href') === '#' + en.target.id;
          l.classList.toggle('is-active', on);
          if (on) {
            l.setAttribute('aria-current', 'true');
            var list = l.parentElement;
            list.scrollTo({ left: l.offsetLeft - 20, behavior: 'smooth' });
          } else l.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    sections.forEach(function (s) { var el = document.getElementById(s.id); if (el) io.observe(el); });
  }

  syncSteppers();
  selectDate(state.date);

  /* 내용을 그린 뒤에 주소의 #위치로 이동 */
  if (location.hash) {
    var target = document.getElementById(location.hash.slice(1));
    if (target) requestAnimationFrame(function () { target.scrollIntoView(); });
  }
})();
