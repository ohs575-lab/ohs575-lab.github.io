/* PDF 분할·페이지 추출/삭제 (pdf-lib, runs fully in the browser) */
(function () {
  'use strict';
  var T = window.Tools;
  var doc = document;

  var dropzone = doc.getElementById('dropzone');
  var fileInput = doc.getElementById('fileInput');
  var fileArea = doc.getElementById('fileArea');
  var summaryEl = doc.getElementById('summary');
  var rangeInput = doc.getElementById('rangeInput');
  var rangeMsg = doc.getElementById('rangeMsg');
  var modeInputs = doc.querySelectorAll('input[name="splitMode"]');
  var chipsEl = doc.getElementById('chips');
  var selSummary = doc.getElementById('selSummary');
  var selAllBtn = doc.getElementById('selAllBtn');
  var selNoneBtn = doc.getElementById('selNoneBtn');
  var splitBtn = doc.getElementById('splitBtn');
  var zipBtn = doc.getElementById('splitZipBtn');
  var clearBtn = doc.getElementById('clearBtn');
  var resultBox = doc.getElementById('resultBox');
  var resultText = doc.getElementById('resultText');
  var redownloadBtn = doc.getElementById('redownloadBtn');
  var alertEl = doc.getElementById('alert');

  var state = {
    lib: null,
    PDFDocument: null,
    bytes: null,      // Uint8Array of the source PDF
    name: '',
    pageCount: 0,
    selected: {},     // 1-based page -> true
    busy: false,
    lastBlob: null,
    lastName: ''
  };

  if (T.loadPdfLib) { T.loadPdfLib().catch(function () {}); }

  function L(ko, en) { return T.getLang() === 'en' ? en : ko; }

  function mode() {
    for (var i = 0; i < modeInputs.length; i++) if (modeInputs[i].checked) return modeInputs[i].value;
    return 'extract';
  }

  function selectedList() {
    var out = [];
    for (var p = 1; p <= state.pageCount; p++) if (state.selected[p]) out.push(p);
    return out;
  }

  function hideResult() {
    resultBox.hidden = true;
    state.lastBlob = null;
    state.lastName = '';
  }

  function parseRange(text) {
    // returns {pages:[...], invalid:[tokens]}
    var pages = [], invalid = [];
    if (!text || !text.trim()) return { pages: pages, invalid: invalid };
    var tokens = text.split(/[,，\s]+/).filter(function (t) { return t.length; });
    tokens.forEach(function (tok) {
      var m = /^(\d+)\s*[-~]\s*(\d+)$/.exec(tok);
      if (m) {
        var a = parseInt(m[1], 10), b = parseInt(m[2], 10);
        if (a > b) { var tmp = a; a = b; b = tmp; }
        if (a < 1 || b > state.pageCount) { invalid.push(tok); }
        if (a < 1) a = 1;
        if (b > state.pageCount) b = state.pageCount;
        for (var i = a; i <= b; i++) pages.push(i);
      } else if (/^\d+$/.test(tok)) {
        var n = parseInt(tok, 10);
        if (n < 1 || n > state.pageCount) invalid.push(tok); else pages.push(n);
      } else {
        invalid.push(tok);
      }
    });
    var seen = {}, uniq = [];
    pages.forEach(function (p) { if (!seen[p]) { seen[p] = true; uniq.push(p); } });
    uniq.sort(function (a, b) { return a - b; });
    return { pages: uniq, invalid: invalid };
  }

  function selectionToRangeText(list) {
    if (!list.length) return '';
    var parts = [], start = list[0], prev = list[0];
    for (var i = 1; i <= list.length; i++) {
      var cur = list[i];
      if (cur === prev + 1) { prev = cur; continue; }
      parts.push(start === prev ? String(start) : (start + '-' + prev));
      start = prev = cur;
    }
    return parts.join(', ');
  }

  function render() {
    if (state.pageCount === 0) {
      fileArea.hidden = true;
      summaryEl.textContent = '';
      return;
    }
    fileArea.hidden = false;
    var sel = selectedList();
    var total = state.pageCount;
    summaryEl.textContent = L(
      state.name + ' · 전체 ' + total + '페이지 · ' + T.fmtBytes(state.bytes.length),
      state.name + ' · ' + total + ' pages · ' + T.fmtBytes(state.bytes.length)
    );

    var all = sel.length === total;
    selSummary.textContent = all
      ? L('전체 ' + total + '페이지 선택됨', 'All ' + total + ' page(s) selected')
      : L(sel.length + '페이지 선택됨 / 전체 ' + total + '페이지', sel.length + ' of ' + total + ' page(s) selected');

    var m = mode();
    splitBtn.textContent = m === 'remove'
      ? L('선택 페이지 삭제 후 PDF', 'Delete selected pages → PDF')
      : L('선택 페이지 추출 PDF', 'Extract selected pages → PDF');

    splitBtn.disabled = state.busy || total <= 1 || (m === 'remove' ? sel.length === total || sel.length === 0 : sel.length === 0);
    zipBtn.disabled = state.busy || total <= 1;
    selAllBtn.disabled = state.busy;
    selNoneBtn.disabled = state.busy;

    chipsEl.textContent = '';
    for (var p = 1; p <= total; p++) {
      (function (page) {
        var b = T.el('button', {
          type: 'button', className: 'chip', text: String(page),
          'aria-pressed': state.selected[page] ? 'true' : 'false',
          'aria-label': L(page + '페이지', 'Page ' + page),
          onclick: function () {
            if (state.busy) return;
            if (state.selected[page]) delete state.selected[page]; else state.selected[page] = true;
            hideResult();
            syncRangeFromSelection();
            render();
          }
        });
        chipsEl.appendChild(b);
      })(p);
    }
  }

  function syncRangeFromSelection() {
    rangeInput.value = selectionToRangeText(selectedList());
    rangeMsg.textContent = '';
  }

  function applyRange(text, fromUser) {
    var r = parseRange(text);
    state.selected = {};
    r.pages.forEach(function (p) { state.selected[p] = true; });
    if (r.invalid.length) {
      rangeMsg.textContent = L(
        '범위를 확인하세요: ' + r.invalid.join(', ') + ' (전체 ' + state.pageCount + '페이지)',
        'Check the range: ' + r.invalid.join(', ') + ' (document has ' + state.pageCount + ' pages)'
      );
      rangeMsg.className = 'hint warn';
    } else if (fromUser) {
      rangeMsg.textContent = r.pages.length ? L(r.pages.length + '페이지 선택됨', r.pages.length + ' page(s) selected') : L('선택된 페이지가 없습니다.', 'No pages selected.');
      rangeMsg.className = 'hint';
    } else {
      rangeMsg.textContent = '';
      rangeMsg.className = 'hint';
    }
    hideResult();
    render();
  }

  function addFile(files) {
    var file = files && files[0];
    if (!file) return;
    var isPdf = String(file.type || '').toLowerCase() === 'application/pdf' || /\.pdf$/i.test(file.name || '');
    if (!isPdf) {
      T.showAlert(alertEl, T.t('errNotPdf'));
      return;
    }
    T.showAlert(alertEl, '');
    hideResult();
    state.name = file.name || 'document.pdf';
    state.bytes = null;
    state.pageCount = 0;
    state.selected = {};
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
        state.selected = {};
        for (var p = 1; p <= state.pageCount; p++) state.selected[p] = true;
        rangeInput.value = state.pageCount > 1 ? '1-' + state.pageCount : '1';
        rangeMsg.textContent = '';
        rangeMsg.className = 'hint';
        render();
      } catch (err) {
        state.pageCount = 0;
        fileArea.hidden = true;
        var msg = String((err && err.message) || err);
        if (msg === 'pdflib-load-failed') T.showAlert(alertEl, T.t('errLibLoad'));
        else if (/encrypt/i.test(msg)) T.showAlert(alertEl, T.t('errPdfEncrypted'));
        else T.showAlert(alertEl, T.t('errPdfLoad'));
        summaryEl.textContent = '';
      }
    })();
  }

  async function makePdfDoc(indices) {
    var PDFDocument = state.PDFDocument || (state.lib && state.lib.PDFDocument);
    var src = await PDFDocument.load(state.bytes);
    var out = await PDFDocument.create();
    var copied = await out.copyPages(src, indices);
    copied.forEach(function (pg) { out.addPage(pg); });
    out.setProducer('ohs575-lab Free Web Tools');
    out.setCreator('https://ohs575-lab.github.io/tools/split-pdf.html');
    out.setCreationDate(new Date());
    return out.save();
  }

  function baseName(name) {
    return String(name || 'document').replace(/\.[^.]+$/, '');
  }

  async function extractOrRemove() {
    if (state.busy) return;
    T.showAlert(alertEl, '');
    var sel = selectedList();
    var m = mode();
    var indices;
    if (m === 'remove') {
      if (!sel.length) { T.showAlert(alertEl, L('삭제할 페이지를 선택해 주세요.', 'Select the pages to delete.')); return; }
      if (sel.length === state.pageCount) { T.showAlert(alertEl, L('모든 페이지는 삭제할 수 없습니다.', 'You cannot delete every page.')); return; }
      var keep = {};
      sel.forEach(function (p) { keep[p] = true; });
      indices = [];
      for (var p = 1; p <= state.pageCount; p++) if (!keep[p]) indices.push(p - 1);
    } else {
      if (!sel.length) { T.showAlert(alertEl, L('추출할 페이지를 선택해 주세요.', 'Select the pages to extract.')); return; }
      indices = sel.map(function (p) { return p - 1; });
    }

    state.busy = true; render();
    try {
      var bytes = await makePdfDoc(indices);
      var blob = new Blob([bytes], { type: 'application/pdf' });
      var fname = baseName(state.name) + (m === 'remove' ? '-removed' : '-extract') + '.pdf';
      state.lastBlob = blob; state.lastName = fname;
      T.downloadBlob(blob, fname);
      resultText.textContent = L(
        'PDF 완성 · ' + indices.length + '페이지 · ' + T.fmtBytes(blob.size),
        'PDF ready · ' + indices.length + ' page(s) · ' + T.fmtBytes(blob.size)
      );
      resultBox.hidden = false;
    } catch (e) {
      T.showAlert(alertEl, T.t('errPdfLoad'));
    }
    state.busy = false; render();
  }

  async function splitZip() {
    if (state.busy) return;
    T.showAlert(alertEl, '');
    state.busy = true; render();
    var zipHtml = zipBtn.innerHTML;
    zipBtn.innerHTML = L('ZIP 만드는 중…', 'Building ZIP…');
    try {
      var files = [];
      var pad = String(state.pageCount).length;
      for (var p = 1; p <= state.pageCount; p++) {
        var bytes = await makePdfDoc([p - 1]);
        var num = String(p);
        while (num.length < pad) num = '0' + num;
        files.push({ name: baseName(state.name) + '-p' + num + '.pdf', data: bytes });
      }
      var zipBlob = T.zipStore(files);
      var fname = baseName(state.name) + '-pages.zip';
      state.lastBlob = zipBlob; state.lastName = fname;
      T.downloadBlob(zipBlob, fname);
      resultText.textContent = L(
        '페이지별 PDF ' + files.length + '개를 ZIP으로 저장 · ' + T.fmtBytes(zipBlob.size),
        files.length + ' single-page PDFs zipped · ' + T.fmtBytes(zipBlob.size)
      );
      resultBox.hidden = false;
    } catch (e) {
      T.showAlert(alertEl, T.t('errPdfLoad'));
    }
    zipBtn.innerHTML = zipHtml;
    state.busy = false; render();
  }

  function clearAll() {
    state.bytes = null; state.pageCount = 0; state.selected = {}; state.name = '';
    hideResult();
    T.showAlert(alertEl, '');
    rangeInput.value = '';
    rangeMsg.textContent = '';
    fileInput.value = '';
    render();
    dropzone.focus();
  }

  var rangeTimer = null;
  rangeInput.addEventListener('input', function () {
    clearTimeout(rangeTimer);
    var val = rangeInput.value;
    rangeTimer = setTimeout(function () { if (state.pageCount) applyRange(val, true); }, 350);
  });
  rangeInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); clearTimeout(rangeTimer); if (state.pageCount) applyRange(rangeInput.value, true); }
  });

  modeInputs.forEach(function (r) { r.addEventListener('change', function () { hideResult(); render(); }); });
  selAllBtn.addEventListener('click', function () {
    if (state.busy) return;
    for (var p = 1; p <= state.pageCount; p++) state.selected[p] = true;
    syncRangeFromSelection(); hideResult(); render();
  });
  selNoneBtn.addEventListener('click', function () {
    if (state.busy) return;
    state.selected = {};
    syncRangeFromSelection(); hideResult(); render();
  });
  splitBtn.addEventListener('click', extractOrRemove);
  zipBtn.addEventListener('click', splitZip);
  clearBtn.addEventListener('click', clearAll);
  redownloadBtn.addEventListener('click', function () { if (state.lastBlob) T.downloadBlob(state.lastBlob, state.lastName); });
  doc.addEventListener('langchange', function () {
    if (!resultBox.hidden && state.lastBlob) {
      resultText.textContent = L('다시 받을 준비 완료 · ' + T.fmtBytes(state.lastBlob.size), 'Ready to download again · ' + T.fmtBytes(state.lastBlob.size));
    }
    render();
  });

  T.setupDropzone(dropzone, fileInput, addFile);
  render();
})();
