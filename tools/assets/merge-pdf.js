/* Merge PDF (pdf-lib, runs fully in the browser) */
(function () {
  'use strict';
  var T = window.Tools;
  var doc = document;

  var dropzone = doc.getElementById('dropzone');
  var fileInput = doc.getElementById('fileInput');
  var mergeBtn = doc.getElementById('mergeBtn');
  var clearBtn = doc.getElementById('clearBtn');
  var sortBtn = doc.getElementById('sortBtn');
  var listEl = doc.getElementById('list');
  var emptyEl = doc.getElementById('emptyMsg');
  var alertEl = doc.getElementById('alert');
  var summaryEl = doc.getElementById('summary');
  var hintEl = doc.getElementById('needHint');
  var resultBox = doc.getElementById('resultBox');
  var resultText = doc.getElementById('resultText');
  var redownloadBtn = doc.getElementById('redownloadBtn');

  var items = [];
  var seq = 0;
  var runToken = 0;
  var inspecting = 0;
  var merging = false;
  var lastBlob = null;
  var lastBlobName = '';
  var lastPages = 0;

  if (T.loadPdfLib) { T.loadPdfLib().catch(function () { /* handled later */ }); }

  function isPdf(file) {
    var ty = String((file && file.type) || '').toLowerCase();
    var n = String((file && file.name) || '').toLowerCase();
    return ty === 'application/pdf' || /\.pdf$/.test(n);
  }

  function hideResult() {
    resultBox.hidden = true;
    lastBlob = null;
    lastBlobName = '';
    lastPages = 0;
  }

  function addFiles(files) {
    var added = [];
    files.forEach(function (file) {
      var it = {
        id: ++seq,
        file: file,
        name: file.name || ('document-' + seq),
        size: file.size || 0,
        pageCount: 0,
        status: 'loading',
        errorKey: null
      };
      if (!isPdf(file)) {
        it.status = 'error';
        it.errorKey = 'errNotPdf';
      } else {
        added.push(it);
      }
      items.push(it);
    });
    hideResult();
    T.showAlert(alertEl, '');
    render();
    if (added.length) inspect(added);
  }

  async function inspect(list) {
    inspecting++;
    render();
    var PDFDocument;
    try {
      var lib = await T.loadPdfLib();
      PDFDocument = lib.PDFDocument;
    } catch (e) {
      list.forEach(function (it) { it.status = 'error'; it.errorKey = 'errLibLoad'; });
      inspecting--;
      render();
      T.showAlert(alertEl, T.t('errLibLoad'));
      return;
    }
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      if (items.indexOf(it) === -1) continue; // removed meanwhile
      try {
        var buf = await it.file.arrayBuffer();
        var pdf = await PDFDocument.load(new Uint8Array(buf));
        it.pageCount = pdf.getPageCount();
        it.status = 'ready';
        it.errorKey = null;
      } catch (err) {
        it.status = 'error';
        var msg = String((err && err.message) || err);
        it.errorKey = /encrypt/i.test(msg) ? 'errPdfEncrypted' : 'errPdfLoad';
      }
      render();
    }
    inspecting--;
    render();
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
    if (!items[index]) return;
    items.splice(index, 1);
    hideResult();
    render();
  }

  function counts() {
    var ready = 0, loading = 0, failed = 0, pages = 0, size = 0;
    items.forEach(function (it) {
      if (it.status === 'ready') { ready++; pages += it.pageCount; size += it.size; }
      else if (it.status === 'loading') loading++;
      else failed++;
    });
    return { ready: ready, loading: loading, failed: failed, pages: pages, size: size, total: items.length };
  }

  function render() {
    var c = counts();
    emptyEl.hidden = items.length > 0;
    var busy = merging || inspecting > 0 || c.loading > 0;
    mergeBtn.disabled = merging || busy || c.ready < 2;
    clearBtn.disabled = merging || items.length === 0;
    sortBtn.disabled = merging || busy || items.length < 2;
    if (hintEl) hintEl.hidden = !(items.length > 0 && !busy && c.ready < 2);

    if (!items.length) summaryEl.textContent = '';
    else if (c.failed > 0 && c.ready > 0) {
      summaryEl.textContent = T.t('mergeSummarySome', { n: c.ready, pages: c.pages, size: T.fmtBytes(c.size), failed: c.failed });
    } else if (c.ready > 0) {
      summaryEl.textContent = T.t('mergeSummary', { n: c.ready, pages: c.pages, size: T.fmtBytes(c.size) });
    } else {
      summaryEl.textContent = '';
    }

    if (!merging) {
      mergeBtn.textContent = T.t('mergeBtn');
    }

    listEl.textContent = '';
    items.forEach(function (it, idx) {
      var row = T.el('li', { className: 'item' + (it.status === 'error' ? ' is-error' : '') });
      row.appendChild(T.el('span', { className: 'item-index', text: String(idx + 1) }));
      var thumb = T.el('span', { className: 'thumb pdf-thumb', text: 'PDF', 'aria-hidden': 'true' });
      row.appendChild(thumb);

      var info = T.el('div', { className: 'item-info' });
      info.appendChild(T.el('div', { className: 'item-name', text: it.name, title: it.name }));
      var meta = T.el('div', { className: 'item-meta' });
      if (it.status === 'loading') {
        meta.appendChild(T.el('span', { className: 'spinner', 'aria-hidden': 'true' }));
        meta.appendChild(doc.createTextNode(T.t('loadingPdf')));
      } else if (it.status === 'error') {
        meta.appendChild(T.el('span', { className: 'err', text: it.errorKey ? T.t(it.errorKey) : T.t('errPdfLoad') }));
      } else {
        meta.appendChild(doc.createTextNode(T.t('pages', { n: it.pageCount })));
        meta.appendChild(doc.createTextNode(' · ' + T.fmtBytes(it.size)));
      }
      info.appendChild(meta);
      row.appendChild(info);

      var side = T.el('div', { className: 'item-side' });
      side.appendChild(T.el('button', {
        type: 'button', className: 'btn-icon', text: '↑',
        'aria-label': T.t('moveUp'), title: T.t('moveUp'),
        disabled: merging || idx === 0,
        onclick: function () { move(idx, -1); }
      }));
      side.appendChild(T.el('button', {
        type: 'button', className: 'btn-icon', text: '↓',
        'aria-label': T.t('moveDown'), title: T.t('moveDown'),
        disabled: merging || idx === items.length - 1,
        onclick: function () { move(idx, 1); }
      }));
      side.appendChild(T.el('button', {
        type: 'button', className: 'btn-icon', text: '✕',
        'aria-label': T.t('remove'), title: T.t('remove'),
        disabled: merging,
        onclick: function () { removeAt(idx); }
      }));
      row.appendChild(side);
      listEl.appendChild(row);
    });
  }

  async function merge() {
    if (merging) return;
    T.showAlert(alertEl, '');
    var valid = items.filter(function (it) { return it.status === 'ready'; });
    if (valid.length < 2) { T.showAlert(alertEl, T.t('mergeNeed2')); return; }

    var token = ++runToken;
    merging = true;
    hideResult();
    render();

    var PDFDocument;
    try {
      var lib = await T.loadPdfLib();
      PDFDocument = lib.PDFDocument;
    } catch (e) {
      merging = false;
      render();
      T.showAlert(alertEl, T.t('errLibLoad'));
      return;
    }

    try {
      var merged = await PDFDocument.create();
      merged.setTitle('Merged PDF');
      merged.setProducer('ohs575-lab Free Web Tools');
      merged.setCreator('https://ohs575-lab.github.io/tools/merge-pdf.html');
      merged.setCreationDate(new Date());
      var totalPages = 0;
      var skipped = 0;
      var doneCount = 0;

      for (var i = 0; i < items.length; i++) {
        if (token !== runToken) { merging = false; render(); return; }
        var it = items[i];
        if (it.status !== 'ready') { skipped++; continue; }
        mergeBtn.textContent = T.t('merging', { done: doneCount, total: valid.length });
        try {
          var src = await PDFDocument.load(new Uint8Array(await it.file.arrayBuffer()));
          var copied = await merged.copyPages(src, src.getPageIndices());
          copied.forEach(function (p) { merged.addPage(p); });
          totalPages += copied.length;
          doneCount++;
        } catch (err) {
          skipped++;
          it.status = 'error';
          var msg = String((err && err.message) || err);
          it.errorKey = /encrypt/i.test(msg) ? 'errPdfEncrypted' : 'errPdfLoad';
          // A failed encrypted document invalidates the merged output built with ignoreEncryption-less load;
          // keep going with the other readable files.
        }
        render();
      }

      if (token !== runToken) { merging = false; render(); return; }
      if (totalPages === 0) {
        merging = false;
        render();
        T.showAlert(alertEl, T.t('errPdfLoad'));
        return;
      }
      var out = await merged.save();
      if (token !== runToken) { merging = false; render(); return; }
      var blob = new Blob([out], { type: 'application/pdf' });
      lastBlob = blob;
      lastBlobName = 'merged.pdf';
      lastPages = totalPages;
      T.downloadBlob(blob, lastBlobName);
      merging = false;
      render();
      resultText.textContent = T.t('mergeDone', { pages: totalPages, size: T.fmtBytes(blob.size) });
      resultBox.hidden = false;
      if (skipped > 0) T.showAlert(alertEl, T.t('mergeSkipped', { n: skipped }));
    } catch (e) {
      merging = false;
      render();
      T.showAlert(alertEl, T.t('errPdfLoad'));
    }
  }

  function clearAll() {
    runToken++;
    merging = false;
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
  mergeBtn.addEventListener('click', merge);
  clearBtn.addEventListener('click', clearAll);
  if (sortBtn) sortBtn.addEventListener('click', sortByName);
  redownloadBtn.addEventListener('click', function () {
    if (lastBlob) T.downloadBlob(lastBlob, lastBlobName);
  });
  doc.addEventListener('langchange', function () {
    if (!resultBox.hidden && lastBlob) {
      resultText.textContent = T.t('mergeDone', { pages: lastPages, size: T.fmtBytes(lastBlob.size) });
    }
    render();
  });

  render();
})();
