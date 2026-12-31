/* ==========================================================================
   Free Web Tools — 스퀴시 시뮬레이터 (Squishy Simulator)
   - 100% client-side: photo stays in RAM only (never localStorage / sessionStorage / IndexedDB)
   - Canvas 2D affine triangle mesh soft-body (spring network) for uploaded photo or presets
   - 3 interaction modes: press (누르기) · rub (만지기) · stretch (당기기)
   - 4 material physics: foam · jelly · mochi · crunch
   - Web Audio API ASMR synthesized live (zero external audio files)
   ========================================================================== */
(function () {
  'use strict';

  var LANG = /^en/i.test(document.documentElement.lang || 'ko') ? 'en' : 'ko';
  var STR = {
    ko: {
      soundOn: '🔊 소리 켜짐',
      soundOff: '🔇 소리 꺼짐',
      hintPress: '꾹 누르면 말랑하게 들어가요 · 가로로 쓱 문지르면 만지기 · 가장자리를 잡아 끌면 당기기',
      hintRub: '표면을 부드럽게 쓸어 보세요. 물결과 윤기가 손끝을 따라 흘러요',
      hintStretch: '잡은 곳을 바깥으로 쭉 당겨 보세요. 놓으면 탱글하게 돌아와요',
      photoLoaded: '사진을 불러왔어요 — 메모리에서만 처리돼요',
      photoCleared: '프리셋 말랑이로 돌아왔어요',
      errType: '이미지 파일(PNG · JPG · WebP 등)만 불러올 수 있어요',
      errSize: '사진이 너무 커요 (40MB 이하만 가능)',
      errDecode: '이 사진은 브라우저에서 열 수 없어요. HEIC·HEIF라면 JPG·PNG·WebP로 변환해 주세요',
      saved: '스냅샷 PNG를 저장했어요',
      saveFail: '스냅샷 저장에 실패했어요',
      stickerApplied: '스티커를 붙였어요',
      stickerCleared: '스티커를 뗐어요',
      panOn: '사진 위치 조정 중 — 드래그해서 사진을 움직여 보세요',
      panOff: '위치 조정을 마쳤어요',
      frameReset: '사진 위치를 초기화했어요',
      reset: '말랑이를 처음 모양으로 되돌렸어요',
      faceOff: '얼굴을 숨겼어요',
      faceOn: '얼굴을 보여줘요',
      photoModeNote: '사진 모드에서는 얼굴이 자동으로 숨겨져요'
    },
    en: {
      soundOn: '🔊 Sound on',
      soundOff: '🔇 Sound off',
      hintPress: 'Press and hold to squish · rub across to pet · grab the edge and pull to stretch',
      hintRub: 'Glide across the surface — ripples and gloss follow your finger',
      hintStretch: 'Grab any spot and pull outward — let go for a springy snap-back',
      photoLoaded: 'Photo loaded — memory only, never saved',
      photoCleared: 'Back to the preset squishy',
      errType: 'Only image files (PNG · JPG · WebP …) can be loaded',
      errSize: 'That photo is too large (40 MB max)',
      errDecode: 'This photo cannot be opened in the browser. If it is HEIC/HEIF, convert it to JPG, PNG or WebP first',
      saved: 'Snapshot PNG saved',
      saveFail: 'Could not save the snapshot',
      stickerApplied: 'Sticker applied',
      stickerCleared: 'Sticker removed',
      panOn: 'Adjusting photo position — drag to move the photo',
      panOff: 'Photo position done',
      frameReset: 'Photo framing reset',
      reset: 'Squishy reset to its rest shape',
      faceOff: 'Face hidden',
      faceOn: 'Face shown',
      photoModeNote: 'The face hides automatically in photo mode'
    }
  };
  var T = STR[LANG];

  /* ---------------- DOM ---------------- */
  function $(id) { return document.getElementById(id); }
  function $all(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  var canvas = $('squishyCanvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var wrap = $('canvasWrap');
  var stage = $('squishyStage');
  var toastEl = $('toast');
  var modeHint = $('modeHint');
  var soundToggle = $('soundToggle');
  var photoInput = $('photoInput');
  var uploadBtn = $('uploadBtn');
  var clearPhotoBtn = $('clearPhotoBtn');
  var photoOpts = $('photoOpts');
  var zoomRange = $('zoomRange');
  var zoomOut = $('zoomOut');
  var panToggle = $('panToggle');
  var frameResetBtn = $('frameResetBtn');
  var faceToggle = $('faceToggle');
  var stickerInput = $('stickerInput');
  var stickerApply = $('stickerApply');
  var stickerClear = $('stickerClear');
  var resetBtn = $('resetBtn');
  var saveBtn = $('saveBtn');

  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-show'); }, 2400);
  }

  function vibrate(pattern) {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (e) { /* ignore */ }
  }

  /* ---------------- 재질 물리 프리셋 ---------------- */
  var MAT = {
    foam:   { omega: 1.95, zeta: 0.90, kEdge: 0.55, kDiag: 0.20, pressDepth: 0.52, rub: 0.55, stretch: 0.55, maxStretch: 0.78, holdVol: 0.30 },
    jelly:  { omega: 8.0,  zeta: 0.075, kEdge: 0.85, kDiag: 0.32, pressDepth: 0.37, rub: 1.0,  stretch: 0.95, maxStretch: 1.02, holdVol: 0.14 },
    mochi:  { omega: 5.6,  zeta: 0.13, kEdge: 0.72, kDiag: 0.26, pressDepth: 0.37, rub: 0.85, stretch: 1.10, maxStretch: 1.28, holdVol: 0.11 },
    crunch: { omega: 12.5, zeta: 0.36, kEdge: 0.95, kDiag: 0.36, pressDepth: 0.25, rub: 0.50, stretch: 0.48, maxStretch: 0.66, holdVol: 0.10 }
  };

  /* ---------------- 상태 ---------------- */
  var state = {
    ready: false,
    mode: 'press',          // press | rub | stretch
    material: 'jelly',      // foam | jelly | mochi | crunch
    preset: 'mochi',        // mochi | jelly | cloud | crunch
    shape: 'mochi',         // mochi | jelly | cushion | heart
    faceOn: true,
    soundOn: true,
    sticker: '',
    hasPhoto: false,
    photoCanvas: null,      // RAM only (downscaled copy)
    photoURL: null,         // object URL, revoked on replace/clear/unload
    zoom: 1,
    panX: 0,                // texture px offset
    panY: 0,
    panMode: false,
    lastRelease: 0,
    lastRubT: 0,
    lastSnapshotAt: 0,
    photoLoads: 0,
    photoRevokes: 0,
    storageKeys: []         // keeps track: no photo is ever written to storage
  };

  /* ---------------- 캔버스 · 메시 ---------------- */
  var N = 20, VN = (N + 1) * (N + 1);
  var W = 0, H = 0, dpr = 1, cx = 0, cy = 0, R = 0, half = 0, cell = 0;
  var rx, ry, px, py, vx, vy, accX, accY;
  var edgeA, edgeB, edgeL, edgeK;
  var bgCanvas = document.createElement('canvas');

  function buildMesh() {
    rx = new Float32Array(VN); ry = new Float32Array(VN);
    px = new Float32Array(VN); py = new Float32Array(VN);
    vx = new Float32Array(VN); vy = new Float32Array(VN);
    accX = new Float32Array(VN); accY = new Float32Array(VN);
    for (var j = 0; j <= N; j++) {
      for (var i = 0; i <= N; i++) {
        var k = j * (N + 1) + i;
        rx[k] = cx + (-half + i * cell);
        ry[k] = cy + (-half + j * cell);
        px[k] = rx[k]; py[k] = ry[k];
      }
    }
    var a = [], b = [], l = [], kd = [];
    function add(a1, b1, len, kind) { a.push(a1); b.push(b1); l.push(len); kd.push(kind); }
    for (var jj = 0; jj < N; jj++) {
      for (var ii = 0; ii < N; ii++) {
        var k0 = jj * (N + 1) + ii;
        if (ii < N) add(k0, k0 + 1, cell, 0);
        if (jj < N) add(k0, k0 + N + 1, cell, 0);
        if (ii < N && jj < N) add(k0, k0 + N + 2, cell * Math.SQRT2, 1);
        if (ii > 0 && jj < N) add(k0, k0 + N, cell * Math.SQRT2, 1);
      }
    }
    edgeA = new Int32Array(a); edgeB = new Int32Array(b);
    edgeL = new Float32Array(l); edgeK = new Uint8Array(kd);
  }

  function resizeCanvas() {
    var rect = wrap.getBoundingClientRect();
    var nw = Math.max(240, Math.round(rect.width));
    var nh = Math.max(240, Math.round(rect.height));
    if (nw === W && nh === H && state.ready) return;
    W = nw; H = nh;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx = W / 2; cy = H / 2;
    R = Math.min(W, H) * 0.325;      // visual shape radius (px)
    half = R / 0.72;                 // mesh half-size (px)
    cell = (2 * half) / N;
    buildMesh();
    buildBackground();
    state.ready = true;
    rebuildTexture();
    dirty = true;
  }

  function buildBackground() {
    bgCanvas.width = Math.max(1, Math.round(W * dpr));
    bgCanvas.height = Math.max(1, Math.round(H * dpr));
    var g = bgCanvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var lg = g.createLinearGradient(0, 0, W, H);
    lg.addColorStop(0, '#fff3fa');
    lg.addColorStop(0.5, '#f1f4ff');
    lg.addColorStop(1, '#e6f1ff');
    g.fillStyle = lg; g.fillRect(0, 0, W, H);
    var b1 = g.createRadialGradient(W * 0.16, H * 0.14, 4, W * 0.16, H * 0.14, W * 0.55);
    b1.addColorStop(0, 'rgba(255,170,214,0.42)'); b1.addColorStop(1, 'rgba(255,170,214,0)');
    g.fillStyle = b1; g.fillRect(0, 0, W, H);
    var b2 = g.createRadialGradient(W * 0.88, H * 0.9, 4, W * 0.88, H * 0.9, W * 0.6);
    b2.addColorStop(0, 'rgba(150,196,255,0.42)'); b2.addColorStop(1, 'rgba(150,196,255,0)');
    g.fillStyle = b2; g.fillRect(0, 0, W, H);
    var b3 = g.createRadialGradient(W * 0.5, H * 0.48, 10, W * 0.5, H * 0.48, W * 0.55);
    b3.addColorStop(0, 'rgba(255,255,255,0.55)'); b3.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = b3; g.fillRect(0, 0, W, H);
    // subtle sparkle dots
    g.fillStyle = 'rgba(255,255,255,0.55)';
    var rnd = mulberry32(77);
    for (var i = 0; i < 26; i++) {
      var x = rnd() * W, y = rnd() * H, rr = 0.8 + rnd() * 1.6;
      g.beginPath(); g.arc(x, y, rr, 0, 6.2832); g.fill();
    }
  }

  /* ---------------- 유틸 ---------------- */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function mulberry32(seed) {
    var t = seed >>> 0;
    return function () {
      t += 0x6D2B79F5;
      var r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }
  function roundRectPath(g, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + rr, y);
    g.lineTo(x + w - rr, y);
    g.quadraticCurveTo(x + w, y, x + w, y + rr);
    g.lineTo(x + w, y + h - rr);
    g.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    g.lineTo(x + rr, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - rr);
    g.lineTo(x, y + rr);
    g.quadraticCurveTo(x, y, x + rr, y);
    g.closePath();
  }

  /* ---------------- 모양 마스크 (texture 512 좌표계) ---------------- */
  var HEART_PTS = (function () {
    var pts = [], t, x, y, i;
    for (i = 0; i < 120; i++) {
      t = (i / 120) * Math.PI * 2;
      x = 16 * Math.pow(Math.sin(t), 3);
      y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      pts.push([x, y]);
    }
    return pts;
  })();

  function shapePath(g, shape) {
    var c = 256;
    g.beginPath();
    if (shape === 'jelly') {
      // 둥근 사각형 (스퀴시 젤리 큐브)
      var x = c - 178, y = c - 170, w = 356, h = 340, r = 96;
      g.moveTo(x + r, y);
      g.lineTo(x + w - r, y);
      g.quadraticCurveTo(x + w, y, x + w, y + r);
      g.lineTo(x + w, y + h - r);
      g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      g.lineTo(x + r, y + h);
      g.quadraticCurveTo(x, y + h, x, y + h - r);
      g.lineTo(x, y + r);
      g.quadraticCurveTo(x, y, x + r, y);
      g.closePath();
    } else if (shape === 'cushion') {
      // 슈퍼타원 쿠션
      var a = 198, b = 178, n = 3.0, i, th, ct, st, px0, py0;
      for (i = 0; i <= 72; i++) {
        th = (i / 72) * Math.PI * 2;
        ct = Math.cos(th); st = Math.sin(th);
        px0 = c + a * Math.sign(ct) * Math.pow(Math.abs(ct), 2 / n);
        py0 = c + b * Math.sign(st) * Math.pow(Math.abs(st), 2 / n);
        if (i === 0) g.moveTo(px0, py0); else g.lineTo(px0, py0);
      }
      g.closePath();
    } else if (shape === 'heart') {
      var s = 10.4;
      for (var k = 0; k < HEART_PTS.length; k++) {
        var hx = c + HEART_PTS[k][0] * s;
        var hy = 254 + (HEART_PTS[k][1] - 2.65) * s;
        if (k === 0) g.moveTo(hx, hy); else g.lineTo(hx, hy);
      }
      g.closePath();
    } else {
      g.arc(c, c, 184, 0, Math.PI * 2);
    }
  }

  /* ---------------- 텍스처 (512×512) ---------------- */
  var tex = document.createElement('canvas');
  tex.width = 512; tex.height = 512;
  var texCtx = tex.getContext('2d');
  var texVersion = 0;

  function rebuildTexture() {
    if (!state.ready) return;
    if (state.hasPhoto && state.photoCanvas) buildPhotoTexture();
    else buildPresetTexture();
    texVersion++;
    dirty = true;
  }

  function buildPresetTexture() {
    var g = texCtx;
    g.clearRect(0, 0, 512, 512);
    g.save();
    shapePath(g, state.shape);
    g.clip();
    if (state.preset === 'jelly') paintJelly(g);
    else if (state.preset === 'cloud') paintCloud(g);
    else if (state.preset === 'crunch') paintCrunch(g);
    else paintMochi(g);
    g.restore();
  }

  function paintMochi(g) {
    var rg = g.createRadialGradient(212, 198, 16, 256, 256, 214);
    rg.addColorStop(0, '#fffdf8');
    rg.addColorStop(0.44, '#fff0dc');
    rg.addColorStop(0.8, '#f9dcb8');
    rg.addColorStop(1, '#e9bd91');
    g.fillStyle = rg; g.fillRect(0, 0, 512, 512);

    var lg = g.createLinearGradient(0, 290, 0, 450);
    lg.addColorStop(0, 'rgba(180,110,70,0)');
    lg.addColorStop(1, 'rgba(160,95,60,0.30)');
    g.fillStyle = lg; g.fillRect(0, 290, 512, 222);

    var hg = g.createRadialGradient(205, 172, 4, 205, 172, 124);
    hg.addColorStop(0, 'rgba(255,255,255,0.88)');
    hg.addColorStop(1, 'rgba(255,255,255,0)');
    g.save();
    g.translate(205, 172); g.rotate(-0.45);
    g.scale(1, 0.62);
    g.fillStyle = hg;
    g.beginPath(); g.arc(0, 0, 124, 0, 6.2832); g.fill();
    g.restore();

    // 쌀가루 같은 잔가루 점
    var rnd = mulberry32(11);
    for (var i = 0; i < 120; i++) {
      var a = rnd() * 6.2832, r = Math.sqrt(rnd()) * 178;
      var x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r;
      g.fillStyle = 'rgba(255,255,255,' + (0.10 + rnd() * 0.18) + ')';
      g.beginPath(); g.arc(x, y, 0.8 + rnd() * 1.4, 0, 6.2832); g.fill();
    }

    // 가장자리 림
    var rim = g.createRadialGradient(256, 256, 148, 256, 256, 190);
    rim.addColorStop(0, 'rgba(255,255,255,0)');
    rim.addColorStop(0.7, 'rgba(255,255,255,0.20)');
    rim.addColorStop(1, 'rgba(186,118,78,0.32)');
    g.fillStyle = rim; g.fillRect(0, 0, 512, 512);
  }

  function paintJelly(g) {
    var lg = g.createLinearGradient(70, 60, 450, 460);
    lg.addColorStop(0, 'rgba(150,232,255,0.95)');
    lg.addColorStop(0.52, 'rgba(168,176,255,0.94)');
    lg.addColorStop(1, 'rgba(255,166,224,0.93)');
    g.fillStyle = lg; g.fillRect(0, 0, 512, 512);

    var glow = g.createRadialGradient(388, 398, 10, 388, 398, 240);
    glow.addColorStop(0, 'rgba(255,255,255,0.42)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = glow; g.fillRect(0, 0, 512, 512);

    var rim = g.createRadialGradient(256, 256, 150, 256, 256, 250);
    rim.addColorStop(0, 'rgba(80,60,180,0)');
    rim.addColorStop(0.78, 'rgba(80,60,180,0.10)');
    rim.addColorStop(1, 'rgba(66,46,160,0.36)');
    g.fillStyle = rim; g.fillRect(0, 0, 512, 512);

    // 커다란 유리 광택
    g.save();
    g.translate(188, 166); g.rotate(-0.62);
    g.fillStyle = 'rgba(255,255,255,0.66)';
    g.beginPath(); g.ellipse(0, 0, 118, 46, 0, 0, 6.2832); g.fill();
    g.restore();
    g.fillStyle = 'rgba(255,255,255,0.78)';
    g.beginPath(); g.arc(312, 118, 17, 0, 6.2832); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.6)';
    g.beginPath(); g.arc(338, 142, 8, 0, 6.2832); g.fill();

    // 아래쪽 은은한 반사광
    var ca = g.createRadialGradient(256, 392, 8, 256, 392, 150);
    ca.addColorStop(0, 'rgba(255,255,255,0.45)');
    ca.addColorStop(1, 'rgba(255,255,255,0)');
    g.save(); g.translate(256, 392); g.scale(1, 0.28); g.translate(-256, -392);
    g.fillStyle = ca; g.beginPath(); g.arc(256, 392, 150, 0, 6.2832); g.fill();
    g.restore();

    // 내부 기포 몇 개
    var rnd = mulberry32(23);
    for (var i = 0; i < 16; i++) {
      var a = rnd() * 6.2832, r = Math.sqrt(rnd()) * 150;
      var x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r;
      g.strokeStyle = 'rgba(255,255,255,' + (0.22 + rnd() * 0.3) + ')';
      g.lineWidth = 1.4;
      g.beginPath(); g.arc(x, y, 2 + rnd() * 5, 0, 6.2832); g.stroke();
    }
  }

  function paintCloud(g) {
    var rg = g.createRadialGradient(222, 206, 16, 256, 256, 220);
    rg.addColorStop(0, '#ffffff');
    rg.addColorStop(0.5, '#f1f3ff');
    rg.addColorStop(0.84, '#dbe0fc');
    rg.addColorStop(1, '#c3ccf5');
    g.fillStyle = rg; g.fillRect(0, 0, 512, 512);

    // 구름 솜뭉치
    var rnd = mulberry32(37);
    var puffs = [[186, 190, 74], [262, 164, 86], [330, 210, 68], [216, 268, 78], [302, 280, 72]];
    for (var i = 0; i < puffs.length; i++) {
      var p = puffs[i];
      var pg = g.createRadialGradient(p[0], p[1], 4, p[0], p[1], p[2]);
      pg.addColorStop(0, 'rgba(255,255,255,0.85)');
      pg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = pg; g.beginPath(); g.arc(p[0], p[1], p[2], 0, 6.2832); g.fill();
    }
    // 폼 구멍
    for (var j = 0; j < 150; j++) {
      var a = rnd() * 6.2832, r = Math.sqrt(rnd()) * 182;
      var x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r;
      g.fillStyle = 'rgba(140,150,220,' + (0.12 + rnd() * 0.2) + ')';
      g.beginPath(); g.arc(x, y, 0.8 + rnd() * 1.9, 0, 6.2832); g.fill();
    }
    var lg = g.createLinearGradient(0, 300, 0, 450);
    lg.addColorStop(0, 'rgba(110,120,200,0)');
    lg.addColorStop(1, 'rgba(110,120,200,0.30)');
    g.fillStyle = lg; g.fillRect(0, 300, 512, 212);

    var rim = g.createRadialGradient(256, 256, 148, 256, 256, 190);
    rim.addColorStop(0, 'rgba(255,255,255,0)');
    rim.addColorStop(0.72, 'rgba(255,255,255,0.35)');
    rim.addColorStop(1, 'rgba(120,130,200,0.32)');
    g.fillStyle = rim; g.fillRect(0, 0, 512, 512);
  }

  function starPath(g, x, y, r) {
    g.beginPath();
    g.moveTo(x, y - r);
    g.quadraticCurveTo(x + r * 0.16, y - r * 0.16, x + r, y);
    g.quadraticCurveTo(x + r * 0.16, y + r * 0.16, x, y + r);
    g.quadraticCurveTo(x - r * 0.16, y + r * 0.16, x - r, y);
    g.quadraticCurveTo(x - r * 0.16, y - r * 0.16, x, y - r);
    g.closePath();
  }

  function paintCrunch(g) {
    var rg = g.createRadialGradient(218, 200, 14, 256, 256, 214);
    rg.addColorStop(0, '#fff6e8');
    rg.addColorStop(0.46, '#ffdcbd');
    rg.addColorStop(0.82, '#f8b590');
    rg.addColorStop(1, '#e89672');
    g.fillStyle = rg; g.fillRect(0, 0, 512, 512);

    var rnd = mulberry32(53);
    var cols = ['rgba(255,255,255,0.72)', 'rgba(255,240,214,0.66)', 'rgba(206,110,86,0.26)', 'rgba(255,255,255,0.9)', 'rgba(255,214,170,0.6)'];
    var i, a, r, x, y, rr;
    for (i = 0; i < 360; i++) {
      a = rnd() * 6.2832; r = Math.sqrt(rnd()) * 186;
      x = 256 + Math.cos(a) * r; y = 256 + Math.sin(a) * r;
      rr = 1.1 + rnd() * rnd() * 4.6;
      g.fillStyle = cols[Math.floor(rnd() * cols.length)];
      g.beginPath(); g.arc(x, y, rr, 0, 6.2832); g.fill();
      if (rr > 2.2 && rnd() > 0.4) {
        g.fillStyle = 'rgba(255,255,255,0.85)';
        g.beginPath(); g.arc(x - rr * 0.3, y - rr * 0.3, rr * 0.32, 0, 6.2832); g.fill();
      }
    }
    for (i = 0; i < 26; i++) {
      a = rnd() * 6.2832; r = Math.sqrt(rnd()) * 168;
      x = 256 + Math.cos(a) * r; y = 256 + Math.sin(a) * r;
      g.fillStyle = 'rgba(255,255,255,0.85)';
      starPath(g, x, y, 4 + rnd() * 5); g.fill();
    }
    var lg = g.createLinearGradient(0, 300, 0, 450);
    lg.addColorStop(0, 'rgba(190,100,70,0)');
    lg.addColorStop(1, 'rgba(170,86,60,0.30)');
    g.fillStyle = lg; g.fillRect(0, 300, 512, 212);

    var rim = g.createRadialGradient(256, 256, 148, 256, 256, 190);
    rim.addColorStop(0, 'rgba(255,255,255,0)');
    rim.addColorStop(0.7, 'rgba(255,255,255,0.22)');
    rim.addColorStop(1, 'rgba(170,90,60,0.34)');
    g.fillStyle = rim; g.fillRect(0, 0, 512, 512);
  }

  function photoFit() {
    var pc = state.photoCanvas;
    var iw = pc.width, ih = pc.height;
    var base = Math.max(512 / iw, 512 / ih) * state.zoom;
    return { dw: iw * base, dh: ih * base, iw: iw, ih: ih };
  }

  function clampPan() {
    var f = photoFit();
    var mx = Math.max(0, (f.dw - 512) / 2);
    var my = Math.max(0, (f.dh - 512) / 2);
    state.panX = clamp(state.panX, -mx, mx);
    state.panY = clamp(state.panY, -my, my);
  }

  function buildPhotoTexture() {
    var g = texCtx;
    g.clearRect(0, 0, 512, 512);
    var pc = state.photoCanvas;
    if (!pc) { buildPresetTexture(); return; }
    clampPan();
    var f = photoFit();
    var dx = (512 - f.dw) / 2 + state.panX;
    var dy = (512 - f.dh) / 2 + state.panY;
    g.save();
    shapePath(g, state.shape);
    g.clip();
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(pc, dx, dy, f.dw, f.dh);
    // 은은한 광택 + 가장자리 음영으로 입체감
    var rg = g.createRadialGradient(198, 176, 20, 256, 256, 252);
    rg.addColorStop(0, 'rgba(255,255,255,0.26)');
    rg.addColorStop(0.42, 'rgba(255,255,255,0)');
    rg.addColorStop(0.8, 'rgba(20,10,40,0.04)');
    rg.addColorStop(1, 'rgba(20,10,40,0.34)');
    g.fillStyle = rg; g.fillRect(0, 0, 512, 512);
    g.save();
    g.translate(196, 168); g.rotate(-0.5);
    andGloss(g);
    g.restore();
    g.restore();
  }

  function andGloss(g) {
    var hg = g.createRadialGradient(0, 0, 2, 0, 0, 110);
    hg.addColorStop(0, 'rgba(255,255,255,0.34)');
    hg.addColorStop(1, 'rgba(255,255,255,0)');
    g.scale(1, 0.42);
    g.fillStyle = hg;
    g.beginPath(); g.arc(0, 0, 110, 0, 6.2832); g.fill();
  }

  /* ---------------- 사진 로드 (메모리 전용) ---------------- */
  function revokePhotoURL() {
    if (state.photoURL) {
      try {
        URL.revokeObjectURL(state.photoURL);
        state.photoRevokes++;
      } catch (e) { /* ignore */ }
      state.photoURL = null;
    }
  }

  function clearPhoto(silent) {
    revokePhotoURL();
    state.photoCanvas = null;
    state.hasPhoto = false;
    state.zoom = 1; state.panX = 0; state.panY = 0;
    state.panMode = false;
    if (zoomRange) zoomRange.value = '100';
    if (zoomOut) zoomOut.textContent = '100%';
    if (panToggle) { panToggle.classList.remove('is-on'); panToggle.setAttribute('aria-pressed', 'false'); }
    if (photoOpts) photoOpts.hidden = true;
    if (clearPhotoBtn) clearPhotoBtn.hidden = true;
    if (faceToggle) faceToggle.disabled = false;
    if (photoInput) photoInput.value = '';
    canvas.classList.remove('is-rub');
    rebuildTexture();
    if (!silent) toast(T.photoCleared);
  }

  function loadPhotoFile(file) {
    if (!file) return;
    // 같은 파일을 다시 골라도 change 이벤트가 항상 오도록 input을 비움
    if (photoInput) { try { photoInput.value = ''; } catch (e) { /* ignore */ } }
    var name = file.name || '';
    var okType = (file.type && file.type.indexOf('image/') === 0) || /\.(png|jpe?g|webp|gif|bmp|avif|heic|heif)$/i.test(name);
    if (!okType) { toast(T.errType); return; }
    if (file.size && file.size > 40 * 1024 * 1024) { toast(T.errSize); return; }

    revokePhotoURL();
    var url;
    try { url = URL.createObjectURL(file); } catch (e) { toast(T.errDecode); return; }
    var img = new Image();
    img.onload = function () {
      try {
        var iw = img.naturalWidth || img.width || 1;
        var ih = img.naturalHeight || img.height || 1;
        var maxSide = 720;
        var s = Math.min(1, maxSide / Math.max(iw, ih));
        var pc = document.createElement('canvas');
        pc.width = Math.max(1, Math.round(iw * s));
        pc.height = Math.max(1, Math.round(ih * s));
        var pg = pc.getContext('2d');
        pg.imageSmoothingEnabled = true;
        pg.imageSmoothingQuality = 'high';
        pg.drawImage(img, 0, 0, pc.width, pc.height);

        state.photoURL = url;
        state.photoCanvas = pc;          // RAM only
        state.hasPhoto = true;
        state.zoom = 1; state.panX = 0; state.panY = 0;
        state.panMode = false;
        state.photoLoads++;
        state.sticker = state.sticker || '';
        resetMeshState();

        if (photoOpts) photoOpts.hidden = false;
        if (clearPhotoBtn) clearPhotoBtn.hidden = false;
        if (zoomRange) zoomRange.value = '100';
        if (zoomOut) zoomOut.textContent = '100%';
        if (panToggle) { panToggle.classList.remove('is-on'); panToggle.setAttribute('aria-pressed', 'false'); }
        if (faceToggle) faceToggle.disabled = false;
        canvas.classList.remove('is-rub');
        rebuildTexture();
        toast(T.photoLoaded);
      } catch (err) {
        revokePhotoURL();
        toast(T.errDecode);
      }
    };
    img.onerror = function () {
      try { URL.revokeObjectURL(url); } catch (e) { /* ignore */ }
      toast(T.errDecode);
    };
    img.src = url;
  }

  // 페이지를 떠나면 사진 object URL 즉시 해제
  window.addEventListener('pagehide', revokePhotoURL);
  window.addEventListener('beforeunload', revokePhotoURL);

  /* ---------------- 포인터 · 제스처 상태 ---------------- */
  var pointer = {
    active: false, id: null, x: 0, y: 0, prevX: 0, prevY: 0,
    downX: 0, downY: 0, downT: 0, moved: 0, kind: 'press'
  };
  var hover = { active: false, x: 0, y: 0 };
  var press = { active: false, x: 0, y: 0, depth: 0, hold: 0, crackleT: 0, sparkleT: 0, cap: 1 };
  var grab = { active: false, Gx: 0, Gy: 0, dx: 0, dy: 0, tension: 0, ux: 0, uy: 0 };
  var trails = [];
  var ripples = [];
  var particles = [];
  var rubGlow = 0;
  var lastHapticRub = 0;
  var lastStretchHaptic = 0;
  var panStart = { panX: 0, panY: 0, x: 0, y: 0 };
  var dirty = true;
  var wasAnimating = false;
  var lastTs = 0;
  var rafId = 0;

  function getPos(e) {
    var rect = canvas.getBoundingClientRect();
    var sx = rect.width ? W / rect.width : 1;
    var sy = rect.height ? H / rect.height : 1;
    return { x: (e.clientX - rect.left) * sx, y: (e.clientY - rect.top) * sy };
  }

  function setCursor() {
    canvas.classList.toggle('is-pressing', pointer.active && pointer.kind === 'press');
    canvas.classList.toggle('is-stretch', pointer.active && pointer.kind === 'stretch');
    canvas.classList.toggle('is-rub', !pointer.active && (state.mode === 'rub' || state.panMode));
  }

  /* ---------------- 잡기(스트레치) 시작/업데이트 ---------------- */
  function startStretch(x, y) {
    var vx0 = x - cx, vy0 = y - cy;
    var d = Math.sqrt(vx0 * vx0 + vy0 * vy0);
    var maxG = R * 0.9;
    if (d > maxG) { x = cx + (vx0 / d) * maxG; y = cy + (vy0 / d) * maxG; }
    grab.active = true;
    grab.Gx = x; grab.Gy = y;
    grab.dx = 0; grab.dy = 0; grab.tension = 0;
    grab.ux = 0; grab.uy = 0;
    Sfx.stretchStart();
    vibrate(8);
  }

  function updateStretch(x, y) {
    if (!grab.active) return;
    var dx = x - grab.Gx, dy = y - grab.Gy;
    var m = Math.sqrt(dx * dx + dy * dy);
    var mat = MAT[state.material];
    var maxS = R * mat.maxStretch;
    var eff = maxS * (1 - Math.exp(-m / maxS));
    if (m > 0.001) {
      grab.ux = dx / m; grab.uy = dy / m;
      grab.dx = grab.ux * eff; grab.dy = grab.uy * eff;
    } else {
      grab.dx = 0; grab.dy = 0;
    }
    grab.tension = eff / maxS;
    Sfx.stretchUpdate(grab.tension);
    if (grab.tension > 0.25 && grab.tension < 0.6 && performance.now() - lastStretchHaptic > 120) {
      lastStretchHaptic = performance.now(); vibrate(6);
    }
  }

  function endStretch() {
    if (!grab.active) return;
    var t = grab.tension;
    grab.active = false;
    grab.dx = 0; grab.dy = 0; grab.tension = 0; grab.ux = 0; grab.uy = 0;
    state.lastRelease = performance.now();
    Sfx.stretchEnd(t);
    vibrate(20);
  }

  /* ---------------- 누르기 시작/끝 ---------------- */
  function startPress(x, y) {
    press.active = true;
    press.x = x; press.y = y;
    press.hold = 0; press.depth = Math.max(press.depth, 0.03);
    press.crackleT = 0;
    press.sparkleT = 0;
    press.cap = pointer.kind === 'rub' ? 0.42 : 1;
    Sfx.pressStart(state.material);
    vibrate(10);
    if (state.material === 'crunch') spawnCrackle(x, y, 0.7);
  }

  function endPress() {
    if (!press.active) return;
    var d = press.depth;
    press.active = false;
    state.lastRelease = performance.now();
    Sfx.pressEnd(state.material, d);
    vibrate(16);
    if (state.material === 'crunch') spawnCrackle(press.x, press.y, 0.5 + d * 0.5);
  }

  /* ---------------- 만지기 ---------------- */
  function applyRubSegment(ax0, ay0, ax1, ay1) {
    var dx = ax1 - ax0, dy = ay1 - ay0;
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 0.4) return;
    var ux = dx / dist, uy = dy / dist;
    var mx = (ax0 + ax1) / 2, my = (ay0 + ay1) / 2;
    var mat = MAT[state.material];
    var J = Math.min(140, dist * 12) * mat.rub;   // velocity impulse (px/s)
    var Rt = R * 0.36;
    var invR = 1 / (Rt * Rt);
    var i, ddx, ddy, d2, f, d;
    for (i = 0; i < VN; i++) {
      ddx = rx[i] - mx; ddy = ry[i] - my;
      d2 = ddx * ddx + ddy * ddy;
      if (d2 > Rt * Rt * 4.2) continue;
      f = Math.exp(-d2 * invR * 1.35);
      d = Math.sqrt(d2) || 1;
      vx[i] += ux * J * f + (ddx / d) * J * 0.28 * f;
      vy[i] += uy * J * f + (ddy / d) * J * 0.28 * f;
    }
    var str = Math.min(1, J / 150 + 0.2);
    trails.push({ x: mx, y: my, age: 0, str: str });
    if (trails.length > 18) trails.shift();
    ripples.push({ x: mx, y: my, age: 0, str: str, ux: ux, uy: uy });
    if (ripples.length > 16) ripples.shift();
    rubGlow = 1;
    state.lastRubT = performance.now();
    var speed = dist / 16;  // approx px per ms
    Sfx.rub(clamp(speed / 1.2, 0.15, 1));
    var nowT = performance.now();
    if (nowT - lastHapticRub > 70) { lastHapticRub = nowT; vibrate(4); }
    dirty = true;
  }

  /* ---------------- 파티클 (크런치) ---------------- */
  function spawnCrackle(x, y, power) {
    if (state.material !== 'crunch') return;
    var n = Math.round(6 + power * 12);
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.2832;
      var sp = (60 + Math.random() * 220) * power;
      particles.push({
        x: x + Math.cos(a) * R * 0.15, y: y + Math.sin(a) * R * 0.15,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
        life: 0, max: 0.45 + Math.random() * 0.45,
        size: 1.6 + Math.random() * 3.4,
        col: Math.random() > 0.5 ? '#ffffff' : (Math.random() > 0.5 ? '#ffe9a8' : '#ffd0e6'),
        rot: Math.random() * 6.28
      });
    }
    if (particles.length > 140) particles.splice(0, particles.length - 140);
  }

  /* ---------------- 물리 스텝 ---------------- */
  function applyInteractionForces() {
    var i, dx, dy, d2, d, f;
    if (press.active) {
      var m = MAT[state.material];
      var w2 = m.omega * m.omega;
      var A = R * m.pressDepth * press.depth;
      var Rp = R * 0.58;
      var Rp2 = Rp * Rp;
      if (press.depth > 0.004) {
        for (i = 0; i < VN; i++) {
          dx = rx[i] - press.x; dy = ry[i] - press.y;
          d2 = dx * dx + dy * dy;
          if (d2 > Rp2 * 4.6 || d2 < 0.0001) continue;
          f = Math.exp(-d2 / Rp2);
          d = Math.sqrt(d2);
          accX[i] += (dx / d) * A * w2 * f;
          accY[i] += (dy / d) * A * w2 * f;
        }
      }
    }
    // 만지기 자국 — 부드러운 딤플 필드
    for (var t = 0; t < trails.length; t++) {
      var tr = trails[t];
      var s = tr.str * (1 - tr.age / 0.7);
      if (s <= 0.01) continue;
      var Rt = R * 0.30, Rt2 = Rt * Rt;
      var mm = MAT[state.material];
      var k = Rt * 0.04 * s * mm.omega * mm.omega;
      for (i = 0; i < VN; i++) {
        dx = rx[i] - tr.x; dy = ry[i] - tr.y;
        d2 = dx * dx + dy * dy;
        if (d2 > Rt2 * 4.5 || d2 < 0.0001) continue;
        f = Math.exp(-d2 / Rt2);
        d = Math.sqrt(d2);
        accX[i] += (dx / d) * k * f;
        accY[i] += (dy / d) * k * f;
      }
    }
    // 당기기 — 잡은 지점이 손가락을 따라오고 반대편은 단단히 고정
    if (grab.active) {
      var gx = grab.Gx, gy = grab.Gy;
      var Rg = R * 0.74, invRg2 = 1 / (Rg * Rg);
      var kg = 484; // 22 rad/s
      var mat = MAT[state.material];
      var sg = mat.stretch;
      for (i = 0; i < VN; i++) {
        dx = rx[i] - gx; dy = ry[i] - gy;
        d2 = dx * dx + dy * dy;
        f = Math.exp(-d2 * invRg2);
        if (f < 0.004) continue;
        var tx = rx[i] + grab.dx * f * sg;
        var ty = ry[i] + grab.dy * f * sg;
        accX[i] += kg * (tx - px[i]) - 14 * vx[i];
        accY[i] += kg * (ty - py[i]) - 14 * vy[i];
      }
    }
  }

  function stepPhysics(dt) {
    var m = MAT[state.material];
    var w2 = m.omega * m.omega;
    var i, e, a, b, dx, dy, d, k, diff, fx, fy;
    accX.fill(0); accY.fill(0);

    // 이웃 스프링
    for (e = 0; e < edgeA.length; e++) {
      a = edgeA[e]; b = edgeB[e];
      dx = px[b] - px[a]; dy = py[b] - py[a];
      d = Math.sqrt(dx * dx + dy * dy);
      if (d < 0.0001) continue;
      k = w2 * (edgeK[e] ? m.kDiag : m.kEdge);
      diff = ((d - edgeL[e]) / d) * k;
      fx = dx * diff; fy = dy * diff;
      accX[a] += fx; accY[a] += fy;
      accX[b] -= fx; accY[b] -= fy;
    }

    // 기준 자리(rest) 앵커 — 당기는 중엔 반대편을 더 단단히
    var grabbing = grab.active && grab.tension > 0.005;
    for (i = 0; i < VN; i++) {
      var mul = 1;
      if (grabbing) {
        var along = (rx[i] - grab.Gx) * grab.ux + (ry[i] - grab.Gy) * grab.uy;
        if (along < 0) mul += Math.min(1.2, -along / (R * 1.35)) * 1.75 * Math.min(1, grab.tension * 1.6);
      }
      var ka = w2 * mul;
      accX[i] -= ka * (px[i] - rx[i]);
      accY[i] -= ka * (py[i] - ry[i]);
    }

    applyInteractionForces();

    var df = 1 / (1 + 2 * m.zeta * m.omega * dt);
    for (i = 0; i < VN; i++) {
      vx[i] = (vx[i] + accX[i] * dt) * df;
      vy[i] = (vy[i] + accY[i] * dt) * df;
      px[i] += vx[i] * dt;
      py[i] += vy[i] * dt;
    }
  }

  function computeEnergy() {
    var sv = 0, sd = 0;
    for (var i = 0; i < VN; i++) {
      sv += Math.abs(vx[i]) + Math.abs(vy[i]);
      sd += Math.abs(px[i] - rx[i]) + Math.abs(py[i] - ry[i]);
    }
    return (sv + sd * 6) / VN;
  }

  function resetMeshState() {
    for (var i = 0; i < VN; i++) {
      px[i] = rx[i]; py[i] = ry[i];
      vx[i] = 0; vy[i] = 0;
    }
    press.active = false; press.depth = 0; press.hold = 0;
    grab.active = false; grab.dx = 0; grab.dy = 0; grab.tension = 0;
    trails.length = 0; ripples.length = 0; particles.length = 0;
    rubGlow = 0;
    dirty = true;
  }

  /* ---------------- 메시 좌표 매핑 ---------------- */
  function mapRest(ox, oy) {
    var fx = clamp((ox + half) / cell, 0, N - 0.0001);
    var fy = clamp((oy + half) / cell, 0, N - 0.0001);
    var i0 = Math.floor(fx), j0 = Math.floor(fy);
    var tx = fx - i0, ty = fy - j0;
    var k00 = j0 * (N + 1) + i0;
    var k10 = k00 + 1, k01 = k00 + (N + 1), k11 = k01 + 1;
    var w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty;
    return {
      x: px[k00] * w00 + px[k10] * w10 + px[k01] * w01 + px[k11] * w11,
      y: py[k00] * w00 + py[k10] * w10 + py[k01] * w01 + py[k11] * w11
    };
  }

  /* ---------------- 렌더링 ---------------- */
  var TEX_N = 512;

  function drawTri(x0, y0, x1, y1, x2, y2, u0, v0, u1, v1, u2, v2, expand) {
    var mx = (x0 + x1 + x2) / 3, my = (y0 + y1 + y2) / 3;
    var dx, dy, d;
    if (expand) {
      dx = x0 - mx; dy = y0 - my; d = Math.sqrt(dx * dx + dy * dy);
      if (d > 0.01) { x0 += (dx / d) * expand; y0 += (dy / d) * expand; }
      dx = x1 - mx; dy = y1 - my; d = Math.sqrt(dx * dx + dy * dy);
      if (d > 0.01) { x1 += (dx / d) * expand; y1 += (dy / d) * expand; }
      dx = x2 - mx; dy = y2 - my; d = Math.sqrt(dx * dx + dy * dy);
      if (d > 0.01) { x2 += (dx / d) * expand; y2 += (dy / d) * expand; }
    }
    var den = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0);
    if (Math.abs(den) < 1e-6) return;
    var a = ((x1 - x0) * (v2 - v0) - (x2 - x0) * (v1 - v0)) / den;
    var b = ((y1 - y0) * (v2 - v0) - (y2 - y0) * (v1 - v0)) / den;
    var c = ((u1 - u0) * (x2 - x0) - (u2 - u0) * (x1 - x0)) / den;
    var d2 = ((u1 - u0) * (y2 - y0) - (u2 - u0) * (y1 - y0)) / den;
    var e = x0 - a * u0 - c * v0;
    var f = y0 - b * u0 - d2 * v0;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.closePath();
    ctx.clip();
    ctx.transform(a, b, c, d2, e, f);
    ctx.drawImage(tex, 0, 0);
    ctx.restore();
  }

  function drawMeshTexture() {
    var step = TEX_N / N;
    for (var j = 0; j < N; j++) {
      var row = j * (N + 1), row2 = row + (N + 1);
      var v0 = j * step, v1 = (j + 1) * step;
      for (var i = 0; i < N; i++) {
        var k00 = row + i, k10 = k00 + 1, k01 = row2 + i, k11 = k01 + 1;
        var u0 = i * step, u1 = (i + 1) * step;
        drawTri(px[k00], py[k00], px[k10], py[k10], px[k01], py[k01], u0, v0, u1, v0, u0, v1, 0.55);
        drawTri(px[k10], py[k10], px[k11], py[k11], px[k01], py[k01], u1, v0, u1, v1, u0, v1, 0.55);
      }
    }
  }

  function drawShadow() {
    var c = mapRest(0, 0);
    var offX = (c.x - cx) * 0.55;
    var sx = cx + offX, sy = cy + R * 1.06;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(1, 0.30);
    var g = ctx.createRadialGradient(0, 0, R * 0.2, 0, 0, R * 1.22);
    g.addColorStop(0, 'rgba(60,40,90,0.30)');
    g.addColorStop(0.55, 'rgba(60,40,90,0.14)');
    g.addColorStop(1, 'rgba(60,40,90,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, R * 1.22, 0, 6.2832); ctx.fill();
    ctx.restore();
  }

  function drawDeformations() {
    if (press.active && press.depth > 0.01) {
      var d = press.depth, x = press.x, y = press.y, rr = R * 0.68;
      var g = ctx.createRadialGradient(x, y, 0, x, y, rr);
      g.addColorStop(0, 'rgba(38,18,64,' + (0.26 * d) + ')');
      g.addColorStop(0.40, 'rgba(38,18,64,' + (0.11 * d) + ')');
      g.addColorStop(0.72, 'rgba(255,255,255,' + (0.18 * d) + ')');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, rr, 0, 6.2832); ctx.fill();
    }
    if (trails.length) {
      for (var i = 0; i < trails.length; i++) {
        var t = trails[i];
        var a = Math.max(0, 1 - t.age / 0.7) * t.str;
        if (a < 0.03) continue;
        var g2 = ctx.createRadialGradient(t.x, t.y, 0, t.x, t.y, R * 0.3);
        g2.addColorStop(0, 'rgba(255,250,235,' + (0.34 * a) + ')');
        g2.addColorStop(0.5, 'rgba(255,225,250,' + (0.14 * a) + ')');
        g2.addColorStop(1, 'rgba(255,225,250,0)');
        ctx.fillStyle = g2;
        ctx.beginPath(); ctx.arc(t.x, t.y, R * 0.3, 0, 6.2832); ctx.fill();
      }
    }
    if (grab.active && grab.tension > 0.04) {
      // 당긴 쪽 하이라이트
      var hx = grab.Gx + grab.dx * 0.86, hy = grab.Gy + grab.dy * 0.86;
      var hg = ctx.createRadialGradient(hx, hy, 2, hx, hy, R * 0.34);
      hg.addColorStop(0, 'rgba(255,255,255,' + (0.32 * grab.tension) + ')');
      hg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(hx, hy, R * 0.34, 0, 6.2832); ctx.fill();
    }
  }

  function drawRipples() {
    for (var i = 0; i < ripples.length; i++) {
      var r = ripples[i];
      var k = r.age / 0.55;
      if (k >= 1) continue;
      var rad = R * (0.14 + k * 0.42);
      var a = (1 - k) * (1 - k) * 0.8 * r.str;
      ctx.beginPath();
      ctx.arc(r.x + r.ux * k * R * 0.14, r.y + r.uy * k * R * 0.14, rad, 0, 6.2832);
      ctx.strokeStyle = 'rgba(255,255,255,' + a + ')';
      ctx.lineWidth = 3 - k * 1.6;
      ctx.stroke();
    }
  }

  function currentExpr() {
    var now = performance.now();
    if (grab.active && grab.tension > 0.14) return 'stretch';
    if (press.active && press.depth > 0.16) return 'squish';
    if (rubGlow > 0.42 && now - state.lastRubT < 220) return 'happy';
    if (now - state.lastRelease < 760) return 'happy';
    return 'rest';
  }

  function drawFace() {
    var expr = currentExpr();
    var ink = '#3a2a48';
    var eL = mapRest(-0.25 * R, -0.06 * R);
    var eR = mapRest(0.25 * R, -0.06 * R);
    var mo = mapRest(0, 0.17 * R);
    var cL = mapRest(-0.44 * R, 0.11 * R);
    var cR = mapRest(0.44 * R, 0.11 * R);
    var r = 0.083 * R;

    // 볼터치
    var cheekA = 0.30 + press.depth * 0.25;
    [cL, cR].forEach(function (c) {
      var g = ctx.createRadialGradient(c.x, c.y, 1, c.x, c.y, r * 1.7);
      g.addColorStop(0, 'rgba(255,130,170,' + cheekA + ')');
      g.addColorStop(1, 'rgba(255,130,170,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(c.x, c.y, r * 1.7, 0, 6.2832); ctx.fill();
    });

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (expr === 'stretch') {
      // 놀란 동그란 눈
      [eL, eR].forEach(function (e) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(e.x, e.y, r * 1.5, 0, 6.2832); ctx.fill();
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.arc(e.x, e.y, r * 0.72, 0, 6.2832); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(e.x - r * 0.24, e.y - r * 0.26, r * 0.22, 0, 6.2832); ctx.fill();
      });
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.ellipse(mo.x, mo.y, r * 0.5, r * 0.68, 0, 0, 6.2832); ctx.fill();
    } else if (expr === 'squish') {
      var k = 1 + press.depth * 0.18;
      ctx.strokeStyle = ink;
      ctx.lineWidth = r * 0.42;
      // > < 꾹 감은 눈
      ctx.beginPath();
      ctx.moveTo(eL.x - r * 0.8 * k, eL.y - r * 0.75 * k);
      ctx.lineTo(eL.x + r * 0.7 * k, eL.y);
      ctx.lineTo(eL.x - r * 0.8 * k, eL.y + r * 0.75 * k);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(eR.x + r * 0.8 * k, eR.y - r * 0.75 * k);
      ctx.lineTo(eR.x - r * 0.7 * k, eR.y);
      ctx.lineTo(eR.x + r * 0.8 * k, eR.y + r * 0.75 * k);
      ctx.stroke();
      // 쭈글 입
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(mo.x, mo.y + r * 0.1, r * (0.42 + press.depth * 0.25), r * (0.42 + press.depth * 0.4), 0, 0, 6.2832);
      ctx.fill();
    } else if (expr === 'happy') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = r * 0.42;
      [eL, eR].forEach(function (e) {
        ctx.beginPath();
        ctx.arc(e.x, e.y + r * 0.45, r * 0.95, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      });
      // 웃는 입
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.moveTo(mo.x - r * 1.05, mo.y - r * 0.15);
      ctx.quadraticCurveTo(mo.x, mo.y + r * 0.05, mo.x + r * 1.05, mo.y - r * 0.15);
      ctx.quadraticCurveTo(mo.x, mo.y + r * 1.35, mo.x - r * 1.05, mo.y - r * 0.15);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff8fb4';
      ctx.beginPath();
      ctx.ellipse(mo.x, mo.y + r * 0.55, r * 0.42, r * 0.26, 0, 0, 6.2832);
      ctx.fill();
    } else {
      // 기본: 말랑 콩알 눈 + 잔잔한 미소
      [eL, eR].forEach(function (e) {
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.ellipse(e.x, e.y, r, r * 1.12, 0, 0, 6.2832); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(e.x - r * 0.3, e.y - r * 0.36, r * 0.33, 0, 6.2832); ctx.fill();
      });
      ctx.strokeStyle = ink;
      ctx.lineWidth = r * 0.34;
      ctx.beginPath();
      ctx.arc(mo.x, mo.y - r * 0.42, r * 0.72, Math.PI * 0.18, Math.PI * 0.82);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSticker() {
    var text = state.sticker;
    if (!text) return;
    var p0 = mapRest(0, 0.47 * R);
    var p1 = mapRest(10, 0.47 * R);
    var p2 = mapRest(0, 0.47 * R + 10);
    var a = (p1.x - p0.x) / 10, b = (p1.y - p0.y) / 10;
    var c = (p2.x - p0.x) / 10, d = (p2.y - p0.y) / 10;
    var size = Math.max(12, 0.19 * R);
    ctx.save();
    ctx.transform(a, b, c, d, p0.x, p0.y);
    ctx.font = '850 ' + size + 'px Pretendard, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var tw = ctx.measureText(text).width;
    var padX = size * 0.72;
    var hgt = size * 1.62;
    var w = Math.max(hgt, tw + padX * 2);
    ctx.rotate(-0.045);
    ctx.fillStyle = 'rgba(40,20,70,0.20)';
    roundRectPath(ctx, -w / 2 + 2, -hgt / 2 + 3, w, hgt, hgt / 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    roundRectPath(ctx, -w / 2, -hgt / 2, w, hgt, hgt / 2); ctx.fill();
    ctx.lineWidth = Math.max(1.6, size * 0.095);
    ctx.strokeStyle = '#8b5cf6';
    roundRectPath(ctx, -w / 2, -hgt / 2, w, hgt, hgt / 2); ctx.stroke();
    ctx.fillStyle = '#3b2a4a';
    ctx.fillText(text, 0, size * 0.05);
    ctx.restore();
  }

  function drawParticles() {
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var k = p.life / p.max;
      var a = Math.max(0, 1 - k);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = p.col;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot + k * 3);
      starPath(ctx, 0, 0, p.size * (1 - k * 0.4));
      ctx.fill();
      ctx.restore();
    }
  }

  function drawHalo() {
    if (pointer.active && pointer.kind !== 'pan') {
      var x = pointer.x, y = pointer.y;
      if (pointer.kind === 'press' && press.active) {
        var d = press.depth;
        var rr = R * 0.26 * (1 - 0.16 * d);
        var g = ctx.createRadialGradient(x, y, rr * 0.08, x, y, rr * 1.3);
        g.addColorStop(0, 'rgba(30,18,54,' + (0.16 + 0.20 * d) + ')');
        g.addColorStop(0.55, 'rgba(30,18,54,' + (0.07 + 0.07 * d) + ')');
        g.addColorStop(1, 'rgba(30,18,54,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, rr * 1.3, 0, 6.2832); ctx.fill();
        ctx.beginPath(); ctx.arc(x, y, rr, 0, 6.2832);
        ctx.fillStyle = 'rgba(255,255,255,' + (0.08 + 0.12 * d) + ')'; ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.34 + 0.26 * d) + ')'; ctx.stroke();
        var g2 = ctx.createRadialGradient(x - rr * 0.28, y - rr * 0.32, 1, x, y, rr);
        g2.addColorStop(0, 'rgba(255,255,255,' + (0.34 * d) + ')');
        g2.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g2;
        ctx.beginPath(); ctx.arc(x, y, rr, 0, 6.2832); ctx.fill();
      } else if (pointer.kind === 'rub') {
        var gl = Math.max(0.32, rubGlow);
        var rg = ctx.createRadialGradient(x, y, 2, x, y, R * 0.36);
        rg.addColorStop(0, 'rgba(255,250,225,' + (0.34 * gl) + ')');
        rg.addColorStop(0.5, 'rgba(255,228,250,' + (0.15 * gl) + ')');
        rg.addColorStop(1, 'rgba(255,228,250,0)');
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(x, y, R * 0.36, 0, 6.2832); ctx.fill();
        ctx.restore();
        ctx.beginPath(); ctx.arc(x, y, R * 0.19, 0, 6.2832);
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.6 * gl) + ')';
        ctx.lineWidth = 2; ctx.stroke();
      } else if (pointer.kind === 'stretch' && grab.active) {
        var t = grab.tension;
        var ang = Math.atan2(grab.uy, grab.ux);
        ctx.save();
        ctx.translate(grab.Gx + grab.dx * 0.82, grab.Gy + grab.dy * 0.82);
        ctx.rotate(ang);
        var ex = R * 0.24 * (0.85 + t * 0.55), ey = R * 0.21 * (1 - t * 0.55);
        ctx.beginPath(); ctx.ellipse(0, 0, ex, ey, 0, 0, 6.2832);
        ctx.fillStyle = 'rgba(255,255,255,' + (0.16 + 0.16 * t) + ')'; ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.55 + 0.35 * t) + ')'; ctx.stroke();
        ctx.restore();
        if (t > 0.06) {
          var ux = grab.ux, uy = grab.uy;
          var nx = -uy, ny = ux;
          ctx.save();
          ctx.lineCap = 'round';
          for (var li = -2; li <= 2; li++) {
            var off = li * R * 0.08 * (1 - t * 0.3);
            var x0 = grab.Gx - ux * R * 0.72 + nx * off;
            var y0 = grab.Gy - uy * R * 0.72 + ny * off;
            var x1 = grab.Gx + grab.dx * 0.92 + nx * off * (1 - t * 0.45);
            var y1 = grab.Gy + grab.dy * 0.92 + ny * off * (1 - t * 0.45);
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.quadraticCurveTo((x0 + x1) / 2 + nx * off * 0.22, (y0 + y1) / 2 + ny * off * 0.22, x1, y1);
            ctx.strokeStyle = 'rgba(255,255,255,' + (0.36 * t * (1 - Math.abs(li) * 0.2)) + ')';
            ctx.lineWidth = 2 + Math.abs(li) * 0.5;
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    }
    if (!pointer.active && hover.active) {
      ctx.beginPath(); ctx.arc(hover.x, hover.y, R * 0.19, 0, 6.2832);
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
    }
  }

  function drawWatermark() {
    ctx.save();
    ctx.font = '800 11px Pretendard, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(70,50,110,0.42)';
    ctx.fillText('Free Web Tools', W - 12, H - 10);
    ctx.restore();
  }

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(bgCanvas, 0, 0, W, H);
    drawShadow();
    drawMeshTexture();
    drawDeformations();
    drawRipples();
    var faceVisible = !state.hasPhoto && state.faceOn;
    if (faceVisible) drawFace();
    if (state.sticker) drawSticker();
    drawParticles();
    drawHalo();
    drawWatermark();
  }

  /* ==========================================================================
     Web Audio ASMR (합성만 — 외부 오디오 파일 0)
     ========================================================================== */
  var Sfx = (function () {
    var ac = null, master = null, noiseBuf = null;
    var holdSrc = null, holdFilter = null, holdGain = null, holdMat = null;
    var rubberSrc = null, rubberFilter = null, rubberGain = null, rubberLast = 0;
    var stretchOsc = null, stretchGain = null, stretchFilter = null;
    var crushT = 0;

    function ensure() {
      if (!state.soundOn) return null;
      try {
        if (!ac) {
          var AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          ac = new AC();
          master = ac.createGain();
          master.gain.value = 0.5;
          master.connect(ac.destination);
          noiseBuf = ac.createBuffer(1, Math.floor(ac.sampleRate * 1.2), ac.sampleRate);
          var data = noiseBuf.getChannelData(0);
          for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        }
        if (ac.state === 'suspended') { try { ac.resume(); } catch (e) { /* ignore */ } }
        return ac;
      } catch (e) { return null; }
    }

    function noiseSource() {
      var s = ac.createBufferSource();
      s.buffer = noiseBuf;
      s.loop = true;
      return s;
    }

    function tone(type, f0, f1, dur, vol, delay) {
      if (!ensure()) return;
      try {
        var t0 = ac.currentTime + (delay || 0);
        var o = ac.createOscillator();
        var g = ac.createGain();
        o.type = type;
        o.frequency.setValueAtTime(Math.max(20, f0), t0);
        if (f1 && f1 !== f0) {
          o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
        }
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g); g.connect(master);
        o.start(t0); o.stop(t0 + dur + 0.03);
      } catch (e) { /* ignore */ }
    }

    function noiseBurst(filterType, freq, q, dur, vol, delay) {
      if (!ensure()) return;
      try {
        var t0 = ac.currentTime + (delay || 0);
        var s = ac.createBufferSource();
        s.buffer = noiseBuf;
        var f = ac.createBiquadFilter();
        f.type = filterType; f.frequency.value = freq; f.Q.value = q || 0.8;
        var g = ac.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        s.connect(f); f.connect(g); g.connect(master);
        s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.03);
      } catch (e) { /* ignore */ }
    }

    function crackle(vol) {
      var n = 3 + Math.floor(Math.random() * 4);
      for (var i = 0; i < n; i++) {
        noiseBurst('highpass', 1800 + Math.random() * 2400, 0.7, 0.025 + Math.random() * 0.04, 0.10 * vol + Math.random() * 0.08 * vol, i * 0.018 + Math.random() * 0.02);
      }
    }

    function hold(depth, dt) {
      if (!state.soundOn || !ac || !holdGain) return;
      var mat = holdMat || state.material;
      var m = MAT[mat];
      try {
        var t = ac.currentTime;
        holdGain.gain.setTargetAtTime(Math.min(0.32, depth * m.holdVol * 1.1), t, 0.06);
        holdFilter.frequency.setTargetAtTime(320 + depth * 1200, t, 0.09);
        if (mat === 'crunch') {
          crushT += dt;
          if (crushT > 0.11 && depth > 0.12) { crushT = 0; crackle(0.4 + depth * 0.6); }
        }
      } catch (e) { /* ignore */ }
    }

    function pressStart(mat) {
      if (!ensure()) return;
      try {
        // 지속 레이어
        if (holdSrc) { try { holdSrc.stop(); } catch (e) {} holdSrc = null; }
        holdSrc = noiseSource();
        holdFilter = ac.createBiquadFilter();
        holdFilter.type = 'lowpass';
        holdFilter.frequency.value = 500;
        holdFilter.Q.value = 0.7;
        holdGain = ac.createGain();
        holdGain.gain.value = 0.0001;
        holdSrc.connect(holdFilter); holdFilter.connect(holdGain); holdGain.connect(master);
        holdSrc.start();
        holdMat = mat;
        crushT = 0.08;

        if (mat === 'foam') {
          noiseBurst('lowpass', 900, 0.6, 0.28, 0.24, 0);
        } else if (mat === 'jelly') {
          tone('sine', 340, 108, 0.24, 0.30, 0);
          noiseBurst('bandpass', 620, 1.4, 0.16, 0.10, 0);
        } else if (mat === 'mochi') {
          tone('sine', 150, 72, 0.17, 0.34, 0);
          tone('triangle', 840, 560, 0.09, 0.06, 0.01);
        } else {
          crackle(0.7);
        }
      } catch (e) { /* ignore */ }
    }

    function pressEnd(mat, depth) {
      if (!state.soundOn || !ac) return;
      try {
        if (holdGain) {
          holdGain.gain.setTargetAtTime(0.0001, ac.currentTime, 0.05);
        }
        if (holdSrc) {
          var s = holdSrc, g = holdGain;
          setTimeout(function () { try { s.stop(); g.disconnect(); } catch (e) {} }, 320);
          holdSrc = null; holdGain = null;
        }
        var v = 0.6 + depth * 0.5;
        if (mat === 'jelly') {
          tone('sine', 180, 430, 0.15, 0.22 * v, 0);
          tone('sine', 90, 60, 0.18, 0.16, 0);
        } else if (mat === 'mochi') {
          tone('sine', 230, 118, 0.13, 0.20 * v, 0);
          tone('triangle', 620, 880, 0.06, 0.05, 0);
        } else if (mat === 'foam') {
          noiseBurst('lowpass', 620, 0.6, 0.26, 0.16 * v, 0);
        } else {
          crackle(0.8);
        }
      } catch (e) { /* ignore */ }
    }

    function rub(intensity) {
      if (!ensure()) return;
      try {
        if (!rubberSrc) {
          rubberSrc = noiseSource();
          rubberFilter = ac.createBiquadFilter();
          rubberFilter.type = 'bandpass';
          rubberFilter.frequency.value = 1700;
          rubberFilter.Q.value = 0.85;
          rubberGain = ac.createGain();
          rubberGain.gain.value = 0.0001;
          rubberSrc.connect(rubberFilter); rubberFilter.connect(rubberGain); rubberGain.connect(master);
          rubberSrc.start();
        }
        var t = ac.currentTime;
        rubberFilter.frequency.setTargetAtTime(1300 + intensity * 1700, t, 0.03);
        rubberGain.gain.setTargetAtTime(0.02 + intensity * 0.13, t, 0.025);
        rubberLast = performance.now();
      } catch (e) { /* ignore */ }
    }

    function stretchStart() {
      if (!ensure()) return;
      try {
        if (stretchOsc) { try { stretchOsc.stop(); } catch (e) {} stretchOsc = null; }
        stretchOsc = ac.createOscillator();
        stretchOsc.type = 'triangle';
        stretchOsc.frequency.value = 140;
        stretchFilter = ac.createBiquadFilter();
        stretchFilter.type = 'lowpass';
        stretchFilter.frequency.value = 1400;
        stretchGain = ac.createGain();
        stretchGain.gain.value = 0.0001;
        stretchOsc.connect(stretchFilter); stretchFilter.connect(stretchGain); stretchGain.connect(master);
        stretchOsc.start();
        stretchGain.gain.setTargetAtTime(0.05, ac.currentTime, 0.04);
      } catch (e) { /* ignore */ }
    }

    function stretchUpdate(tension) {
      if (!state.soundOn || !ac || !stretchOsc) return;
      try {
        var t = ac.currentTime;
        // 장력이 커질수록 음이 가늘게 올라감 (고무/모찌 늘어나는 소리)
        stretchOsc.frequency.setTargetAtTime(140 + tension * 580, t, 0.04);
        stretchFilter.frequency.setTargetAtTime(900 + tension * 1900, t, 0.06);
        stretchGain.gain.setTargetAtTime(0.045 + tension * 0.11, t, 0.05);
      } catch (e) { /* ignore */ }
    }

    function stretchEnd(tension) {
      if (!state.soundOn || !ac) return;
      try {
        var t0 = ac.currentTime;
        if (stretchOsc) {
          var o = stretchOsc, g = stretchGain;
          var f = Math.max(120, o.frequency.value);
          try {
            o.frequency.cancelScheduledValues(t0);
            o.frequency.setValueAtTime(f, t0);
            o.frequency.exponentialRampToValueAtTime(Math.max(200, 520 + tension * 420), t0 + 0.05);
            o.frequency.exponentialRampToValueAtTime(110, t0 + 0.26);
            g.gain.cancelScheduledValues(t0);
            g.gain.setValueAtTime(Math.max(0.02, g.gain.value), t0);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.30);
          } catch (e2) {}
          setTimeout(function () { try { o.stop(); g.disconnect(); } catch (e3) {} }, 360);
          stretchOsc = null; stretchGain = null;
        }
        // 탱글 돌아오는 저음
        tone('sine', 190, 96, 0.18, 0.18 + tension * 0.12, 0.03);
      } catch (e) { /* ignore */ }
    }

    function update(dt) {
      if (rubberGain && ac && state.soundOn && performance.now() - rubberLast > 130) {
        try { rubberGain.gain.setTargetAtTime(0.0001, ac.currentTime, 0.06); } catch (e) {}
      }
      if (press.active) hold(press.depth, dt);
    }

    function setEnabled(on) {
      if (on) {
        ensure();
      } else {
        try {
          if (holdGain) holdGain.gain.setTargetAtTime(0.0001, ac ? ac.currentTime : 0, 0.03);
          if (rubberGain) rubberGain.gain.setTargetAtTime(0.0001, ac ? ac.currentTime : 0, 0.03);
          if (stretchGain) stretchGain.gain.setTargetAtTime(0.0001, ac ? ac.currentTime : 0, 0.03);
          if (ac && ac.state === 'running') ac.suspend();
        } catch (e) { /* ignore */ }
      }
    }

    return {
      pressStart: pressStart, pressEnd: pressEnd, rub: rub,
      stretchStart: stretchStart, stretchUpdate: stretchUpdate, stretchEnd: stretchEnd,
      update: update, setEnabled: setEnabled,
      kick: function () { return ensure(); }
    };
  })();

  /* ---------------- 프레임 루프 ---------------- */
  function updateVisuals(dt) {
    // 누르기 깊이 스무딩
    if (press.active) {
      press.hold += dt;
      var target = (0.42 + 0.58 * Math.min(1, press.hold / 0.9)) * press.cap;
      press.depth += (target - press.depth) * (1 - Math.exp(-dt / 0.2));
      // 크런치: 누르고 있는 동안 사탕 가루 반짝 입자가 이어서 터짐
      if (state.material === 'crunch' && press.depth > 0.18) {
        press.sparkleT += dt;
        if (press.sparkleT > 0.11) {
          press.sparkleT = 0;
          spawnCrackle(press.x, press.y, 0.3 + press.depth * 0.45);
        }
      }
    } else if (press.depth > 0) {
      press.depth += (0 - press.depth) * (1 - Math.exp(-dt / 0.16));
      if (press.depth < 0.002) press.depth = 0;
    }
    // trail / ripple / particle 수명
    var i;
    for (i = trails.length - 1; i >= 0; i--) {
      trails[i].age += dt;
      if (trails[i].age > 0.7) trails.splice(i, 1);
    }
    for (i = ripples.length - 1; i >= 0; i--) {
      ripples[i].age += dt;
      if (ripples[i].age > 0.55) ripples.splice(i, 1);
    }
    for (i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life += dt;
      if (p.life >= p.max) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += 520 * dt; p.vx *= 0.985; p.vy *= 0.985;
    }
    if (rubGlow > 0) { rubGlow -= dt * 1.7; if (rubGlow < 0) rubGlow = 0; }
  }

  function frame(ts) {
    rafId = requestAnimationFrame(frame);
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.04, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    if (!state.ready) return;

    updateVisuals(dt);
    Sfx.update(dt);

    var energy = computeEnergy();
    var active = pointer.active || grab.active || press.active;
    var animating = active || energy > 0.16 || trails.length > 0 || ripples.length > 0 || particles.length > 0 ||
      press.depth > 0.003 || rubGlow > 0.01 || (ts - state.lastRelease < 820);

    if (animating) {
      var sub = 3;
      var sdt = dt / sub;
      for (var s = 0; s < sub; s++) stepPhysics(sdt);
      dirty = true;
    } else if (wasAnimating) {
      for (var i = 0; i < VN; i++) {
        vx[i] = 0; vy[i] = 0; px[i] = rx[i]; py[i] = ry[i];
      }
      dirty = true;
    }
    wasAnimating = animating;

    if (dirty) { render(); dirty = false; }
  }

  /* ---------------- 포인터 이벤트 ---------------- */
  function onPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (pointer.active) return;
    e.preventDefault();
    var pos = getPos(e);
    pointer.active = true;
    pointer.id = e.pointerId;
    pointer.x = pointer.prevX = pointer.downX = pos.x;
    pointer.y = pointer.prevY = pointer.downY = pos.y;
    pointer.downT = performance.now();
    pointer.moved = 0;
    hover.active = false;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    Sfx.kick();

    if (state.panMode && state.hasPhoto) {
      pointer.kind = 'pan';
      panStart.panX = state.panX; panStart.panY = state.panY;
      panStart.x = pos.x; panStart.y = pos.y;
      setCursor();
      return;
    }

    if (state.mode === 'stretch') {
      pointer.kind = 'stretch';
      startStretch(pos.x, pos.y);
    } else if (state.mode === 'rub') {
      pointer.kind = 'rub';
      // 가만히 누르고 있으면 살짝 눌림
      startPress(pos.x, pos.y);
      press.depth = 0.05;
      setTimeout(function () { if (pointer.active && pointer.kind === 'rub' && pointer.moved < 4) press.active = true; }, 0);
    } else {
      var dx = pos.x - cx, dy = pos.y - cy;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > R * 0.80) {
        // 가장자리를 잡으면 바로 당기기
        pointer.kind = 'stretch';
        startStretch(pos.x, pos.y);
      } else {
        pointer.kind = 'press';
        startPress(pos.x, pos.y);
      }
    }
    setCursor();
    dirty = true;
  }

  function onPointerMove(e) {
    var pos = getPos(e);
    if (!pointer.active || e.pointerId !== pointer.id) {
      if (e.pointerType === 'mouse') { hover.active = true; hover.x = pos.x; hover.y = pos.y; dirty = true; }
      return;
    }
    e.preventDefault();
    var dx = pos.x - pointer.x, dy = pos.y - pointer.y;
    var dist = Math.sqrt(dx * dx + dy * dy);
    pointer.prevX = pointer.x; pointer.prevY = pointer.y;
    pointer.x = pos.x; pointer.y = pos.y;
    pointer.moved += dist;

    if (pointer.kind === 'pan') {
      var scale = 512 / (2 * half);
      state.panX = panStart.panX + (pos.x - panStart.x) * scale;
      state.panY = panStart.panY + (pos.y - panStart.y) * scale;
      clampPan();
      buildPhotoTexture();
      dirty = true;
      return;
    }

    if (pointer.kind === 'press') {
      if (pointer.moved > 9) {
        // 누르던 손가락이 미끄러지면 -> 만지기로 자연스럽게 전환
        press.active = false;
        pointer.kind = 'rub';
        applyRubSegment(pointer.prevX, pointer.prevY, pos.x, pos.y);
        setCursor();
      } else {
        press.x = pos.x; press.y = pos.y;
      }
      dirty = true;
      return;
    }

    if (pointer.kind === 'rub') {
      if (dist > 0.3) {
        press.active = false;
        applyRubSegment(pointer.prevX, pointer.prevY, pos.x, pos.y);
      }
      dirty = true;
      return;
    }

    if (pointer.kind === 'stretch') {
      updateStretch(pos.x, pos.y);
      dirty = true;
    }
  }

  function onPointerUp(e) {
    if (!pointer.active || (e && e.pointerId !== pointer.id)) return;
    var kind = pointer.kind;
    if (kind === 'press') endPress();
    else if (kind === 'stretch') endStretch();
    else if (kind === 'rub') {
      if (press.active) endPress();
      state.lastRelease = performance.now();
    }
    pointer.active = false;
    pointer.id = null;
    try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    setCursor();
    dirty = true;
  }

  function onPointerCancel(e) {
    if (pointer.active && e && e.pointerId !== pointer.id) return;
    if (pointer.active) onPointerUp(e);
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerCancel);
  canvas.addEventListener('pointerleave', function () { hover.active = false; dirty = true; });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* ---------------- 드래그 앤 드롭 ---------------- */
  function isFileDrag(e) {
    try {
      var dt = e.dataTransfer;
      if (!dt) return false;
      var types = dt.types || [];
      for (var i = 0; i < types.length; i++) if (types[i] === 'Files') return true;
      return false;
    } catch (err) { return false; }
  }
  window.addEventListener('dragover', function (e) {
    if (isFileDrag(e)) {
      e.preventDefault();
      if (stage) stage.classList.add('is-dragover');
    }
  });
  window.addEventListener('dragleave', function (e) {
    if (!e.relatedTarget && stage) stage.classList.remove('is-dragover');
  });
  window.addEventListener('drop', function (e) {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    if (stage) stage.classList.remove('is-dragover');
    var files = e.dataTransfer && e.dataTransfer.files;
    if (files && files.length) loadPhotoFile(files[0]);
  });

  /* ---------------- UI 연결 ---------------- */
  function setMode(mode) {
    if (mode !== 'press' && mode !== 'rub' && mode !== 'stretch') return;
    state.mode = mode;
    $all('.sq-mode').forEach(function (b) {
      var on = b.getAttribute('data-mode') === mode;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (modeHint) modeHint.textContent = mode === 'rub' ? T.hintRub : (mode === 'stretch' ? T.hintStretch : T.hintPress);
    setCursor();
    dirty = true;
  }

  function setMaterial(mat) {
    if (!MAT[mat]) return;
    state.material = mat;
    $all('.sq-mat').forEach(function (b) {
      var on = b.getAttribute('data-mat') === mat;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    dirty = true;
  }

  function setPreset(preset) {
    if (!preset) return;
    state.preset = preset;
    $all('.sq-preset').forEach(function (b) {
      var on = b.getAttribute('data-preset') === preset;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (!state.hasPhoto) rebuildTexture();
    dirty = true;
  }

  function setShape(shape) {
    if (!shape) return;
    state.shape = shape;
    $all('.sq-shape').forEach(function (b) {
      var on = b.getAttribute('data-shape') === shape;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    rebuildTexture();
    dirty = true;
  }

  function setSticker(text, silent) {
    var arr = Array.from ? Array.from(String(text == null ? '' : text)) : String(text == null ? '' : text).split('');
    var clean = arr.slice(0, 10).join('').replace(/[\r\n\t]/g, ' ').trim();
    state.sticker = clean;
    if (stickerInput) stickerInput.value = clean;
    $all('.sq-sticker').forEach(function (b) {
      b.classList.toggle('is-on', b.getAttribute('data-tag') === clean && clean !== '');
    });
    if (!silent) toast(clean ? T.stickerApplied : T.stickerCleared);
    dirty = true;
  }

  function setSound(on) {
    state.soundOn = !!on;
    if (soundToggle) {
      soundToggle.setAttribute('aria-pressed', state.soundOn ? 'true' : 'false');
      soundToggle.textContent = state.soundOn ? T.soundOn : T.soundOff;
    }
    Sfx.setEnabled(state.soundOn);
  }

  function setFace(on) {
    state.faceOn = !!on;
    if (faceToggle) {
      faceToggle.setAttribute('aria-checked', state.faceOn ? 'true' : 'false');
      faceToggle.setAttribute('aria-label', LANG === 'en' ? 'Show face' : '얼굴 표시');
    }
    dirty = true;
  }

  function resetAll(showToast) {
    resetMeshState();
    if (showToast) toast(T.reset);
  }

  $all('.sq-mode').forEach(function (b) {
    b.addEventListener('click', function () { setMode(b.getAttribute('data-mode')); });
  });
  $all('.sq-mat').forEach(function (b) {
    b.addEventListener('click', function () { setMaterial(b.getAttribute('data-mat')); });
  });
  $all('.sq-preset').forEach(function (b) {
    b.addEventListener('click', function () {
      setPreset(b.getAttribute('data-preset'));
      if (state.hasPhoto) { /* 사진이 있으면 프리셋은 다음 프리셋용으로만 선택 */ }
    });
  });
  $all('.sq-shape').forEach(function (b) {
    b.addEventListener('click', function () { setShape(b.getAttribute('data-shape')); });
  });
  $all('.sq-sticker[data-tag]').forEach(function (b) {
    b.addEventListener('click', function () {
      var tag = b.getAttribute('data-tag');
      if (state.sticker === tag) setSticker('');
      else setSticker(tag);
    });
  });
  if (stickerApply) {
    stickerApply.addEventListener('click', function () {
      setSticker(stickerInput ? stickerInput.value : '');
    });
  }
  if (stickerInput) {
    stickerInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); setSticker(stickerInput.value); }
    });
    stickerInput.addEventListener('input', function () {
      // 10자 제한 힌트 (입력 중에는 자르지 않고 적용 시 자름)
    });
  }
  if (stickerClear) stickerClear.addEventListener('click', function () { setSticker('', true); toast(T.stickerCleared); });

  if (uploadBtn && photoInput) {
    uploadBtn.addEventListener('click', function () { photoInput.click(); });
    photoInput.addEventListener('change', function () {
      var f = photoInput.files && photoInput.files[0];
      if (f) loadPhotoFile(f);
    });
  }
  if (clearPhotoBtn) {
    clearPhotoBtn.addEventListener('click', function () {
      clearPhoto(false);
      toast(T.photoCleared);
    });
  }
  if (zoomRange) {
    zoomRange.addEventListener('input', function () {
      state.zoom = clamp(parseInt(zoomRange.value, 10) || 100, 100, 300) / 100;
      if (zoomOut) zoomOut.textContent = Math.round(state.zoom * 100) + '%';
      if (state.hasPhoto) { clampPan(); buildPhotoTexture(); dirty = true; }
    });
  }
  if (panToggle) {
    panToggle.addEventListener('click', function () {
      if (!state.hasPhoto) return;
      state.panMode = !state.panMode;
      panToggle.classList.toggle('is-on', state.panMode);
      panToggle.setAttribute('aria-pressed', state.panMode ? 'true' : 'false');
      setCursor();
      toast(state.panMode ? T.panOn : T.panOff);
    });
  }
  if (frameResetBtn) {
    frameResetBtn.addEventListener('click', function () {
      state.zoom = 1; state.panX = 0; state.panY = 0;
      if (zoomRange) zoomRange.value = '100';
      if (zoomOut) zoomOut.textContent = '100%';
      if (state.hasPhoto) buildPhotoTexture();
      dirty = true;
      toast(T.frameReset);
    });
  }
  if (faceToggle) {
    faceToggle.addEventListener('click', function () {
      if (state.hasPhoto) { toast(T.photoModeNote); return; }
      setFace(!state.faceOn);
      toast(state.faceOn ? T.faceOn : T.faceOff);
    });
  }
  if (soundToggle) {
    soundToggle.addEventListener('click', function () {
      setSound(!state.soundOn);
    });
  }
  if (resetBtn) resetBtn.addEventListener('click', function () {
    // 사진을 올린 상태라면 사진은 유지한 채 모양만 되돌림
    resetAll(true);
  });
  if (saveBtn) saveBtn.addEventListener('click', saveSnapshot);

  /* ---------------- 스냅샷 PNG ---------------- */
  function saveSnapshot() {
    try {
      render();
      var scale = Math.max(2, 1080 / W);
      var out = document.createElement('canvas');
      out.width = Math.round(W * scale);
      out.height = Math.round(H * scale);
      var g = out.getContext('2d');
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      g.drawImage(canvas, 0, 0, out.width, out.height);
      // 워터마크
      var fs = Math.round(out.width * 0.028);
      g.font = '800 ' + fs + 'px Pretendard, -apple-system, sans-serif';
      g.textAlign = 'right';
      g.textBaseline = 'middle';
      var label = LANG === 'en' ? 'Free Web Tools · Squishy Simulator' : 'Free Web Tools · 스퀴시 시뮬레이터';
      var tw = g.measureText(label).width;
      var padX = fs * 0.9, ph = fs * 2.1;
      var bx = out.width - 18 - tw - padX * 2, by = out.height - 18 - ph;
      g.fillStyle = 'rgba(255,255,255,0.86)';
      roundRectPath(g, bx, by, tw + padX * 2, ph, ph / 2); g.fill();
      g.lineWidth = Math.max(2, fs * 0.08);
      g.strokeStyle = 'rgba(139,92,246,0.6)';
      roundRectPath(g, bx, by, tw + padX * 2, ph, ph / 2); g.stroke();
      g.fillStyle = '#4c1d95';
      g.fillText(label, out.width - 18 - padX, by + ph / 2 + fs * 0.04);
      var url = out.toDataURL('image/png');
      var a = document.createElement('a');
      a.href = url;
      a.download = 'free-web-tools-squishy.png';
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { a.remove(); }, 200);
      state.lastSnapshotAt = Date.now();
      toast(T.saved);
      return true;
    } catch (err) {
      toast(T.saveFail);
      return false;
    }
  }

  /* ---------------- 리사이즈 ---------------- */
  var resizeTimer = null;
  function scheduleResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      var old = state.ready;
      state.ready = false;
      resizeCanvas();
      if (old) resetMeshState();
    }, 80);
  }
  window.addEventListener('resize', scheduleResize);
  window.addEventListener('orientationchange', scheduleResize);

  /* ---------------- 테스트/디버그 API ---------------- */
  function dispStats() {
    var max = 0, sum = 0, i, d;
    for (i = 0; i < VN; i++) {
      d = Math.hypot(px[i] - rx[i], py[i] - ry[i]);
      if (d > max) max = d;
      sum += d;
    }
    return { max: +(max.toFixed(2)), avg: +(sum / VN).toFixed(3) };
  }

  window.SquishySim = {
    version: 1,
    lang: LANG,
    stats: function () {
      return {
        ready: state.ready,
        lang: LANG,
        mode: state.mode,
        material: state.material,
        preset: state.preset,
        shape: state.shape,
        hasPhoto: state.hasPhoto,
        faceOn: state.faceOn,
        faceVisible: !state.hasPhoto && state.faceOn,
        sticker: state.sticker,
        soundOn: state.soundOn,
        zoom: state.zoom,
        panMode: state.panMode,
        panX: Math.round(state.panX), panY: Math.round(state.panY),
        pressDepth: +press.depth.toFixed(3),
        tension: +grab.tension.toFixed(3),
        energy: +computeEnergy().toFixed(2),
        disp: dispStats(),
        expr: currentExpr(),
        trails: trails.length,
        ripples: ripples.length,
        particles: particles.length,
        photoLoads: state.photoLoads,
        photoRevokes: state.photoRevokes,
        photoURLActive: !!state.photoURL,
        lastSnapshotAt: state.lastSnapshotAt,
        canvas: { w: W, h: H, dpr: dpr, R: +R.toFixed(1) },
        localStorageKeys: (function () {
          try { var ks = []; for (var i = 0; i < localStorage.length; i++) ks.push(localStorage.key(i)); return ks; } catch (e) { return []; }
        })(),
        sessionKeys: (function () {
          try { var ks = []; for (var i = 0; i < sessionStorage.length; i++) ks.push(sessionStorage.key(i)); return ks; } catch (e) { return []; }
        })()
      };
    },
    disp: dispStats,
    mapRest: mapRest,
    setMode: setMode,
    setMaterial: setMaterial,
    setPreset: setPreset,
    setShape: setShape,
    setSticker: setSticker,
    setSound: setSound,
    setFace: setFace,
    reset: resetAll,
    saveSnapshot: saveSnapshot,
    clearPhoto: clearPhoto,
    snapshotDataURL: function () { render(); return canvas.toDataURL('image/png'); }
  };

  /* ---------------- 초기화 ---------------- */
  function init() {
    // HTML에 지정된 초기 상태와 동기화
    var onMode = document.querySelector('.sq-mode.is-on');
    if (onMode) state.mode = onMode.getAttribute('data-mode') || state.mode;
    var onMat = document.querySelector('.sq-mat.is-on');
    if (onMat) state.material = onMat.getAttribute('data-mat') || state.material;
    var onPreset = document.querySelector('.sq-preset.is-on');
    if (onPreset) state.preset = onPreset.getAttribute('data-preset') || state.preset;
    var onShape = document.querySelector('.sq-shape.is-on');
    if (onShape) state.shape = onShape.getAttribute('data-shape') || state.shape;

    resizeCanvas();
    setMode(state.mode);
    setSound(state.soundOn);
    setFace(state.faceOn);
    setCursor();

    // ResizeObserver (컨테이너 크기 변화)
    if (window.ResizeObserver && wrap) {
      var ro = new ResizeObserver(function () { scheduleResize(); });
      ro.observe(wrap);
    }
    rafId = requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
