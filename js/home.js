/* =========================================================
   TRIP · 메인 페이지
   ========================================================= */
(function () {
  'use strict';
  var GY = window.GY;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 히어로 슬라이드 ----------
     탭 아래 진행 막대의 CSS 애니메이션이 끝나면 다음 사진으로 넘어갑니다.
     움직임 줄이기 설정을 켠 사용자에게는 자동으로 넘기지 않습니다. */
  function initHero() {
    var hero = document.querySelector('[data-hero]');
    if (!hero) return;
    var slides = hero.querySelectorAll('.hero__slide');
    var tabs = hero.querySelectorAll('.hero__tab');
    var link = hero.querySelector('[data-hero-link]');
    var pauseBtn = hero.querySelector('[data-hero-pause]');
    var current = 0;
    var userPaused = reduceMotion;

    /* 사진 받기: 지금 사진은 바로, 다음 사진은 페이지를 다 읽은 뒤에 (CSS 가 lazy 사진을 그리지 않게 해 둠) */
    function prime(n) {
      var img = slides[(n + slides.length) % slides.length].querySelector('img');
      if (img.loading === 'lazy') img.loading = 'eager';
    }
    function primeNext() {
      if (document.readyState === 'complete') prime(current + 1);
      else window.addEventListener('load', function () { prime(current + 1); }, { once: true });
    }

    function go(i, focus) {
      current = (i + slides.length) % slides.length;
      slides.forEach(function (s, n) { s.classList.toggle('is-active', n === current); s.setAttribute('aria-hidden', String(n !== current)); });
      tabs.forEach(function (t, n) {
        var on = n === current;
        t.classList.remove('is-active');
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
      });
      void tabs[current].offsetWidth; /* 진행 막대 애니메이션을 처음부터 다시 */
      tabs[current].classList.add('is-active');
      if (focus) tabs[current].focus();
      link.href = tabs[current].dataset.href;
      link.textContent = tabs[current].dataset.label;
      prime(current);
      if (!userPaused) primeNext();
    }

    function setPaused(p) {
      hero.classList.toggle('is-paused', p);
    }
    var tabsEl = hero.querySelector('.hero__tabs');
    function syncPause() {
      setPaused(userPaused || tabsEl.matches(':hover') || hero.contains(document.activeElement));
    }

    tabs.forEach(function (tab, n) {
      tab.addEventListener('click', function () { go(n); });
      tab.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1, true); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1, true); }
      });
      tab.querySelector('.hero__tab-bar span').addEventListener('animationend', function () {
        if (n === current) go(current + 1);
      });
    });

    pauseBtn.addEventListener('click', function () {
      userPaused = !userPaused;
      pauseBtn.classList.toggle('is-play', userPaused);
      pauseBtn.setAttribute('aria-label', userPaused ? '사진 자동 넘김 다시 시작' : '사진 자동 넘김 멈추기');
      if (!userPaused) primeNext();
      syncPause();
    });
    pauseBtn.classList.toggle('is-play', userPaused);
    if (userPaused) pauseBtn.setAttribute('aria-label', '사진 자동 넘김 다시 시작');

    tabsEl.addEventListener('mouseenter', syncPause);
    tabsEl.addEventListener('mouseleave', function () { setTimeout(syncPause, 0); });
    hero.addEventListener('focusin', syncPause);
    hero.addEventListener('focusout', function () { setTimeout(syncPause, 0); });

    /* 화면에 보이지 않을 때는 멈춥니다 */
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        hero.classList.toggle('is-offscreen', !entries[0].isIntersecting);
      }).observe(hero);
    }

    go(0);
    syncPause();
    requestAnimationFrame(function () { hero.classList.add('is-ready'); });
  }

  /* ---------- 출발일 찾기 ---------- */
  function monthsWithSeats(dest) {
    var seen = {};
    var out = [];
    GY.getDepartures(dest).forEach(function (d) {
      if (d.left > 0 && !seen[d.month]) { seen[d.month] = 1; out.push(d.month); }
    });
    return out;
  }

  function initFinder() {
    var form = document.querySelector('[data-finder]');
    if (!form) return;
    var destSel = form.querySelector('#finder-dest');
    var monthSel = form.querySelector('#finder-month');
    var peopleSel = form.querySelector('#finder-people');

    function fillMonths() {
      var dest = GY.findDestination(destSel.value);
      var months = monthsWithSeats(dest);
      monthSel.innerHTML = months.map(function (m) {
        return '<option value="' + m + '">' + GY.fmtMonth(m) + '</option>';
      }).join('');
      /* 최소 인원(몰디브는 2인부터)보다 적은 인원은 고를 수 없게 합니다 */
      peopleSel.querySelector('option[value="1"]').disabled = dest.minPeople > 1;
      if (+peopleSel.value < dest.minPeople) peopleSel.value = String(dest.minPeople);
    }
    destSel.addEventListener('change', fillMonths);
    fillMonths();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = new URLSearchParams({ month: monthSel.value, adults: peopleSel.value });
      location.href = GY.destUrl(destSel.value) + '?' + q.toString() + '#departures';
    });
  }

  /* ---------- 상담 신청 ---------- */
  function initConsult() {
    var form = document.querySelector('[data-consult]');
    if (!form) return;
    var inner = form.querySelector('.consult__form-inner');
    var done = form.querySelector('.consult__done');
    var when = form.querySelector('#c-when');
    var phone = form.querySelector('#c-phone');

    var opts = ['<option value="">아직 정하지 않았어요</option>'];
    var t = GY.today();
    for (var i = 1; i <= 12; i++) {
      var m = GY.monthKey(new Date(t.getFullYear(), t.getMonth() + i, 1));
      opts.push('<option value="' + m + '">' + GY.fmtMonth(m) + '</option>');
    }
    when.innerHTML = opts.join('');

    phone.addEventListener('input', function () { phone.value = GY.formatPhone(phone.value); });

    function setError(input, errId, msg) {
      var field = input.closest('.field');
      var err = document.getElementById(errId);
      field.classList.toggle('field--error', !!msg);
      err.textContent = msg || '';
      if (msg) input.setAttribute('aria-describedby', errId); else input.removeAttribute('aria-describedby');
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      return !msg;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.elements.name;
      var agree = form.elements.agree;
      var ok = true;
      var first = null;
      if (!setError(name, 'c-name-error', name.value.trim() ? '' : '이름을 입력해 주세요.')) { ok = false; first = first || name; }
      var pv = phone.value.replace(/\D/g, '');
      if (!setError(phone, 'c-phone-error', /^01[016789]\d{7,8}$/.test(pv) ? '' : '010으로 시작하는 휴대폰 번호를 입력해 주세요.')) { ok = false; first = first || phone; }
      if (!setError(agree, 'c-agree-error', agree.checked ? '' : '개인정보 수집·이용에 동의해야 상담을 신청할 수 있습니다.')) { ok = false; first = first || agree; }
      if (!ok) { first.focus(); return; }

      var data = {
        name: name.value.trim(),
        phone: phone.value,
        dest: Array.prototype.map.call(form.querySelectorAll('input[name="dest"]:checked'), function (c) { return c.value; }),
        when: when.value,
        message: form.elements.message.value.trim(),
        createdAt: new Date().toISOString()
      };
      try {
        var list = JSON.parse(localStorage.getItem('gyeol.consults')) || [];
        list.unshift(data);
        localStorage.setItem('gyeol.consults', JSON.stringify(list));
      } catch (err) { /* 저장 실패는 무시 */ }

      form.querySelector('[data-consult-msg]').textContent =
        data.name + ' 님, 영업일 기준 하루 안에 ' + data.phone + '(으)로 전화드리겠습니다. 전화를 받기 어려우면 문자로 편한 시간을 알려 주세요.';
      inner.hidden = true;
      done.hidden = false;
      done.focus();
    });

    form.querySelector('[data-consult-reset]').addEventListener('click', function () {
      form.reset();
      done.hidden = true;
      inner.hidden = false;
      form.elements.name.focus();
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initHero();
    initFinder();
    initConsult();
  });
})();
