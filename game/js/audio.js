// Emberfall Wilds — audio.js : synthesised WebAudio SFX + gentle pad. No audio files.
// The context is named actx everywhere (never `ctx`) to avoid collisions with canvas code.
(function () {
  'use strict';
  var actx = null, master = null, padTimer = 0, chordIdx = 0;
  EW.audio = { muted: false, ready: false };

  EW.audio.init = function () {
    if (actx) { if (actx.state === 'suspended') actx.resume(); return; }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      actx = new AC();
      master = actx.createGain();
      master.gain.value = EW.audio.muted ? 0 : 0.5;
      master.connect(actx.destination);
      EW.audio.ready = true;
    } catch (e) { /* audio is decoration; the game must run silent too */ }
  };
  EW.audio.toggleMute = function () {
    EW.audio.muted = !EW.audio.muted;
    if (master && actx) master.gain.setValueAtTime(EW.audio.muted ? 0 : 0.5, actx.currentTime);
    return EW.audio.muted;
  };

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!actx || EW.audio.muted) return;
    var t0 = actx.currentTime + (delay || 0);
    var o = actx.createOscillator(), g = actx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol || 0.15, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol, filterFreq, delay) {
    if (!actx || EW.audio.muted) return;
    var t0 = actx.currentTime + (delay || 0);
    var len = Math.max(1, Math.floor(actx.sampleRate * dur));
    var buf = actx.createBuffer(1, len, actx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = actx.createBufferSource(); src.buffer = buf;
    var f = actx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filterFreq || 1200;
    var g = actx.createGain(); g.gain.value = vol || 0.12;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0);
  }

  EW.sfx = function (name) {
    if (!actx) return;
    switch (name) {
      case 'swing': noise(0.12, 0.10, 2400); break;
      case 'heavy': noise(0.22, 0.16, 900); tone(140, 0.18, 'triangle', 0.10, 70); break;
      case 'hit': tone(220, 0.10, 'square', 0.08, 110); noise(0.08, 0.10, 1600); break;
      case 'crit': tone(880, 0.16, 'square', 0.10, 1320); tone(1320, 0.2, 'sine', 0.10, 1760, 0.05); break;
      case 'hurt': tone(180, 0.2, 'sawtooth', 0.10, 90); break;
      case 'block': tone(520, 0.12, 'triangle', 0.12, 380); noise(0.06, 0.08, 3000); break;
      case 'roll': noise(0.18, 0.07, 600); break;
      case 'bow': noise(0.10, 0.09, 3200); tone(660, 0.08, 'sine', 0.05, 440); break;
      case 'fire': noise(0.45, 0.16, 500); tone(110, 0.4, 'sawtooth', 0.06, 220); break;
      case 'heal': tone(523, 0.3, 'sine', 0.10); tone(659, 0.3, 'sine', 0.10, null, 0.09); tone(784, 0.42, 'sine', 0.10, null, 0.18); break;
      case 'dash': noise(0.2, 0.12, 2000); tone(340, 0.18, 'triangle', 0.07, 680); break;
      case 'coin': tone(988, 0.09, 'square', 0.06); tone(1319, 0.16, 'square', 0.06, null, 0.07); break;
      case 'shard': tone(1568, 0.25, 'sine', 0.10); tone(2093, 0.35, 'sine', 0.08, null, 0.08); break;
      case 'quest': tone(587, 0.18, 'triangle', 0.11); tone(880, 0.28, 'triangle', 0.11, null, 0.12); break;
      case 'levelup': [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.32, 'triangle', 0.11, null, i * 0.1); }); break;
      case 'beacon': [392, 523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.7, 'sine', 0.10, null, i * 0.13); }); noise(0.8, 0.05, 800); break;
      case 'die': tone(320, 0.5, 'sawtooth', 0.09, 60); break;
      case 'talk': tone(440, 0.07, 'sine', 0.05, 520); break;
      case 'fish': tone(740, 0.12, 'sine', 0.08, 990); noise(0.2, 0.06, 1000, 0.05); break;
      case 'cook': noise(0.5, 0.07, 700); tone(392, 0.25, 'triangle', 0.07, null, 0.2); break;
      case 'ui': tone(700, 0.06, 'sine', 0.05); break;
      case 'boss': tone(98, 0.9, 'sawtooth', 0.13, 73); tone(147, 0.9, 'sawtooth', 0.08, 110, 0.1); break;
      case 'ending': [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, 0.9, 'sine', 0.10, null, i * 0.18); }); break;
    }
  };

  // Slow dusk pad: two detuned triangles per chord, region-tinted root note.
  var CHORDS = [[220, 261.6, 329.6], [196, 246.9, 293.7], [174.6, 220, 261.6], [164.8, 196, 246.9]];
  EW.audio.update = function (dt, regionId) {
    if (!actx || EW.audio.muted) return;
    padTimer -= dt;
    if (padTimer > 0) return;
    padTimer = 4.2;
    var chord = CHORDS[chordIdx % CHORDS.length]; chordIdx++;
    var lift = regionId === 'frost' ? 1.122 : (regionId === 'peaks' ? 0.944 : 1);
    for (var i = 0; i < chord.length; i++) tone(chord[i] * lift, 4.4, 'triangle', 0.028);
    tone(chord[0] * lift * 2, 4.4, 'sine', 0.014);
  };
})();
