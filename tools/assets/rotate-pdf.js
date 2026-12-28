/* PDF 회전 (pdf-lib, runs fully in the browser) */
(function () {
  'use strict';
  var T = window.Tools;
  var doc = document;

  var dropzone = doc.getElementById('dropzone');
  var fileInput = doc.getElementById('fileInput');
  var fileArea = doc.getElementById('fileArea');
  var summaryEl = doc.getElementById('summary');
  var scopeInputs = doc.querySelectorAll('input[name="rotScope"]');
  var angleInputs = doc.querySelectorAll('input[name="rotAngle"]');
  var rangeField = doc.getElementById('rangeField');
  var rangeInput = doc.getElementById('rangeInput');
  var rangeMsg = doc.getElementById('rangeMsg');
  var rotateBtn = doc.getElementById('rotateBtn');
  var clearBtn = doc.getElementById('clearBtn');
  var resultBox = doc.getElementById('resultBox');
  var resultText = doc.getElementById('resultText');
  var redownloadBtn = doc.getElementById('redownloadBtn');
  var alertEl = doc.getElementById('alert');

  var state = {
    lib: null, PDFDocument: null, bytes: null, name: '', pageCount: 0,
    busy: false, lastBlob: null, lastName: '', lastInfo: ''
  };

  if (T.loadPdfLib) { T.loadPdfLib().catch(function () {}); }

  function L(ko, en) { return T.getLang() === 'en' ? en : ko; }

  function radioVal(list, fallback) {
    for (var i = 0; i < list.length; i++) if (list[i].checked) return list[i].value;
    return fallback;
  }
  function scope() { return radioVal(scopeInputs, 'all'); }
  function angle() { return parseInt(radioVal(angleInputs, '90'), 10) || 90; }

  function parseRange(text) {
    var pages = [], invalid = [];
    if (!text || !text.trim()) return { pages: pages, invalid: invalid };
    text.split(/[,，\s]+/).filter(function (t) { return t.length; }).forEach(function (tok) {
      var m = /^(\d+)\s*[-~]\s*(\d+)$/.exec(tok);
      if (m) {
        var a = parseInt(m[1], 10), b = parseInt(m[2], 10);
        if (a > b) { var t = a; a = b; b = t; }
        if (a < 1 || b > state.pageCount) invalid.push(tok);
        if (a < 1) a = 1;
        if (b > state.pageCount) b = state.pageCount;
        for (var i = a; i <= b; i++) pages.push(i);
      } else if (/^\d+$/.test(tok)) {
        var n = parseInt(tok, 10);
        if (n < 1 || n > state.pageCount) invalid.push(tok); else pages.push(n);
      } else invalid.push(tok);
    });
    var seen = {}, uniq = [];
    pages.forEach(function (p) { if (!seen[p]) { seen[p] = 1; uniq.push(p); } });
    uniq.sort(function (a, b) { return a - b; });
    return { pages: uniq, invalid: invalid };
  }

  function hideResult() {
    resultBox.hidden = true;
    state.lastBlob = null; state.lastName = ''; state.lastInfo = '';
  }

  function render() {
    if (!state.pageCount) { fileArea.hidden = true; summaryEl.textContent = ''; return; }
    fileArea.hidden = false;
    summaryEl.textContent = L(
      state.name + ' · 전체 ' + state.pageCount + '페이지 · ' + T.fmtBytes(state.bytes.length),
      state.name + ' · ' + state.pageCount + ' pages · ' + T.fmtBytes(state.bytes.length)
    );
    var isRange = scope() === 'range';
    rangeField.hidden = !isRange;
    rotateBtn.disabled = state.busy || state.pageCount < 1;
    clearBtn.disabled = state.busy;
    if (isRange) {
      var r = parseRange(rangeInput.value);
      if (r.invalid.length) {
        rangeMsg.textContent = L('범위를 확인하세요: ' + r.invalid.join(', ') + ' (전체 ' + state.pageCount + '페이지)', 'Check the range: ' + r.invalid.join(', ') + ' (' + state.pageCount + ' pages)');
        rangeMsg.className = 'hint warn';
      } else {
        rangeMsg.textContent = r.pages.length ? L(r.pages.length + '페이지 회전 대상', r.pages.length + ' page(s) will be rotated') : L('회전할 페이지를 입력하세요.', 'Enter the pages to rotate.');
        rangeMsg.className = 'hint';
      }
    }
  }

  function addFile(files) {
    var file = files && files[0];
    if (!file) return;
    var isPdf = String(file.type || '').toLowerCase() === 'application/pdf' || /\.pdf$/i.test(file.name || '');
    if (!isPdf) { T.showAlert(alertEl, T.t('errNotPdf')); return; }
    T.showAlert(alertEl, '');
    hideResult();
    state.name = file.name || 'document.pdf';
    state.pageCount = 0; state.bytes = null;
    fileArea.hidden = true;
    summaryEl.textContent = T.t('loadingPdf');

    (async function () {
      try {
        var lib = await T.loadPdfLib();
        var buf = await file.arrayBuffer();
        var pdf = await lib.PDFDocument.load(new Uint8Array(buf));
        state.lib = lib;
        state.PDFDocument = lib.PDFDocument;
        state.bytes = new Uint8Array(buf);
        state.pageCount = pdf.getPageCount();
        rangeInput.value = state.pageCount > 1 ? '1-' + state.pageCount : '1';
        render();
      } catch (err) {
        state.pageCount = 0; fileArea.hidden = true;
        var msg = String((err && err.message) || err);
        if (msg === 'pdflib-load-failed') T.showAlert(alertEl, T.t('errLibLoad'));
        else if (/encrypt/i.test(msg)) T.showAlert(alertEl, T.t('errPdfEncrypted'));
        else T.showAlert(alertEl, T.t('errPdfLoad'));
        summaryEl.textContent = '';
      }
    })();
  }

  async function rotate() {
    if (state.busy || !state.pageCount) return;
    T.showAlert(alertEl, '');
    var delta = angle();
    var targets;
    if (scope() === 'range') {
      var r = parseRange(rangeInput.value);
      if (r.invalid.length || !r.pages.length) {
        T.showAlert(alertEl, L('회전할 페이지 범위를 확인해 주세요.', 'Please check the page range to rotate.'));
        return;
      }
      targets = r.pages;
    } else {
      targets = [];
      for (var p = 1; p <= state.pageCount; p++) targets.push(p);
    }

    state.busy = true; render();
    try {
      var PDFDocument = state.PDFDocument || (state.lib && state.lib.PDFDocument);
      var degrees = state.lib.degrees;
      var pdf = await PDFDocument.load(state.bytes);
      var pages = pdf.getPages();
      targets.forEach(function (pageNo) {
        var pg = pages[pageNo - 1];
        if (!pg) return;
        var cur = 0;
        try { cur = pg.getRotation().angle || 0; } catch (e) { cur = 0; }
        cur = ((Math.round(cur) % 360) + 360) % 360;
        pg.setRotation(degrees((cur + delta) % 360));
      });
      pdf.setProducer('ohs575-lab Free Web Tools');
      pdf.setCreator('https://ohs575-lab.github.io/tools/rotate-pdf.html');
      var bytes = await pdf.save();
      var blob = new Blob([bytes], { type: 'application/pdf' });
      var fname = String(state.name).replace(/\.[^.]+$/, '') + '-rotated.pdf';
      state.lastBlob = blob; state.lastName = fname;
      state.lastInfo = L(
        'PDF 완성 · ' + targets.length + '페이지를 ' + delta + '° 회전 · ' + T.fmtBytes(blob.size),
        'PDF ready · rotated ' + targets.length + ' page(s) by ' + delta + '° · ' + T.fmtBytes(blob.size)
      );
      T.downloadBlob(blob, fname);
      resultText.textContent = state.lastInfo;
      resultBox.hidden = false;
    } catch (e) {
      T.showAlert(alertEl, T.t('errPdfLoad'));
    }
    state.busy = false; render();
  }

  function clearAll() {
    state.bytes = null; state.pageCount = 0; state.name = '';
    hideResult(); T.showAlert(alertEl, '');
    rangeInput.value = ''; rangeMsg.textContent = '';
    fileInput.value = '';
    render();
  }

  scopeInputs.forEach(function (r) { r.addEventListener('change', function () { hideResult(); render(); }); });
  angleInputs.forEach(function (r) { r.addEventListener('change', function () { hideResult(); }); });
  rangeInput.addEventListener('input', function () { hideResult(); render(); });
  rotateBtn.addEventListener('click', rotate);
  clearBtn.addEventListener('click', clearAll);
  redownloadBtn.addEventListener('click', function () { if (state.lastBlob) T.downloadBlob(state.lastBlob, state.lastName); });
  doc.addEventListener('langchange', function () {
    if (state.lastInfo && !resultBox.hidden) resultText.textContent = state.lastInfo;
    render();
  });
  T.setupDropzone(dropzone, fileInput, addFile);
  render();
})();
