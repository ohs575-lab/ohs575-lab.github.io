/* Image Compressor */
(function () {
  'use strict';
  var T = window.Tools;
  var doc = document;

  var dropzone = doc.getElementById('dropzone');
  var fileInput = doc.getElementById('fileInput');
  var qualityEl = doc.getElementById('quality');
  var qualityVal = doc.getElementById('qualityVal');
  var maxWidthEl = doc.getElementById('maxWidth');
  var outFormatEl = doc.getElementById('outFormat');
  var summaryEl = doc.getElementById('summary');
  var zipBtn = doc.getElementById('zipBtn');
  var clearBtn = doc.getElementById('clearBtn');
  var listEl = doc.getElementById('list');
  var emptyEl = doc.getElementById('emptyMsg');
  var alertEl = doc.getElementById('alert');

  var items = [];
  var seq = 0;
  var runToken = 0;
  var processing = false;
  var zipping = false;

  function readOptions() {
    var q = Number(qualityEl.value);
    if (!isFinite(q)) q = 80;
    q = Math.min(100, Math.max(10, q));
    var mw = Number(maxWidthEl.value);
    if (!isFinite(mw) || mw <= 0) mw = 0;
    else mw = Math.min(20000, Math.max(16, Math.round(mw)));
    return { quality: q / 100, maxWidth: mw, format: outFormatEl.value };
  }

  function targetMime(inputMime, format) {
    if (format === 'jpeg') return 'image/jpeg';
    if (format === 'webp') return 'image/webp';
    if (format === 'png') return 'image/png';
    if (inputMime === 'image/png') return 'image/png';
    if (inputMime === 'image/webp') return 'image/webp';
    return 'image/jpeg';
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
        errorText: '',
        blob: null,
        outName: '',
        outSize: 0,
        keptOriginal: false,
        w: 0,
        h: 0
      };
      if (!T.isSupportedImage(file)) {
        it.status = 'error';
        it.errorKey = 'errUnsupported';
        it.errorText = '';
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
    // reset finished/error items so new settings are applied
    items.forEach(function (it) {
      if (it.status === 'done') { it.status = 'pending'; it.blob = null; it.outSize = 0; }
    });
    processing = true;
    render();

    for (var i = 0; i < items.length; i++) {
      if (token !== runToken) return;
      var it = items[i];
      if (T.imageMimeOf(it.file) !== it.inputMime) it.inputMime = T.imageMimeOf(it.file);
      if (!T.isSupportedImage(it.file)) {
        it.status = 'error';
        it.errorKey = 'errUnsupported';
        render();
        continue;
      }
      try {
        var mime = targetMime(it.inputMime, opts.format);
        var res = await T.renderImageBlob(it.file, {
          maxWidth: opts.maxWidth,
          mime: mime,
          quality: opts.quality,
          background: mime === 'image/jpeg' ? '#ffffff' : null
        });
        if (token !== runToken) return;
        var blob = res.blob;
        var outMime = mime;
        var outName = T.baseName(it.name) + '-min.' + T.extForMime(mime);
        var keptOriginal = false;
        // Same format and no gain: keep the original bytes (smallest result wins).
        if (mime === it.inputMime && blob.size >= it.size) {
          blob = it.file;
          outMime = it.inputMime;
          outName = it.name;
          keptOriginal = true;
        }
        it.blob = blob;
        it.outMime = outMime;
        it.outName = outName;
        it.outSize = blob.size;
        it.keptOriginal = keptOriginal;
        it.w = res.width;
        it.h = res.height;
        it.status = 'done';
        it.errorKey = null;
      } catch (err) {
        if (token !== runToken) return;
        it.status = 'error';
        it.errorKey = (err && err.message === 'decode') ? 'errDecode'
          : (err && err.message === 'encode') ? 'errEncode' : 'errUnknown';
        it.errorText = '';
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
    var done = 0, pending = 0, failed = 0;
    var before = 0, after = 0;
    items.forEach(function (it) {
      if (it.status === 'done') { done++; before += it.size; after += it.outSize; }
      else if (it.status === 'error') failed++;
      else pending++;
    });
    return { done: done, pending: pending, failed: failed, before: before, after: after, total: items.length };
  }

  function updateSummary() {
    var d = summaryData();
    if (!items.length) {
      summaryEl.textContent = '';
      return;
    }
    if (processing && d.pending > 0) {
      summaryEl.textContent = T.t('compressSummaryProgress', { done: d.done, total: d.total });
      return;
    }
    if (d.done === 0) {
      summaryEl.textContent = d.failed ? T.t('filesCount', { n: d.failed }) : '';
      return;
    }
    var pct = d.before > 0 ? Math.round((1 - d.after / d.before) * 100) : 0;
    var text;
    if (pct > 0) {
      text = T.t('compressSummary', { n: d.done, before: T.fmtBytes(d.before), after: T.fmtBytes(d.after), pct: pct });
    } else {
      text = T.t('compressSummaryNoSave', { n: d.done, before: T.fmtBytes(d.before), after: T.fmtBytes(d.after) });
    }
    summaryEl.textContent = text;
  }

  function render() {
    updateSummary();
    emptyEl.hidden = items.length > 0;
    var anyDone = items.some(function (it) { return it.status === 'done'; });
    zipBtn.disabled = zipping || processing || !anyDone;
    clearBtn.disabled = zipping || items.length === 0;

    listEl.textContent = '';
    items.forEach(function (it) {
      var row = T.el('li', { className: 'item' + (it.status === 'error' ? ' is-error' : '') });

      if (it.thumbUrl) {
        row.appendChild(T.el('img', { className: 'thumb', src: it.thumbUrl, alt: '', loading: 'lazy' }));
      }

      var info = T.el('div', { className: 'item-info' });
      info.appendChild(T.el('div', { className: 'item-name', text: it.name, title: it.name }));

      var meta = T.el('div', { className: 'item-meta' });
      if (it.status === 'pending') {
        meta.appendChild(T.el('span', { className: 'spinner', 'aria-hidden': 'true' }));
        meta.appendChild(doc.createTextNode(T.t('processing')));
      } else if (it.status === 'error') {
        meta.appendChild(T.el('span', { className: 'err', text: it.errorKey ? T.t(it.errorKey) : (it.errorText || T.t('errUnknown')) }));
      } else {
        meta.appendChild(doc.createTextNode(T.fmtBytes(it.size)));
        meta.appendChild(T.el('span', { className: 'arrow', text: '→' }));
        meta.appendChild(doc.createTextNode(T.fmtBytes(it.outSize)));
        meta.appendChild(doc.createTextNode(' · ' + T.t('dims', { w: it.w, h: it.h })));
        if (it.keptOriginal) meta.appendChild(doc.createTextNode(' · ' + T.t('keptOriginal')));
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
      var zip = T.zipStore(files);
      T.downloadBlob(zip, 'compressed-images.zip');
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

  /* Events */
  T.setupDropzone(dropzone, fileInput, addFiles);
  qualityEl.addEventListener('input', function () {
    qualityVal.textContent = qualityEl.value + '%';
    scheduleRun();
  });
  qualityVal.textContent = qualityEl.value + '%';
  maxWidthEl.addEventListener('input', scheduleRun);
  maxWidthEl.addEventListener('change', function () {
    if (maxWidthEl.value) {
      var v = Math.round(Number(maxWidthEl.value));
      if (isFinite(v) && v > 0) maxWidthEl.value = String(v);
    }
    scheduleRun();
  });
  outFormatEl.addEventListener('change', scheduleRun);
  zipBtn.addEventListener('click', downloadZip);
  clearBtn.addEventListener('click', clearAll);
  doc.addEventListener('langchange', function () {
    qualityVal.textContent = qualityEl.value + '%';
    render();
  });

  // Expose for testing / debugging
  window.CompressorState = { items: items, get: function () { return items; } };
  render();
})();
