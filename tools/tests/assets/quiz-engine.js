/* 바이럴 심리·유형 테스트 공통 엔진 */
(function () {
  'use strict';

  var Q = window.QUIZ;
  if (!Q) return;

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }
  function $$(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }
  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  var reduceMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var state = {
    index: 0,
    answers: new Array(Q.questions.length).fill(null),
    locked: false,
    result: null,
    cardDataUrl: '',
    screen: 'intro'
  };
  var toastTimer = null;

  var axisMax = Q.axes.map(function (_, j) {
    return Q.questions.reduce(function (sum, q) {
      return sum + Math.max.apply(null, q.options.map(function (o) { return o.m[j]; }));
    }, 0);
  });

  /* ---------------- 토스트 ---------------- */
  function showToast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('is-show');
    }, 2000);
  }

  /* ---------------- 공유 URL · 복사 ---------------- */
  function shareUrlFor(type) {
    try {
      var u = new URL(location.href);
      u.search = '';
      u.hash = '';
      u.searchParams.set('r', type);
      return u.toString();
    } catch (e) {
      return location.href.split('?')[0].split('#')[0] + '?r=' + encodeURIComponent(type);
    }
  }

  function copyLine(result) {
    var t = Q.types[result.type];
    return (
      '[' + Q.shortTitle + "] 나는 '" + t.name + "' " + t.emoji + ' — ' + t.tagline + ' ' +
      shareUrlFor(result.type)
    );
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    ta.remove();
    if (!ok) throw new Error('copy-failed');
  }

  function copyText(text, msg) {
    function done() {
      showToast(msg || '복사됐어요!');
    }
    function fail() {
      showToast('복사가 안 됐어요. 길게 눌러 복사해 주세요.');
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () {
        try {
          fallbackCopy(text);
          done();
        } catch (e) {
          fail();
        }
      });
    } else {
      try {
        fallbackCopy(text);
        done();
      } catch (e) {
        fail();
      }
    }
  }

  /* ---------------- 공유 배너 (?r=) ---------------- */
  function initBanner() {
    var params;
    try {
      params = new URLSearchParams(location.search);
    } catch (e) {
      return;
    }
    var r = params.get('r');
    var banner = $('#shareBanner');
    if (!r || !banner) return;
    var own = Q.types[r];
    var info = window.TYPE_INDEX && window.TYPE_INDEX[r];
    var textEl = $('#bannerText');
    var ctaEl = $('#bannerCta');
    if (own) {
      textEl.innerHTML = '친구는 <strong>' + esc(own.name) + '</strong> 유형!';
      ctaEl.textContent = '나도 해보기';
      ctaEl.addEventListener('click', function () {
        hideBanner();
        startQuiz();
      });
    } else if (info) {
      textEl.innerHTML = '친구는 <strong>' + esc(info.name) + '</strong> 유형!';
      var a = document.createElement('a');
      a.id = 'bannerCta';
      a.className = 'btn btn-primary btn-sm banner-cta';
      a.href = info.href + '?r=' + encodeURIComponent(r);
      a.textContent = '그 테스트 해보기';
      ctaEl.replaceWith(a);
    } else {
      return;
    }
    banner.classList.add('is-visible');
  }

  function hideBanner() {
    var b = $('#shareBanner');
    if (b) b.classList.remove('is-visible');
  }

  /* ---------------- 화면 전환 ---------------- */
  function showScreen(name) {
    ['intro', 'quiz', 'result'].forEach(function (k) {
      var el = document.getElementById(k + 'Screen');
      if (el) el.classList.toggle('is-active', k === name);
    });
    state.screen = name;
    window.scrollTo(0, 0);
  }

  function startQuiz() {
    state.index = 0;
    state.answers = new Array(Q.questions.length).fill(null);
    state.locked = false;
    state.result = null;
    state.cardDataUrl = '';
    hideBanner();
    showScreen('quiz');
    renderQuestion('none');
  }

  /* ---------------- 질문 렌더 ---------------- */
  function renderQuestion(dir) {
    var q = Q.questions[state.index];
    var tagEl = $('#qTag');
    var textEl = $('#questionText');
    var counterEl = $('#qCounter');
    var fillEl = $('#progressFill');
    var barEl = $('#progressBar');
    var backEl = $('#backBtn');
    if (tagEl) tagEl.textContent = q.tag || '질문';
    if (textEl) textEl.textContent = q.text;
    if (counterEl) {
      counterEl.innerHTML =
        '<strong>' + pad2(state.index + 1) + '</strong> / ' + pad2(Q.questions.length);
    }
    var pct = ((state.index + 1) / Q.questions.length) * 100;
    if (fillEl) fillEl.style.width = pct + '%';
    if (barEl) barEl.setAttribute('aria-valuenow', String(Math.round(pct)));

    if (state.index === 0) {
      backEl.disabled = true;
      backEl.classList.add('is-hidden');
    } else {
      backEl.disabled = false;
      backEl.classList.remove('is-hidden');
    }

    var list = $('#optionsList');
    list.innerHTML = '';
    var letters = ['A', 'B', 'C', 'D', 'E', 'F'];
    q.options.forEach(function (opt, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'option';
      b.dataset.index = String(i);
      if (state.answers[state.index] === i) b.classList.add('is-selected');
      b.innerHTML =
        '<span class="key" aria-hidden="true">' + letters[i] + '</span>' +
        '<span class="opt-text">' + esc(opt.text) + '</span>' +
        '<span class="opt-mark" aria-hidden="true">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' +
        '</span>';
      b.addEventListener('click', function () {
        onSelect(i);
      });
      list.appendChild(b);
    });

    var tip = $('#quizTip');
    if (tip) {
      tip.textContent =
        state.index === 0
          ? '정답은 없어요. 끌리는 쪽으로 고르면 됩니다.'
          : '‘이전’을 눌러 답을 바꿀 수 있어요.';
    }

    var card = $('#quizCard');
    card.classList.remove('swap-out', 'swap-in', 'swap-in-rev');
    if (!reduceMotion && dir !== 'none') {
      void card.offsetWidth;
      card.classList.add(dir === 'prev' ? 'swap-in-rev' : 'swap-in');
      setTimeout(function () {
        card.classList.remove('swap-in', 'swap-in-rev');
      }, 380);
    }
  }

  function onSelect(i) {
    if (state.locked) return;
    state.locked = true;
    var buttons = $$('#optionsList .option');
    buttons.forEach(function (b, idx) {
      b.classList.toggle('is-selected', idx === i);
      b.classList.toggle('is-dimmed', idx !== i);
    });
    var card = $('#quizCard');
    var delay1 = reduceMotion ? 0 : 240;

    setTimeout(function () {
      state.answers[state.index] = i;
      if (state.index < Q.questions.length - 1) {
        for (var k = state.index + 1; k < state.answers.length; k++) state.answers[k] = null;
        var nextIndex = state.index + 1;
        var goNext = function () {
          state.index = nextIndex;
          renderQuestion('next');
          setTimeout(function () {
            state.locked = false;
          }, reduceMotion ? 0 : 260);
        };
        if (reduceMotion) {
          goNext();
        } else {
          card.classList.remove('swap-in', 'swap-in-rev');
          card.classList.add('swap-out');
          setTimeout(function () {
            card.classList.remove('swap-out');
            goNext();
          }, 180);
        }
      } else {
        var goFinish = function () {
          finishQuiz();
        };
        if (reduceMotion) {
          goFinish();
        } else {
          card.classList.remove('swap-in', 'swap-in-rev');
          card.classList.add('swap-out');
          setTimeout(function () {
            card.classList.remove('swap-out');
            goFinish();
          }, 180);
        }
      }
    }, delay1);
  }

  function onBack() {
    if (state.locked || state.index === 0) return;
    state.locked = true;
    var card = $('#quizCard');
    var target = state.index - 1;
    var goPrev = function () {
      state.index = target;
      renderQuestion('prev');
      setTimeout(function () {
        state.locked = false;
      }, reduceMotion ? 0 : 260);
    };
    if (reduceMotion) {
      goPrev();
    } else {
      card.classList.remove('swap-in', 'swap-in-rev');
      card.classList.add('swap-out');
      setTimeout(function () {
        card.classList.remove('swap-out');
        goPrev();
      }, 180);
    }
  }

  /* ---------------- 결과 계산 ---------------- */
  function computeResult() {
    var totals = {};
    Q.typeOrder.forEach(function (t) {
      totals[t] = 0;
    });
    Q.questions.forEach(function (q, i) {
      var o = q.options[state.answers[i]];
      if (o && o.w) {
        Object.keys(o.w).forEach(function (k) {
          if (Object.prototype.hasOwnProperty.call(totals, k)) totals[k] += o.w[k];
        });
      }
    });
    var axisTotals = Q.axes.map(function (_, j) {
      return Q.questions.reduce(function (sum, q, i) {
        return sum + q.options[state.answers[i]].m[j];
      }, 0);
    });
    var pct = axisTotals.map(function (v, j) {
      return Math.round((v / axisMax[j]) * 100);
    });
    var type;
    if (Q.profiles) {
      var best = Q.typeOrder[0];
      var bestD = Infinity;
      Q.typeOrder.forEach(function (t) {
        var pr = Q.profiles[t];
        var d = 0;
        for (var j = 0; j < pct.length; j++) {
          var diff = pct[j] - pr[j];
          d += diff * diff;
        }
        if (d < bestD) {
          bestD = d;
          best = t;
        }
      });
      type = best;
    } else {
      var best2 = Q.typeOrder[0];
      Q.typeOrder.forEach(function (t) {
        if (totals[t] > totals[best2]) best2 = t;
      });
      type = best2;
    }
    return { type: type, pct: pct, totals: totals, axisTotals: axisTotals };
  }

  /* ---------------- 결과 렌더 ---------------- */
  function barsHtml(pct) {
    return (
      '<div class="metrics-card">' +
      Q.axes.map(function (ax, i) {
        return (
          '<div class="metric">' +
          '<div class="metric-head">' +
          '<span class="metric-name">' + esc(ax.name) + '</span>' +
          '<span class="metric-value">' + pct[i] + '<small>점</small></span>' +
          '</div>' +
          '<div class="metric-track">' +
          '<div class="metric-fill" data-value="' + pct[i] + '" style="--bar-color:' + ax.color + ';--delay:' + i * 110 + 'ms"></div>' +
          '</div>' +
          '<p class="metric-desc">' + esc(ax.desc) + '</p>' +
          '</div>'
        );
      }).join('') +
      '</div>'
    );
  }

  function radarHtml(pct) {
    var cx = 210;
    var cy = 168;
    var R = 104;
    var angles = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];
    function pt(i, f) {
      var a = angles[i];
      return [cx + Math.cos(a) * R * f, cy + Math.sin(a) * R * f];
    }
    function poly(f) {
      return angles.map(function (_, i) {
        var p = pt(i, f);
        return p[0].toFixed(1) + ',' + p[1].toFixed(1);
      }).join(' ');
    }
    var rings = [0.25, 0.5, 0.75, 1].map(function (f) {
      return '<polygon class="radar-grid-line" points="' + poly(f) + '"/>';
    }).join('');
    var axesLines = angles.map(function (_, i) {
      var p = pt(i, 1);
      return '<line class="radar-axis-line" x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '"/>';
    }).join('');
    var dataPts = angles.map(function (_, i) {
      var p = pt(i, Math.max(0.05, pct[i] / 100));
      return p[0].toFixed(1) + ',' + p[1].toFixed(1);
    }).join(' ');
    var dots = angles.map(function (_, i) {
      var p = pt(i, Math.max(0.05, pct[i] / 100));
      return '<circle class="radar-dot" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4.6"/>';
    }).join('');
    var labels = Q.axes.map(function (ax, i) {
      var val = esc(String(pct[i]));
      var nm = esc(ax.name);
      if (i === 0) {
        return (
          '<text class="radar-label-name" x="' + cx + '" y="32" text-anchor="middle">' + nm + '</text>' +
          '<text class="radar-label-value" x="' + cx + '" y="54" text-anchor="middle">' + val + '</text>'
        );
      }
      if (i === 2) {
        return (
          '<text class="radar-label-name" x="' + cx + '" y="292" text-anchor="middle">' + nm + '</text>' +
          '<text class="radar-label-value" x="' + cx + '" y="316" text-anchor="middle">' + val + '</text>'
        );
      }
      if (i === 1) {
        return (
          '<text class="radar-label-name" x="' + (cx + R + 12) + '" y="158" text-anchor="start">' + nm + '</text>' +
          '<text class="radar-label-value" x="' + (cx + R + 12) + '" y="180" text-anchor="start">' + val + '</text>'
        );
      }
      return (
        '<text class="radar-label-name" x="' + (cx - R - 12) + '" y="158" text-anchor="end">' + nm + '</text>' +
        '<text class="radar-label-value" x="' + (cx - R - 12) + '" y="180" text-anchor="end">' + val + '</text>'
      );
    }).join('');
    return (
      '<div class="radar-card">' +
      '<svg class="radar-svg" viewBox="0 0 420 330" role="img" aria-label="4가지 밸런스 지표 레이더 차트">' +
      rings + axesLines +
      '<polygon class="radar-shape" points="' + dataPts + '" style="transform-origin:210px 168px"/>' +
      dots + labels +
      '</svg>' +
      '<div class="radar-legend">' +
      Q.axes.map(function (ax, i) {
        return (
          '<div class="radar-legend-item">' +
          '<i style="background:' + ax.color + '"></i>' +
          '<span>' + esc(ax.name) + '</span>' +
          '<b>' + pct[i] + '</b>' +
          '</div>'
        );
      }).join('') +
      '</div>' +
      '</div>'
    );
  }

  function renderResult(result) {
    var t = Q.types[result.type];
    var mt = Q.types[t.match];
    var rv = Q.types[t.rival];

    var metricsBlock =
      '<section class="section">' +
      '<h3 class="section-title">' + esc(Q.metricsTitle) + '</h3>' +
      (Q.layout === 'radar' ? radarHtml(result.pct) : barsHtml(result.pct)) +
      '</section>';

    var prescriptionBlock = '';
    if (Q.prescriptions) {
      var minPct = Math.min.apply(null, result.pct);
      var weakIdx = result.pct.indexOf(minPct);
      var weakAx = Q.axes[weakIdx];
      prescriptionBlock =
        '<section class="section">' +
        '<h3 class="section-title">2027 한 줄 처방전</h3>' +
        '<div class="prescription">' +
        '<span class="prescription-label">가장 낮은 지표 · ' + esc(weakAx.name) + ' ' + minPct + '점</span>' +
        '<p>“' + esc(Q.prescriptions[weakAx.id]) + '”</p>' +
        '<p class="prescription-why">‘' + esc(weakAx.name) + '’ 지표가 가장 낮게 나왔어요. 2027년은 여기 하나만 바꿔도 충분합니다.</p>' +
        '</div>' +
        '</section>';
    }

    var pairsBlock =
      '<section class="section">' +
      '<h3 class="section-title">찰떡 &amp; 상극</h3>' +
      '<div class="pair-grid">' +
      '<div class="pair-card">' +
      '<span class="pair-label">찰떡</span>' +
      '<div class="pair-top"><span class="pair-emoji" aria-hidden="true">' + mt.emoji + '</span><span class="pair-name">' + esc(mt.name) + '</span></div>' +
      '<p class="pair-line">' + esc(mt.tagline) + '</p>' +
      '</div>' +
      '<div class="pair-card pair-card--rival">' +
      '<span class="pair-label">상극</span>' +
      '<div class="pair-top"><span class="pair-emoji" aria-hidden="true">' + rv.emoji + '</span><span class="pair-name">' + esc(rv.name) + '</span></div>' +
      '<p class="pair-line">' + esc(rv.tagline) + '</p>' +
      '</div>' +
      '</div>' +
      '</section>';

    var shareBlock =
      '<section class="section" id="shareSection">' +
      '<h3 class="section-title">결과 카드 저장 · 공유</h3>' +
      '<div class="share-card">' +
      '<div class="card-preview-wrap">' +
      '<img id="cardPreview" class="card-preview" width="1080" height="1350" alt="결과 카드 미리보기" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7">' +
      '</div>' +
      '<p class="card-hint">이미지를 길게 눌러 저장하거나, 아래 버튼으로 1080×1350 PNG를 저장하세요.</p>' +
      '<div class="share-actions">' +
      '<button type="button" id="saveCardBtn" class="btn btn-primary">결과 카드 저장 (PNG) <span class="arrow" aria-hidden="true">↓</span></button>' +
      '<div class="share-row">' +
      '<button type="button" id="copyLinkBtn" class="btn btn-secondary">링크 복사</button>' +
      '<button type="button" id="copyTextBtn" class="btn btn-secondary">결과 한 줄 복사</button>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '</section>';

    var relatedBlock = '';
    if (Q.relatedTools && Q.relatedTools.length) {
      relatedBlock =
        '<section class="section">' +
        '<h3 class="section-title">이 유형이라면, 이 계산기</h3>' +
        '<div class="related-card">' +
        Q.relatedTools.map(function (tool) {
          return (
            '<a class="tool-link" href="' + tool.href + '">' +
            '<span class="tool-emoji" aria-hidden="true">' + tool.emoji + '</span>' +
            '<span class="tool-body"><span class="tool-title">' + esc(tool.title) + '</span>' +
            '<span class="tool-desc">' + esc(tool.desc) + '</span></span>' +
            '<span class="tool-arrow" aria-hidden="true">→</span>' +
            '</a>'
          );
        }).join('') +
        '</div>' +
        '</section>';
    }

    var otherBlock =
      '<section class="section">' +
      '<h3 class="section-title">다른 테스트 해보기</h3>' +
      '<div class="other-tests">' +
      Q.otherTests.map(function (o) {
        return (
          '<a class="other-link" href="' + o.href + '">' +
          '<span class="other-emoji" aria-hidden="true">' + o.emoji + '</span>' +
          '<span class="other-title">' + esc(o.title) + '<small>' + esc(o.sub || '') + '</small></span>' +
          '<span class="other-arrow" aria-hidden="true">→</span>' +
          '</a>'
        );
      }).join('') +
      '</div>' +
      '</section>';

    var actionsBlock =
      '<div class="result-actions">' +
      '<button type="button" id="retryBtn" class="btn btn-secondary">↻ 다시 하기</button>' +
      '<a class="btn btn-secondary" href="index.html">테스트 모음으로</a>' +
      '</div>';

    var root = $('#resultRoot');
    root.innerHTML =
      '<div class="result-hero">' +
      '<div class="result-emoji" aria-hidden="true">' + t.emoji + '</div>' +
      '<p class="result-kicker">' + esc(Q.kicker) + ' · 나의 ' + esc(Q.typeLabel) + '</p>' +
      '<h2 class="result-name">' + esc(t.name) + '</h2>' +
      '<p class="result-tagline">' + esc(t.tagline) + '</p>' +
      '<p class="result-summary">' + esc(t.summary) + '</p>' +
      '<ul class="traits">' + t.traits.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '</div>' +
      metricsBlock +
      prescriptionBlock +
      pairsBlock +
      shareBlock +
      relatedBlock +
      otherBlock +
      actionsBlock;

    requestAnimationFrame(function () {
      $$('.metric-fill', root).forEach(function (el) {
        el.style.width = Math.max(4, parseInt(el.dataset.value, 10)) + '%';
      });
    });

    var saveBtn = $('#saveCardBtn');
    saveBtn.addEventListener('click', saveCard);
    $('#copyLinkBtn').addEventListener('click', function () {
      copyText(shareUrlFor(result.type), '복사됐어요!');
    });
    $('#copyTextBtn').addEventListener('click', function () {
      copyText(copyLine(result), '복사됐어요!');
    });
    $('#retryBtn').addEventListener('click', function () {
      startQuiz();
    });
  }

  function finishQuiz() {
    state.locked = true;
    var result = computeResult();
    state.result = result;
    renderResult(result);
    showScreen('result');
    state.cardDataUrl = '';

    var url = shareUrlFor(result.type);
    var makeCard = function () {
      try {
        var dataUrl = window.ViralCard.render(Q, result, url);
        state.cardDataUrl = dataUrl;
        var img = $('#cardPreview');
        if (img) img.src = dataUrl;
      } catch (err) {
        showToast('결과 카드 생성에 실패했어요');
        if (window.console && console.error) console.error(err);
      }
    };
    if (window.ViralCard && window.ViralCard.ensureFonts) {
      window.ViralCard.ensureFonts().then(makeCard);
    } else {
      makeCard();
    }
    state.locked = false;
  }

  function saveCard() {
    if (!state.result) return;
    if (!state.cardDataUrl) {
      showToast('카드를 만드는 중이에요. 잠시 후 다시 눌러주세요.');
      return;
    }
    var t = Q.types[state.result.type];
    var filename = Q.cardPrefix + '_' + t.name.replace(/\s+/g, '') + '.png';
    var a = document.createElement('a');
    a.href = state.cardDataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast('결과 카드 PNG를 저장했어요!');
  }

  function init() {
    var startBtn = $('#startBtn');
    if (startBtn) startBtn.addEventListener('click', startQuiz);
    var backBtn = $('#backBtn');
    if (backBtn) backBtn.addEventListener('click', onBack);
    initBanner();
    showScreen('intro');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  /* 테스트/디버그용 핸들 */
  window.__viralTest = {
    Q: Q,
    state: state,
    computeResult: computeResult,
    startQuiz: startQuiz,
    shareUrlFor: shareUrlFor
  };
})();
