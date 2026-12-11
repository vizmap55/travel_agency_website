/* =========================================================
   TRIP · 예약 확인
   - 이 브라우저에 저장된 예약 목록
   - 예약번호와 예약자 이름으로 찾기
   - 예약 상세와 취소
   ========================================================= */
(function () {
  'use strict';
  var GY = window.GY;
  var esc = GY.esc;
  var page = document.querySelector('[data-reservation-page]');
  var content = page.querySelector('[data-res-content]');
  var form = page.querySelector('[data-lookup]');
  var errEl = page.querySelector('[data-lookup-error]');

  function maskPhone(p) { return String(p).replace(/^(\d{3})-(\d{3,4})-(\d{4})$/, function (m, a, b, c) { return a + '-' + '*'.repeat(b.length) + '-' + c; }); }
  function maskEmail(e) { return String(e).replace(/^(.{2})[^@]*(@.*)$/, '$1***$2'); }

  function statusBadge(r) {
    return '<span class="badge badge--' + r.status + '">' + GY.RES_STATUS[r.status] + '</span>';
  }

  /* ---------- 목록 ---------- */
  function renderList() {
    var list = GY.store.list();
    if (!list.length) {
      content.innerHTML =
        '<h2 class="res-content__title">이 브라우저에서 한 예약</h2>' +
        '<div class="empty"><p>이 브라우저에서 한 예약이 없습니다.<br>다른 기기에서 예약했다면 왼쪽에 예약번호와 이름을 입력해 찾아 주세요.</p>' +
        '<a class="btn btn--outline" href="index.html#destinations">이번 시즌 여행지 보기</a></div>';
      return;
    }
    content.innerHTML =
      '<h2 class="res-content__title">이 브라우저에서 한 예약 ' + list.length + '건</h2>' +
      '<div>' + list.map(function (r) {
        var dest = GY.findDestination(r.destId);
        return '<button class="res-item" type="button" data-open="' + esc(r.no) + '">' +
          GY.imgTag(dest ? dest.card : 'alps-lauterbrunnen', '', { small: true, sizes: '96px' }) +
          '<span><span class="res-item__no">' + esc(r.no) + '</span><br>' +
          '<span class="res-item__name">' + esc(r.title) + '</span><br>' +
          '<span class="res-item__date">' + GY.fmtDate(r.date) + ' 출발, ' + (r.adults + r.children) + '명</span></span>' +
          statusBadge(r) + '</button>';
      }).join('') + '</div>';
  }

  /* ---------- 상세 ---------- */
  function renderDetail(no) {
    var r = GY.store.get(no);
    if (!r) { renderList(); return; }
    var dest = GY.findDestination(r.destId);
    var dep = GY.parseISO(r.date);
    var balanceDue = GY.addDays(dep, -30);
    var past = dep < GY.today();
    var hasList = GY.store.list().length > 1;

    content.innerHTML =
      (hasList ? '<a class="res-detail__back" href="reservation.html">예약 목록으로</a>' : '') +
      '<article class="res-detail" aria-labelledby="res-title">' +
        '<div class="res-detail__top">' +
          '<div><p class="res-detail__no">예약번호 ' + esc(r.no) + '</p>' +
          '<h2 class="res-detail__name" id="res-title" tabindex="-1">' + esc(r.title) + '</h2></div>' +
          statusBadge(r) +
        '</div>' +
        (r.status === 'cancelled'
          ? '<div class="fee-preview u-mt">' + GY.fmtDate(r.cancelledAt.slice(0, 10)) + '에 취소한 예약입니다.</div>'
          : '') +
        '<section class="res-block"><h3>여행 일정</h3><dl class="dl-list">' +
          '<div><dt>출발</dt><dd>' + GY.fmtDate(dep) + '</dd></div>' +
          '<div><dt>귀국</dt><dd>' + GY.fmtDate(r.returnDate) + '</dd></div>' +
          '<div><dt>인원</dt><dd>성인 ' + r.adults + '명' + (r.children ? ', 아동 ' + r.children + '명' : '') + '</dd></div>' +
          '<div><dt>객실</dt><dd>2인 1실' + (r.singles ? ', 1인 1실 ' + r.singles + '명' : '') + '</dd></div>' +
        '</dl></section>' +
        '<section class="res-block"><h3>예약자</h3><dl class="dl-list">' +
          '<div><dt>이름</dt><dd>' + esc(r.contact.name) + '</dd></div>' +
          '<div><dt>휴대폰</dt><dd>' + esc(maskPhone(r.contact.phone)) + '</dd></div>' +
          '<div><dt>이메일</dt><dd>' + esc(maskEmail(r.contact.email)) + '</dd></div>' +
        '</dl></section>' +
        '<section class="res-block"><h3>여행자</h3><dl class="dl-list res-travelers">' +
          r.travelers.map(function (t, i) {
            return '<div><dt>여행자 ' + (i + 1) + '</dt><dd>' + esc(t.nameKo) + ' (' + esc(t.lastEn) + ' ' + esc(t.firstEn) + ')<br>' +
              '<span class="res-travelers__meta">' + esc(t.type) + ', ' + (t.gender === '남' ? '남성' : '여성') + ', ' + esc(t.birth.replace(/-/g, '.')) + '</span></dd></div>';
          }).join('') +
        '</dl></section>' +
        '<section class="res-block"><h3>요금</h3><dl class="dl-list">' +
          r.lines.map(function (l) { return '<div><dt>' + esc(l.label) + '</dt><dd class="num">' + GY.won(l.amount) + '</dd></div>'; }).join('') +
          '<div><dt><strong>총 금액</strong></dt><dd class="num"><strong>' + GY.won(r.total) + '</strong></dd></div>' +
          '<div><dt>예약금</dt><dd class="num">' + GY.won(r.deposit) + ' (안내 문자를 받은 뒤 3일 안에)</dd></div>' +
          '<div><dt>잔금</dt><dd class="num">' + GY.won(r.total - r.deposit) + ' (' + GY.fmtDate(balanceDue) + '까지)</dd></div>' +
          '<div><dt>결제 방법</dt><dd>' + (r.pay === 'card' ? '신용카드' : '계좌 이체') + '</dd></div>' +
        '</dl></section>' +
        (r.request ? '<section class="res-block"><h3>요청 사항</h3><p class="notice-box">' + esc(r.request) + '</p></section>' : '') +
        '<div class="res-actions">' +
          (dest ? '<a class="btn btn--outline" href="' + GY.destUrl(dest.id) + '#itinerary">일정 다시 보기</a>' : '') +
          (r.status !== 'cancelled' && !past ? '<button class="btn btn--danger" type="button" data-cancel>예약 취소하기</button>' : '') +
        '</div>' +
      '</article>';

    var cancelBtn = content.querySelector('[data-cancel]');
    if (cancelBtn) cancelBtn.addEventListener('click', function () { openCancel(r); });
  }

  /* ---------- 취소 ---------- */
  function openCancel(r) {
    var dlg = document.getElementById('cancel-dialog');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'cancel-dialog';
      dlg.className = 'dialog';
      dlg.setAttribute('aria-labelledby', 'cancel-title');
      document.body.appendChild(dlg);
      dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
    }
    dlg.innerHTML =
      '<div class="dialog__head"><h2 class="dialog__title" id="cancel-title">예약을 취소할까요?</h2>' +
      '<button type="button" class="icon-btn" data-close aria-label="닫기">' + GY.icons.close + '</button></div>' +
      '<div class="dialog__body prose">' +
        '<p>' + esc(r.title) + ', ' + GY.fmtDate(r.date) + ' 출발 예약을 취소합니다. 취소한 예약은 되돌릴 수 없습니다.</p>' +
      '</div>' +
      '<div class="dialog__foot">' +
        '<button class="btn btn--outline" type="button" data-close>예약 유지하기</button>' +
        '<button class="btn btn--danger" type="button" data-confirm>예약 취소하기</button>' +
      '</div>';
    dlg.querySelector('[data-confirm]').addEventListener('click', function () {
      GY.store.update(r.no, {
        status: 'cancelled',
        cancelledAt: GY.toISO(GY.today())
      });
      dlg.close();
      renderDetail(r.no);
      GY.toast('예약을 취소했습니다.');
      var t = content.querySelector('#res-title');
      if (t) t.focus();
    });
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }

  /* ---------- 찾기 ---------- */
  var noInput = form.querySelector('#l-no');
  noInput.addEventListener('input', function () { noInput.value = noInput.value.toUpperCase(); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var no = noInput.value.trim();
    var name = form.querySelector('#l-name').value.trim();
    if (!no || !name) {
      errEl.textContent = '예약번호와 예약자 이름을 모두 입력해 주세요.';
      errEl.hidden = false;
      (no ? form.querySelector('#l-name') : noInput).focus();
      return;
    }
    var r = GY.store.get(no);
    if (!r || r.contact.name !== name) {
      errEl.textContent = '일치하는 예약이 없습니다. 예약 완료 화면이나 안내 문자의 예약번호를 다시 확인해 주세요.';
      errEl.hidden = false;
      return;
    }
    errEl.hidden = true;
    history.replaceState(null, '', 'reservation.html?no=' + encodeURIComponent(r.no));
    renderDetail(r.no);
    content.querySelector('#res-title').focus();
  });

  content.addEventListener('click', function (e) {
    var item = e.target.closest('[data-open]');
    if (!item) return;
    history.pushState(null, '', 'reservation.html?no=' + encodeURIComponent(item.dataset.open));
    renderDetail(item.dataset.open);
    content.querySelector('#res-title').focus();
  });
  content.addEventListener('click', function (e) {
    var back = e.target.closest('.res-detail__back');
    if (!back) return;
    e.preventDefault();
    history.pushState(null, '', 'reservation.html');
    renderList();
  });
  window.addEventListener('popstate', route);

  function route() {
    var no = new URLSearchParams(location.search).get('no');
    if (no && GY.store.get(no)) renderDetail(no); else renderList();
  }
  route();
})();
