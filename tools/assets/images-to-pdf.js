/* Images to PDF (pdf-lib, runs fully in the browser) */
(function () {
  'use strict';
  var T = window.Tools;
  var doc = document;

  var dropzone = doc.getElementById('dropzone');
  var fileInput = doc.getElementById('fileInput');
  var pageSizeEl = doc.getElementById('pageSize');
  var makeBtn = doc.getElementById('makeBtn');
  var clearBtn = doc.getElementById('clearBtn');
  var sortBtn = doc.getElementById('sortBtn');
  var listEl = doc.getElementById('list');
  var emptyEl = doc.getElementById('emptyMsg');
  var alertEl = doc.getElementById('alert');
  var summaryEl = doc.getElementById('summary');
  var resultBox = doc.getElementById('resultBox');
  var resultText = doc.getElementById('resultText');
  var redownloadBtn = doc.getElementById('redownloadBtn');

  var A4_W = 595.28;  // pt
  var A4_H = 841.89;  // pt
  var MARGIN = 24;    // pt
  var PX_TO_PT = 0.75; // CSS px @96dpi

  var items = [];
  var seq = 0;
  var runToken = 0;
  var making = false;
  var workingId = null;
  var lastBlob = null;
  var lastBlobName = '';
  var lastPageCount = 0;

  // Warm up the pdf-lib CDN while the user picks files.
  if (T.loadPdfLib) { T.loadPdfLib().catch(function () { /* handled on click */ }); }

  function addFiles(files) {
    files.forEach(function (file) {
      var it = {
        id: ++seq,
        file: file,
        name: file.name || ('image-' + seq),
        size: file.size || 0,
        thumbUrl: T.isSupportedImage(file) ? URL.createObjectURL(file) : null,
        status: 'ready',
        errorKey: null
      };
      if (!T.isSupportedImage(file)) {
        it.status = 'error';
        it.errorKey = 'errUnsupported';
      }
      items.push(it);
    });
    hideResult();
    render();
  }

  function revokeItem(it) {
    if (it.thumbUrl) {
      try { URL.revokeObjectURL(it.thumbUrl); } catch (e) { /* ignore */ }
      it.thumbUrl = null;
    }
  }

  function hideResult() {
    resultBox.hidden = true;
    lastBlob = null;
    lastBlobName = '';
    lastPageCount = 0;
  }

  function move(index, delta) {
    var target = index + delta;
    if (target < 0 || target >= items.length) return;
    var tmp = items[index];
    items[index] = items[target];
    items[target] = tmp;
    hideResult();
    render();
  }

  function removeAt(index) {
    var it = items[index];
    if (!it) return;
    revokeItem(it);
    items.splice(index, 1);
    hideResult();
    render();
  }

  function summaryText() {
    if (!items.length) return '';
    var ready = items.filter(function (it) { return it.status !== 'error'; });
    var total = ready.reduce(function (s, it) { return s + it.size; }, 0);
    return T.t('pdfSummary', { n: items.length, size: T.fmtBytes(total) });
  }

  function render() {
    emptyEl.hidden = items.length > 0;
    makeBtn.disabled = making || !items.some(function (it) { return it.status === 'ready'; });
    clearBtn.disabled = making || items.length === 0;
    sortBtn.disabled = making || items.length < 2;
    summaryEl.textContent = summaryText();

    listEl.textContent = '';
    items.forEach(function (it, idx) {
      var row = T.el('li', { className: 'item' + (it.status === 'error' ? ' is-error' : '') });
      row.appendChild(T.el('span', { className: 'item-index', text: String(idx + 1) }));
      if (it.thumbUrl) row.appendChild(T.el('img', { className: 'thumb', src: it.thumbUrl, alt: '', loading: 'lazy' }));

      var info = T.el('div', { className: 'item-info' });
      info.appendChild(T.el('div', { className: 'item-name', text: it.name, title: it.name }));
      var meta = T.el('div', { className: 'item-meta' });
      if (it.status === 'error') {
        meta.appendChild(T.el('span', { className: 'err', text: it.errorKey ? T.t(it.errorKey) : T.t('errUnknown') }));
      } else if (workingId === it.id) {
        meta.appendChild(T.el('span', { className: 'spinner', 'aria-hidden': 'true' }));
        meta.appendChild(doc.createTextNode(T.t('processing')));
      } else {
        meta.appendChild(doc.createTextNode(T.fmtBytes(it.size)));
      }
      info.appendChild(meta);
      row.appendChild(info);

      var side = T.el('div', { className: 'item-side' });
      var upBtn = T.el('button', {
        type: 'button', className: 'btn-icon', text: '↑',
        'aria-label': T.t('moveUp'), title: T.t('moveUp'),
        disabled: making || idx === 0,
        onclick: function () { move(idx, -1); }
      });
      var downBtn = T.el('button', {
        type: 'button', className: 'btn-icon', text: '↓',
        'aria-label': T.t('moveDown'), title: T.t('moveDown'),
        disabled: making || idx === items.length - 1,
        onclick: function () { move(idx, 1); }
      });
      var delBtn = T.el('button', {
        type: 'button', className: 'btn-icon', text: '✕',
        'aria-label': T.t('remove'), title: T.t('remove'),
        disabled: making,
        onclick: function () { removeAt(idx); }
      });
      side.appendChild(upBtn);
      side.appendChild(downBtn);
      side.appendChild(delBtn);
      row.appendChild(side);
      listEl.appendChild(row);
    });
  }

  function setBusyUI(done, total) {
    if (making) {
      makeBtn.textContent = T.t('makingPdf', { done: done, total: total });
    } else {
      makeBtn.setAttribute('data-i18n-idle', '1');
      makeBtn.textContent = T.t('makePdf');
    }
  }

  async function makePdf() {
    if (making) return;
    T.showAlert(alertEl, '');
    var ready = items.filter(function (it) { return it.status === 'ready'; });
    if (!items.length) { T.showAlert(alertEl, T.t('pdfNeedImages')); return; }
    if (!ready.length) { T.showAlert(alertEl, T.t('pdfNeedValid')); return; }

    var mode = pageSizeEl.value;
    var token = ++runToken;
    making = true;
    hideResult();
    setBusyUI(0, ready.length);
    render();

    var PDFDocument;
    try {
      var lib = await T.loadPdfLib();
      PDFDocument = lib.PDFDocument;
    } catch (e) {
      making = false;
      workingId = null;
      render();
      T.showAlert(alertEl, T.t('errLibLoad'));
      return;
    }

    try {
      var pdf = await PDFDocument.create();
      pdf.setTitle('Images PDF');
      pdf.setProducer('ohs575-lab Free Web Tools');
      pdf.setCreator('https://ohs575-lab.github.io/tools/images-to-pdf.html');
      pdf.setCreationDate(new Date());

      var pageCount = 0;
      var failed = 0;
      for (var i = 0; i < items.length; i++) {
        if (token !== runToken) { making = false; workingId = null; render(); return; }
        var it = items[i];
        if (it.status !== 'ready') { failed++; continue; }
        workingId = it.id;
        setBusyUI(pageCount, ready.length);
        render();

        try {
          var isPng = T.imageMimeOf(it.file) === 'image/png';
          var outMime = isPng ? 'image/png' : 'image/jpeg';
          var res = await T.renderImageBlob(it.file, {
            maxWidth: 0,
            mime: outMime,
            quality: isPng ? undefined : 0.92,
            background: isPng ? null : '#ffffff'
          });
          if (token !== runToken) { making = false; workingId = null; render(); return; }
          var bytes = new Uint8Array(await res.blob.arrayBuffer());
          var img = isPng ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
          var iw = res.width, ih = res.height;

          if (mode === 'original') {
            var pw = iw * PX_TO_PT, ph = ih * PX_TO_PT;
            pdf.addPage([pw, ph]).drawImage(img, { x: 0, y: 0, width: pw, height: ph });
          } else {
            var landscape = mode === 'a4-landscape' || (mode === 'a4-auto' && iw > ih);
            var pageW = landscape ? A4_H : A4_W;
            var pageH = landscape ? A4_W : A4_H;
            var availW = pageW - MARGIN * 2;
            var availH = pageH - MARGIN * 2;
            var scale = Math.min(availW / iw, availH / ih);
            var dw = iw * scale, dh = ih * scale;
            pdf.addPage([pageW, pageH]).drawImage(img, {
              x: (pageW - dw) / 2,
              y: (pageH - dh) / 2,
              width: dw,
              height: dh
            });
          }
          pageCount++;
        } catch (err) {
          failed++;
          it.status = 'error';
          it.errorKey = (err && err.message === 'decode') ? 'errDecode'
            : (err && err.message === 'encode') ? 'errEncode' : 'errUnknown';
        }
        workingId = null;
        setBusyUI(pageCount, ready.length);
        render();
      }

      if (token !== runToken) { making = false; workingId = null; render(); return; }
      if (pageCount === 0) {
        making = false;
        render();
        T.showAlert(alertEl, T.t('pdfNeedValid'));
        return;
      }
      setBusyUI(pageCount, ready.length);
      var out = await pdf.save();
      if (token !== runToken) { making = false; render(); return; }
      var blob = new Blob([out], { type: 'application/pdf' });
      var readyCount = items.filter(function (it) { return it.status === 'ready'; }).length;
      var filename = readyCount === 1 && items.length === 1
        ? T.baseName(items[0].name) + '.pdf'
        : 'images.pdf';
      lastBlob = blob;
      lastBlobName = filename;
      lastPageCount = pageCount;
      T.downloadBlob(blob, filename);
      making = false;
      setBusyUI(pageCount, ready.length);
      render();
      resultText.textContent = T.t('pdfDone', { pages: pageCount, size: T.fmtBytes(blob.size) });
      resultBox.hidden = false;
    } catch (e) {
      making = false;
      workingId = null;
      render();
      T.showAlert(alertEl, T.t('errLibLoad'));
    }
  }

  function clearAll() {
    runToken++;
    making = false;
    workingId = null;
    items.forEach(revokeItem);
    items = [];
    hideResult();
    T.showAlert(alertEl, '');
    render();
  }

  function sortByName() {
    items.sort(function (a, b) {
      return String(a.name).localeCompare(String(b.name), undefined, { numeric: true, sensitivity: 'base' });
    });
    hideResult();
    render();
  }

  T.setupDropzone(dropzone, fileInput, addFiles);
  makeBtn.addEventListener('click', makePdf);
  clearBtn.addEventListener('click', clearAll);
  sortBtn.addEventListener('click', sortByName);
  redownloadBtn.addEventListener('click', function () {
    if (lastBlob) T.downloadBlob(lastBlob, lastBlobName);
  });
  pageSizeEl.addEventListener('change', hideResult);
  doc.addEventListener('langchange', function () {
    setBusyUI(0, 0);
    if (!resultBox.hidden && lastBlob) {
      resultText.textContent = T.t('pdfDone', { pages: lastPageCount, size: T.fmtBytes(lastBlob.size) });
    }
    render();
  });

  setBusyUI(0, 0);
  render();
})();
