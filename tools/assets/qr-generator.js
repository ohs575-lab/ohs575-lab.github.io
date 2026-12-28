/* QR 코드 생성기 — qrcode-generator(순수 JS, 로컬 파일)로 브라우저에서 즉시 생성 */
(function () {
  'use strict';
  var T = window.Tools;
  var doc = document;

  var tabBtns = doc.querySelectorAll('.tabbar button[data-tab]');
  var panels = doc.querySelectorAll('.tab-panel');
  var textEl = doc.getElementById('qrText');
  var ssidEl = doc.getElementById('wifiSsid');
  var passEl = doc.getElementById('wifiPass');
  var secEl = doc.getElementById('wifiSec');
  var hiddenEl = doc.getElementById('wifiHidden');
  var emailTo = doc.getElementById('emailTo');
  var emailSubject = doc.getElementById('emailSubject');
  var emailBody = doc.getElementById('emailBody');
  var sizeRange = doc.getElementById('qrSize');
  var sizeVal = doc.getElementById('qrSizeVal');
  var fgColor = doc.getElementById('qrFg');
  var bgColor = doc.getElementById('qrBg');
  var eccSel = doc.getElementById('qrEcc');
  var canvas = doc.getElementById('qrCanvas');
  var infoEl = doc.getElementById('qrInfo');
  var payloadEl = doc.getElementById('qrPayload');
  var downloadBtn = doc.getElementById('downloadBtn');
  var alertEl = doc.getElementById('alert');

  var currentTab = 'text';
  var timer = null;
  var hasCode = false;

  function L(ko, en) { return T.getLang() === 'en' ? en : ko; }

  function escWifi(s) {
    return String(s || '').replace(/([\\;,:"])/g, '\\$1');
  }

  function buildPayload() {
    if (currentTab === 'wifi') {
      var ssid = String(ssidEl.value || '');
      if (!ssid) return '';
      var sec = secEl.value;
      var p = 'WIFI:T:' + sec + ';S:' + escWifi(ssid) + ';';
      if (sec !== 'nopass') p += 'P:' + escWifi(passEl.value || '') + ';';
      if (hiddenEl && hiddenEl.checked) p += 'H:true;';
      p += ';';
      return p;
    }
    if (currentTab === 'email') {
      var to = String(emailTo.value || '').trim();
      var subj = String(emailSubject.value || '');
      var body = String(emailBody.value || '');
      if (!to && !subj && !body) return '';
      var q = [];
      if (subj) q.push('subject=' + encodeURIComponent(subj));
      if (body) q.push('body=' + encodeURIComponent(body));
      return 'mailto:' + encodeURIComponent(to).replace(/%40/g, '@') + (q.length ? '?' + q.join('&') : '');
    }
    return String(textEl.value || '').trim();
  }

  function setTab(tab) {
    currentTab = tab;
    tabBtns.forEach(function (b) {
      var on = b.getAttribute('data-tab') === tab;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.setAttribute('tabindex', on ? '0' : '-1');
    });
    panels.forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== tab; });
    draw();
  }

  function draw() {
    T.showAlert(alertEl, '');
    var payload = buildPayload();
    payloadEl.textContent = payload ? (payload.length > 300 ? payload.slice(0, 300) + '…' : payload) : L('(내용을 입력하면 QR 코드가 만들어집니다)', '(Enter content to generate a QR code)');

    if (!payload) {
      var ctx0 = canvas.getContext('2d');
      canvas.width = 320; canvas.height = 320;
      ctx0.fillStyle = '#ffffff'; ctx0.fillRect(0, 0, 320, 320);
      hasCode = false;
      downloadBtn.disabled = true;
      infoEl.textContent = '';
      return;
    }

    if (typeof window.qrcode !== 'function') {
      T.showAlert(alertEl, L('QR 라이브러리를 불러오지 못했습니다.', 'Could not load the QR library.'));
      return;
    }
    try {
      window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs['UTF-8'];
      var ecc = eccSel.value || 'M';
      var qr = window.qrcode(0, ecc);
      qr.addData(payload, 'Byte');
      qr.make();
      var count = qr.getModuleCount();
      var margin = 4;
      var total = count + margin * 2;
      var want = parseInt(sizeRange.value, 10) || 320;
      var cell = Math.max(1, Math.floor(want / total));
      var px = cell * total;
      canvas.width = px;
      canvas.height = px;
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = bgColor.value || '#ffffff';
      ctx.fillRect(0, 0, px, px);
      ctx.fillStyle = fgColor.value || '#000000';
      for (var r = 0; r < count; r++) {
        for (var c = 0; c < count; c++) {
          if (qr.isDark(r, c)) ctx.fillRect((c + margin) * cell, (r + margin) * cell, cell, cell);
        }
      }
      hasCode = true;
      downloadBtn.disabled = false;
      infoEl.textContent = L(
        'QR 버전 ' + ((count - 17) / 4) + ' · ' + count + '×' + count + ' 모듈 · 오류 정정 ' + ecc + ' · 출력 ' + px + '×' + px + 'px',
        'QR version ' + ((count - 17) / 4) + ' · ' + count + '×' + count + ' modules · ECC ' + ecc + ' · output ' + px + '×' + px + ' px'
      );
    } catch (e) {
      hasCode = false;
      downloadBtn.disabled = true;
      infoEl.textContent = '';
      T.showAlert(alertEl, L('입력 내용이 너무 길어 QR 코드로 만들 수 없습니다. 내용을 줄여 주세요.', 'The content is too long for a QR code. Please shorten it.'));
    }
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(draw, 120);
  }

  function download() {
    if (!hasCode) return;
    canvas.toBlob(function (blob) {
      if (blob) T.downloadBlob(blob, 'qr-code.png');
    }, 'image/png');
  }

  tabBtns.forEach(function (b) {
    b.addEventListener('click', function () { setTab(b.getAttribute('data-tab')); });
    b.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      var list = Array.prototype.slice.call(tabBtns);
      var idx = list.indexOf(b);
      var next = list[(idx + (e.key === 'ArrowRight' ? 1 : list.length - 1)) % list.length];
      next.focus();
      setTab(next.getAttribute('data-tab'));
    });
  });
  [textEl, ssidEl, passEl, emailTo, emailSubject, emailBody].forEach(function (el) {
    if (!el) return;
    el.addEventListener('input', schedule);
  });
  secEl.addEventListener('change', draw);
  if (hiddenEl) hiddenEl.addEventListener('change', draw);
  fgColor.addEventListener('input', schedule);
  bgColor.addEventListener('input', schedule);
  eccSel.addEventListener('change', draw);
  sizeRange.addEventListener('input', function () {
    sizeVal.textContent = sizeRange.value + 'px';
    schedule();
  });
  downloadBtn.addEventListener('click', download);
  doc.addEventListener('langchange', draw);

  sizeVal.textContent = sizeRange.value + 'px';
  setTab('text');
})();
