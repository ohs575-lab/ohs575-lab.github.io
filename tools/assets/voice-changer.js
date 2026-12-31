/* Free Web Tools — Local Voice Changer (voice-changer.js)
 * 100% client-side: Web Audio API + OfflineAudioContext only.
 * - No network requests (no fetch / XHR / external assets)
 * - No persistent browser storage of any kind: audio is never written to disk or saved storage
 * - No AI voice cloning: plain DSP effects (pitch, speed, ring-mod, filters, echo/reverb)
 * Audio lives only in this tab's memory and is dropped when you leave.
 */
(function () {
  'use strict';

  var LANG = String(document.documentElement.lang || 'ko').toLowerCase().indexOf('ko') === 0 ? 'ko' : 'en';

  var I18N = {
    ko: {
      recordStart: '녹음 시작',
      recordStop: '녹음 정지',
      recordingLive: '녹음 중…',
      recHint: '최대 60초',
      recName: function (t) { return '방금 녹음 (' + t + ')'; },
      recLimit: '최대 60초까지 녹음할 수 있어요.',
      permissionDenied: '마이크 권한이 거부됐어요. 주소창의 마이크 권한을 허용하거나 파일을 올려 주세요.',
      noMic: '마이크를 찾을 수 없어요. 파일을 올려 주세요.',
      recUnsupported: '이 브라우저에서는 녹음을 지원하지 않아요. 파일 올리기를 이용해 주세요.',
      recFailed: '녹음을 읽지 못했어요. 다시 시도하거나 파일을 올려 주세요.',
      recStarted: '녹음을 시작했어요. 끝나면 “녹음 정지”를 누르세요.',
      decodeFailed: '오디오를 읽지 못했어요. WAV·MP3·M4A·OGG·WebM 파일을 올려 주세요.',
      fileTooBig: '파일이 너무 커요. 60MB 이하의 오디오 파일을 올려 주세요.',
      notAudio: '오디오 파일이 아니에요. WAV·MP3·M4A·OGG·WebM 파일을 올려 주세요.',
      busyDecoding: '오디오를 불러오는 중…',
      rendering: '변조 중…',
      ready: '준비됨',
      noAudio: '아직 음성이 없어요',
      cleared: '비웠어요. 오디오는 기기 메모리에서도 지워졌습니다.',
      exported: function (d, s) { return 'WAV 저장 완료 · ' + d + ' · ' + s; },
      exportFail: 'WAV 저장 중 문제가 생겼어요. 다시 시도해 주세요.',
      renderFailed: '변조 중 문제가 생겼어요. 다른 설정으로 다시 시도해 주세요.',
      orig: '원본',
      result: '변조',
      resultPending: '변조 중…',
      notReady: '아직 변조 결과가 없어요.'
    },
    en: {
      recordStart: 'Start recording',
      recordStop: 'Stop recording',
      recordingLive: 'Recording…',
      recHint: 'Up to 60 sec',
      recName: function (t) { return 'Recording (' + t + ')'; },
      recLimit: 'Recordings are limited to 60 seconds.',
      permissionDenied: 'Microphone permission was denied. Allow the mic in your browser or upload a file instead.',
      noMic: 'No microphone was found. Upload an audio file instead.',
      recUnsupported: 'Recording is not supported in this browser. Please upload a file instead.',
      recFailed: 'Could not read the recording. Try again or upload a file.',
      recStarted: 'Recording started. Press “Stop recording” when done.',
      decodeFailed: 'Could not read this audio. Try a WAV, MP3, M4A, OGG or WebM file.',
      fileTooBig: 'That file is too large. Please use an audio file under 60 MB.',
      notAudio: 'That is not an audio file. Try WAV, MP3, M4A, OGG or WebM.',
      busyDecoding: 'Loading audio…',
      rendering: 'Processing…',
      ready: 'Ready',
      noAudio: 'No audio yet',
      cleared: 'Cleared. The audio was removed from device memory.',
      exported: function (d, s) { return 'WAV saved · ' + d + ' · ' + s; },
      exportFail: 'Something went wrong while saving the WAV. Please try again.',
      renderFailed: 'Processing failed. Try again with different settings.',
      orig: 'Original',
      result: 'Result',
      resultPending: 'processing…',
      notReady: 'No processed audio yet.'
    }
  };

  function t(key) {
    var v = I18N[LANG][key];
    if (typeof v === 'function') return v.apply(null, Array.prototype.slice.call(arguments, 1));
    return v == null ? key : v;
  }

  var MAX_FILE_BYTES = 60 * 1024 * 1024;
  var MAX_RECORD_MS = 60000;

  var PRESETS = [
    { id: 'normal', emoji: '🎙️', name: { ko: '원본', en: 'Normal' }, sub: { ko: '있는 그대로', en: 'Unchanged' }, defaults: { pitch: 0, speed: 1, echo: 0, mod: 0 } },
    { id: 'chipmunk', emoji: '🐿️', name: { ko: '다람쥐 / 헬륨', en: 'Chipmunk / Helium' }, sub: { ko: '높고 가벼운 목소리', en: 'High, squeaky pitch' }, defaults: { pitch: 8, speed: 1.05, echo: 0, mod: 0 } },
    { id: 'cave', emoji: '🕳️', name: { ko: '동굴 / 괴물', en: 'Deep Cave / Monster' }, sub: { ko: '낮고 울리는 목소리', en: 'Low, booming voice' }, defaults: { pitch: -7, speed: 0.9, echo: 45, mod: 0 } },
    { id: 'robot', emoji: '🤖', name: { ko: '로봇', en: 'Robot' }, sub: { ko: '기계 같은 금속음', en: 'Metallic ring-mod' }, defaults: { pitch: 0, speed: 1, echo: 5, mod: 85 } },
    { id: 'radio', emoji: '📻', name: { ko: '라디오 / 무전기', en: 'Radio / Walkie-Talkie' }, sub: { ko: '찌릿한 좁은 대역', en: 'Crunchy narrow band' }, defaults: { pitch: 0, speed: 1, echo: 0, mod: 0 } },
    { id: 'telephone', emoji: '☎️', name: { ko: '전화기', en: 'Telephone' }, sub: { ko: '수화기 너머 목소리', en: 'Thin phone line' }, defaults: { pitch: 0, speed: 1, echo: 0, mod: 0 } },
    { id: 'alien', emoji: '👽', name: { ko: '외계인 / 우주', en: 'Alien / Space' }, sub: { ko: '흔들리는 비브라토', en: 'Wobbly vibrato' }, defaults: { pitch: 5, speed: 1, echo: 20, mod: 60 } },
    { id: 'echo', emoji: '🏟️', name: { ko: '메아리 / 콘서트홀', en: 'Echo / Concert Hall' }, sub: { ko: '넓게 퍼지는 울림', en: 'Big hall reverb' }, defaults: { pitch: 0, speed: 1, echo: 60, mod: 0 } }
  ];

  // Tone shaping filters per preset (applied in series after pitch/speed processing)
  var TONES = {
    normal: [],
    chipmunk: [
      { type: 'highpass', frequency: 180, Q: 0.7 },
      { type: 'highshelf', frequency: 3400, gain: 4 }
    ],
    cave: [
      { type: 'lowshelf', frequency: 150, gain: 6 },
      { type: 'lowpass', frequency: 1800, Q: 1.1 },
      { type: 'peaking', frequency: 400, Q: 1, gain: 2 }
    ],
    robot: [
      { type: 'highpass', frequency: 110, Q: 0.7 },
      { type: 'peaking', frequency: 1300, Q: 1.2, gain: 5 }
    ],
    radio: [
      { type: 'highpass', frequency: 420, Q: 0.9 },
      { type: 'peaking', frequency: 1800, Q: 1.8, gain: 7 },
      { type: 'lowpass', frequency: 2900, Q: 0.9 }
    ],
    telephone: [
      { type: 'highpass', frequency: 320, Q: 0.9 },
      { type: 'peaking', frequency: 900, Q: 1.2, gain: 5 },
      { type: 'lowpass', frequency: 2500, Q: 1.2 }
    ],
    alien: [
      { type: 'peaking', frequency: 1500, Q: 1, gain: 3 }
    ],
    echo: [
      { type: 'lowpass', frequency: 6500, Q: 0.7 }
    ]
  };

  // ---------------------------------------------------------------------------
  // DOM
  // ---------------------------------------------------------------------------
  var els = {};

  function $(id) { return document.getElementById(id); }

  var state = {
    sourceBuffer: null,
    sourceName: '',
    sourceBytes: 0,
    processedBuffer: null,
    presetId: 'normal',
    params: { pitch: 0, speed: 1, echo: 0, mod: 0 },
    loop: false,
    rendering: false,
    decoding: false,
    renderSeq: 0,
    renderTimer: 0,
    recorder: null,
    recStream: null,
    recChunks: [],
    recStartedAt: 0,
    recTimer: 0,
    recLimitTimer: 0,
    blobUrls: [],
    unloading: false
  };

  var player = {
    ctx: null,
    node: null,
    playing: false,
    startedAt: 0,
    raf: 0
  };

  var decodeCtx = null;
  var theme = {};
  var peaksCache = { key: '', peaks: null };
  var bufferIds = new WeakMap();
  var bufferSeq = 0;
  var toastTimer = 0;

  function bufferId(buf) {
    var id = bufferIds.get(buf);
    if (!id) { id = ++bufferSeq; bufferIds.set(buf, id); }
    return id;
  }

  // ---------------------------------------------------------------------------
  // Formatting helpers
  // ---------------------------------------------------------------------------
  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var totalTenths = Math.round(sec * 10);
    var tenths = totalTenths % 10;
    var total = Math.floor(totalTenths / 10);
    var h = Math.floor(total / 3600);
    var m = Math.floor((total % 3600) / 60);
    var s = total % 60;
    if (h > 0) {
      return h + ':' + pad2(m) + ':' + pad2(s) + '.' + tenths;
    }
    return m + ':' + pad2(s) + '.' + tenths;
  }

  function formatClock(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var total = Math.floor(sec);
    return Math.floor(total / 60) + ':' + pad2(total % 60);
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function formatBytes(bytes) {
    if (!bytes || bytes < 0) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(bytes < 10240 ? 1 : 0) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  // ---------------------------------------------------------------------------
  // Toast
  // ---------------------------------------------------------------------------
  function toast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.classList.remove('is-show'); }, 3800);
  }

  // ---------------------------------------------------------------------------
  // DSP: WSOLA time stretch + pitch shift (pure JS, offline, no dependencies)
  // ---------------------------------------------------------------------------
  function makeHann(n) {
    var win = new Float32Array(n);
    for (var i = 0; i < n; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n);
    return win;
  }

  function mixdown(chans, len) {
    if (chans.length === 1) return chans[0];
    var mono = new Float32Array(len);
    for (var c = 0; c < chans.length; c++) {
      var d = chans[c];
      for (var i = 0; i < len; i++) mono[i] += d[i] / chans.length;
    }
    return mono;
  }

  // Build an overlap-add frame plan (grain hops) aligning frames with WSOLA search.
  function buildStretchPlan(chans, stretch, sampleRate) {
    var len = chans[0].length;
    var mono = mixdown(chans, len);
    var grain = 2 * Math.max(64, Math.round(sampleRate * 0.025)); // ~50ms
    var half = grain >> 1;
    var search = Math.round(sampleRate * 0.01); // +/-10ms alignment search
    var outLen = Math.max(1, Math.round(len * stretch));
    var frameCount = Math.ceil(outLen / half) + 1;
    var starts = new Int32Array(frameCount);
    var hs = half / stretch;
    var prevStart = 0;
    var maxStart = Math.max(0, len - grain);

    for (var k = 0; k < frameCount; k++) {
      var ideal = clamp(Math.round(k * hs), 0, maxStart);
      var start = ideal;
      if (k > 0) {
        var target = prevStart + half;
        if (target + half <= len) {
          var lo = Math.max(0, ideal - search);
          var hi = Math.min(maxStart, ideal + search);
          var bestScore = -Infinity;
          for (var cand = lo; cand <= hi; cand += 2) {
            var score = 0;
            for (var i = 0; i < half; i += 8) score += mono[cand + i] * mono[target + i];
            if (score > bestScore) { bestScore = score; start = cand; }
          }
        }
      }
      starts[k] = start;
      prevStart = start;
    }
    return { starts: starts, grain: grain, half: half, outLen: outLen };
  }

  function applyStretchPlan(channel, plan) {
    var out = new Float32Array(plan.outLen);
    var norm = new Float32Array(plan.outLen);
    var win = makeHann(plan.grain);
    var len = channel.length;
    var grain = plan.grain;
    var half = plan.half;
    var outLen = plan.outLen;
    var starts = plan.starts;
    for (var k = 0; k < starts.length; k++) {
      var outPos = k * half;
      if (outPos >= outLen) break;
      var start = starts[k];
      var limit = Math.min(grain, outLen - outPos);
      for (var i = 0; i < limit; i++) {
        var idx = start + i;
        if (idx < len) {
          var w = win[i];
          out[outPos + i] += channel[idx] * w;
          norm[outPos + i] += w;
        }
      }
    }
    for (var j = 0; j < outLen; j++) {
      if (norm[j] > 1e-3) out[j] /= norm[j];
    }
    return out;
  }

  function resampleChannel(input, ratio) {
    // ratio > 1 => shorter and higher pitched (tape-style resample)
    var outLen = Math.max(1, Math.round(input.length / ratio));
    var out = new Float32Array(outLen);
    var last = input.length - 1;
    for (var i = 0; i < outLen; i++) {
      var pos = i * ratio;
      var i0 = Math.floor(pos);
      if (i0 >= last) { out[i] = input[last] || 0; continue; }
      var frac = pos - i0;
      var a = input[i0];
      var b = input[i0 + 1];
      out[i] = a + (b - a) * frac;
    }
    return out;
  }

  // Independent pitch (semitones, duration kept) + speed (tempo, pitch kept).
  function processChannels(buffer, pitchSemi, speed, sampleRate) {
    var chCount = Math.min(2, buffer.numberOfChannels);
    var chans = [];
    for (var c = 0; c < chCount; c++) {
      chans.push(new Float32Array(buffer.getChannelData(c)));
    }
    var ratio = Math.pow(2, clamp(pitchSemi, -12, 12) / 12);
    if (Math.abs(ratio - 1) > 1e-4) {
      for (var i = 0; i < chans.length; i++) chans[i] = resampleChannel(chans[i], ratio);
    }
    // After resampling the length is L/ratio. Final length should be L/speed,
    // so the WSOLA stretch factor is ratio / speed.
    var stretch = ratio / clamp(speed, 0.6, 1.6);
    if (Math.abs(stretch - 1) > 0.01) {
      var plan = buildStretchPlan(chans, stretch, sampleRate);
      for (var j = 0; j < chans.length; j++) chans[j] = applyStretchPlan(chans[j], plan);
    }
    return chans;
  }

  // ---------------------------------------------------------------------------
  // DSP: Web Audio graph helpers
  // ---------------------------------------------------------------------------
  function makeTanhCurve(drive) {
    var n = 1024;
    var curve = new Float32Array(n);
    var norm = Math.tanh(drive);
    for (var i = 0; i < n; i++) {
      var x = (i / (n - 1)) * 2 - 1;
      curve[i] = Math.tanh(drive * x) / norm;
    }
    return curve;
  }

  function makeImpulseResponse(ctx, seconds, decay) {
    var rate = ctx.sampleRate;
    var len = Math.max(1, Math.floor(rate * seconds));
    var ir = ctx.createBuffer(2, len, rate);
    for (var c = 0; c < 2; c++) {
      var d = ir.getChannelData(c);
      for (var i = 0; i < len; i++) {
        var x = i / len;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - x, decay);
      }
      d[0] *= 0.4;
    }
    return ir;
  }

  function softLimit(buffer) {
    var peak = 0;
    var c, d, i, v;
    for (c = 0; c < buffer.numberOfChannels; c++) {
      d = buffer.getChannelData(c);
      for (i = 0; i < d.length; i++) { v = Math.abs(d[i]); if (v > peak) peak = v; }
    }
    if (peak > 0.985) {
      var s = 0.95 / peak;
      for (c = 0; c < buffer.numberOfChannels; c++) {
        d = buffer.getChannelData(c);
        for (i = 0; i < d.length; i++) d[i] *= s;
      }
    }
    return buffer;
  }

  function renderVoice(buffer, presetId, params) {
    return new Promise(function (resolve, reject) {
      try {
        var sr = buffer.sampleRate;
        var chCount = Math.min(2, buffer.numberOfChannels);
        var chans = processChannels(buffer, params.pitch, params.speed, sr);
        var len = Math.max(1, chans[0].length);
        var echoMix = clamp(params.echo / 100, 0, 0.8);
        var modMix = clamp(params.mod / 100, 0, 1);
        var tail = echoMix > 0.004 ? Math.round(sr * (0.5 + echoMix * 3)) : 0;

        var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
        var ctx = new OAC(chCount, len + tail, sr);

        var srcBuf = ctx.createBuffer(chCount, len, sr);
        for (var c = 0; c < chCount; c++) srcBuf.getChannelData(c).set(chans[c]);

        var source = ctx.createBufferSource();
        source.buffer = srcBuf;
        var node = source;

        // --- Alien: vibrato delay + sweeping band-pass ---
        if (presetId === 'alien') {
          var vDelay = ctx.createDelay(0.1);
          vDelay.delayTime.value = 0.03;
          var lfo = ctx.createOscillator();
          lfo.type = 'sine';
          lfo.frequency.value = 6.2;
          var lfoGain = ctx.createGain();
          lfoGain.gain.value = 0.0008 + modMix * 0.0045;
          lfo.connect(lfoGain);
          lfoGain.connect(vDelay.delayTime);
          lfo.start(0);
          node.connect(vDelay);
          node = vDelay;

          var sweep = ctx.createBiquadFilter();
          sweep.type = 'bandpass';
          sweep.frequency.value = 1300;
          sweep.Q.value = 0.8;
          var lfo2 = ctx.createOscillator();
          lfo2.type = 'sine';
          lfo2.frequency.value = 3.1;
          var lfo2Gain = ctx.createGain();
          lfo2Gain.gain.value = 500 + modMix * 500;
          lfo2.connect(lfo2Gain);
          lfo2Gain.connect(sweep.frequency);
          lfo2.start(0);
          node.connect(sweep);
          node = sweep;
        }

        // --- Tone filters ---
        var toneDefs = TONES[presetId] || TONES.normal;
        for (var f = 0; f < toneDefs.length; f++) {
          var def = toneDefs[f];
          var bq = ctx.createBiquadFilter();
          bq.type = def.type;
          bq.frequency.value = def.frequency;
          if (def.Q != null) bq.Q.value = def.Q;
          if (def.gain != null) bq.gain.value = def.gain;
          node.connect(bq);
          node = bq;
        }

        // --- Radio / telephone crunch ---
        if (presetId === 'radio' || presetId === 'telephone') {
          var shaper = ctx.createWaveShaper();
          shaper.curve = makeTanhCurve(presetId === 'radio' ? 2.4 : 1.8);
          shaper.oversample = '2x';
          node.connect(shaper);
          node = shaper;
          if (presetId === 'radio') {
            var comp = ctx.createDynamicsCompressor();
            comp.threshold.value = -22;
            comp.knee.value = 12;
            comp.ratio.value = 5;
            comp.attack.value = 0.003;
            comp.release.value = 0.12;
            node.connect(comp);
            node = comp;
          }
          var makeup = ctx.createGain();
          makeup.gain.value = presetId === 'radio' ? 1.6 : 1.4;
          node.connect(makeup);
          node = makeup;
        }

        var toneOut = node;

        // --- Ring modulation (mod slider) ---
        var bus = ctx.createGain();
        var ringMix = presetId === 'alien' ? modMix * 0.35 : modMix;
        var dryShare = ringMix > 0.004 ? Math.max(0.15, 1 - 0.8 * ringMix) : 1;
        var dryGain = ctx.createGain();
        dryGain.gain.value = dryShare;
        toneOut.connect(dryGain);
        dryGain.connect(bus);

        if (ringMix > 0.004) {
          var ring = ctx.createGain();
          ring.gain.value = 0;
          var carrier = ctx.createOscillator();
          carrier.type = 'sine';
          carrier.frequency.value = presetId === 'alien' ? 95 : 64;
          var depth = ctx.createGain();
          depth.gain.value = 1;
          carrier.connect(depth);
          depth.connect(ring.gain);
          carrier.start(0);
          var ringWet = ctx.createGain();
          ringWet.gain.value = ringMix * 0.9;
          toneOut.connect(ring);
          ring.connect(ringWet);
          ringWet.connect(bus);
        }

        var master = ctx.createGain();
        master.gain.value = presetId === 'normal' ? 1 : 0.92;
        bus.connect(master);
        master.connect(ctx.destination);

        // --- Echo + reverb (echo slider) ---
        if (echoMix > 0.004) {
          var send = ctx.createGain();
          send.gain.value = echoMix;
          toneOut.connect(send);

          var delay = ctx.createDelay(2);
          delay.delayTime.value = 0.27;
          var fb = ctx.createGain();
          fb.gain.value = 0.32;
          var echoTone = ctx.createBiquadFilter();
          echoTone.type = 'lowpass';
          echoTone.frequency.value = 3000;
          var echoWet = ctx.createGain();
          echoWet.gain.value = 0.9;
          send.connect(delay);
          delay.connect(echoTone);
          echoTone.connect(echoWet);
          echoWet.connect(master);
          delay.connect(fb);
          fb.connect(delay);

          var revSend = ctx.createGain();
          revSend.gain.value = 0.55;
          var conv = ctx.createConvolver();
          conv.buffer = makeImpulseResponse(ctx, 1.8, 2.6);
          var revWet = ctx.createGain();
          revWet.gain.value = 0.8;
          send.connect(revSend);
          revSend.connect(conv);
          conv.connect(revWet);
          revWet.connect(master);
        }

        source.start(0);
        ctx.startRendering().then(function (rendered) {
          resolve(softLimit(rendered));
        }, function (err) {
          reject(err);
        });
      } catch (err) {
        reject(err);
      }
    });
  }

  // ---------------------------------------------------------------------------
  // WAV encoding (16-bit PCM, RIFF/WAVE)
  // ---------------------------------------------------------------------------
  function writeAscii(dv, offset, str) {
    for (var i = 0; i < str.length; i++) dv.setUint8(offset + i, str.charCodeAt(i));
  }

  function encodeWav(buffer) {
    var numCh = Math.min(2, buffer.numberOfChannels);
    var len = buffer.length;
    var dataSize = len * numCh * 2;
    var ab = new ArrayBuffer(44 + dataSize);
    var dv = new DataView(ab);
    writeAscii(dv, 0, 'RIFF');
    dv.setUint32(4, 36 + dataSize, true);
    writeAscii(dv, 8, 'WAVE');
    writeAscii(dv, 12, 'fmt ');
    dv.setUint32(16, 16, true);
    dv.setUint16(20, 1, true); // PCM
    dv.setUint16(22, numCh, true);
    dv.setUint32(24, buffer.sampleRate, true);
    dv.setUint32(28, buffer.sampleRate * numCh * 2, true);
    dv.setUint16(32, numCh * 2, true);
    dv.setUint16(34, 16, true);
    writeAscii(dv, 36, 'data');
    dv.setUint32(40, dataSize, true);
    var chans = [];
    for (var c = 0; c < numCh; c++) chans.push(buffer.getChannelData(c));
    var off = 44;
    for (var i = 0; i < len; i++) {
      for (var ch = 0; ch < numCh; ch++) {
        var s = chans[ch][i];
        if (s > 1) s = 1; else if (s < -1) s = -1;
        dv.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
        off += 2;
      }
    }
    return ab;
  }

  // ---------------------------------------------------------------------------
  // Audio decode (OfflineAudioContext avoids any user-gesture requirement)
  // ---------------------------------------------------------------------------
  function getDecodeCtx() {
    if (!decodeCtx) {
      var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      decodeCtx = new OAC(1, 1, 44100);
    }
    return decodeCtx;
  }

  function getPlayCtx() {
    if (!player.ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      player.ctx = new AC();
    }
    if (player.ctx.state === 'suspended') {
      try { player.ctx.resume(); } catch (e) {}
    }
    return player.ctx;
  }

  // ---------------------------------------------------------------------------
  // Loading audio (file upload / recording / drag-drop)
  // ---------------------------------------------------------------------------
  function looksLikeAudio(file) {
    if (!file) return false;
    if (file.type && file.type.indexOf('audio/') === 0) return true;
    return /\.(wav|mp3|m4a|mp4|ogg|oga|opus|webm|aac|flac)$/i.test(file.name || '');
  }

  function handleFile(file) {
    if (!file) return;
    if (!looksLikeAudio(file)) { toast(t('notAudio')); return; }
    if (file.size > MAX_FILE_BYTES) { toast(t('fileTooBig')); return; }
    state.decoding = true;
    syncUI();
    file.arrayBuffer().then(function (ab) {
      return loadFromArrayBuffer(ab, file.name || '', file.size);
    }).then(function () {
      state.decoding = false;
      syncUI();
    }, function (err) {
      console.error('file read failed', err);
      state.decoding = false;
      syncUI();
      if (!(err && err._vcShown)) toast(t('decodeFailed'));
    });
  }

  function loadFromArrayBuffer(ab, name, byteSize) {
    var ctx = getDecodeCtx();
    var copy = ab.slice(0);
    return ctx.decodeAudioData(copy).then(function (decoded) {
      if (!decoded || !decoded.length || !isFinite(decoded.duration) || decoded.duration <= 0) {
        throw new Error('empty audio');
      }
      stopPlayback();
      state.renderSeq++;
      state.rendering = false;
      state.processedBuffer = null;
      state.sourceBuffer = decoded;
      state.sourceName = name || '';
      state.sourceBytes = byteSize || 0;
      peaksCache = { key: '', peaks: null };
      updateSourceUI();
      syncUI();
      drawWaveform();
      requestRender({ immediate: true });
      return true;
    }, function (err) {
      console.error('decode failed', err);
      toast(t('decodeFailed'));
      var wrapped = err instanceof Error ? err : new Error('decode failed');
      wrapped._vcShown = true;
      throw wrapped;
    });
  }

  function clearAudio(showToast) {
    stopPlayback();
    state.renderSeq++;
    clearTimeout(state.renderTimer);
    state.rendering = false;
    state.decoding = false;
    state.sourceBuffer = null;
    state.processedBuffer = null;
    state.sourceName = '';
    state.sourceBytes = 0;
    peaksCache = { key: '', peaks: null };
    els.file.value = '';
    if (window.URL) {
      for (var i = 0; i < state.blobUrls.length; i++) {
        try { URL.revokeObjectURL(state.blobUrls[i]); } catch (e) {}
      }
    }
    state.blobUrls = [];
    els.exportStatus.textContent = '';
    updateSourceUI();
    syncUI();
    drawWaveform();
    if (showToast) toast(t('cleared'));
  }

  // ---------------------------------------------------------------------------
  // Rendering (debounced) and playback
  // ---------------------------------------------------------------------------
  function requestRender(opts) {
    opts = opts || {};
    if (!state.sourceBuffer) return;
    var seq = ++state.renderSeq;
    clearTimeout(state.renderTimer);
    state.rendering = true;
    syncUI();
    renderTimerFn(seq, opts);
  }

  function renderTimerFn(seq, opts) {
    state.renderTimer = setTimeout(function () {
      var src = state.sourceBuffer;
      if (!src || seq !== state.renderSeq) return;
      var presetId = state.presetId;
      var params = { pitch: state.params.pitch, speed: state.params.speed, echo: state.params.echo, mod: state.params.mod };
      renderVoice(src, presetId, params).then(function (result) {
        if (seq !== state.renderSeq) return;
        state.processedBuffer = result;
        state.rendering = false;
        peaksCache = { key: '', peaks: null };
        syncUI();
        updateTimeDisplay();
        if (opts && opts.resumeAt != null) {
          var pos = Math.min(opts.resumeAt, Math.max(0, result.duration - 0.02));
          playFrom(pos);
          syncUI();
        }
        drawWaveform();
      }, function (err) {
        console.error('render failed', err);
        if (seq !== state.renderSeq) return;
        state.rendering = false;
        syncUI();
        toast(t('renderFailed'));
      });
    }, opts && opts.immediate ? 0 : 160);
  }

  function getPlayTime() {
    if (!player.playing || !state.processedBuffer) return 0;
    var dur = state.processedBuffer.duration;
    if (!dur || !player.ctx) return 0;
    var elapsed = player.ctx.currentTime - player.startedAt;
    if (elapsed < 0) elapsed = 0;
    if (state.loop) return elapsed % dur;
    return Math.min(elapsed, dur);
  }

  function stopNode() {
    if (player.node) {
      try { player.node.onended = null; } catch (e) {}
      try { player.node.stop(); } catch (e) {}
      try { player.node.disconnect(); } catch (e) {}
      player.node = null;
    }
  }

  function haltPlayback() {
    if (player.raf) { cancelAnimationFrame(player.raf); player.raf = 0; }
    stopNode();
    player.playing = false;
  }

  function playFrom(offset) {
    if (!state.processedBuffer) return;
    var ctx = getPlayCtx();
    haltPlayback();
    var dur = state.processedBuffer.duration;
    offset = clamp(offset || 0, 0, Math.max(0, dur - 0.02));
    var node = ctx.createBufferSource();
    node.buffer = state.processedBuffer;
    node.loop = !!state.loop;
    node.connect(ctx.destination);
    node.onended = function () {
      if (player.node === node) {
        player.node = null;
        player.playing = false;
        syncUI();
        updateTimeDisplay();
        drawWaveform();
      }
    };
    try { node.start(0, offset); } catch (e) { node.start(); }
    player.node = node;
    player.startedAt = ctx.currentTime - offset;
    player.playing = true;
    syncUI();
    tickPlayback();
  }

  function tickPlayback() {
    if (!player.playing) return;
    updateTimeDisplay();
    drawWaveform();
    player.raf = requestAnimationFrame(tickPlayback);
  }

  function stopPlayback() {
    haltPlayback();
    if (player.raf) { cancelAnimationFrame(player.raf); player.raf = 0; }
    updateTimeDisplay(0);
    syncUI();
    drawWaveform();
  }

  // ---------------------------------------------------------------------------
  // UI sync
  // ---------------------------------------------------------------------------
  function updateTimeDisplay(forceCurrent) {
    if (!els.timeCurrent) return;
    var cur = forceCurrent != null ? forceCurrent : getPlayTime();
    var total = state.processedBuffer ? state.processedBuffer.duration : (state.sourceBuffer ? state.sourceBuffer.duration : 0);
    els.timeCurrent.textContent = formatTime(cur);
    els.timeTotal.textContent = formatTime(total);
  }

  function updateSourceUI() {
    var has = !!state.sourceBuffer;
    els.fileinfo.hidden = !has;
    els.empty.hidden = has;
    if (!has) {
      els.fileName.textContent = '—';
      els.fileMeta.textContent = '—';
      return;
    }
    var nm = state.sourceName || 'audio';
    els.fileName.textContent = nm;
    updateFileMeta();
  }

  function updateFileMeta() {
    if (!state.sourceBuffer) return;
    var parts = [];
    parts.push(t('orig') + ' ' + formatTime(state.sourceBuffer.duration));
    if (state.processedBuffer && !state.rendering) parts.push(t('result') + ' ' + formatTime(state.processedBuffer.duration));
    else parts.push(t('resultPending'));
    if (state.sourceBytes) parts.push(formatBytes(state.sourceBytes));
    els.fileMeta.textContent = parts.join(' · ');
  }

  function syncStatus() {
    var mode, text;
    if (!state.sourceBuffer) {
      mode = 'empty'; text = state.decoding ? t('busyDecoding') : t('noAudio');
    } else if (state.rendering) {
      mode = 'busy'; text = t('rendering');
    } else if (state.processedBuffer) {
      mode = 'ready'; text = t('ready');
    } else {
      mode = 'busy'; text = t('rendering');
    }
    els.playerStatus.setAttribute('data-state', mode);
    els.statusText.textContent = text;
    els.app.setAttribute('data-state', state.sourceBuffer ? 'ready' : 'empty');
    els.app.setAttribute('data-rendering', state.rendering ? 'true' : 'false');
    els.app.setAttribute('aria-busy', state.rendering || state.decoding ? 'true' : 'false');
  }

  function syncUI() {
    var hasSource = !!state.sourceBuffer;
    var hasResult = !!state.processedBuffer;
    var busy = state.rendering || state.decoding;

    syncStatus();

    els.play.disabled = !hasResult || busy || player.playing;
    els.stop.disabled = !player.playing;
    els.loop.disabled = !hasResult || state.rendering;
    els.export.disabled = !hasResult || busy;
    els.reset.disabled = !hasSource;
    els.clear.disabled = state.decoding;

    els.loop.setAttribute('aria-pressed', state.loop ? 'true' : 'false');
    els.canvas.classList.toggle('is-seekable', hasResult && !busy);

    updateTimeDisplay();
    updateFileMeta();
    updatePresetButtons();
  }

  function updatePresetButtons() {
    var buttons = document.querySelectorAll('.vc-preset');
    for (var i = 0; i < buttons.length; i++) {
      var b = buttons[i];
      b.setAttribute('aria-pressed', b.getAttribute('data-preset') === state.presetId ? 'true' : 'false');
    }
  }

  function syncSliderOutputs() {
    var p = state.params;
    els.pitch.value = String(p.pitch);
    els.speed.value = String(p.speed);
    els.echo.value = String(p.echo);
    els.mod.value = String(p.mod);
    els.pitchOut.textContent = (p.pitch > 0 ? '+' : '') + p.pitch + ' st';
    els.speedOut.textContent = Number(p.speed).toFixed(2) + '×';
    els.echoOut.textContent = p.echo + '%';
    els.modOut.textContent = p.mod + '%';
  }

  function setSliderDisabled(disabled) {
    els.pitch.disabled = disabled;
    els.speed.disabled = disabled;
    els.echo.disabled = disabled;
    els.mod.disabled = disabled;
  }

  // ---------------------------------------------------------------------------
  // Params / presets
  // ---------------------------------------------------------------------------
  function onParamsChanged() {
    syncSliderOutputs();
    if (!state.sourceBuffer) return;
    var wasPlaying = player.playing;
    var pos = wasPlaying ? getPlayTime() : 0;
    if (wasPlaying) haltPlayback();
    requestRender({ resumeAt: wasPlaying ? pos : null });
  }

  function selectPreset(id) {
    var preset = null;
    for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === id) preset = PRESETS[i];
    if (!preset) return;
    state.presetId = id;
    state.params = {
      pitch: preset.defaults.pitch,
      speed: preset.defaults.speed,
      echo: preset.defaults.echo,
      mod: preset.defaults.mod
    };
    updatePresetButtons();
    onParamsChanged();
  }

  function readSliders() {
    state.params = {
      pitch: clamp(Math.round(parseFloat(els.pitch.value) || 0), -12, 12),
      speed: clamp(parseFloat(els.speed.value) || 1, 0.6, 1.6),
      echo: clamp(Math.round(parseFloat(els.echo.value) || 0), 0, 80),
      mod: clamp(Math.round(parseFloat(els.mod.value) || 0), 0, 100)
    };
  }

  // ---------------------------------------------------------------------------
  // Recording (MediaRecorder)
  // ---------------------------------------------------------------------------
  function updateRecordUI() {
    var recording = !!(state.recorder && state.recorder.state !== 'inactive');
    els.record.classList.toggle('is-recording', recording);
    els.record.setAttribute('aria-pressed', recording ? 'true' : 'false');
    els.recordLabel.textContent = recording ? t('recordStop') : t('recordStart');
    els.recLive.hidden = !recording;
  }

  function updateRecTimer() {
    if (!state.recStartedAt) return;
    var sec = (performance.now() - state.recStartedAt) / 1000;
    els.recTime.textContent = formatTime(sec);
  }

  function startRecording() {
    if (state.recorder && state.recorder.state !== 'inactive') return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      toast(t('recUnsupported'));
      return;
    }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      var mime = '';
      var candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
      for (var i = 0; i < candidates.length; i++) {
        if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(candidates[i])) { mime = candidates[i]; break; }
      }
      var rec;
      try {
        rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      } catch (e1) {
        try { rec = new MediaRecorder(stream); } catch (e2) {
          stream.getTracks().forEach(function (tr) { tr.stop(); });
          toast(t('recUnsupported'));
          return;
        }
      }
      state.recStream = stream;
      state.recChunks = [];
      state.recorder = rec;
      state.recStartedAt = performance.now();
      rec.ondataavailable = function (ev) {
        if (ev.data && ev.data.size) state.recChunks.push(ev.data);
      };
      rec.onstop = function () { finalizeRecording(); };
      rec.onerror = function (ev) {
        console.error('recorder error', ev);
        stopRecorderTracks();
        state.recorder = null;
        updateRecordUI();
        toast(t('recFailed'));
      };
      try { rec.start(); } catch (e3) { stopRecorderTracks(); state.recorder = null; toast(t('recFailed')); return; }
      updateRecordUI();
      updateRecTimer();
      clearInterval(state.recTimer);
      state.recTimer = setInterval(updateRecTimer, 150);
      clearTimeout(state.recLimitTimer);
      state.recLimitTimer = setTimeout(function () {
        if (state.recorder && state.recorder.state !== 'inactive') {
          toast(t('recLimit'));
          stopRecording();
        }
      }, MAX_RECORD_MS);
      toast(t('recStarted'));
    }, function (err) {
      var name = err && err.name;
      if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError') toast(t('permissionDenied'));
      else if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') toast(t('noMic'));
      else toast(t('recUnsupported'));
    });
  }

  function stopRecorderTracks() {
    if (state.recStream) {
      try { state.recStream.getTracks().forEach(function (tr) { tr.stop(); }); } catch (e) {}
      state.recStream = null;
    }
  }

  function stopRecording() {
    if (state.recorder && state.recorder.state !== 'inactive') {
      try { state.recorder.stop(); } catch (e) { finalizeRecording(); }
    }
  }

  function finalizeRecording() {
    clearInterval(state.recTimer);
    clearTimeout(state.recLimitTimer);
    state.recTimer = 0;
    state.recLimitTimer = 0;
    stopRecorderTracks();
    var rec = state.recorder;
    state.recorder = null;
    var elapsed = state.recStartedAt ? (performance.now() - state.recStartedAt) / 1000 : 0;
    state.recStartedAt = 0;
    var chunks = state.recChunks;
    state.recChunks = [];
    updateRecordUI();
    if (state.unloading) return;
    if (!chunks.length) { toast(t('recFailed')); return; }
    var mime = rec && rec.mimeType ? rec.mimeType : 'audio/webm';
    var blob = new Blob(chunks, { type: mime });
    var name = t('recName', formatClock(elapsed));
    state.decoding = true;
    syncUI();
    blob.arrayBuffer().then(function (ab) {
      return loadFromArrayBuffer(ab, name, blob.size);
    }).then(function () {
      state.decoding = false;
      syncUI();
    }, function (err) {
      console.error('recording decode failed', err);
      state.decoding = false;
      syncUI();
      toast(t('recFailed'));
    });
  }

  // ---------------------------------------------------------------------------
  // Export
  // ---------------------------------------------------------------------------
  function exportWav() {
    if (!state.processedBuffer) { toast(t('notReady')); return; }
    try {
      var buf = state.processedBuffer;
      var wav = encodeWav(buf);
      var blob = new Blob([wav], { type: 'audio/wav' });
      var url = URL.createObjectURL(blob);
      state.blobUrls.push(url);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'voice-changer-' + state.presetId + '.wav';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () {
        try { URL.revokeObjectURL(url); } catch (e) {}
        var i = state.blobUrls.indexOf(url);
        if (i >= 0) state.blobUrls.splice(i, 1);
      }, 4000);
      els.exportStatus.textContent = t('exported', formatTime(buf.duration), formatBytes(blob.size));
      els.export.dataset.lastSize = String(blob.size);
      els.export.dataset.lastDuration = buf.duration.toFixed(3);
    } catch (err) {
      console.error('export failed', err);
      toast(t('exportFail'));
    }
  }

  // ---------------------------------------------------------------------------
  // Waveform canvas
  // ---------------------------------------------------------------------------
  function readTheme() {
    var cs = getComputedStyle(document.documentElement);
    theme = {
      accent: cs.getPropertyValue('--accent').trim() || '#2563eb',
      wave: cs.getPropertyValue('--vc-wave').trim() || '#c3cfe3',
      playhead: cs.getPropertyValue('--vc-playhead').trim() || '#0f172a'
    };
  }

  function getPeaks(buffer, cols) {
    var key = bufferId(buffer) + ':' + cols;
    if (peaksCache.key === key && peaksCache.peaks) return peaksCache.peaks;
    var chCount = Math.min(2, buffer.numberOfChannels);
    var data = [];
    for (var c = 0; c < chCount; c++) data.push(buffer.getChannelData(c));
    var peaks = new Float32Array(cols);
    var step = buffer.length / cols;
    var i, c2, j, v;
    for (i = 0; i < cols; i++) {
      var start = Math.floor(i * step);
      var end = Math.min(buffer.length, Math.floor((i + 1) * step) + 1);
      var stride = Math.max(1, Math.floor((end - start) / 48));
      var peak = 0;
      for (c2 = 0; c2 < chCount; c2++) {
        var d = data[c2];
        for (j = start; j < end; j += stride) {
          v = Math.abs(d[j]);
          if (v > peak) peak = v;
        }
      }
      peaks[i] = peak;
    }
    var maxPeak = 0;
    for (i = 0; i < cols; i++) if (peaks[i] > maxPeak) maxPeak = peaks[i];
    if (maxPeak > 0) {
      var gain = Math.min(4, 0.96 / maxPeak);
      for (i = 0; i < cols; i++) peaks[i] = Math.min(1, peaks[i] * gain);
    }
    peaksCache = { key: key, peaks: peaks };
    return peaks;
  }

  function drawWaveform() {
    var canvas = els.canvas;
    if (!canvas) return;
    var ctx2d = canvas.getContext('2d');
    if (!ctx2d) return;
    var cssW = canvas.clientWidth;
    var cssH = canvas.clientHeight;
    if (cssW < 2 || cssH < 2) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var bw = Math.round(cssW * dpr);
    var bh = Math.round(cssH * dpr);
    if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx2d.clearRect(0, 0, cssW, cssH);

    var buf = state.processedBuffer || state.sourceBuffer;
    var mid = cssH / 2;
    if (!buf) return;
    var barStep = 3;
    var cols = Math.max(8, Math.floor(cssW / barStep));
    var peaks = getPeaks(buf, cols);
    var dur = buf.duration || 1;
    var cur = player.playing ? getPlayTime() : 0;
    var prog = clamp(cur / dur, 0, 1);
    var played = Math.floor(prog * cols);
    var maxH = Math.max(8, cssH / 2 - 8);

    for (var i = 0; i < cols; i++) {
      var bx = i * barStep + 1;
      var h = Math.max(2, peaks[i] * maxH * 2);
      ctx2d.fillStyle = i < played ? theme.accent : theme.wave;
      ctx2d.fillRect(bx, mid - h / 2, 2, h);
    }
    // baseline
    ctx2d.globalAlpha = 0.35;
    ctx2d.fillStyle = theme.wave;
    ctx2d.fillRect(0, mid - 0.5, cssW, 1);
    ctx2d.globalAlpha = 1;

    if (cur > 0) {
      var px = clamp(prog * cssW, 1, cssW - 1);
      ctx2d.fillStyle = theme.playhead;
      ctx2d.fillRect(px - 1, 5, 2, cssH - 10);
    }
  }

  // ---------------------------------------------------------------------------
  // Wiring
  // ---------------------------------------------------------------------------
  function bindEvents() {
    // Upload
    els.uploadBtn.addEventListener('click', function () { els.file.click(); });
    els.file.addEventListener('change', function () {
      var f = els.file.files && els.file.files[0];
      if (f) handleFile(f);
      els.file.value = '';
    });
    els.drop.addEventListener('click', function () { els.file.click(); });
    els.drop.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); els.file.click(); }
    });
    ['dragenter', 'dragover'].forEach(function (evt) {
      els.drop.addEventListener(evt, function (e) {
        e.preventDefault();
        e.stopPropagation();
        els.drop.classList.add('is-drag');
      });
    });
    ['dragleave', 'dragend'].forEach(function (evt) {
      els.drop.addEventListener(evt, function (e) {
        e.preventDefault();
        els.drop.classList.remove('is-drag');
      });
    });
    els.drop.addEventListener('drop', function (e) {
      e.preventDefault();
      e.stopPropagation();
      els.drop.classList.remove('is-drag');
      var files = e.dataTransfer && e.dataTransfer.files;
      if (files && files.length) handleFile(files[0]);
    });
    // Keep the browser from navigating away when a file is dropped outside the zone
    ['dragover', 'drop'].forEach(function (evt) {
      document.addEventListener(evt, function (e) {
        if (e.dataTransfer && e.dataTransfer.types && Array.prototype.indexOf.call(e.dataTransfer.types, 'Files') >= 0) {
          e.preventDefault();
        }
      });
    });

    // Clear
    els.clear.addEventListener('click', function () { clearAudio(true); });

    // Record
    els.record.addEventListener('click', function () {
      if (state.recorder && state.recorder.state !== 'inactive') stopRecording();
      else startRecording();
    });

    // Player
    els.play.addEventListener('click', function () {
      if (!state.processedBuffer) return;
      playFrom(0);
    });
    els.stop.addEventListener('click', function () { stopPlayback(); });
    els.loop.addEventListener('click', function () {
      state.loop = !state.loop;
      if (player.node) player.node.loop = state.loop;
      els.loop.setAttribute('aria-pressed', state.loop ? 'true' : 'false');
      if (state.loop && player.playing) {
        // nothing else to do; loop wraps naturally
      }
    });
    els.canvas.addEventListener('click', function (e) {
      if (!state.processedBuffer || state.rendering || state.decoding) return;
      var rect = els.canvas.getBoundingClientRect();
      if (!rect.width) return;
      var frac = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      var dur = state.processedBuffer.duration;
      playFrom(Math.min(frac * dur, dur - 0.02));
    });

    // Presets
    var presetButtons = document.querySelectorAll('.vc-preset');
    for (var i = 0; i < presetButtons.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () { selectPreset(btn.getAttribute('data-preset')); });
      })(presetButtons[i]);
    }

    // Sliders
    [els.pitch, els.speed, els.echo, els.mod].forEach(function (input) {
      input.addEventListener('input', function () {
        readSliders();
        onParamsChanged();
      });
      input.addEventListener('change', function () {
        readSliders();
        syncSliderOutputs();
      });
    });

    // Reset
    els.reset.addEventListener('click', function () {
      var preset = null;
      for (var j = 0; j < PRESETS.length; j++) if (PRESETS[j].id === state.presetId) preset = PRESETS[j];
      if (!preset) return;
      state.params = {
        pitch: preset.defaults.pitch,
        speed: preset.defaults.speed,
        echo: preset.defaults.echo,
        mod: preset.defaults.mod
      };
      onParamsChanged();
    });

    // Export
    els.export.addEventListener('click', exportWav);

    // Resize / theme
    window.addEventListener('resize', function () { drawWaveform(); });
    if (typeof ResizeObserver !== 'undefined') {
      try {
        var ro = new ResizeObserver(function () { drawWaveform(); });
        ro.observe(els.canvas);
      } catch (e) {}
    }
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      var onMq = function () { readTheme(); drawWaveform(); };
      if (mq.addEventListener) mq.addEventListener('change', onMq);
      else if (mq.addListener) mq.addListener(onMq);
    }

    // Clean up on leave (memory only — nothing was ever stored)
    window.addEventListener('pagehide', cleanupAll);
    window.addEventListener('beforeunload', cleanupAll);
  }

  function cleanupAll() {
    state.unloading = true;
    try { haltPlayback(); } catch (e) {}
    try {
      if (state.recorder && state.recorder.state !== 'inactive') state.recorder.stop();
    } catch (e) {}
    stopRecorderTracks();
    clearInterval(state.recTimer);
    clearTimeout(state.recLimitTimer);
    clearTimeout(state.renderTimer);
    for (var i = 0; i < state.blobUrls.length; i++) {
      try { URL.revokeObjectURL(state.blobUrls[i]); } catch (e) {}
    }
    state.blobUrls = [];
    state.sourceBuffer = null;
    state.processedBuffer = null;
    peaksCache = { key: '', peaks: null };
  }

  function collectElements() {
    els.app = $('vc-app');
    els.record = $('vc-record');
    els.recordLabel = $('vc-record-label');
    els.uploadBtn = $('vc-upload-btn');
    els.file = $('vc-file');
    els.drop = $('vc-drop');
    els.recLive = $('vc-rec-live');
    els.recTime = $('vc-rec-time');
    els.fileinfo = $('vc-fileinfo');
    els.fileName = $('vc-file-name');
    els.fileMeta = $('vc-file-meta');
    els.clear = $('vc-clear');
    els.playerStatus = $('vc-player-status');
    els.statusText = $('vc-status-text');
    els.canvas = $('vc-canvas');
    els.empty = $('vc-empty');
    els.timeCurrent = $('vc-time-current');
    els.timeTotal = $('vc-time-total');
    els.play = $('vc-play');
    els.stop = $('vc-stop');
    els.loop = $('vc-loop');
    els.pitch = $('vc-pitch');
    els.speed = $('vc-speed');
    els.echo = $('vc-echo');
    els.mod = $('vc-mod');
    els.pitchOut = $('vc-pitch-out');
    els.speedOut = $('vc-speed-out');
    els.echoOut = $('vc-echo-out');
    els.modOut = $('vc-mod-out');
    els.reset = $('vc-reset');
    els.export = $('vc-export');
    els.exportStatus = $('vc-export-status');
    els.toast = $('vc-toast');
  }

  function init() {
    collectElements();
    readTheme();
    syncSliderOutputs();
    updatePresetButtons();
    updateSourceUI();
    updateRecordUI();
    setSliderDisabled(false);
    syncUI();
    bindEvents();
    // Give the layout a frame before the first paint of the empty baseline
    requestAnimationFrame(function () { drawWaveform(); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
