/* 여권·증명사진 리사이즈·자르기 (Canvas, 브라우저 로컬 처리) */
(function () {
  'use strict';
  var T = window.Tools;
  var doc = document;

  var PRESETS = {
    passport: { cmW: 3.5, cmH: 4.5, pxW: 413, pxH: 531, ko: '한국 여권사진 3.5×4.5cm', en: 'Korean passport 3.5×4.5 cm' },
    id3x4:    { cmW: 3,   cmH: 4,   pxW: 354, pxH: 472, ko: '반명함 3×4cm (운전면허·주민등록·이력서)', en: 'ID photo 3×4 cm (licence, resident, résumé)' },
    usvisa:   { cmW: 5,   cmH: 5,   pxW: 591, pxH: 591, ko: '미국 비자 5×5cm (2×2 in)', en: 'US visa 5×5 cm (2×2 in)' },
    square:   { cmW: 5,   cmH: 5,   pxW: 600, pxH: 600, ko: '정사각 1:1 (600×600px)', en: 'Square 1:1 (600×600 px)' }
  };
  var DPI = 300;

  var dropzone = doc.getElementById('dropzone');
  var fileInput = doc.getElementById('fileInput');
  var editor = doc.getElementById('editorArea');
  var stage = doc.getElementById('photoStage');
  var canvas = doc.getElementById('photoCanvas');
  var presetSel = doc.getElementById('presetSel');
  var zoomRange = doc.getElementById('zoomRange');
  var zoomVal = doc.getElementById('zoomVal');
  var qualityRange = doc.getElementById('qualityRange');
  var qualityVal = doc.getElementById('qualityVal');
  var resetBtn = doc.getElementById('resetBtn');
  var replaceBtn = doc.getElementById('replaceBtn');
  var downloadBtn = doc.getElementById('downloadBtn');
  var metaEl = doc.getElementById('photoMeta');
  var alertEl = doc.getElementById('alert');

  var S = {
    img: null, imgW: 0, imgH: 0,
    preset: 'passport',
    zoom: 1,          // 1 = cover fit
    ox: 0, oy: 0,     // offset in output px from center
    frameW: 413, frameH: 531,
    dragging: false, lastX: 0, lastY: 0,
    blob: null, blobUrl: '', estSize: 0, renderTimer: null, blobToken: 0,
    hasPhoto: false
  };

  function L(ko, en) { return T.getLang() === 'en' ? en : ko; }
  function cls(name) { return PRESETS[name] || PRESETS.passport; }

  function setupPresetOptions() {
    for (var key in PRESETS) {
      if (!Object.prototype.hasOwnProperty.call(PRESETS, key)) continue;
      var opt = doc.createElement('option');
      opt.value = key;
      opt.setAttribute('data-ko', PRESETS[key].ko);
      opt.setAttribute('data-en', PRESETS[key].en);
      opt.textContent = T.getLang() === 'en' ? PRESETS[key].en : PRESETS[key].ko;
      presetSel.appendChild(opt);
    }
    presetSel.value = S.preset;
  }

  function coverScale() {
    return Math.max(S.frameW / S.imgW, S.frameH / S.imgH);
  }

  function clampOffsets() {
    var sc = coverScale() * S.zoom;
    var maxX = Math.max(0, (S.imgW * sc - S.frameW) / 2);
    var maxY = Math.max(0, (S.imgH * sc - S.frameH) / 2);
    if (S.ox > maxX) S.ox = maxX; if (S.ox < -maxX) S.ox = -maxX;
    if (S.oy > maxY) S.oy = maxY; if (S.oy < -maxY) S.oy = -maxY;
  }

  function layoutStage() {
    // 화면 표시 크기: 최대 300px 폭, 비율 유지
    var maxW = Math.min(300, Math.max(140, (stage.parentElement && stage.parentElement.clientWidth) || 300));
    var dispW = maxW, dispH = Math.round(maxW * S.frameH / S.frameW);
    stage.style.width = dispW + 'px';
    stage.style.height = dispH + 'px';
  }

  function draw() {
    if (!S.img) return;
    canvas.width = S.frameW;
    canvas.height = S.frameH;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, S.frameW, S.frameH);
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
    clampOffsets();
    var sc = coverScale() * S.zoom;
    var dw = S.imgW * sc, dh = S.imgH * sc;
    var dx = (S.frameW - dw) / 2 + S.ox;
    var dy = (S.frameH - dh) / 2 + S.oy;
    try { ctx.drawImage(S.img, dx, dy, dw, dh); } catch (e) { /* ignore */ }
    scheduleBlob();
  }

  function scheduleBlob() {
    clearTimeout(S.renderTimer);
    S.renderTimer = setTimeout(makeBlob, 180);
  }

  function makeBlob() {
    var token = ++S.blobToken;
    var q = parseFloat(qualityRange.value) / 100;
    if (!isFinite(q)) q = 0.92;
    canvas.toBlob(function (blob) {
      if (token !== S.blobToken) return;
      if (!blob) return;
      if (S.blobUrl) { try { URL.revokeObjectURL(S.blobUrl); } catch (e) {} S.blobUrl = ''; }
      S.blob = blob;
      S.estSize = blob.size;
      updateMeta();
    }, 'image/jpeg', q);
  }

  function updateMeta() {
    var p = cls(S.preset);
    var sizeText = S.estSize ? T.fmtBytes(S.estSize) : '…';
    var isSquare = S.preset === 'square';
    metaEl.innerHTML = L(
      '출력 크기 <strong>' + S.frameW + ' × ' + S.frameH + ' px</strong>' +
      (isSquare ? '' : ' · <strong>' + p.cmW + ' × ' + p.cmH + ' cm</strong>') +
      ' (' + DPI + 'DPI 기준) · 파일 용량 약 <strong>' + sizeText + '</strong>',
      'Output <strong>' + S.frameW + ' × ' + S.frameH + ' px</strong>' +
      (isSquare ? '' : ' · <strong>' + p.cmW + ' × ' + p.cmH + ' cm</strong>') +
      ' (at ' + DPI + ' DPI) · size about <strong>' + sizeText + '</strong>'
    );
  }

  function applyPreset() {
    var p = cls(S.preset);
    S.frameW = p.pxW; S.frameH = p.pxH;
    S.zoom = 1; S.ox = 0; S.oy = 0;
    zoomRange.value = '100'; zoomVal.textContent = '100%';
    layoutStage();
    draw();
    updateMeta();
  }

  function showEditor() {
    editor.hidden = false;
    layoutStage();
    draw();
  }

  function addFile(files) {
    var file = files && files[0];
    if (!file) return;
    if (!T.isSupportedImage(file)) {
      T.showAlert(alertEl, T.t('errUnsupported'));
      return;
    }
    T.showAlert(alertEl, '');
    (async function () {
      try {
        var dec = await T.decodeImage(file);
        if (S.img && typeof S.img.close === 'function') { try { S.img.close(); } catch (e) {} }
        S.img = dec.source; S.imgW = dec.width; S.imgH = dec.height;
        S.hasPhoto = true;
        S.zoom = 1; S.ox = 0; S.oy = 0;
        zoomRange.value = '100'; zoomVal.textContent = '100%';
        showEditor();
        updateMeta();
      } catch (e) {
        T.showAlert(alertEl, T.t('errDecode'));
      }
    })();
  }

  /* JPEG JFIF 헤더의 DPI를 300으로 기록 */
  function setJpegDpi(buffer, dpi) {
    try {
      var dv = new DataView(buffer);
      if (dv.getUint16(0) !== 0xFFD8) return buffer;
      var off = 2;
      while (off + 4 <= dv.byteLength) {
        var marker = dv.getUint16(off);
        if ((marker & 0xFF00) !== 0xFF00) break;
        var len = dv.getUint16(off + 2);
        if (marker === 0xFFE0) {
          // 'JFIF\0' 확인
          if (dv.getUint32(off + 4) === 0x4A464946 && dv.getUint8(off + 8) === 0) {
            dv.setUint8(off + 11, 1);        // units: dots per inch
            dv.setUint16(off + 12, dpi);     // Xdensity
            dv.setUint16(off + 14, dpi);     // Ydensity
          }
          break;
        }
        if (marker === 0xFFDA) break; // SOS: 메타데이터 끝
        off += 2 + len;
      }
    } catch (e) { /* ignore */ }
    return buffer;
  }

  async function download() {
    if (!S.img) return;
    // 현재 캔버스 기준으로 최신 JPEG 생성
    var q = parseFloat(qualityRange.value) / 100;
    if (!isFinite(q)) q = 0.92;
    var token = ++S.blobToken;
    var blob = await new Promise(function (resolve) {
      canvas.toBlob(function (b) { resolve(b); }, 'image/jpeg', q);
    });
    if (!blob) { T.showAlert(alertEl, T.t('errEncode')); return; }
    var buf = await blob.arrayBuffer();
    buf = setJpegDpi(buf, DPI);
    var outBlob = new Blob([buf], { type: 'image/jpeg' });
    var p = cls(S.preset);
    var fname = 'photo-' + (p.cmW + 'x' + p.cmH) + 'cm-' + DPI + 'dpi.jpg';
    T.downloadBlob(outBlob, fname);
    S.estSize = outBlob.size;
    S.blob = outBlob;
    updateMeta();
    void token;
  }

  /* ---------- Drag & zoom ---------- */
  function pointerPos(e) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (S.frameW / rect.width),
      y: (e.clientY - rect.top) * (S.frameH / rect.height)
    };
  }
  stage.addEventListener('pointerdown', function (e) {
    if (!S.img) return;
    S.dragging = true;
    stage.classList.add('dragging');
    try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    var p = pointerPos(e);
    S.lastX = p.x; S.lastY = p.y;
    e.preventDefault();
  });
  stage.addEventListener('pointermove', function (e) {
    if (!S.dragging || !S.img) return;
    var p = pointerPos(e);
    S.ox += (p.x - S.lastX);
    S.oy += (p.y - S.lastY);
    S.lastX = p.x; S.lastY = p.y;
    draw();
  });
  function endDrag(e) {
    if (!S.dragging) return;
    S.dragging = false;
    stage.classList.remove('dragging');
    try { stage.releasePointerCapture(e.pointerId); } catch (err) {}
  }
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  zoomRange.addEventListener('input', function () {
    var z = parseFloat(zoomRange.value) / 100;
    if (!isFinite(z) || z < 1) z = 1;
    S.zoom = z;
    zoomVal.textContent = Math.round(z * 100) + '%';
    draw();
  });
  qualityRange.addEventListener('input', function () {
    qualityVal.textContent = Math.round(parseFloat(qualityRange.value)) + '%';
    scheduleBlob();
  });
  presetSel.addEventListener('change', function () {
    S.preset = presetSel.value;
    applyPreset();
  });
  resetBtn.addEventListener('click', function () {
    S.zoom = 1; S.ox = 0; S.oy = 0;
    zoomRange.value = '100'; zoomVal.textContent = '100%';
    draw();
  });
  replaceBtn.addEventListener('click', function () { fileInput.click(); });
  downloadBtn.addEventListener('click', download);

  doc.addEventListener('langchange', function () {
    if (S.hasPhoto) updateMeta();
  });
  window.addEventListener('resize', T.debounce(function () {
    if (S.hasPhoto) layoutStage();
  }, 150));

  T.setupDropzone(dropzone, fileInput, addFile);
  setupPresetOptions();
  metaEl.textContent = '';
})();
