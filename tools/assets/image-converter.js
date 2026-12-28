/* Image Converter (JPG <-> PNG <-> WebP) */
(function () {
  'use strict';
  var T = window.Tools;
  var doc = document;

  var dropzone = doc.getElementById('dropzone');
  var fileInput = doc.getElementById('fileInput');
  var qualityEl = doc.getElementById('quality');
  var qualityVal = doc.getElementById('qualityVal');
  var summaryEl = doc.getElementById('summary');
  var zipBtn = doc.getElementById('zipBtn');
  var clearBtn = doc.getElementById('clearBtn');
  var listEl = doc.getElementById('list');
  var emptyEl = doc.getElementById('emptyMsg');
  var alertEl = doc.getElementById('alert');
  var formatRadios = Array.prototype.slice.call(doc.querySelectorAll('input[name="targetFormat"]'));

  var items = [];
  var seq = 0;
  var runToken = 0;
  var processing = false;
  var zipping = false;

  function currentFormat() {
    for (var i = 0; i < formatRadios.length; i++) {
      if (formatRadios[i].checked) return formatRadios[i].value;
    }
    return 'png';
  }

  function targetMime() {
    var f = currentFormat();
    return f === 'jpeg' ? 'image/jpeg' : f === 'webp' ? 'image/webp' : 'image/png';
  }

  function readOptions() {
    var q = Number(qualityEl.value);
    if (!isFinite(q)) q = 90;
    q = Math.min(100, Math.max(10, q));
    return { quality: q / 100, mime: targetMime() };
  }

  function syncQualityEnabled() {
    var isPng = currentFormat() === 'png';
    qualityEl.disabled = isPng;
    qualityVal.classList.toggle('is-disabled', isPng);
  }

  function addFiles(files) {
    files.forEach(function (file) {
      var it = {
        id: ++seq,
        file: file,
        name: file.name || ('image-' + seq),
        size: file.size || 0,
        inputMime: T.imageMimeOf(file),
        thumbUrl: T.isSupportedImage(file) ? URL.createObjectURL(file) : null,
        status: 'pending',
        errorKey: null,
        blob: null,
        outName: '',
        outSize: 0,
        outMime: '',
        w: 0,
        h: 0
      };
      if (!T.isSupportedImage(file)) {
        it.status = 'error';
        it.errorKey = 'errUnsupported';
      }
      items.push(it);
    });
    render();
    scheduleRun(0);
  }

  function revokeItem(it) {
    if (it.thumbUrl) {
      try { URL.revokeObjectURL(it.thumbUrl); } catch (e) { /* ignore */ }
      it.thumbUrl = null;
    }
  }

  async function processAll() {
    var token = ++runToken;
    var opts = readOptions();
    T.showAlert(alertEl, '');
    if (!items.length) {
      processing = false;
      render();
      return;
    }
    items.forEach(function (it) {
      if (it.status === 'done') { it.status = 'pending'; it.blob = null; it.outSize = 0; }
    });
    processing = true;
    render();

    for (var i = 0; i < items.length; i++) {
      if (token !== runToken) return;
      var it = items[i];
      if (!T.isSupportedImage(it.file)) {
        it.status = 'error';
        it.errorKey = 'errUnsupported';
        render();
        continue;
      }
      try {
        var mime = opts.mime;
        var res = await T.renderImageBlob(it.file, {
          maxWidth: 0,
          mime: mime,
          quality: opts.quality,
          // Transparent PNG -> JPEG: fill the background with white.
          background: mime === 'image/jpeg' ? '#ffffff' : null
        });
        if (token !== runToken) return;
        it.blob = res.blob;
        it.outMime = mime;
        it.outName = T.baseName(it.name) + '.' + T.extForMime(mime);
        it.outSize = res.blob.size;
        it.w = res.width;
        it.h = res.height;
        it.status = 'done';
        it.errorKey = null;
      } catch (err) {
        if (token !== runToken) return;
        it.status = 'error';
        it.errorKey = (err && err.message === 'decode') ? 'errDecode'
          : (err && err.message === 'encode') ? 'errEncode' : 'errUnknown';
        it.blob = null;
      }
      render();
    }
    if (token !== runToken) return;
    processing = false;
    render();
  }

  var scheduleRun = T.debounce(function () {
    if (items.length) processAll(); else render();
  }, 280);

  function summaryData() {
    var done = 0, pending = 0, failed = 0, before = 0, after = 0;
    items.forEach(function (it) {
      if (it.status === 'done') { done++; before += it.size; after += it.outSize; }
      else if (it.status === 'error') failed++;
      else pending++;
    });
    return { done: done, pending: pending, failed: failed, before: before, after: after, total: items.length };
  }

  function updateSummary() {
    if (!items.length) { summaryEl.textContent = ''; return; }
    var d = summaryData();
    if (processing && d.pending > 0) {
      summaryEl.textContent = T.t('convertSummaryProgress', { done: d.done, total: d.total });
      return;
    }
    if (d.done === 0) { summaryEl.textContent = ''; return; }
    if (d.failed > 0) {
      summaryEl.textContent = T.t('convertSummaryPartial', {
        n: d.done, before: T.fmtBytes(d.before), after: T.fmtBytes(d.after), failed: d.failed
      });
    } else {
      summaryEl.textContent = T.t('convertSummary', {
        n: d.done, before: T.fmtBytes(d.before), after: T.fmtBytes(d.after)
      });
    }
  }

  function render() {
    syncQualityEnabled();
    updateSummary();
    emptyEl.hidden = items.length > 0;
    var anyDone = items.some(function (it) { return it.status === 'done'; });
    zipBtn.disabled = zipping || processing || !anyDone;
    clearBtn.disabled = zipping || items.length === 0;

    listEl.textContent = '';
    items.forEach(function (it) {
      var row = T.el('li', { className: 'item' + (it.status === 'error' ? ' is-error' : '') });
      if (it.thumbUrl) row.appendChild(T.el('img', { className: 'thumb', src: it.thumbUrl, alt: '', loading: 'lazy' }));

      var info = T.el('div', { className: 'item-info' });
      info.appendChild(T.el('div', { className: 'item-name', text: it.name, title: it.name }));
      var meta = T.el('div', { className: 'item-meta' });
      if (it.status === 'pending') {
        meta.appendChild(T.el('span', { className: 'spinner', 'aria-hidden': 'true' }));
        meta.appendChild(doc.createTextNode(T.t('processing')));
      } else if (it.status === 'error') {
        meta.appendChild(T.el('span', { className: 'err', text: it.errorKey ? T.t(it.errorKey) : T.t('errUnknown') }));
      } else {
        meta.appendChild(doc.createTextNode(T.fmtBytes(it.size)));
        meta.appendChild(T.el('span', { className: 'arrow', text: '→' }));
        meta.appendChild(doc.createTextNode(T.fmtBytes(it.outSize)));
        var outExt = T.extForMime(it.outMime).toUpperCase();
        meta.appendChild(doc.createTextNode(' · ' + outExt + ' · ' + T.t('dims', { w: it.w, h: it.h })));
      }
      info.appendChild(meta);
      row.appendChild(info);

      var side = T.el('div', { className: 'item-side' });
      if (it.status === 'done') {
        var pct = it.size > 0 ? Math.round((1 - it.outSize / it.size) * 100) : 0;
        var pillText = pct > 0 ? ('-' + pct + '%') : (pct < 0 ? ('+' + Math.abs(pct) + '%') : '0%');
        side.appendChild(T.el('span', { className: 'pill ' + (pct > 0 ? 'pill-ok' : 'pill-flat'), text: pillText }));
        side.appendChild(T.el('button', {
          type: 'button',
          className: 'btn btn-sm btn-secondary',
          text: T.t('download'),
          onclick: function () { T.downloadBlob(it.blob, it.outName); }
        }));
      } else if (it.status === 'error') {
        side.appendChild(T.el('span', { className: 'pill pill-err', text: '!' }));
      }
      row.appendChild(side);
      listEl.appendChild(row);
    });
  }

  async function downloadZip() {
    var done = items.filter(function (it) { return it.status === 'done' && it.blob; });
    if (!done.length || zipping) return;
    zipping = true;
    render();
    try {
      var used = new Set();
      var files = [];
      for (var i = 0; i < done.length; i++) {
        var it = done[i];
        var buf = await it.blob.arrayBuffer();
        files.push({ name: T.uniqueName(it.outName, used), data: new Uint8Array(buf) });
      }
      T.downloadBlob(T.zipStore(files), 'converted-images.zip');
    } catch (e) {
      T.showAlert(alertEl, T.t('errUnknown'));
    }
    zipping = false;
    render();
  }

  function clearAll() {
    runToken++;
    processing = false;
    items.forEach(revokeItem);
    items = [];
    T.showAlert(alertEl, '');
    render();
  }

  T.setupDropzone(dropzone, fileInput, addFiles);
  formatRadios.forEach(function (r) {
    r.addEventListener('change', function () {
      syncQualityEnabled();
      scheduleRun(0);
    });
  });
  qualityEl.addEventListener('input', function () {
    qualityVal.textContent = qualityEl.value + '%';
    scheduleRun();
  });
  qualityVal.textContent = qualityEl.value + '%';
  zipBtn.addEventListener('click', downloadZip);
  clearBtn.addEventListener('click', clearAll);
  doc.addEventListener('langchange', render);

  render();
})();
