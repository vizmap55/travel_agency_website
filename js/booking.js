/* =========================================================
   TRIP · 예약 (4단계)
   주소 예: booking.html?id=alps&date=2027-06-12&adults=2&children=0
   1 일정 확인 → 2 여행자 정보 → 3 약관 동의 → 4 예약 완료
   ========================================================= */
(function () {
  'use strict';
  var GY = window.GY;
  var esc = GY.esc;
  var page = document.querySelector('[data-booking-page]');
  var mainEl = page.querySelector('[data-bk-main]');
  var summaryEl = page.querySelector('[data-summary]');
  var params = new URLSearchParams(location.search);
  var dest = GY.findDestination(params.get('id'));
  var MAX_PER_BOOKING = 8;

  /* 여행지가 없거나 잘못된 주소: booking.html에 미리 있는 안내만 보여 줍니다 (style.css .bk-noid) */
  if (!dest) {
    document.documentElement.classList.add('bk-noid');
    return;
  }
  mainEl.classList.add('is-ready');

  document.title = dest.title + ' 예약하기 | ' + GY.company.name;
  document.documentElement.style.setProperty('--tint', dest.tint);

  var deps = GY.getDepartures(dest);
  var open = deps.filter(function (d) { return d.left > 0; });
  var state = {
    step: 1,
    date: null,
    adults: Math.max(dest.minPeople, parseInt(params.get('adults'), 10) || 2),
    children: Math.max(0, parseInt(params.get('children'), 10) || 0),
    singles: 0,
    contact: { name: '', phone: '', email: '' },
    travelers: [],
    request: '',
    pay: 'card',
    agree: { travel: false, privacy: false, third: false, marketing: false },
    submitted: null
  };
  var wanted = open.find(function (d) { return d.date === params.get('date'); });
  state.date = wanted ? wanted.date : (open[0] ? open[0].date : null);

  function dep() { return deps.find(function (d) { return d.date === state.date; }) || null; }
  function people() { return state.adults + state.children; }
  function quote() { return GY.quote(dest, dep(), state.adults, state.children, state.singles); }

  /* ---------- 요약 (오른쪽) ---------- */
  function renderSummary() {
    var d = dep();
    var q = quote();
    var balanceDue = d ? GY.addDays(d.dateObj, -30) : null;
    summaryEl.innerHTML =
      '<div class="summary">' +
        '<div class="summary__media">' + GY.imgTag(dest.card, '', { small: true, sizes: '(max-width: 1024px) 40vw, 360px' }) + '</div>' +
        '<div class="summary__body">' +
          '<p class="summary__name">' + esc(dest.title) + '</p>' +
          '<dl class="summary__info">' +
            '<div><dt>출발</dt><dd>' + (d ? GY.fmtDate(d.dateObj) : '선택 전') + '</dd></div>' +
            '<div><dt>귀국</dt><dd>' + (d ? GY.fmtDate(d.returnDate) : '–') + '</dd></div>' +
            '<div><dt>인원</dt><dd>성인 ' + state.adults + '명' + (state.children ? ', 아동 ' + state.children + '명' : '') + '</dd></div>' +
          '</dl>' +
          '<dl class="summary__lines">' + q.lines.map(function (l) {
            return '<div><dt>' + l.label + '</dt><dd>' + GY.won(l.amount) + '</dd></div>';
          }).join('') + '</dl>' +
          '<dl class="summary__total"><dt>총 금액</dt><dd>' + GY.won(q.total) + '</dd></dl>' +
          '<p class="summary__deposit">예약금 <strong>' + GY.won(q.deposit) + '</strong><br>' +
            (balanceDue ? '잔금 ' + GY.won(q.balance) + '은 ' + GY.fmtDate(balanceDue) + '까지 냅니다.' : '잔금은 출발 30일 전까지 냅니다.') +
          '</p>' +
        '</div>' +
      '</div>';
  }

  /* ---------- 단계 표시 ---------- */
  function renderSteps() {
    page.querySelectorAll('[data-step-ind]').forEach(function (li) {
      var n = +li.dataset.stepInd;
      li.classList.toggle('is-current', n === state.step);
      li.classList.toggle('is-done', n < state.step);
      if (n === state.step) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
  }

  function stepperHTML(key, label, sub) {
    return '<div class="stepper-row">' +
      '<span class="stepper-row__label" id="lbl-' + key + '">' + label + (sub ? '<small>' + sub + '</small>' : '') + '</span>' +
      '<div class="stepper" data-stepper="' + key + '" role="group" aria-labelledby="lbl-' + key + '">' +
        '<button type="button" data-step="-1" aria-label="' + label + ' 한 명 빼기">−</button>' +
        '<output aria-live="polite">0</output>' +
        '<button type="button" data-step="1" aria-label="' + label + ' 한 명 더하기">+</button>' +
      '</div></div>';
  }

  function actionsHTML(prevLabel, nextLabel) {
    return '<div class="bk-actions">' +
      (prevLabel ? '<button class="btn btn--outline" type="button" data-prev>' + prevLabel + '</button>' : '<a class="btn btn--outline" href="' + GY.destUrl(dest.id) + '">여행지로 돌아가기</a>') +
      '<button class="btn btn--primary" type="submit" data-next>' + nextLabel + '</button></div>';
  }

  /* ---------- 1단계: 일정 확인 ---------- */
  function step1() {
    var groups = {};
    deps.forEach(function (d) { (groups[d.month] = groups[d.month] || []).push(d); });
    mainEl.innerHTML =
      '<form data-form novalidate>' +
      '<section class="panel" aria-labelledby="p1-title">' +
        '<h2 class="panel__title" id="p1-title" tabindex="-1">일정과 인원</h2>' +
        '<div class="product-mini">' + GY.imgTag(dest.card, '', { small: true, sizes: '120px' }) +
          '<div><p class="product-mini__name">' + esc(dest.title) + '</p><p class="product-mini__meta">' + esc(dest.area) + ', ' + esc(dest.flight) + '</p></div></div>' +
        '<div class="field u-mt">' +
          '<label class="field__label" for="f-date">출발일</label>' +
          '<select class="select" id="f-date" required>' +
            (open.length ? '' : '<option value="">예약할 수 있는 출발일이 없습니다</option>') +
            Object.keys(groups).map(function (m) {
              return '<optgroup label="' + GY.fmtMonth(m) + '">' + groups[m].map(function (d) {
                return '<option value="' + d.date + '"' + (d.left ? '' : ' disabled') + '>' +
                  GY.fmtDate(d.dateObj) + ' 출발' + (d.left ? ', ' + GY.won(d.price) + ', ' + GY.leftLabel(dest, d) : ' (마감)') + '</option>';
              }).join('') + '</optgroup>';
            }).join('') +
          '</select>' +
          '<p class="field__hint" data-date-hint></p>' +
        '</div>' +
        '<div class="book-card__people u-mt">' +
          stepperHTML('adults', '성인', '만 12세 이상') +
          stepperHTML('children', '아동', '만 12세 미만, 1인 ' + GY.won(quote().childPrice)) +
        '</div>' +
      '</section>' +
      '<section class="panel" aria-labelledby="p1b-title">' +
        '<h2 class="panel__title" id="p1b-title">객실</h2>' +
        '<p class="panel__desc">요금은 2인 1실 기준입니다. 방을 혼자 쓰실 분이 있으면 인원을 정해 주세요. (1인 ' + GY.won(dest.singleSupplement) + ' 추가)</p>' +
        '<div class="book-card__people">' + stepperHTML('singles', '1인 1실 사용', '') + '</div>' +
        '<p class="field__hint u-mt-sm" data-room-hint></p>' +
      '</section>' +
      actionsHTML(null, '다음: 여행자 정보') +
      '</form>';

    var dateSel = mainEl.querySelector('#f-date');
    dateSel.value = state.date || '';
    var sA, sC, sS;
    function limits() {
      var d = dep();
      var max = d ? Math.min(d.left, MAX_PER_BOOKING) : MAX_PER_BOOKING;
      if (people() > max) {
        state.children = Math.max(0, Math.min(state.children, max - state.adults));
        state.adults = Math.max(dest.minPeople, Math.min(state.adults, max - state.children));
      }
      fixSingles(0);
      var solo = people() === 1;
      sA.setRange(dest.minPeople, max - state.children); sA.set(state.adults, true);
      sC.setRange(0, Math.max(0, max - state.adults)); sC.set(state.children, true);
      sS.setRange(solo ? 1 : 0, state.adults); sS.set(state.singles, true);
      mainEl.querySelector('[data-date-hint]').innerHTML = d
        ? GY.statusBadge(d) + ' ' + GY.fmtDate(d.returnDate) + ' 귀국, ' + GY.leftLabel(dest, d) + '. 한 번에 ' + max + '명까지 예약할 수 있습니다.'
        : '';
      var shared = people() - state.singles;
      mainEl.querySelector('[data-room-hint]').textContent = solo
        ? '혼자 여행하면 방을 혼자 쓰게 되어 1인 1실 요금이 붙습니다.'
        : shared % 2 === 1
          ? '함께 방을 쓰는 인원이 홀수입니다. 3인 1실(보조 침대)이 필요하면 다음 단계의 요청 사항에 적어 주세요.'
          : '';
      renderSummary();
    }
    sA = GY.stepper(mainEl.querySelector('[data-stepper="adults"]'), { min: dest.minPeople, max: 8, value: state.adults, onChange: function (v) { state.adults = v; limits(); } });
    sC = GY.stepper(mainEl.querySelector('[data-stepper="children"]'), { min: 0, max: 8, value: state.children, onChange: function (v) { state.children = v; limits(); } });
    sS = GY.stepper(mainEl.querySelector('[data-stepper="singles"]'), { min: 0, max: state.adults, value: state.singles, onChange: function (v) {
      var dir = v - state.singles;
      state.singles = v;
      fixSingles(dir);
      limits();
    } });
    dateSel.addEventListener('change', function () { state.date = dateSel.value || null; limits(); });
    limits();

    mainEl.querySelector('[data-form]').addEventListener('submit', function (e) {
      e.preventDefault();
      if (!state.date) { dateSel.focus(); GY.toast('출발일을 골라 주세요.'); return; }
      go(2);
    });
  }

  /* 1인 1실 인원 보정
     - 혼자 여행하면 1인 1실이 반드시 필요합니다.
     - 방을 함께 쓸 사람이 한 명만 남으면 그분도 혼자 쓰게 되므로, 누른 방향으로 한 칸 더 옮깁니다. */
  function fixSingles(dir) {
    state.singles = Math.max(0, Math.min(state.singles, state.adults));
    if (people() === 1) { state.singles = 1; return; }
    if (people() - state.singles === 1) {
      var next = dir > 0 ? state.singles + 1 : state.singles - 1;
      if (next >= 0 && next <= state.adults && people() - next !== 1) state.singles = next;
    }
  }

  /* ---------- 2단계: 여행자 정보 ---------- */
  function syncTravelers() {
    var list = [];
    for (var i = 0; i < people(); i++) {
      var type = i < state.adults ? '성인' : '아동';
      list.push(Object.assign({ nameKo: '', lastEn: '', firstEn: '', birth: '', gender: '' }, state.travelers[i] || {}, { type: type }));
    }
    state.travelers = list;
  }

  function field(id, label, input, hint) {
    return '<div class="field">' +
      '<label class="field__label" for="' + id + '">' + label + '</label>' + input +
      (hint ? '<p class="field__hint">' + hint + '</p>' : '') +
      '<p class="field__error" id="' + id + '-error"></p></div>';
  }

  function step2() {
    syncTravelers();
    var c = state.contact;
    var maxBirth = GY.toISO(GY.today());
    var travelersHTML = state.travelers.map(function (t, i) {
      var p = 't' + i + '-';
      return '<fieldset class="traveler" data-traveler="' + i + '">' +
        '<legend>여행자 ' + (i + 1) + ' (' + t.type + ')</legend>' +
        (i === 0 ? '<label class="check traveler__copy"><input type="checkbox" data-copy-contact><span>예약자와 같은 사람입니다</span></label>' : '') +
        '<div class="form-grid">' +
          field(p + 'nameKo', '한글 이름', '<input class="input" id="' + p + 'nameKo" data-k="nameKo" type="text" autocomplete="off" value="' + esc(t.nameKo) + '">') +
          field(p + 'birth', '생년월일', '<input class="input" id="' + p + 'birth" data-k="birth" type="date" max="' + maxBirth + '" value="' + esc(t.birth) + '">') +
          field(p + 'lastEn', '영문 성', '<input class="input" id="' + p + 'lastEn" data-k="lastEn" type="text" autocomplete="off" autocapitalize="characters" placeholder="HONG" value="' + esc(t.lastEn) + '">') +
          field(p + 'firstEn', '영문 이름', '<input class="input" id="' + p + 'firstEn" data-k="firstEn" type="text" autocomplete="off" autocapitalize="characters" placeholder="GILDONG" value="' + esc(t.firstEn) + '">') +
          '<fieldset class="field field--full"><legend class="field__label">성별</legend>' +
            '<div class="chips gender" data-gender>' +
              '<label class="chip"><input type="radio" name="' + p + 'gender" value="남" data-k="gender"' + (t.gender === '남' ? ' checked' : '') + '><span>남성</span></label>' +
              '<label class="chip"><input type="radio" name="' + p + 'gender" value="여" data-k="gender"' + (t.gender === '여' ? ' checked' : '') + '><span>여성</span></label>' +
            '</div><p class="field__error" id="' + p + 'gender-error"></p></fieldset>' +
        '</div></fieldset>';
    }).join('');

    mainEl.innerHTML =
      '<form data-form novalidate>' +
      '<section class="panel" aria-labelledby="p2-title">' +
        '<h2 class="panel__title" id="p2-title" tabindex="-1">예약자 정보</h2>' +
        '<p class="panel__desc">예약 확인 전화와 결제 안내 문자를 받을 분의 정보입니다.</p>' +
        '<div class="form-grid">' +
          field('c-name', '이름', '<input class="input" id="c-name" type="text" autocomplete="name" value="' + esc(c.name) + '">') +
          field('c-phone', '휴대폰 번호', '<input class="input" id="c-phone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="010-0000-0000" value="' + esc(c.phone) + '">') +
          '<div class="field--full">' + field('c-email', '이메일', '<input class="input" id="c-email" type="email" autocomplete="email" placeholder="name@example.com" value="' + esc(c.email) + '">', '여행 일정표와 전자 항공권을 이메일로 보내 드립니다.') + '</div>' +
        '</div>' +
      '</section>' +
      '<section class="panel" aria-labelledby="p2b-title">' +
        '<h2 class="panel__title" id="p2b-title">여행자 정보</h2>' +
        '<p class="panel__desc">항공권 발권에 쓰입니다. 영문 이름은 여권에 적힌 그대로 입력해 주세요.</p>' +
        travelersHTML +
      '</section>' +
      '<section class="panel" aria-labelledby="p2c-title">' +
        '<h2 class="panel__title" id="p2c-title">요청 사항 <span class="field__optional">(선택)</span></h2>' +
        '<div class="field"><label class="sr-only" for="f-request">요청 사항</label>' +
        '<textarea class="textarea" id="f-request" rows="4" placeholder="못 먹는 음식, 좌석 요청, 기념일, 걷기 불편한 분이 있는지 등">' + esc(state.request) + '</textarea></div>' +
      '</section>' +
      actionsHTML('이전', '다음: 약관 동의') +
      '</form>';

    var form = mainEl.querySelector('[data-form]');
    var phone = form.querySelector('#c-phone');
    phone.addEventListener('input', function () { phone.value = GY.formatPhone(phone.value); });
    form.querySelectorAll('[data-k="lastEn"], [data-k="firstEn"]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var pos = inp.selectionStart;
        inp.value = inp.value.toUpperCase().replace(/[^A-Z ]/g, '');
        try { inp.setSelectionRange(pos, pos); } catch (e) { /* 일부 입력 형식은 지원하지 않음 */ }
      });
    });
    var copy = form.querySelector('[data-copy-contact]');
    copy.addEventListener('change', function () {
      var t0 = form.querySelector('#t0-nameKo');
      if (copy.checked) t0.value = form.querySelector('#c-name').value.trim();
    });
    form.querySelector('#c-name').addEventListener('input', function (e) {
      if (copy.checked) form.querySelector('#t0-nameKo').value = e.target.value.trim();
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      collect2(form);
      if (validate2(form)) go(3);
    });
    form.querySelector('[data-prev]').addEventListener('click', function () { collect2(form); go(1); });
  }

  function collect2(form) {
    state.contact = {
      name: form.querySelector('#c-name').value.trim(),
      phone: form.querySelector('#c-phone').value.trim(),
      email: form.querySelector('#c-email').value.trim()
    };
    form.querySelectorAll('[data-traveler]').forEach(function (fs) {
      var t = state.travelers[+fs.dataset.traveler];
      fs.querySelectorAll('[data-k]').forEach(function (inp) {
        if (inp.type === 'radio') { if (inp.checked) t.gender = inp.value; }
        else t[inp.dataset.k] = inp.value.trim();
      });
    });
    state.request = form.querySelector('#f-request').value.trim();
  }

  function setErr(form, id, msg) {
    var inp = form.querySelector('#' + id);
    var err = form.querySelector('#' + id + '-error');
    var f = (inp || err).closest('.field');
    if (f) f.classList.toggle('field--error', !!msg);
    if (err) err.textContent = msg || '';
    if (inp) {
      inp.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (msg) inp.setAttribute('aria-describedby', id + '-error'); else inp.removeAttribute('aria-describedby');
    }
    return msg ? (inp || form.querySelector('[name="' + id + '"]')) : null;
  }

  function ageAt(birth, on) {
    var a = on.getFullYear() - birth.getFullYear();
    if (on.getMonth() < birth.getMonth() || (on.getMonth() === birth.getMonth() && on.getDate() < birth.getDate())) a--;
    return a;
  }

  function validate2(form) {
    var bad = [];
    var c = state.contact;
    bad.push(setErr(form, 'c-name', c.name.length >= 2 ? '' : '이름을 입력해 주세요.'));
    bad.push(setErr(form, 'c-phone', GY.isMobile(c.phone) ? '' : '010으로 시작하는 휴대폰 번호를 입력해 주세요.'));
    bad.push(setErr(form, 'c-email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email) ? '' : '이메일 주소를 name@example.com 형식으로 입력해 주세요.'));
    var depDate = dep().dateObj;
    state.travelers.forEach(function (t, i) {
      var p = 't' + i + '-';
      bad.push(setErr(form, p + 'nameKo', t.nameKo ? '' : '한글 이름을 입력해 주세요.'));
      var bmsg = '';
      var b = GY.parseISO(t.birth);
      if (!b) bmsg = '생년월일을 입력해 주세요.';
      else if (b > GY.today()) bmsg = '오늘 이후 날짜는 입력할 수 없습니다.';
      else {
        var age = ageAt(b, depDate);
        if (t.type === '성인' && age < 12) bmsg = '출발일에 만 12세 미만이면 아동으로 예약해 주세요.';
        if (t.type === '아동' && age >= 12) bmsg = '출발일에 만 12세 이상이면 성인으로 예약해 주세요.';
      }
      bad.push(setErr(form, p + 'birth', bmsg));
      bad.push(setErr(form, p + 'lastEn', /^[A-Z]+( [A-Z]+)*$/.test(t.lastEn) ? '' : '영문 성을 여권과 같이 입력해 주세요.'));
      bad.push(setErr(form, p + 'firstEn', /^[A-Z]+( [A-Z]+)*$/.test(t.firstEn) ? '' : '영문 이름을 여권과 같이 입력해 주세요.'));
      var gErr = form.querySelector('#' + p + 'gender-error');
      gErr.textContent = t.gender ? '' : '성별을 골라 주세요.';
      if (!t.gender) bad.push(form.querySelector('[name="' + p + 'gender"]'));
    });
    var first = bad.find(Boolean);
    if (first) { first.focus(); return false; }
    return true;
  }

  /* ---------- 3단계: 약관 동의 ---------- */
  var AGREES = [
    { key: 'travel', req: true, label: '국외여행 표준약관에 동의합니다',
      detail: '<p>회사와 여행자는 공정거래위원회 국외여행 표준약관에 따라 여행 계약을 맺습니다. 여행 요금, 일정 변경, 손해 배상에 관한 사항은 이 약관을 따릅니다.</p>' +
        '<p><a class="text-link" href="terms.html#overseas" target="_blank" rel="noopener">여행약관 전문 보기<span class="sr-only">(새 창)</span></a></p>' },
    { key: 'privacy', req: true, label: '개인정보 수집·이용에 동의합니다',
      detail: '<p>수집 항목: 예약자 이름, 휴대폰 번호, 이메일, 여행자 한글·영문 이름, 생년월일, 성별<br>이용 목적: 항공권 발권, 숙소 예약, 보험 가입, 예약 안내<br>보유 기간: 계약 기록 5년 (전자상거래법)</p>' +
        '<p>동의를 거부할 수 있으며, 거부하면 예약을 진행할 수 없습니다. <a class="text-link" href="privacy.html" target="_blank" rel="noopener">개인정보 처리방침 전문 보기<span class="sr-only">(새 창)</span></a></p>' },
    { key: 'third', req: true, label: '개인정보 제3자 제공에 동의합니다',
      detail: function () {
        return '<p>받는 곳: ' + esc(dest.flight.split(' (')[0]) + ', 현지 숙소, 현지 여행사, 여행자 보험사<br>제공 목적: 항공권 발권, 숙소·현지 일정 예약, 보험 가입<br>제공 항목: 여행자 한글·영문 이름, 생년월일, 성별, 휴대폰 번호<br>보유 기간: 여행 종료 후 각 회사의 규정에 따름</p>' +
          '<p>국외 이전: 현지 숙소와 여행사(' + esc(dest.name) + ')에 예약 시스템과 이메일로 전송하며, 여행이 끝날 때까지 이용합니다. 동의를 거부하면 예약을 진행할 수 없습니다.</p>';
      } },
    { key: 'marketing', req: false, label: '새 시즌 여행지와 혜택 소식을 받겠습니다',
      detail: '<p>새 시즌 여행지 공개, 조기 예약 할인 소식을 문자와 이메일로 보내 드립니다. 언제든 수신을 거부할 수 있습니다.</p>' }
  ];

  function step3() {
    var q = quote();
    mainEl.innerHTML =
      '<form data-form novalidate>' +
      '<section class="panel" aria-labelledby="p3-title">' +
        '<h2 class="panel__title" id="p3-title" tabindex="-1">결제 방법</h2>' +
        '<div class="notice-box"><strong>지금은 결제하지 않습니다.</strong> 담당자가 영업일 기준 하루 안에 자리와 요청 사항을 확인한 뒤, 예약금 ' + GY.won(q.deposit) + ' 결제 링크를 문자로 보내 드립니다.</div>' +
        '<fieldset class="field u-mt"><legend class="field__label">결제할 방법</legend>' +
        '<div class="radio-cards">' +
          '<label class="radio-card"><input type="radio" name="pay" value="card"' + (state.pay === 'card' ? ' checked' : '') + '><span><strong>신용카드</strong><small>결제 링크에서 할부를 고를 수 있습니다</small></span></label>' +
          '<label class="radio-card"><input type="radio" name="pay" value="transfer"' + (state.pay === 'transfer' ? ' checked' : '') + '><span><strong>계좌 이체</strong><small>예약자 이름으로 입금할 계좌를 문자로 보내 드립니다</small></span></label>' +
        '</div></fieldset>' +
      '</section>' +
      '<section class="panel" aria-labelledby="p3b-title">' +
        '<h2 class="panel__title" id="p3b-title">약관 동의</h2>' +
        '<div class="agree">' +
          '<div class="agree__all"><label class="check"><input type="checkbox" data-agree-all><span>아래 내용에 모두 동의합니다</span></label></div>' +
          '<ul class="agree__list">' + AGREES.map(function (a) {
            var detail = typeof a.detail === 'function' ? a.detail() : a.detail;
            return '<li class="agree__item"><div class="agree__row">' +
              '<label class="check"><input type="checkbox" data-agree="' + a.key + '"' + (state.agree[a.key] ? ' checked' : '') + '>' +
              '<span><span class="' + (a.req ? 'agree__req">[필수]' : 'agree__opt">[선택]') + '</span>' + a.label + '</span></label>' +
              '<button class="agree__toggle" type="button" aria-expanded="false" aria-controls="agree-' + a.key + '">내용 보기</button></div>' +
              '<div class="agree__detail" id="agree-' + a.key + '" hidden>' + detail + '</div></li>';
          }).join('') + '</ul>' +
        '</div>' +
        '<p class="field__error u-mt-sm" data-agree-error role="alert"></p>' +
      '</section>' +
      actionsHTML('이전', GY.won(q.total) + ' 예약하기') +
      '</form>';

    var form = mainEl.querySelector('[data-form]');
    var all = form.querySelector('[data-agree-all]');
    var boxes = form.querySelectorAll('[data-agree]');
    function syncAll() {
      all.checked = Array.prototype.every.call(boxes, function (b) { return b.checked; });
    }
    syncAll();
    all.addEventListener('change', function () {
      boxes.forEach(function (b) { b.checked = all.checked; state.agree[b.dataset.agree] = all.checked; });
    });
    var errBox = form.querySelector('[data-agree-error]');
    function clearIfDone() {
      if (AGREES.every(function (a) { return !a.req || state.agree[a.key]; })) errBox.textContent = '';
    }
    all.addEventListener('change', clearIfDone);
    boxes.forEach(function (b) {
      b.addEventListener('change', function () { state.agree[b.dataset.agree] = b.checked; syncAll(); clearIfDone(); });
    });
    form.querySelectorAll('.agree__toggle').forEach(function (t) {
      t.addEventListener('click', function () {
        var open = t.getAttribute('aria-expanded') !== 'true';
        t.setAttribute('aria-expanded', String(open));
        t.textContent = open ? '접기' : '내용 보기';
        document.getElementById(t.getAttribute('aria-controls')).hidden = !open;
      });
    });
    form.querySelectorAll('[name="pay"]').forEach(function (r) {
      r.addEventListener('change', function () { state.pay = r.value; });
    });
    form.querySelector('[data-prev]').addEventListener('click', function () { go(2); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var missing = AGREES.filter(function (a) { return a.req && !state.agree[a.key]; });
      var errEl = form.querySelector('[data-agree-error]');
      if (missing.length) {
        errEl.textContent = '필수 항목에 동의해야 예약할 수 있습니다. (' + missing.map(function (a) { return a.label.replace(/에 동의합니다|을 확인했습니다/, ''); }).join(', ') + ')';
        form.querySelector('[data-agree="' + missing[0].key + '"]').focus();
        return;
      }
      errEl.textContent = '';
      submit();
    });
  }

  /* ---------- 예약 저장 ---------- */
  function submit() {
    var d = dep();
    var fresh = GY.findDeparture(dest, state.date);
    if (!fresh || fresh.left < people()) {
      GY.toast('그사이 자리가 줄었습니다. 출발일이나 인원을 다시 골라 주세요.');
      go(1);
      return;
    }
    var q = quote();
    var res = {
      no: GY.newReservationNo(state.date),
      destId: dest.id,
      title: dest.title,
      date: state.date,
      returnDate: GY.toISO(d.returnDate),
      adults: state.adults,
      children: state.children,
      singles: state.singles,
      contact: state.contact,
      travelers: state.travelers,
      request: state.request,
      pay: state.pay,
      marketing: state.agree.marketing,
      lines: q.lines,
      total: q.total,
      deposit: q.deposit,
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    GY.store.save(res);
    state.submitted = res;
    go(4);
  }

  /* ---------- 4단계: 예약 완료 ---------- */
  function step4() {
    var r = state.submitted;
    var d = GY.parseISO(r.date);
    var balanceDue = GY.addDays(d, -30);
    var briefing = GY.addDays(d, -14);
    mainEl.innerHTML =
      '<section class="complete" aria-labelledby="done-title">' +
        '<h2 class="complete__title" id="done-title" tabindex="-1">예약이 완료되었습니다</h2>' +
        '<p class="complete__desc">' + esc(r.contact.name) + ' 님, ' + esc(dest.title) + ' ' + GY.fmtDate(d) + ' 출발로 ' + (r.adults + r.children) + '명 자리를 잡아 두었습니다. 예약 내용은 예약 확인 페이지에서 언제든 볼 수 있습니다.</p>' +
        '<div class="complete__no"><span>예약번호</span><strong>' + r.no + '</strong></div>' +
        '<ol class="next-steps">' +
          '<li><div><strong>담당자 확인 전화</strong><p>영업일 기준 하루 안에 ' + esc(r.contact.phone) + '(으)로 전화드려 자리와 요청 사항을 확인합니다.</p></div></li>' +
          '<li><div><strong>예약금 결제</strong><p>문자로 받은 링크에서 예약금 ' + GY.won(r.deposit) + '을 3일 안에 결제해 주세요. 기한이 지나면 예약이 자동으로 취소됩니다.</p></div></li>' +
          '<li><div><strong>잔금 결제</strong><p>' + GY.fmtDate(balanceDue) + '까지 잔금 ' + GY.won(r.total - r.deposit) + '을 결제합니다.</p></div></li>' +
          '<li><div><strong>출발 전 1:1 브리핑</strong><p>' + GY.fmtDate(briefing) + ' 무렵 담당자가 일정, 준비물, 현지 날씨를 설명해 드립니다.</p></div></li>' +
        '</ol>' +
        '<div class="complete__actions">' +
          '<a class="btn btn--primary" href="reservation.html?no=' + encodeURIComponent(r.no) + '">예약 내용 보기</a>' +
          '<a class="btn btn--outline" href="index.html">홈으로</a>' +
        '</div>' +
      '</section>';
  }

  /* ---------- 단계 이동 ---------- */
  var renderers = { 1: step1, 2: step2, 3: step3, 4: step4 };
  function go(n, initial) {
    state.step = n;
    page.classList.toggle('is-complete', n === 4);
    renderSteps();
    renderers[n]();
    renderSummary();
    if (!initial) {
      var top = page.querySelector('.steps').getBoundingClientRect().top + window.scrollY - 96;
      window.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
      var title = mainEl.querySelector('[tabindex="-1"]');
      if (title) title.focus({ preventScroll: true });
    }
  }

  /* 입력 중에 페이지를 떠나려 하면 확인합니다 */
  window.addEventListener('beforeunload', function (e) {
    if (state.step === 2 || state.step === 3) { e.preventDefault(); e.returnValue = ''; }
  });

  go(1, true);
})();
