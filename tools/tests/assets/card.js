/* 결과 카드(1080×1350) HTML5 Canvas 렌더러 */
(function () {
  'use strict';

  var W = 1080;
  var H = 1350;
  var FONT_STACK =
    "'Pretendard','Apple SD Gothic Neo','Noto Sans KR','Noto Sans CJK KR','Malgun Gothic','Segoe UI',sans-serif";
  var EMOJI_STACK = "'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji','Noto Emoji',sans-serif";

  function font(ctx, weight, size, stack) {
    ctx.font = weight + ' ' + size + 'px ' + (stack || FONT_STACK);
  }

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function parseColor(c) {
    c = String(c || '').trim();
    if (c.charAt(0) === '#') {
      var hex = c.slice(1);
      if (hex.length === 3) {
        hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
      }
      var n = parseInt(hex, 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
    }
    var m = c.match(/rgba?\(([^)]+)\)/i);
    if (m) {
      var p = m[1].split(',').map(function (v) { return parseFloat(v); });
      return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
    }
    return [0, 0, 0, 1];
  }

  function withAlpha(c, a) {
    var p = parseColor(c);
    return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + Math.max(0, Math.min(1, a)) + ')';
  }

  function wrap(ctx, text, maxW) {
    var lines = [];
    var line = '';
    var chars = Array.from(String(text));
    for (var i = 0; i < chars.length; i++) {
      var ch = chars[i];
      if (ch === '\n') {
        lines.push(line);
        line = '';
        continue;
      }
      var test = line + ch;
      if (line && ctx.measureText(test).width > maxW) {
        lines.push(line);
        line = ch === ' ' ? '' : ch;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function glow(ctx, x, y, r, color, alpha) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, withAlpha(color, alpha));
    g.addColorStop(1, withAlpha(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBars(ctx, quiz, pct, th) {
    var startY = 786;
    var rowH = 72;
    quiz.axes.forEach(function (ax, i) {
      var top = startY + i * rowH;
      font(ctx, 700, 27);
      ctx.fillStyle = th.ink2;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(ax.name, 80, top + 24);
      font(ctx, 850, 30);
      ctx.fillStyle = th.ink;
      ctx.textAlign = 'right';
      ctx.fillText(String(pct[i]), 1000, top + 24);
      rr(ctx, 80, top + 36, 920, 14, 7);
      ctx.fillStyle = withAlpha(th.ink, th.isDark ? 0.13 : 0.1);
      ctx.fill();
      var w = Math.max(16, (920 * pct[i]) / 100);
      rr(ctx, 80, top + 36, w, 14, 7);
      ctx.fillStyle = ax.color;
      ctx.fill();
    });
  }

  function drawRadar(ctx, quiz, pct, cx, cy, R, th) {
    var angles = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];
    function pt(a, f) {
      return [cx + Math.cos(a) * R * f, cy + Math.sin(a) * R * f];
    }
    [0.25, 0.5, 0.75, 1].forEach(function (f) {
      ctx.beginPath();
      angles.forEach(function (a, i) {
        var q = pt(a, f);
        if (i === 0) ctx.moveTo(q[0], q[1]);
        else ctx.lineTo(q[0], q[1]);
      });
      ctx.closePath();
      ctx.strokeStyle = withAlpha(th.ink, th.isDark ? 0.16 : 0.14);
      ctx.lineWidth = 2;
      ctx.stroke();
    });
    angles.forEach(function (a) {
      var q = pt(a, 1);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(q[0], q[1]);
      ctx.strokeStyle = withAlpha(th.ink, th.isDark ? 0.16 : 0.14);
      ctx.lineWidth = 2;
      ctx.stroke();
    });
    ctx.beginPath();
    angles.forEach(function (a, i) {
      var q = pt(a, Math.max(0.06, pct[i] / 100));
      if (i === 0) ctx.moveTo(q[0], q[1]);
      else ctx.lineTo(q[0], q[1]);
    });
    ctx.closePath();
    ctx.fillStyle = withAlpha(th.accent, 0.3);
    ctx.fill();
    ctx.strokeStyle = th.accent;
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.stroke();
    angles.forEach(function (a, i) {
      var q = pt(a, Math.max(0.06, pct[i] / 100));
      ctx.beginPath();
      ctx.arc(q[0], q[1], 9, 0, Math.PI * 2);
      ctx.fillStyle = th.accent;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = th.cardBg1;
      ctx.stroke();
    });
    quiz.axes.forEach(function (ax, i) {
      var val = String(pct[i]);
      ctx.textBaseline = 'alphabetic';
      if (i === 0) {
        ctx.textAlign = 'center';
        font(ctx, 650, 24);
        ctx.fillStyle = th.ink2;
        ctx.fillText(ax.name, cx, cy - R - 42);
        font(ctx, 850, 32);
        ctx.fillStyle = th.ink;
        ctx.fillText(val, cx, cy - R - 10);
      } else if (i === 2) {
        ctx.textAlign = 'center';
        font(ctx, 650, 24);
        ctx.fillStyle = th.ink2;
        ctx.fillText(ax.name, cx, cy + R + 32);
        font(ctx, 850, 32);
        ctx.fillStyle = th.ink;
        ctx.fillText(val, cx, cy + R + 64);
      } else if (i === 1) {
        ctx.textAlign = 'left';
        font(ctx, 650, 24);
        ctx.fillStyle = th.ink2;
        ctx.fillText(ax.name, cx + R + 16, cy - 5);
        font(ctx, 850, 32);
        ctx.fillStyle = th.ink;
        ctx.fillText(val, cx + R + 16, cy + 29);
      } else {
        ctx.textAlign = 'right';
        font(ctx, 650, 24);
        ctx.fillStyle = th.ink2;
        ctx.fillText(ax.name, cx - R - 16, cy - 5);
        font(ctx, 850, 32);
        ctx.fillStyle = th.ink;
        ctx.fillText(val, cx - R - 16, cy + 29);
      }
    });
  }

  function drawPairBox(ctx, x, y, w, h, label, typeObj, isRival, th) {
    rr(ctx, x, y, w, h, 22);
    ctx.fillStyle = th.isDark ? 'rgba(255,255,255,0.07)' : withAlpha(th.ink, 0.04);
    ctx.fill();
    ctx.strokeStyle = th.isDark ? 'rgba(255,255,255,0.14)' : withAlpha(th.ink, 0.11);
    ctx.lineWidth = 2;
    ctx.stroke();
    font(ctx, 800, 20);
    var lw = ctx.measureText(label).width;
    rr(ctx, x + 20, y + 13, lw + 26, 32, 16);
    ctx.fillStyle = isRival ? withAlpha(th.ink, th.isDark ? 0.18 : 0.14) : th.accent;
    ctx.fill();
    ctx.fillStyle = isRival ? th.ink2 : th.isDark ? '#14110A' : '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 20 + (lw + 26) / 2, y + 30);
    var ns = 30;
    var emojiW = 40;
    for (; ns >= 22; ns -= 1) {
      font(ctx, 800, ns);
      if (ctx.measureText(typeObj.name).width <= w - 40 - emojiW) break;
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    font(ctx, 400, 29, EMOJI_STACK);
    ctx.fillStyle = '#000';
    ctx.fillText(typeObj.emoji, x + 20, y + 68);
    font(ctx, 800, ns);
    ctx.fillStyle = th.ink;
    ctx.fillText(typeObj.name, x + 20 + emojiW, y + 67);
  }

  function drawQR(ctx, text, x, y, size) {
    rr(ctx, x, y, size, size, 16);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (!window.qrcode) return;
    try {
      var qr = window.qrcode(0, 'L');
      qr.addData(text);
      qr.make();
      var n = qr.getModuleCount();
      var inner = size - 22;
      var cell = Math.floor(inner / n);
      var offset = x + (size - cell * n) / 2;
      var oy = y + (size - cell * n) / 2;
      ctx.fillStyle = '#14110A';
      for (var r = 0; r < n; r++) {
        for (var c = 0; c < n; c++) {
          if (qr.isDark(r, c)) {
            ctx.fillRect(offset + c * cell, oy + r * cell, cell + 0.5, cell + 0.5);
          }
        }
      }
    } catch (e) {
      /* QR 생성 실패 시에도 카드는 정상 저장 */
    }
  }

  function drawCard(ctx, quiz, result, shareUrl) {
    var th = quiz.theme;
    var t = quiz.types[result.type];
    var pct = result.pct;

    ctx.clearRect(0, 0, W, H);
    ctx.textBaseline = 'alphabetic';

    var bg = ctx.createLinearGradient(0, 0, W * 0.7, H);
    bg.addColorStop(0, th.cardBg1);
    bg.addColorStop(1, th.cardBg2);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    glow(ctx, 1040, -40, 560, th.accent, th.isDark ? 0.24 : 0.17);
    glow(ctx, -60, 1360, 620, th.accent2, th.isDark ? 0.24 : 0.13);

    var bar = ctx.createLinearGradient(0, 0, W, 0);
    bar.addColorStop(0, th.accent);
    bar.addColorStop(1, th.accent2);
    ctx.fillStyle = bar;
    ctx.fillRect(0, 0, W, 9);

    /* 상단 타이틀 pill + 브랜드 */
    font(ctx, 700, 27);
    var titleW = ctx.measureText(quiz.shortTitle).width;
    rr(ctx, 80, 66, titleW + 52, 54, 27);
    ctx.fillStyle = th.soft;
    ctx.fill();
    ctx.fillStyle = th.accent;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(quiz.shortTitle, 106, 94);
    font(ctx, 600, 23);
    ctx.fillStyle = th.sub;
    ctx.textAlign = 'right';
    ctx.fillText('ohs575-lab.github.io', 1000, 94);

    /* 이모지 타일 */
    rr(ctx, 80, 168, 148, 148, 44);
    ctx.fillStyle = withAlpha(th.accent, th.isDark ? 0.16 : 0.17);
    ctx.fill();
    ctx.strokeStyle = withAlpha(th.accent, th.isDark ? 0.5 : 0.35);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    font(ctx, 400, 84, EMOJI_STACK);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#000';
    ctx.fillText(t.emoji, 154, 246);

    /* 카드 태그 */
    rr(ctx, 258, 242, 26, 5, 2.5);
    ctx.fillStyle = th.accent;
    ctx.fill();
    font(ctx, 650, 27);
    ctx.fillStyle = th.sub;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(t.cardTag, 296, 245);

    /* 키커 */
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    font(ctx, 750, 29);
    ctx.fillStyle = th.accent;
    ctx.fillText('나의 ' + quiz.typeLabel, 80, 390);

    /* 유형명 */
    var nameSize = 104;
    var nameLines = null;
    for (var s = 104; s >= 70; s -= 2) {
      font(ctx, 860, s);
      var ls = wrap(ctx, t.name, 920);
      if (ls.length === 1) {
        nameSize = s;
        nameLines = ls;
        break;
      }
    }
    var nameBase;
    if (nameLines) {
      nameBase = 492;
    } else {
      nameSize = 84;
      font(ctx, 860, nameSize);
      nameLines = wrap(ctx, t.name, 920).slice(0, 2);
      nameBase = 470;
    }
    font(ctx, 860, nameSize);
    ctx.fillStyle = th.ink;
    ctx.textAlign = 'left';
    var nameStep = Math.round(nameSize * 1.08);
    nameLines.forEach(function (ln, i) {
      ctx.fillText(ln, 80, nameBase + i * nameStep);
    });

    /* 한 줄 태그라인 */
    var y = nameBase + (nameLines.length - 1) * nameStep + 56;
    var tagSize = 38;
    font(ctx, 620, tagSize);
    var tagLines = wrap(ctx, t.tagline, 920);
    if (tagLines.length > 2) {
      tagSize = 33;
      font(ctx, 620, tagSize);
      tagLines = wrap(ctx, t.tagline, 920).slice(0, 2);
    }
    ctx.fillStyle = th.ink2;
    var tagStep = Math.round(tagSize * 1.36);
    tagLines.forEach(function (ln, i) {
      ctx.fillText(ln, 80, y + i * tagStep);
    });

    /* 지표 섹션 제목 */
    var secY = quiz.layout === 'radar' ? 770 : 752;
    rr(ctx, 80, secY - 27, 14, 14, 4);
    ctx.fillStyle = th.accent;
    ctx.fill();
    font(ctx, 820, 31);
    ctx.fillStyle = th.ink;
    ctx.textAlign = 'left';
    ctx.fillText(quiz.metricsTitle, 106, secY);

    if (quiz.layout === 'radar') {
      drawRadar(ctx, quiz, pct, 540, 950, 102, th);
    } else {
      drawBars(ctx, quiz, pct, th);
    }

    /* 찰떡 / 상극 */
    drawPairBox(ctx, 80, 1132, 364, 90, '찰떡', quiz.types[t.match], false, th);
    drawPairBox(ctx, 460, 1132, 364, 90, '상극', quiz.types[t.rival], true, th);

    /* QR + 푸터 */
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    font(ctx, 600, 21);
    ctx.fillStyle = th.sub;
    ctx.fillText('스캔해서 테스트', 1000, 1110);
    drawQR(ctx, shareUrl, 856, 1122, 144);

    ctx.textAlign = 'left';
    font(ctx, 600, 23);
    ctx.fillStyle = th.sub;
    ctx.fillText('ohs575-lab.github.io/tools/tests/' + quiz.slug, 80, 1306);
    ctx.textAlign = 'right';
    font(ctx, 600, 21);
    ctx.fillText('재미로 보는 테스트', 1000, 1306);
  }

  function ensureFonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([
      document.fonts.load('600 30px Pretendard'),
      document.fonts.load('700 30px Pretendard'),
      document.fonts.load('800 90px Pretendard'),
      document.fonts.load('860 90px Pretendard')
    ])
      .catch(function () {})
      .then(function () {
        return document.fonts.ready;
      })
      .catch(function () {});
  }

  function render(quiz, result, shareUrl) {
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    drawCard(ctx, quiz, result, shareUrl);
    return canvas.toDataURL('image/png');
  }

  window.ViralCard = {
    WIDTH: W,
    HEIGHT: H,
    ensureFonts: ensureFonts,
    render: render,
    _drawCard: drawCard
  };
})();
