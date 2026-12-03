(() => {
  'use strict';

  // "Tiptoe Between the Shelves", 16 bars in F, 4/4 at 96 bpm (40 s).
  // Arrangement adapts gently to the map and each of the three rooms.
  const beat = 60 / 96;
  const hook = [[0, 65], [0.75, 69], [1.25, 72], [2.5, 67], [3, 69]];
  const score = [
    [53, 60, hook],
    [50, 57, [[0.5, 65], [1.25, 69], [2, 62], [3.25, 65]]],
    [46, 53, [[0, 65], [0.75, 70], [1.25, 74], [2.5, 69], [3, 70]]],
    [48, 55, [[0.5, 67], [1.25, 64], [2, 60]]],
    [53, 60, hook],
    [45, 52, [[0.5, 64], [1.25, 69], [2, 72], [3.25, 69]]],
    [46, 53, [[0, 70], [1, 65], [1.75, 62], [2.5, 65]]],
    [48, 55, [[0, 67], [1.25, 64], [2, 67], [3.5, 64]]],
    [50, 57, [[0, 69], [0.75, 65], [1.25, 62], [2.5, 65], [3, 69]]],
    [43, 53, [[0.5, 70], [1.25, 67], [2, 62]]],
    [46, 53, [[0, 62], [0.75, 65], [1.25, 70], [2.5, 67], [3, 65]]],
    [48, 55, [[0.5, 64], [1.25, 67], [2, 72], [3.5, 70]]],
    [53, 60, hook],
    [46, 53, [[0.5, 65], [1.25, 70], [2, 74], [3.25, 70]]],
    [48, 55, [[0, 67], [0.75, 64], [1.25, 60], [2.5, 64], [3, 67]]],
    [53, 60, [[0, 69], [0.75, 67], [1.25, 65], [2.75, 60]]]
  ];

  let current = null;
  let activeScene = 'map';
  let duckTimer = null;

  function tone(session, note, time, length, level, wave, attack, slide = note) {
    const ctx = session.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const hz = pitch => 440 * 2 ** ((pitch - 69) / 12);
    osc.type = wave;
    osc.frequency.setValueAtTime(hz(note), time);
    if (slide !== note) osc.frequency.exponentialRampToValueAtTime(hz(slide), time + length);
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(level, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.00003, time + length);
    gain.gain.linearRampToValueAtTime(0, time + length + 0.015);
    osc.connect(gain);
    gain.connect(session.master);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    osc.start(time);
    osc.stop(time + length + 0.02);
  }

  function bell(session, note, time, level) {
    tone(session, note, time, 0.73, level, 'sine', 0.016);
    tone(session, note + 12, time, 0.24, level * 0.16, 'sine', 0.013);
  }

  function schedule(session) {
    if (session !== current || session.ctx.state !== 'running') return;
    const now = session.ctx.currentTime;
    const barLength = 4 * beat;
    // Skip missed bars after a background-tab pause instead of replaying them.
    const missed = Math.max(0, Math.ceil((now - session.nextBar) / barLength));
    session.bar += missed;
    session.nextBar += missed * barLength;
    if (session.nextBar > now + 0.35) return;
    const t = session.nextBar;
    const [bass, harmony, melody] = score[session.bar % score.length];
    tone(session, bass, t, 0.62, 0.16, 'triangle', 0.025);
    tone(session, harmony, t + beat * 1.75, 0.28, 0.085, 'sine', 0.012);
    tone(session, bass + 7, t + beat * 2, 0.48, 0.09, 'triangle', 0.025);
    tone(session, harmony, t + beat * 3.5, 0.26, 0.065, 'sine', 0.012);

    if (activeScene === 0) {
      // Chapter I · Santa's snowy sleigh bells shimmer gently on beats 1 and 3.
      tone(session, 89, t + beat * 0.5, 0.14, 0.028, 'sine', 0.006);
      tone(session, 93, t + beat * 2.5, 0.14, 0.024, 'sine', 0.006);
    } else if (activeScene === 1) {
      // Chapter II · Warm library hall fifths.
      tone(session, harmony + 7, t + beat * 0.25, 0.95, 0.042, 'triangle', 0.08);
    }

    for (const [offset, pitch] of melody) {
      const when = t + offset * beat;
      bell(session, pitch, when, 0.19);
      if (activeScene === 0) {
        tone(session, pitch + 24, when, 0.16, 0.025, 'sine', 0.008);
      } else if (activeScene === 2) {
        // Chapter III · Star Tower music-box echo.
        tone(session, pitch + 12, when + 0.14, 0.36, 0.045, 'sine', 0.01);
      }
    }
    session.nextBar += barLength;
    session.bar++;
  }

  function stop(session) {
    if (!session) return;
    if (current === session) current = null;
    clearInterval(session.timer);
    clearTimeout(session.deadline);
    if (session.cancel) session.cancel(false);
    if (session.master) session.master.disconnect();
    try { Promise.resolve(session.ctx.close()).catch(() => {}); } catch {}
  }

  async function setEnabled(enabled) {
    if (!enabled) {
      stopSpeech();
      stop(current);
      return false;
    }
    if (current && current.ctx.state === 'running' && current.timer !== null) return true;
    stop(current);
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;
    let session;
    try {
      session = { ctx: new Audio(), timer: null, bar: 0 };
      current = session;
      if (session.ctx.state !== 'running') {
        if (window.navigator?.userActivation?.isActive === false) {
          stop(session);
          return false;
        }
        const cancelled = new Promise(resolve => {
          session.cancel = resolve;
          session.deadline = setTimeout(() => resolve(false), 1000);
        });
        const resumed = await Promise.race([session.ctx.resume().then(() => true), cancelled]);
        if (current !== session) return false;
        clearTimeout(session.deadline);
        session.cancel = null;
        if (!resumed || session.ctx.state !== 'running') {
          stop(session);
          return false;
        }
      }
      session.master = session.ctx.createGain();
      session.master.gain.value = 0.19;
      session.master.connect(session.ctx.destination);
      session.nextBar = session.ctx.currentTime + 0.055;
      schedule(session);
      session.timer = setInterval(() => schedule(session), 120);
      return true;
    } catch {
      if (session && current === session) stop(session);
      return false;
    }
  }

  function setScene(scene) {
    activeScene = [0, 1, 2].includes(scene) ? scene : 'map';
  }

  function play(kind, detail = 1) {
    const session = current;
    if (!session || session.timer === null || session.ctx.state !== 'running') return;
    const t = session.ctx.currentTime + 0.012;
    if (kind === 'correct') {
      const streak = Number(detail) || 1;
      bell(session, 65, t, 0.22);
      bell(session, 69, t + 0.10, 0.20);
      bell(session, 72, t + 0.20, 0.19);
      if (streak >= 2) bell(session, 77, t + 0.30, 0.17);
      if (streak >= 3) bell(session, 81, t + 0.39, 0.15);
      if (streak >= 5) bell(session, 84, t + 0.48, 0.14);
    } else if (kind === 'wrong') {
      tone(session, 65, t, 0.24, 0.20, 'sine', 0.045, 57);
      tone(session, 57, t + 0.21, 0.32, 0.15, 'triangle', 0.05, 62);
    } else if (kind === 'tile') {
      tone(session, 74, t, 0.07, 0.09, 'triangle', 0.005, 77);
    } else if (kind === 'candle') {
      tone(session, 60, t, 0.35, 0.12, 'triangle', 0.02, 67);
      bell(session, 79, t + 0.08, 0.14);
    } else if (kind === 'door-open') {
      [53, 60, 65, 69, 72, 77].forEach((n, idx) => bell(session, n, t + idx * 0.085, 0.16));
    } else if (kind === 'fanfare') {
      [65, 69, 72, 77, 81, 84].forEach((n, idx) => bell(session, n, t + idx * 0.095, 0.18));
    } else if (kind === 'knock') {
      tone(session, 47, t, 0.11, 0.32, 'triangle', 0.004, 30);
      tone(session, 59, t, 0.055, 0.18, 'sine', 0.003, 38);
    } else if (kind === 'latch') {
      tone(session, 76, t, 0.08, 0.15, 'triangle', 0.004, 81);
      bell(session, 72, t + 0.06, 0.14);
    } else if (kind === 'pet') {
      if (detail === 'dog') {
        tone(session, 67, t, 0.09, 0.16, 'triangle', 0.008, 72);
        tone(session, 70, t + 0.11, 0.11, 0.16, 'triangle', 0.008, 76);
      } else if (detail === 'owl') {
        tone(session, 67, t, 0.18, 0.15, 'sine', 0.025, 65);
        tone(session, 67, t + 0.22, 0.24, 0.14, 'sine', 0.025, 62);
      } else if (detail === 'rabbit') {
        tone(session, 69, t, 0.10, 0.15, 'sine', 0.008, 77);
        bell(session, 81, t + 0.11, 0.14);
      } else {
        bell(session, 74, t, 0.14);
        bell(session, 79, t + 0.09, 0.15);
        bell(session, 86, t + 0.18, 0.14);
      }
    } else if (kind === 'ornament') {
      [77, 81, 84, 89].forEach((n, idx) => tone(session, n, t + idx * 0.06, 0.24, 0.11, 'sine', 0.006));
    } else if (kind === 'key-glint') {
      [72, 76, 79, 84].forEach((n, idx) => bell(session, n, t + idx * 0.07, 0.12));
    } else if (kind === 'pumpkin') {
      tone(session, 62, t, 0.13, 0.15, 'triangle', 0.01, 70);
      tone(session, 67, t + 0.13, 0.16, 0.15, 'triangle', 0.01, 74);
    }
  }

  function duckMusic(ducked) {
    clearTimeout(duckTimer);
    if (!current || !current.master || current.ctx.state !== 'running') return;
    const now = current.ctx.currentTime;
    current.master.gain.cancelScheduledValues(now);
    current.master.gain.setValueAtTime(current.master.gain.value, now);
    current.master.gain.linearRampToValueAtTime(ducked ? 0.065 : 0.19, now + 0.12);
  }

  function canSpeak() {
    return typeof window.speechSynthesis === 'object' && typeof window.SpeechSynthesisUtterance === 'function';
  }

  function stopSpeech() {
    clearTimeout(duckTimer);
    if (!canSpeak()) return;
    try { window.speechSynthesis.cancel(); } catch {}
    duckMusic(false);
  }

  function speak(text, options = {}) {
    if (!canSpeak() || typeof text !== 'string' || !text.trim()) return false;
    try {
      window.speechSynthesis.cancel();
      const utterance = new window.SpeechSynthesisUtterance(text.trim());
      utterance.lang = 'en-US';
      utterance.rate = options.rate || 0.9;
      utterance.pitch = options.pitch || 1.04;
      const voices = window.speechSynthesis.getVoices?.() || [];
      const preferred = voices.find(v => /^en(-|_)(GB|US)/i.test(v.lang) && /natural|google|samantha|aria|jenny|libby|sonia/i.test(v.name))
        || voices.find(v => /^en(-|_)(GB|US)/i.test(v.lang))
        || voices.find(v => /^en/i.test(v.lang));
      if (preferred) utterance.voice = preferred;
      duckMusic(true);
      const restore = () => duckMusic(false);
      utterance.onend = restore;
      utterance.onerror = restore;
      duckTimer = setTimeout(restore, Math.max(2500, text.length * 95));
      window.speechSynthesis.speak(utterance);
      return true;
    } catch {
      duckMusic(false);
      return false;
    }
  }

  window.BOO_AUDIO = { setEnabled, setScene, play, canSpeak, speak, stopSpeech };
})();
