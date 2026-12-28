/* Free Web Tools — shared client-side helpers. No network calls except the pdf-lib CDN loader. */
(function () {
  'use strict';

  var root = document.documentElement;

  /* ---------- Language ---------- */
  function getLang() {
    return root.getAttribute('data-lang') === 'en' ? 'en' : 'ko';
  }

  var DICT = {
    ko: {
      processing: '처리 중…',
      processingProgress: '처리 중… {done}/{total}',
      download: '다운로드',
      remove: '삭제',
      moveUp: '위로 이동',
      moveDown: '아래로 이동',
      clearAll: '모두 지우기',
      zipAll: 'ZIP으로 모두 받기',
      zipBuilding: 'ZIP 만드는 중…',
      filesCount: '{n}개 파일',
      waiting: '대기 중',
      keptOriginal: '원본 유지 (더 작아지지 않음)',
      dims: '{w} × {h}px',
      pages: '{n}페이지',
      page: '{n}쪽',
      errUnsupported: '지원하지 않는 파일 형식입니다. (JPG · PNG · WebP · GIF · BMP · AVIF)',
      errNotImage: '이미지 파일이 아닙니다.',
      errNotPdf: 'PDF 파일이 아닙니다.',
      errDecode: '이미지를 읽을 수 없습니다. 손상되었거나 지원되지 않는 형식일 수 있습니다.',
      errEncode: '이 브라우저에서는 이 형식으로 저장할 수 없습니다.',
      errPdfLoad: 'PDF를 읽을 수 없습니다. 손상되었거나 암호가 걸려 있을 수 있습니다.',
      errPdfEncrypted: '암호가 걸린 PDF는 열 수 없습니다.',
      errLibLoad: 'PDF 라이브러리를 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.',
      errUnknown: '처리하는 중 문제가 발생했습니다.',
      zeroItems: '아직 파일이 없습니다. 위 영역에 파일을 끌어다 놓거나 클릭해서 선택하세요.',
      compressSummaryProgress: '압축 중… {done}/{total}',
      compressSummary: '{n}장 · 원본 {before} → 압축 후 {after} · {pct}% 절감',
      compressSummaryNoSave: '{n}장 · 원본 {before} → 압축 후 {after} · 절감 없음 (원본 유지)',
      convertSummaryProgress: '변환 중… {done}/{total}',
      convertSummary: '{n}장 · 원본 {before} → 변환 후 {after}',
      convertSummaryPartial: '{n}장 · 원본 {before} → 변환 후 {after} ({failed}장 실패)',
      makePdf: 'PDF 만들기',
      makingPdf: 'PDF 만드는 중… ({done}/{total})',
      pdfDone: 'PDF 완성 · {pages}페이지 · {size}',
      pdfSummary: '{n}장 · 총 {size}',
      pdfRedownload: '다시 다운로드',
      pdfNeedImages: '먼저 이미지를 추가해 주세요.',
      pdfNeedValid: '변환할 수 있는 이미지가 없습니다.',
      sortByName: '이름순 정렬',
      mergeBtn: 'PDF 합치기',
      merging: '병합 중… ({done}/{total})',
      mergeSummary: '{n}개 PDF · 총 {pages}페이지 · {size}',
      mergeSummarySome: '{n}개 PDF · 총 {pages}페이지 · {size} · 읽을 수 없음 {failed}개',
      mergeDone: 'PDF 병합 완료 · {pages}페이지 · {size}',
      mergeNeed2: '합치려면 PDF를 2개 이상 추가해 주세요.',
      mergeSkipped: '문제가 있어 읽을 수 없는 파일 {n}개를 건너뛰고 병합했습니다.',
      loadingPdf: 'PDF 정보 확인 중…',
      pasteHint: '',
      copied: '복사됨!',
      copyFailed: '복사에 실패했습니다. 결과를 길게 눌러 직접 복사해 주세요.',
      resetDone: '입력값을 기본값으로 되돌렸습니다.'
    },
    en: {
      processing: 'Processing…',
      processingProgress: 'Processing… {done}/{total}',
      download: 'Download',
      remove: 'Remove',
      moveUp: 'Move up',
      moveDown: 'Move down',
      clearAll: 'Clear all',
      zipAll: 'Download all as ZIP',
      zipBuilding: 'Building ZIP…',
      filesCount: '{n} files',
      waiting: 'Waiting',
      keptOriginal: 'Original kept (result was not smaller)',
      dims: '{w} × {h}px',
      pages: '{n} pages',
      page: 'Page {n}',
      errUnsupported: 'Unsupported file type. (JPG · PNG · WebP · GIF · BMP · AVIF)',
      errNotImage: 'This is not an image file.',
      errNotPdf: 'This is not a PDF file.',
      errDecode: 'Could not read this image. It may be damaged or in an unsupported format.',
      errEncode: 'This browser cannot save to that format.',
      errPdfLoad: 'Could not read this PDF. It may be damaged or password-protected.',
      errPdfEncrypted: 'Password-protected PDFs cannot be opened.',
      errLibLoad: 'Could not load the PDF library. Check your internet connection and try again.',
      errUnknown: 'Something went wrong while processing.',
      zeroItems: 'No files yet. Drop files on the area above or click to choose them.',
      compressSummaryProgress: 'Compressing… {done}/{total}',
      compressSummary: 'Images: {n} · {before} → {after} · {pct}% smaller',
      compressSummaryNoSave: 'Images: {n} · {before} → {after} · no savings (original kept)',
      convertSummaryProgress: 'Converting… {done}/{total}',
      convertSummary: 'Images: {n} · {before} → {after}',
      convertSummaryPartial: 'Images: {n} · {before} → {after} ({failed} failed)',
      makePdf: 'Create PDF',
      makingPdf: 'Creating PDF… ({done}/{total})',
      pdfDone: 'PDF ready · {pages} pages · {size}',
      pdfSummary: 'Images: {n} · {size}',
      pdfRedownload: 'Download again',
      pdfNeedImages: 'Add some images first.',
      pdfNeedValid: 'No images could be converted.',
      sortByName: 'Sort by name',
      mergeBtn: 'Merge PDFs',
      merging: 'Merging… ({done}/{total})',
      mergeSummary: 'PDFs: {n} · {pages} pages total · {size}',
      mergeSummarySome: 'PDFs: {n} · {pages} pages total · {size} · {failed} unreadable',
      mergeDone: 'PDFs merged · {pages} pages · {size}',
      mergeNeed2: 'Add at least two PDFs to merge.',
      mergeSkipped: '{n} unreadable file(s) were skipped during the merge.',
      loadingPdf: 'Reading PDF info…',
      pasteHint: '',
      copied: 'Copied!',
      copyFailed: 'Copy failed. Select the result and copy it manually.',
      resetDone: 'Inputs reset to defaults.'
    }
  };

  function t(key, vars) {
    var lang = getLang();
    var s = DICT[lang] && DICT[lang][key] != null ? DICT[lang][key] : DICT.ko[key];
    if (s == null) return key;
    if (vars) {
      for (var k in vars) {
        if (Object.prototype.hasOwnProperty.call(vars, k)) {
          s = s.replace(new RegExp('\\{' + k + '\\}', 'g'), String(vars[k]));
        }
      }
    }
    // simple English singular cleanup ("1 pages" -> "1 page")
    if (lang === 'en') {
      s = s.replace(/\b1 pages\b/g, '1 page').replace(/\b1 images\b/g, '1 image');
    }
    return s;
  }

  function applyAttrs() {
    var lang = getLang();
    var sel = lang === 'ko' ? ['data-ph-ko', 'data-aria-ko', 'data-title-ko'] : ['data-ph-en', 'data-aria-en', 'data-title-en'];
    document.querySelectorAll('[data-ph-ko],[data-ph-en]').forEach(function (el) {
      var v = el.getAttribute(lang === 'ko' ? 'data-ph-ko' : 'data-ph-en');
      if (v != null) el.setAttribute('placeholder', v);
    });
    document.querySelectorAll('[data-aria-ko],[data-aria-en]').forEach(function (el) {
      var v = el.getAttribute(lang === 'ko' ? 'data-aria-ko' : 'data-aria-en');
      if (v != null) el.setAttribute('aria-label', v);
    });
    document.querySelectorAll('[data-title-ko],[data-title-en]').forEach(function (el) {
      var v = el.getAttribute(lang === 'ko' ? 'data-title-ko' : 'data-title-en');
      if (v != null) el.setAttribute('title', v);
    });
    document.querySelectorAll('[data-set-lang]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-set-lang') === lang));
    });
    // <option data-ko="…" data-en="…"> labels
    document.querySelectorAll('[data-ko][data-en]').forEach(function (el) {
      el.textContent = el.getAttribute(lang === 'ko' ? 'data-ko' : 'data-en');
    });
    void sel;
  }

  function setLang(lang) {
    if (lang !== 'ko' && lang !== 'en') return;
    root.setAttribute('data-lang', lang);
    root.setAttribute('lang', lang);
    try { localStorage.setItem('tools-lang', lang); } catch (e) { /* ignore */ }
    try {
      var u = new URL(location.href);
      if (u.searchParams.has('lang')) {
        u.searchParams.set('lang', lang);
        history.replaceState(null, '', u.toString());
      }
    } catch (e) { /* ignore */ }
    applyAttrs();
    document.dispatchEvent(new CustomEvent('langchange', { detail: { lang: lang } }));
  }

  /* Initial language, also works when the inline head script did not run. */
  (function initLang() {
    var l = root.getAttribute('data-lang');
    if (l !== 'ko' && l !== 'en') {
      try {
        var q = new URLSearchParams(location.search).get('lang');
        if (q === 'ko' || q === 'en') l = q;
      } catch (e) { /* ignore */ }
    }
    if (l !== 'ko' && l !== 'en') {
      try { l = localStorage.getItem('tools-lang'); } catch (e) { /* ignore */ }
    }
    if (l !== 'ko' && l !== 'en') {
      l = String(navigator.language || 'en').toLowerCase().indexOf('ko') === 0 ? 'ko' : 'en';
    }
    root.setAttribute('data-lang', l);
    root.setAttribute('lang', l);
  })();

  document.addEventListener('DOMContentLoaded', function () {
    applyAttrs();
    document.querySelectorAll('[data-set-lang]').forEach(function (b) {
      b.addEventListener('click', function () { setLang(b.getAttribute('data-set-lang')); });
    });
  });

  /* ---------- Formatting ---------- */
  function fmtBytes(n) {
    n = Number(n) || 0;
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) {
      var kb = n / 1024;
      return (kb < 100 ? kb.toFixed(1) : Math.round(kb)) + ' KB';
    }
    if (n < 1024 * 1024 * 1024) return (n / (1024 * 1024)).toFixed(n < 10 * 1024 * 1024 ? 2 : 1) + ' MB';
    return (n / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
  }

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  function debounce(fn, ms) {
    var timer = null;
    return function () {
      var args = arguments, self = this;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(self, args); }, ms);
    };
  }

  /* ---------- File helpers ---------- */
  function baseName(name) {
    var n = String(name || 'file');
    var dot = n.lastIndexOf('.');
    return dot > 0 ? n.slice(0, dot) : n;
  }

  function extForMime(mime) {
    switch (mime) {
      case 'image/jpeg': return 'jpg';
      case 'image/png': return 'png';
      case 'image/webp': return 'webp';
      case 'image/gif': return 'gif';
      case 'image/avif': return 'avif';
      case 'image/bmp': return 'bmp';
      default: return 'img';
    }
  }

  function imageMimeOf(file) {
    var ty = String((file && file.type) || '').toLowerCase();
    if (ty) return ty === 'image/jpg' ? 'image/jpeg' : ty;
    var n = String((file && file.name) || '').toLowerCase();
    if (/\.jpe?g$/.test(n)) return 'image/jpeg';
    if (/\.png$/.test(n)) return 'image/png';
    if (/\.webp$/.test(n)) return 'image/webp';
    if (/\.gif$/.test(n)) return 'image/gif';
    if (/\.bmp$/.test(n)) return 'image/bmp';
    if (/\.avif$/.test(n)) return 'image/avif';
    if (/\.svg$/.test(n)) return 'image/svg+xml';
    return '';
  }

  var SUPPORTED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', 'image/avif'];

  function isSupportedImage(file) {
    return SUPPORTED_IMAGE_MIMES.indexOf(imageMimeOf(file)) !== -1;
  }

  function uniqueName(name, used) {
    if (!used.has(name)) { used.add(name); return name; }
    var base = baseName(name);
    var dot = name.lastIndexOf('.');
    var ext = dot > 0 ? name.slice(dot) : '';
    var i = 2, cand;
    do { cand = base + ' (' + i + ')' + ext; i++; } while (used.has(cand));
    used.add(cand);
    return cand;
  }

  /* ---------- Download ---------- */
  function downloadBlob(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name || 'download';
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }

  /* ---------- ZIP (store method, no dependency) ---------- */
  var CRC_TABLE = null;
  function crc32(u8) {
    if (!CRC_TABLE) {
      CRC_TABLE = new Uint32Array(256);
      for (var n = 0; n < 256; n++) {
        var c = n;
        for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        CRC_TABLE[n] = c >>> 0;
      }
    }
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < u8.length; i++) crc = CRC_TABLE[(crc ^ u8[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  function dosDateTime(d) {
    d = d || new Date();
    var time = ((d.getHours() & 31) << 11) | ((d.getMinutes() & 63) << 5) | ((d.getSeconds() >> 1) & 31);
    var date = (((d.getFullYear() - 1980) & 127) << 9) | (((d.getMonth() + 1) & 15) << 5) | (d.getDate() & 31);
    return { time: time, date: date };
  }

  /** files: [{name: string, data: Uint8Array, date?: Date}] -> Blob (application/zip) */
  function zipStore(files) {
    var enc = new TextEncoder();
    var now = dosDateTime(new Date());
    var items = files.map(function (f) {
      var data = f.data instanceof Uint8Array ? f.data : new Uint8Array(f.data);
      var dt = f.date ? dosDateTime(f.date) : now;
      return {
        nameBytes: enc.encode(f.name),
        data: data,
        crc: crc32(data),
        time: dt.time,
        date: dt.date,
        offset: 0
      };
    });
    var localSize = 0, cdSize = 0, i;
    for (i = 0; i < items.length; i++) {
      localSize += 30 + items[i].nameBytes.length + items[i].data.length;
      cdSize += 46 + items[i].nameBytes.length;
    }
    var out = new Uint8Array(localSize + cdSize + 22);
    var dv = new DataView(out.buffer);
    var p = 0;
    for (i = 0; i < items.length; i++) {
      var it = items[i];
      it.offset = p;
      dv.setUint32(p, 0x04034b50, true); p += 4;
      dv.setUint16(p, 20, true); p += 2;
      dv.setUint16(p, 0x0800, true); p += 2; /* UTF-8 names */
      dv.setUint16(p, 0, true); p += 2; /* store */
      dv.setUint16(p, it.time, true); p += 2;
      dv.setUint16(p, it.date, true); p += 2;
      dv.setUint32(p, it.crc, true); p += 4;
      dv.setUint32(p, it.data.length, true); p += 4;
      dv.setUint32(p, it.data.length, true); p += 4;
      dv.setUint16(p, it.nameBytes.length, true); p += 2;
      dv.setUint16(p, 0, true); p += 2;
      out.set(it.nameBytes, p); p += it.nameBytes.length;
      out.set(it.data, p); p += it.data.length;
    }
    var cdStart = p;
    for (i = 0; i < items.length; i++) {
      var e = items[i];
      dv.setUint32(p, 0x02014b50, true); p += 4;
      dv.setUint16(p, 20, true); p += 2; /* version made by */
      dv.setUint16(p, 20, true); p += 2; /* version needed */
      dv.setUint16(p, 0x0800, true); p += 2;
      dv.setUint16(p, 0, true); p += 2;
      dv.setUint16(p, e.time, true); p += 2;
      dv.setUint16(p, e.date, true); p += 2;
      dv.setUint32(p, e.crc, true); p += 4;
      dv.setUint32(p, e.data.length, true); p += 4;
      dv.setUint32(p, e.data.length, true); p += 4;
      dv.setUint16(p, e.nameBytes.length, true); p += 2;
      dv.setUint16(p, 0, true); p += 2; /* extra */
      dv.setUint16(p, 0, true); p += 2; /* comment */
      dv.setUint16(p, 0, true); p += 2; /* disk */
      dv.setUint16(p, 0, true); p += 2; /* internal attr */
      dv.setUint32(p, 0, true); p += 4; /* external attr */
      dv.setUint32(p, e.offset, true); p += 4;
      out.set(e.nameBytes, p); p += e.nameBytes.length;
    }
    var cdEnd = p;
    dv.setUint32(p, 0x06054b50, true); p += 4;
    dv.setUint16(p, 0, true); p += 2;
    dv.setUint16(p, 0, true); p += 2;
    dv.setUint16(p, items.length, true); p += 2;
    dv.setUint16(p, items.length, true); p += 2;
    dv.setUint32(p, cdEnd - cdStart, true); p += 4;
    dv.setUint32(p, cdStart, true); p += 4;
    dv.setUint16(p, 0, true); p += 2;
    return new Blob([out], { type: 'application/zip' });
  }

  /* ---------- Drop zone ---------- */
  function setupDropzone(zone, input, onFiles) {
    zone.addEventListener('click', function (e) {
      if (e.target && (e.target.closest('a,button'))) return;
      input.click();
    });
    zone.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); }
    });
    input.addEventListener('change', function () {
      var fs = Array.prototype.slice.call(input.files || []);
      input.value = '';
      if (fs.length) onFiles(fs);
    });
    ['dragenter', 'dragover'].forEach(function (ev) {
      zone.addEventListener(ev, function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (e.dataTransfer) { try { e.dataTransfer.dropEffect = 'copy'; } catch (err) { /* ignore */ } }
        zone.classList.add('dragover');
      });
    });
    zone.addEventListener('dragleave', function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (!zone.contains(e.relatedTarget)) zone.classList.remove('dragover');
    });
    zone.addEventListener('drop', function (e) {
      e.preventDefault();
      e.stopPropagation();
      zone.classList.remove('dragover');
      var dt = e.dataTransfer;
      if (!dt) return;
      var fs = [];
      if (dt.items && dt.items.length) {
        for (var i = 0; i < dt.items.length; i++) {
          var item = dt.items[i];
          if (item.kind === 'file') {
            var f = item.getAsFile();
            if (f) fs.push(f);
          }
        }
      } else if (dt.files) {
        fs = Array.prototype.slice.call(dt.files);
      }
      if (fs.length) onFiles(fs);
    });
  }

  /* Prevent the browser from navigating away when a file is dropped outside a zone. */
  window.addEventListener('dragover', function (e) { e.preventDefault(); });
  window.addEventListener('drop', function (e) { e.preventDefault(); });

  /* ---------- Image decoding & canvas rendering ---------- */
  function loadViaImageElement(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('decode')); };
      img.src = url;
    });
  }

  async function decodeImage(file) {
    var source = null, width = 0, height = 0;
    if (window.createImageBitmap) {
      try {
        source = await createImageBitmap(file, { imageOrientation: 'from-image' });
        width = source.width;
        height = source.height;
      } catch (e) { source = null; }
    }
    if (!source) {
      var img = await loadViaImageElement(file);
      source = img;
      width = img.naturalWidth || img.width;
      height = img.naturalHeight || img.height;
    }
    if (!width || !height) throw new Error('decode');
    return { source: source, width: width, height: height };
  }

  /**
   * Draw image to canvas (honoring EXIF orientation) and encode.
   * opts: {maxWidth?: number, mime: string, quality?: number, background?: string|null}
   * returns {blob, width, height}
   */
  async function renderImageBlob(file, opts) {
    var decoded = await decodeImage(file);
    var width = decoded.width, height = decoded.height;
    var tw = width, th = height;
    if (opts.maxWidth && opts.maxWidth > 0 && width > opts.maxWidth) {
      tw = Math.max(1, Math.round(opts.maxWidth));
      th = Math.max(1, Math.round(height * tw / width));
    }
    var canvas = document.createElement('canvas');
    canvas.width = tw;
    canvas.height = th;
    var ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('encode');
    if (opts.background) {
      ctx.fillStyle = opts.background;
      ctx.fillRect(0, 0, tw, th);
    }
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(decoded.source, 0, 0, tw, th);
    if (decoded.source && typeof decoded.source.close === 'function') {
      try { decoded.source.close(); } catch (e) { /* ignore */ }
    }
    var quality = typeof opts.quality === 'number' ? opts.quality : undefined;
    var blob = await new Promise(function (resolve, reject) {
      canvas.toBlob(function (b) {
        if (b) resolve(b); else reject(new Error('encode'));
      }, opts.mime, opts.mime === 'image/png' ? undefined : quality);
    });
    canvas.width = 0;
    canvas.height = 0;
    return { blob: blob, width: tw, height: th };
  }

  /* ---------- pdf-lib loader (CDN with fallbacks + SRI) ---------- */
  var PDFLIB_INTEGRITY = 'sha384-weMABwrltA6jWR8DDe9Jp5blk+tZQh7ugpCsF3JwSA53WZM9/14PjS5LAJNHNjAI';
  var PDFLIB_SOURCES = [
    { src: 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js', integrity: PDFLIB_INTEGRITY },
    { src: 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js', integrity: PDFLIB_INTEGRITY },
    { src: 'https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js' }
  ];
  var pdfLibPromise = null;

  function loadScript(src, integrity) {
    return new Promise(function (resolve, reject) {
      var el = document.createElement('script');
      el.src = src;
      el.async = true;
      if (integrity) {
        el.integrity = integrity;
        el.crossOrigin = 'anonymous';
      }
      el.onload = function () { resolve(); };
      el.onerror = function () { if (el.parentNode) el.parentNode.removeChild(el); reject(new Error('script-error')); };
      document.head.appendChild(el);
    });
  }

  function loadPdfLib() {
    if (window.PDFLib) return Promise.resolve(window.PDFLib);
    if (pdfLibPromise) return pdfLibPromise;
    pdfLibPromise = (async function () {
      for (var i = 0; i < PDFLIB_SOURCES.length; i++) {
        var s = PDFLIB_SOURCES[i];
        try {
          await loadScript(s.src, s.integrity);
          if (window.PDFLib) return window.PDFLib;
        } catch (e) { /* try next source */ }
      }
      pdfLibPromise = null;
      throw new Error('pdflib-load-failed');
    })();
    return pdfLibPromise;
  }

  /* ---------- Small DOM helper ---------- */
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
        var v = attrs[k];
        if (v == null) continue;
        if (k === 'text') node.textContent = v;
        else if (k === 'className') node.className = v;
        else if (k === 'dataset') { for (var d in v) node.dataset[d] = v[d]; }
        else if (k.indexOf('on') === 0 && typeof v === 'function') node.addEventListener(k.slice(2), v);
        else if (v === false) continue;
        else if (v === true) node.setAttribute(k, '');
        else node.setAttribute(k, String(v));
      }
    }
    if (children) {
      (Array.isArray(children) ? children : [children]).forEach(function (c) {
        if (c == null) return;
        node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
      });
    }
    return node;
  }

  function showAlert(node, message) {
    if (!node) return;
    if (!message) { node.hidden = true; node.textContent = ''; return; }
    node.textContent = message;
    node.hidden = false;
  }

  /* ---------- Clipboard (with fallback) ---------- */
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.left = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  }

  /** Copy text to the clipboard. Resolves with true on success. */
  function copyText(text) {
    return new Promise(function (resolve) {
      var str = String(text == null ? '' : text);
      if (!str) { resolve(false); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(str).then(function () { resolve(true); }, function () { resolve(fallbackCopy(str)); });
      } else {
        resolve(fallbackCopy(str));
      }
    });
  }

  /** Wire a "copy result" button. getText is a string or a function returning one. */
  function setupCopyButton(btn, msgEl, getText) {
    if (!btn) return;
    btn.addEventListener('click', function () {
      var text = typeof getText === 'function' ? getText() : getText;
      if (!text) return;
      copyText(text).then(function (ok) {
        if (msgEl) {
          msgEl.textContent = ok ? t('copied') : t('copyFailed');
          msgEl.classList.toggle('is-ok', ok);
          msgEl.classList.toggle('is-err', !ok);
          clearTimeout(msgEl._copyTimer);
          msgEl._copyTimer = setTimeout(function () {
            msgEl.textContent = '';
            msgEl.classList.remove('is-ok', 'is-err');
          }, 2400);
        }
        if (ok) {
          btn.classList.add('is-copied');
          clearTimeout(btn._copyTimer);
          btn._copyTimer = setTimeout(function () { btn.classList.remove('is-copied'); }, 1300);
        }
      });
    });
  }

  /* ---------- Remember calculator inputs in this browser only ---------- */
  /**
   * Persist all inputs/selects/textareas with an id (and radio groups by name)
   * inside container to localStorage, restore them on load, and optionally
   * wire a reset button that removes the saved state and restores HTML defaults.
   */
  function rememberInputs(key, container, resetBtn, onReset) {
    if (!container) return;
    var storageKey = 'tools-inputs:' + key;
    var fields = Array.prototype.slice.call(container.querySelectorAll('input[id], select[id], textarea[id]'));
    var radioNames = [];
    Array.prototype.slice.call(container.querySelectorAll('input[type="radio"][name]')).forEach(function (r) {
      if (radioNames.indexOf(r.name) === -1) radioNames.push(r.name);
    });
    var defaults = {};
    fields.forEach(function (el) {
      defaults[el.id] = el.type === 'checkbox' ? el.checked : el.value;
    });
    var defaultRadios = {};
    radioNames.forEach(function (n) {
      var checked = container.querySelector('input[type="radio"][name="' + n + '"]:checked');
      defaultRadios[n] = checked ? checked.value : null;
    });

    function apply(state) {
      if (!state) return;
      fields.forEach(function (el) {
        if (el.type === 'radio' || !(el.id in state)) return;
        if (el.type === 'checkbox') el.checked = !!state[el.id];
        else el.value = state[el.id];
      });
      radioNames.forEach(function (n) {
        if (!(n in state)) return;
        var list = container.querySelectorAll('input[type="radio"][name="' + n + '"]');
        for (var i = 0; i < list.length; i++) list[i].checked = (list[i].value === state[n]);
      });
    }

    function save() {
      var state = {};
      fields.forEach(function (el) {
        if (el.type === 'radio') return;
        state[el.id] = el.type === 'checkbox' ? el.checked : el.value;
      });
      radioNames.forEach(function (n) {
        var checked = container.querySelector('input[type="radio"][name="' + n + '"]:checked');
        state[n] = checked ? checked.value : null;
      });
      try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch (e) { /* ignore */ }
    }

    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch (e) { saved = null; }
    apply(saved);

    container.addEventListener('input', save);
    container.addEventListener('change', save);

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        try { localStorage.removeItem(storageKey); } catch (e) { /* ignore */ }
        fields.forEach(function (el) {
          if (el.type === 'radio') return;
          if (el.type === 'checkbox') el.checked = defaults[el.id];
          else el.value = defaults[el.id];
        });
        radioNames.forEach(function (n) {
          var list = container.querySelectorAll('input[type="radio"][name="' + n + '"]');
          for (var i = 0; i < list.length; i++) list[i].checked = (list[i].value === defaultRadios[n]);
        });
        if (typeof onReset === 'function') { onReset(); return; }
        // Notify the page listeners so the result is recalculated.
        fields.forEach(function (el) {
          if (el.type === 'radio' || el.type === 'checkbox') return;
          el.dispatchEvent(new Event('input', { bubbles: true }));
        });
        radioNames.forEach(function (n) {
          var checked = container.querySelector('input[type="radio"][name="' + n + '"]:checked');
          if (checked) checked.dispatchEvent(new Event('change', { bubbles: true }));
        });
      });
    }
  }

  window.Tools = {
    t: t,
    getLang: getLang,
    setLang: setLang,
    fmtBytes: fmtBytes,
    debounce: debounce,
    baseName: baseName,
    extForMime: extForMime,
    imageMimeOf: imageMimeOf,
    isSupportedImage: isSupportedImage,
    SUPPORTED_IMAGE_MIMES: SUPPORTED_IMAGE_MIMES,
    uniqueName: uniqueName,
    downloadBlob: downloadBlob,
    zipStore: zipStore,
    setupDropzone: setupDropzone,
    decodeImage: decodeImage,
    renderImageBlob: renderImageBlob,
    loadPdfLib: loadPdfLib,
    el: el,
    showAlert: showAlert,
    pad2: pad2,
    copyText: copyText,
    setupCopyButton: setupCopyButton,
    rememberInputs: rememberInputs
  };
})();
