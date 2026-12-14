/**
 * ============================================================================
 *  ASTRO SOUND LAB — Background-First Spacey Sci-Fi Web Audio Engine
 * ============================================================================
 *  Zero external audio files, zero copyright risk.
 *  Combines the user's favorite elements:
 *    - Warm mid-register Nebula chord swells (146-440 Hz)
 *    - Sparse, unhurried warm plucks (no rapid busy arps)
 *    - Warm spacecraft cabin air (with zero pings or rare 5.5-9s pings)
 *    - Balanced SFX buttons routed into a short 1.1s Studio Space Reverb
 *      (instant 3-10ms attack, clean mid-length decay, zero reverse swell)
 * ============================================================================
 */

export const HUM_PRESETS = [
  {
    id: 'nebula-air-fusion',
    name: 'Nebula Swells + Orbital Air + Random Radar Pings',
    key: 'F Lydian',
    scaleNotesHz: [261.63, 293.66, 329.63, 349.23, 392.0, 440.0], // C4-A4
    scaleNoteNames: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4'],
    description:
      'Lower, 20% quieter Nebula swells + warm cabin air + true random single/double radar pings (quieter = more reverb, louder = tighter).',
  },
];

export class AstroSoundLab {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.limiter = null;
    this.humFilter = null;
    this.humDryFilter = null;
    this.humMasterGain = null;
    this.sfxMasterGain = null;
    this.analyser = null;

    // Spatial FX buses
    this.reverbNode = null; // 3.2s Dark-Velvet Hall for background soundscapes
    this.sfxReverbNode = null; // 1.1s tight Studio Space Reverb for SFX buttons
    this.sfxReverbSend = null;
    this.delayL = null;
    this.delayR = null;
    this.delayOut = null;

    this.activeHumId = null;
    this.activeVoices = null;
    this._pendingHumId = null;
    this.cleanupTimer = null;
    this.suspendTimer = null;
    this.lastSwellAtMs = 0;
    this._swellTimer = null;
    this._radarTimer = null;
    this._doublePingTimer = null;
    this._resumeSwellTimer = null;
    this._pendingGestureSfx = null;

    // Studio Trick Controls
    this.harmonicLock = true;
    this.sfxSpaceAmount = 0.20; // Default: Half Space (0 = Dry, 0.20 = Half, 0.40 = Deep)
    this.smoothFades = true;
    this.tabAutoMute = true;
    this.humGainValue = 0.10; // -20.0 dB fully background-first default
    this.sfxGainValue = 0.12;
    this.filterCutoffHz = 850;
    this.isTabMuted = false;
    this.isUserMuted = false;

    this.noteCursor = 0;
    this.orbitPanBias = 0;
    this.orbitDoppler = 0;
    this.onVisibilityChange = null;
    this.onStateCallback = null;
  }

  setSpatialOrbit(panBias = 0, doppler = 0) {
    const pb = Number(panBias);
    const dp = Number(doppler);
    if (Number.isFinite(pb)) this.orbitPanBias = Math.max(-0.55, Math.min(0.55, pb));
    if (Number.isFinite(dp)) this.orbitDoppler = Math.max(-0.035, Math.min(0.035, dp));
  }

  setStateListener(cb) {
    this.onStateCallback = cb;
  }

  _notify(eventMessage) {
    if (this.onStateCallback) {
      this.onStateCallback({
        activeHumId: this.activeHumId,
        isTabMuted: this.isTabMuted,
        eventMessage,
      });
    }
  }

  _createCosmicImpulse(ctx, seconds = 3.2, decay = 2.8, damping = 0.84) {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const impulse = ctx.createBuffer(2, length, rate);
    const preDelaySamples = Math.floor(rate * 0.015);

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        if (i < preDelaySamples) {
          data[i] = 0;
          continue;
        }
        const t = (i - preDelaySamples) / (length - preDelaySamples);
        const env =
          Math.pow(1 - t, decay) * Math.min(1, (i - preDelaySamples) / (rate * 0.03));
        const white = Math.random() * 2 - 1;
        lp = lp * damping + white * (1 - damping);
        data[i] = lp * env * 0.55;
      }
    }
    return impulse;
  }

  _canEmitAudio() {
    return Boolean(
      this.ctx &&
        this.ctx.state === 'running' &&
        !this.isUserMuted &&
        !this.isTabMuted &&
        !document.hidden &&
        document.hasFocus(),
    );
  }

  _clearTransientTimers() {
    if (this._doublePingTimer) {
      window.clearTimeout(this._doublePingTimer);
      this._doublePingTimer = null;
    }
    if (this.suspendTimer) {
      window.clearTimeout(this.suspendTimer);
      this.suspendTimer = null;
    }
    if (this._resumeSwellTimer) {
      window.clearTimeout(this._resumeSwellTimer);
      this._resumeSwellTimer = null;
    }
  }

  _disconnectOnEnded(primaryOsc, nodes) {
    primaryOsc.onended = () => {
      for (const n of nodes) {
        try {
          n.disconnect();
        } catch {
          // Ignore already-disconnected nodes
        }
      }
    };
  }

  _ensureContext(allowResume = false) {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 1.0;

      this.limiter = this.ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -6;
      this.limiter.knee.value = 12;
      this.limiter.ratio.value = 12;
      this.limiter.attack.value = 0.003;
      this.limiter.release.value = 0.15;

      this.humFilter = this.ctx.createBiquadFilter();
      this.humFilter.type = 'lowpass';
      this.humFilter.frequency.value = this.filterCutoffHz;
      this.humFilter.Q.value = 0.65;

      // Parallel dry ambient filter (bypasses hall reverb for close/loud radar pings)
      this.humDryFilter = this.ctx.createBiquadFilter();
      this.humDryFilter.type = 'lowpass';
      this.humDryFilter.frequency.value = this.filterCutoffHz;
      this.humDryFilter.Q.value = 0.65;

      this.humMasterGain = this.ctx.createGain();
      this.humMasterGain.gain.value = 0.0;

      this.sfxMasterGain = this.ctx.createGain();
      this.sfxMasterGain.gain.value = this.sfxGainValue;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;

      // 3.2s Dark-Velvet Hall Reverb for ambient background
      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this._createCosmicImpulse(this.ctx, 3.2, 2.8, 0.84);

      const reverbWet = this.ctx.createGain();
      reverbWet.gain.value = 0.62;

      this.humFilter.connect(this.humMasterGain);
      this.humDryFilter.connect(this.humMasterGain);
      this.humFilter.connect(this.reverbNode);
      this.reverbNode.connect(reverbWet);
      reverbWet.connect(this.humMasterGain);

      // 1.1s Short Studio Space Reverb for crisp-yet-spatial SFX
      this.sfxReverbNode = this.ctx.createConvolver();
      this.sfxReverbNode.buffer = this._createCosmicImpulse(this.ctx, 1.1, 3.2, 0.80);

      this.sfxReverbSend = this.ctx.createGain();
      this.sfxReverbSend.gain.value = this.sfxSpaceAmount;

      this.sfxReverbSend.connect(this.sfxReverbNode);
      this.sfxReverbNode.connect(this.sfxMasterGain);

      // Warm Stereo Ping-Pong Delay Bus for ambient soundscapes
      this.delayL = this.ctx.createDelay(1.5);
      this.delayR = this.ctx.createDelay(1.5);
      this.delayL.delayTime.value = 0.38;
      this.delayR.delayTime.value = 0.52;

      const fbL = this.ctx.createGain();
      const fbR = this.ctx.createGain();
      fbL.gain.value = 0.34;
      fbR.gain.value = 0.34;

      const delayDamp = this.ctx.createBiquadFilter();
      delayDamp.type = 'lowpass';
      delayDamp.frequency.value = 950;

      const merger = this.ctx.createChannelMerger(2);
      this.delayOut = this.ctx.createGain();
      this.delayOut.gain.value = 0.42;

      this.delayL.connect(fbL);
      fbL.connect(this.delayR);
      this.delayR.connect(fbR);
      fbR.connect(delayDamp);
      delayDamp.connect(this.delayL);

      this.delayL.connect(merger, 0, 0);
      this.delayR.connect(merger, 0, 1);
      merger.connect(this.delayOut);
      this.delayOut.connect(this.humFilter);

      this.humMasterGain.connect(this.masterGain);
      this.sfxMasterGain.connect(this.masterGain);
      this.masterGain.connect(this.limiter);
      this.limiter.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      this._attachVisibilityListener();
    }

    if (allowResume && this.ctx.state === 'suspended' && !document.hidden && document.hasFocus()) {
      this.resumeIfSuspended();
    }
    return this.ctx;
  }

  resumeIfSuspended() {
    if (!this.ctx || this.isUserMuted || this.isTabMuted || document.hidden || !document.hasFocus()) return;
    if (this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => {
          if (
            !this.ctx ||
            this.ctx.state !== 'running' ||
            this.isUserMuted ||
            this.isTabMuted ||
            document.hidden ||
            !document.hasFocus()
          )
            return;
          const now = this.ctx.currentTime;
          if (this.masterGain) {
            this.masterGain.gain.cancelScheduledValues(now);
            this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
            this.masterGain.gain.linearRampToValueAtTime(1.0, now + 0.35);
          }
          if (this._pendingHumId && !this.activeHumId) {
            const pendingId = this._pendingHumId;
            this._pendingHumId = null;
            this.playHum(pendingId);
            return;
          }
          if (this.humMasterGain && this.activeHumId) {
            this.humMasterGain.gain.cancelScheduledValues(now);
            this.humMasterGain.gain.setValueAtTime(Math.max(0.0001, this.humMasterGain.gain.value), now);
            this.humMasterGain.gain.linearRampToValueAtTime(this.humGainValue, now + 0.6);
          }
        })
        .catch(() => {});
    }
  }

  _attachVisibilityListener() {
    if (this.onVisibilityChange) return;
    this.onVisibilityChange = () => {
      if (!this.tabAutoMute || !this.ctx || !this.humMasterGain) return;
      if (document.hidden || !document.hasFocus()) {
        this._applyTabMute(true, 'Browser tab unfocused -> auto-muted');
      } else if (this.isUserMuted) {
        this.isTabMuted = false;
      } else {
        this._applyTabMute(false, 'Browser tab active -> smoothly restored');
      }
    };
    this._onPageHide = () => {
      this._clearTransientTimers();
      this.isTabMuted = true;
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(0.0001, now);
      }
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    window.addEventListener('blur', this.onVisibilityChange);
    window.addEventListener('focus', this.onVisibilityChange);
    window.addEventListener('pagehide', this._onPageHide, { passive: true });
  }

  _applyTabMute(muted, reason) {
    this._clearTransientTimers();
    this.isTabMuted = Boolean(muted);
    if (!this.ctx || !this.masterGain) {
      this._notify(reason);
      return;
    }

    const now = this.ctx.currentTime;
    if (this.isTabMuted) {
      if (this.ctx.state === 'running') {
        const fadeSec = this.smoothFades ? 0.12 : 0.005;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
        this.masterGain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
        this.suspendTimer = window.setTimeout(() => {
          this.suspendTimer = null;
          if (this.isTabMuted && this.ctx && this.ctx.state === 'running') {
            this.ctx.suspend().catch(() => {});
          }
        }, Math.round(fadeSec * 1000) + 40);
      }
    } else {
      if (this.ctx.state === 'running') {
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
        this.masterGain.gain.linearRampToValueAtTime(1.0, now + 0.35);
        if (this.humMasterGain && this.activeHumId) {
          this.humMasterGain.gain.cancelScheduledValues(now);
          this.humMasterGain.gain.setValueAtTime(Math.max(0.0001, this.humMasterGain.gain.value), now);
          this.humMasterGain.gain.linearRampToValueAtTime(this.humGainValue, now + 0.6);
        }
      } else {
        this.resumeIfSuspended();
      }
      if (this.activeHumId && performance.now() - this.lastSwellAtMs > 4000) {
        this._resumeSwellTimer = window.setTimeout(() => {
          this._resumeSwellTimer = null;
          if (!this._canEmitAudio() || !this.activeHumId) return;
          if (performance.now() - this.lastSwellAtMs <= 4000) return;
          const chords = [
            [130.81, 174.61, 220.0, 261.63],
            [146.83, 196.0, 246.94, 293.66],
            [110.0, 164.81, 220.0, 261.63],
          ];
          this._triggerWarmSwell(this.ctx, chords[Math.floor(Math.random() * chords.length)], {
            duration: 6.8,
            peak: 0.052,
          });
        }, 200);
      }
    }
    this._notify(reason);
  }

  setUserMuted(muted) {
    this.isUserMuted = Boolean(muted);
    this._clearTransientTimers();
    if (!this.ctx || !this.masterGain) {
      this._notify(this.isUserMuted ? 'Sound muted by user' : 'Sound unmuted by user');
      return;
    }
    const now = this.ctx.currentTime;
    if (this.isUserMuted) {
      if (this.ctx.state === 'running') {
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
        this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.08);
        this.suspendTimer = window.setTimeout(() => {
          this.suspendTimer = null;
          if ((this.isUserMuted || this.isTabMuted) && this.ctx && this.ctx.state === 'running') {
            this.ctx.suspend().catch(() => {});
          }
        }, 110);
      }
    } else if (!this.isTabMuted && !document.hidden && document.hasFocus()) {
      if (this.ctx.state === 'running') {
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
        this.masterGain.gain.linearRampToValueAtTime(1.0, now + 0.25);
        if (this.humMasterGain && this.activeHumId) {
          this.humMasterGain.gain.cancelScheduledValues(now);
          this.humMasterGain.gain.setValueAtTime(Math.max(0.0001, this.humMasterGain.gain.value), now);
          this.humMasterGain.gain.linearRampToValueAtTime(this.humGainValue, now + 0.45);
        }
      } else {
        this.resumeIfSuspended();
      }
    }
    this._notify(this.isUserMuted ? 'Sound muted by user' : 'Sound unmuted by user');
  }

  simulateTabBlur(durationMs = 2500) {
    this._ensureContext();
    if (!this.activeHumId) {
      this._notify('Start any soundscape first to hear Tab Auto-Mute');
      return;
    }
    this._applyTabMute(true, 'Simulated tab switch -> fading out...');
    window.setTimeout(() => {
      this._applyTabMute(false, 'Simulated return -> fading back in');
    }, durationMs);
  }

  playHum(id) {
    const preset = HUM_PRESETS.find((h) => h.id === id);
    if (!preset) return;

    const ctx = this._ensureContext();

    if (this.activeHumId === id) {
      this.stopHum();
      return;
    }

    if (ctx.state !== 'running') {
      this._pendingHumId = id;
      return;
    }

    this._pendingHumId = null;
    this._teardownVoicesImmediate();

    this.activeHumId = id;
    this.isTabMuted = false;

    const voiceGroup = this._buildSoundscape(ctx, id);
    this.activeVoices = voiceGroup;

    const now = ctx.currentTime;
    const fadeInTime = this.smoothFades ? 1.2 : 0.005;
    this.humMasterGain.gain.cancelScheduledValues(now);
    this.humMasterGain.gain.setValueAtTime(0.0, now);
    this.humMasterGain.gain.linearRampToValueAtTime(this.humGainValue, now + fadeInTime);

    this._notify(`Playing "${preset.name}" (${preset.key})`);
  }

  stopHum() {
    if (!this.ctx || !this.activeHumId) return;
    const prevVoices = this.activeVoices;
    this.activeHumId = null;
    this.activeVoices = null;

    const now = this.ctx.currentTime;
    const fadeOutTime = this.smoothFades ? 0.4 : 0.005;
    this.humMasterGain.gain.cancelScheduledValues(now);
    this.humMasterGain.gain.setValueAtTime(this.humMasterGain.gain.value, now);
    this.humMasterGain.gain.linearRampToValueAtTime(0.0, now + fadeOutTime);

    if (this.cleanupTimer) window.clearTimeout(this.cleanupTimer);
    this.cleanupTimer = window.setTimeout(() => {
      this._stopVoiceGroup(prevVoices);
    }, fadeOutTime * 1000 + 60);

    this._notify('Soundscape stopped');
  }

  _teardownVoicesImmediate() {
    if (this.cleanupTimer) {
      window.clearTimeout(this.cleanupTimer);
      this.cleanupTimer = null;
    }
    if (this.activeVoices) {
      this._stopVoiceGroup(this.activeVoices);
      this.activeVoices = null;
    }
    this.activeHumId = null;
  }

  _stopVoiceGroup(group) {
    this._clearTransientTimers();
    if (this._swellTimer) {
      window.clearInterval(this._swellTimer);
      this._swellTimer = null;
    }
    if (this._radarTimer) {
      window.clearTimeout(this._radarTimer);
      this._radarTimer = null;
    }
    if (!group) return;
    group.timers?.forEach((t) => {
      window.clearInterval(t);
      window.clearTimeout(t);
    });
    group.nodes.forEach((n) => {
      try {
        if (typeof n.stop === 'function') n.stop();
      } catch {
        // Ignore already-stopped nodes
      }
      try {
        n.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    });
  }

  _createAirNoiseBuffer(ctx, seconds = 5) {
    const bufferSize = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const out = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + w * 0.099046;
        b1 = 0.96300 * b1 + w * 0.296516;
        b2 = 0.57000 * b2 + w * 1.052691;
        out[i] = (b0 + b1 + b2 + w * 0.1848) * 0.018;
      }
    }
    return buffer;
  }

  _attachCabinAir(ctx, nodes, { centerHz = 440, gainLevel = 0.22 } = {}) {
    const airSrc = ctx.createBufferSource();
    airSrc.buffer = this._createAirNoiseBuffer(ctx, 5);
    airSrc.loop = true;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 240;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = centerHz;
    bp.Q.value = 1.0;

    const airGain = ctx.createGain();
    airGain.gain.value = gainLevel;

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.085;
    lfoGain.gain.value = 130;
    lfo.connect(lfoGain);
    lfoGain.connect(bp.frequency);

    airSrc.connect(hp);
    hp.connect(bp);
    bp.connect(airGain);
    airGain.connect(this.humFilter);

    airSrc.start();
    lfo.start();
    nodes.push(airSrc, hp, bp, airGain, lfo, lfoGain);
  }

  _triggerRadarPing(ctx, freq, { distance = 0.5, pan = 0, warmthMix = 0.25, baseDuration = 0.24, isDouble = false } = {}) {
    if (!this._canEmitAudio() || !this.activeHumId) return;
    const now = ctx.currentTime;
    const d = Math.min(1, Math.max(0, distance));
    const finalPan = Math.max(-0.92, Math.min(0.92, pan + (this.orbitPanBias || 0)));
    const shiftedFreq = freq * (1 + (this.orbitDoppler || 0));

    // Closer/louder pings have less reverb; distant/quieter pings have more reverb (+8% louder overall)
    const dryPeak = (0.175 - d * 0.10) * 1.08; // 0.189 (close/loud) -> 0.081 (far/quiet)
    const reverbAmount = 0.10 + d * 0.44; // 10% (loud) -> 54% (quiet)
    const delayAmount = 0.06 + d * 0.28; // Tighter close pings so delay never mimics/blurs double pings
    const filterHz = 820 - d * 280;
    const duration = baseDuration + d * 0.14; // Crisp envelope so closer double pings stay cleanly separated

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(shiftedFreq, now);

    const warmth = ctx.createOscillator();
    warmth.type = 'triangle';
    warmth.frequency.setValueAtTime(shiftedFreq, now);
    const warmTrim = ctx.createGain();
    warmTrim.gain.value = warmthMix;

    const vFilter = ctx.createBiquadFilter();
    vFilter.type = 'lowpass';
    vFilter.frequency.setValueAtTime(filterHz, now);
    vFilter.frequency.exponentialRampToValueAtTime(Math.max(180, filterHz * 0.42), now + duration);
    vFilter.Q.value = 0.7;

    const vGain = ctx.createGain();
    vGain.gain.setValueAtTime(0.0001, now);
    vGain.gain.linearRampToValueAtTime(dryPeak, now + 0.008);
    vGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(finalPan, now);

    osc.connect(vFilter);
    warmth.connect(warmTrim);
    warmTrim.connect(vFilter);
    vFilter.connect(vGain);
    vGain.connect(panner);

    // Dry path (tight, bypasses hall reverb)
    panner.connect(this.humDryFilter);

    // Distance-scaled reverb send
    const rSend = ctx.createGain();
    rSend.gain.setValueAtTime(reverbAmount, now);
    panner.connect(rSend);
    rSend.connect(this.reverbNode);

    const voiceNodes = [osc, warmth, warmTrim, vFilter, vGain, panner, rSend];

    // Distance-scaled stereo delay send
    if (this.delayL) {
      const dSend = ctx.createGain();
      dSend.gain.setValueAtTime(delayAmount, now);
      panner.connect(dSend);
      dSend.connect(finalPan < 0 ? this.delayL : this.delayR);
      voiceNodes.push(dSend);
    }

    this._disconnectOnEnded(osc, voiceNodes);
    osc.start(now);
    warmth.start(now);
    osc.stop(now + duration + 0.05);
    warmth.stop(now + duration + 0.05);

    window.dispatchEvent(
      new CustomEvent('astro:radar-ping', {
        detail: { freqHz: shiftedFreq, distance: d, pan: finalPan, isDouble: Boolean(isDouble) },
      }),
    );
  }

  _triggerWarmSwell(ctx, freqs, { duration = 6.2, peak = 0.08 } = {}) {
    if (!this._canEmitAudio() || !this.activeHumId) return;
    this.lastSwellAtMs = performance.now();
    const now = ctx.currentTime;

    freqs.forEach((f, idx) => {
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const g = ctx.createGain();
      const panner = ctx.createStereoPanner();

      oscA.type = 'sine';
      oscA.frequency.setValueAtTime(f, now);
      oscA.detune.setValueAtTime(-4, now);

      oscB.type = 'triangle';
      oscB.frequency.setValueAtTime(f, now);
      oscB.detune.setValueAtTime(4, now);

      const triTrim = ctx.createGain();
      triTrim.gain.value = 0.32;

      const pan = freqs.length > 1 ? (idx / (freqs.length - 1)) * 1.2 - 0.6 : 0;
      panner.pan.setValueAtTime(pan, now);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + duration * 0.45);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      oscA.connect(g);
      oscB.connect(triTrim);
      triTrim.connect(g);
      g.connect(panner);
      panner.connect(this.humFilter);

      this._disconnectOnEnded(oscA, [oscA, oscB, triTrim, g, panner]);
      oscA.start(now);
      oscB.start(now);
      oscA.stop(now + duration + 0.08);
      oscB.stop(now + duration + 0.08);
    });
  }

  _buildSoundscape(ctx, id) {
    const nodes = [];
    const timers = [];

    if (id === 'nebula-air-fusion') {
      // Finalized Ambient Soundscape: Warm Cabin Air + Lower/20%-Quieter Nebula Swells + Random Single/Double Radar Pings
      this._attachCabinAir(ctx, nodes, { centerHz: 430, gainLevel: 0.24 });

      // Lower register chord voicings (110-293 Hz) and 20% quieter peak (0.052 vs 0.065)
      const chords = [
        [130.81, 174.61, 220.0, 261.63], // Fmaj/C3
        [146.83, 196.0, 246.94, 293.66], // G6/D3
        [110.0, 164.81, 220.0, 261.63],  // Am7/A2
      ];
      const radarNotes = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0];
      let cIdx = 0;

      const playSwell = () => {
        if (this.activeHumId !== id || !this._canEmitAudio()) return;
        if (performance.now() - this.lastSwellAtMs < 3500) return;
        this._triggerWarmSwell(ctx, chords[cIdx % chords.length], {
          duration: 6.8,
          peak: 0.052,
        });
        cIdx += 1;
      };
      if (this._canEmitAudio()) playSwell();
      this._swellTimer = window.setInterval(playSwell, 4900);

      // True random radar: first event at 1.1s, then irregular 2.4s-6.2s spacing
      let pingCount = 0;
      const fireRadarEvent = () => {
        this._radarTimer = null;
        if (this.activeHumId !== id) return;
        const nextWait = 2400 + Math.random() * 3800;
        this._radarTimer = window.setTimeout(fireRadarEvent, nextWait);

        if (!this._canEmitAudio()) return;

        pingCount += 1;
        const distance = Math.random(); // 0 = loud/tight, 1 = quiet/reverbed
        const pan = (Math.random() - 0.5) * 1.15;
        const idx1 = Math.floor(Math.random() * radarNotes.length);
        const f1 = radarNotes[idx1];
        const isDouble = pingCount === 3 || (pingCount > 3 && Math.random() < 0.28);
        const revPct = Math.round((0.10 + distance * 0.44) * 100);
        const distLabel = distance < 0.35 ? 'close' : distance > 0.7 ? 'far' : 'mid';

        this._triggerRadarPing(ctx, f1, { distance, pan, isDouble: false });

        if (isDouble) {
          const gapMs = 158 + Math.random() * 80; // 66% of 240-360ms -> 158-238ms
          const shift = Math.random() < 0.5 ? 1 : 2;
          const idx2 = (idx1 + shift) % radarNotes.length; // Always a distinct pitch
          const f2 = radarNotes[idx2];
          const d2 = Math.min(0.85, distance + 0.08);
          this._notify(`Radar: DOUBLE ping · ${distLabel} (${revPct}% rev)`);
          this._doublePingTimer = window.setTimeout(() => {
            this._doublePingTimer = null;
            if (this.activeHumId !== id || !this._canEmitAudio()) return;
            this._triggerRadarPing(ctx, f2, {
              distance: d2,
              pan: Math.max(-0.8, Math.min(0.8, pan + (Math.random() - 0.5) * 0.3)),
              isDouble: true,
            });
          }, gapMs);
        } else {
          this._notify(`Radar: single ping · ${distLabel} (${revPct}% rev)`);
        }
      };

      this._radarTimer = window.setTimeout(fireRadarEvent, 1100);
    }

    return { nodes, timers };
  }

  // ============================================================================
  //  TRICK 1: HALF-SPACE BALANCED SFX (CRISP ATTACK + SHORT 1.1s SPACE TAIL)
  // ============================================================================

  _getCurrentPreset() {
    return HUM_PRESETS.find((h) => h.id === this.activeHumId) || HUM_PRESETS[0];
  }

  _nextScaleNote() {
    const preset = this._getCurrentPreset();
    const idx = this.noteCursor % preset.scaleNotesHz.length;
    this.noteCursor += 1;
    return {
      freq: preset.scaleNotesHz[idx],
      name: preset.scaleNoteNames[idx],
      key: preset.key,
    };
  }

  _connectSfxOutput(node, useSpace = true) {
    node.connect(this.sfxMasterGain);
    if (useSpace && this.harmonicLock && this.sfxReverbSend) {
      node.connect(this.sfxReverbSend);
    }
  }

  _withRunningContext(fn) {
    if (document.hidden || !document.hasFocus()) return null;
    const ctx = this._ensureContext(true);
    if (ctx.state === 'running' && !this.isTabMuted) {
      return fn(ctx);
    }
    this._pendingGestureSfx = fn;
    ctx
      .resume()
      .then(() => {
        const pending = this._pendingGestureSfx;
        this._pendingGestureSfx = null;
        if (pending && this._canEmitAudio()) {
          pending(this.ctx);
        }
      })
      .catch(() => {});
    return null;
  }

  playPlanet() {
    return this._withRunningContext((ctx) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const gain = ctx.createGain();

      if (this.harmonicLock) {
        const n = this._nextScaleNote();
        // Instant 4ms attack -> 250ms warm decay + short 1.1s space reverb tail
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.freq, now);

        sub.type = 'triangle';
        sub.frequency.setValueAtTime(n.freq * 0.5, now);

        const subGain = ctx.createGain();
        subGain.gain.value = 0.28;

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.42, now + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

        osc.connect(gain);
        sub.connect(subGain);
        subGain.connect(gain);
        this._connectSfxOutput(gain, true);
        this._disconnectOnEnded(osc, [osc, sub, subGain, gain]);

        osc.start(now);
        sub.start(now);
        osc.stop(now + 0.27);
        sub.stop(now + 0.27);
        return {
          label: 'Planet Chime (Half Space)',
          noteInfo: `${n.name} (${n.key})`,
          freqHz: n.freq.toFixed(1),
        };
      }

      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.06);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.4, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
      osc.connect(gain);
      this._connectSfxOutput(gain, false);
      this._disconnectOnEnded(osc, [osc, gain]);
      osc.start(now);
      osc.stop(now + 0.08);
      return { label: 'Planet Ping (Untuned)', noteInfo: 'Raw 520->780 Hz', freqHz: '520 -> 780' };
    });
  }

  playTick() {
    return this._withRunningContext((ctx) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      if (this.harmonicLock) {
        const preset = this._getCurrentPreset();
        const f1 = preset.scaleNotesHz[2] || 392.0;
        const f2 = f1 * 0.78;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f1, now);
        osc.frequency.exponentialRampToValueAtTime(f2, now + 0.04);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.42, now + 0.003);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

        osc.connect(gain);
        this._connectSfxOutput(gain, true);
        this._disconnectOnEnded(osc, [osc, gain]);
        osc.start(now);
        osc.stop(now + 0.065);
        return {
          label: 'UI Pop (Half Space)',
          noteInfo: `${preset.key} Balanced`,
          freqHz: `${f1.toFixed(0)} -> ${f2.toFixed(0)}`,
        };
      }

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(720, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.02);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.4, now + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
      osc.connect(gain);
      this._connectSfxOutput(gain, false);
      this._disconnectOnEnded(osc, [osc, gain]);
      osc.start(now);
      osc.stop(now + 0.032);
      return { label: 'Nav / Tab Tick (Untuned)', noteInfo: 'Raw 720->420 Hz', freqHz: '720 -> 420' };
    });
  }

  playTerminal() {
    return this._withRunningContext((ctx) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      if (this.harmonicLock) {
        const preset = this._getCurrentPreset();
        const f1 = preset.scaleNotesHz[0];
        const f2 = preset.scaleNotesHz[3] || f1 * 1.5;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f1, now);
        osc.frequency.setValueAtTime(f2, now + 0.032);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.38, now + 0.003);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

        osc.connect(gain);
        this._connectSfxOutput(gain, true);
        this._disconnectOnEnded(osc, [osc, gain]);
        osc.start(now);
        osc.stop(now + 0.095);
        return {
          label: 'SER Dual-Blip (Half Space)',
          noteInfo: `${preset.key} Crisp`,
          freqHz: `${f1.toFixed(0)} / ${f2.toFixed(0)}`,
        };
      }

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.015);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.38, now + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
      osc.connect(gain);
      this._connectSfxOutput(gain, false);
      this._disconnectOnEnded(osc, [osc, gain]);
      osc.start(now);
      osc.stop(now + 0.026);
      return { label: 'SER Terminal (Untuned)', noteInfo: 'Raw 980->640 Hz', freqHz: '980 -> 640' };
    });
  }

  playHover() {
    if (!this._canEmitAudio()) return null;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const preset = this._getCurrentPreset();
    const freq = this.harmonicLock
      ? preset.scaleNotesHz[this.noteCursor % preset.scaleNotesHz.length]
      : 680;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);

    osc.connect(gain);
    this._connectSfxOutput(gain, true);
    this._disconnectOnEnded(osc, [osc, gain]);
    osc.start(now);
    osc.stop(now + 0.05);
    return {
      label: this.harmonicLock ? 'Hover Glass Tick (Half Space)' : 'Hover Tick (Untuned)',
      noteInfo: this.harmonicLock ? `${preset.key} Mid` : 'Raw 680 Hz',
      freqHz: freq.toFixed(1),
    };
  }

  playTransition() {
    return this._withRunningContext((ctx) => {
      const now = ctx.currentTime;
      const preset = this._getCurrentPreset();
      const fStart = this.harmonicLock ? preset.scaleNotesHz[3] || 392 : 420;
      const fEnd = this.harmonicLock ? preset.scaleNotesHz[0] * 0.75 : 220;

      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(fStart, now);
      osc.frequency.exponentialRampToValueAtTime(fEnd, now + 0.145);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(980, now);
      filter.frequency.exponentialRampToValueAtTime(340, now + 0.145);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.34, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.155);

      osc.connect(filter);
      filter.connect(gain);
      this._connectSfxOutput(gain, true);
      this._disconnectOnEnded(osc, [osc, filter, gain]);
      osc.start(now);
      osc.stop(now + 0.165);
      return {
        label: 'Drawer Drop (Half Space)',
        noteInfo: this.harmonicLock ? `${preset.key} Settle` : 'Raw Settle',
        freqHz: `${fStart.toFixed(0)} -> ${fEnd.toFixed(0)}`,
      };
    });
  }

  // ============================================================================
  //  TRICKS 2 & 3: SPACE TAIL, FADES, TAB AUTO-MUTE, GAIN & FILTER
  // ============================================================================

  setHarmonicLock(enabled) {
    this.harmonicLock = Boolean(enabled);
  }

  setSfxSpaceAmount(amount) {
    this.sfxSpaceAmount = Number(amount);
    if (this.ctx && this.sfxReverbSend) {
      this.sfxReverbSend.gain.setTargetAtTime(this.sfxSpaceAmount, this.ctx.currentTime, 0.03);
    }
  }

  setSmoothFades(enabled) {
    this.smoothFades = Boolean(enabled);
  }

  setTabAutoMute(enabled) {
    this.tabAutoMute = Boolean(enabled);
  }

  setHumGain(linearGain) {
    this.humGainValue = linearGain;
    if (this.ctx && this.humMasterGain && this.activeHumId && !this.isTabMuted) {
      this.humMasterGain.gain.setTargetAtTime(linearGain, this.ctx.currentTime, 0.06);
    }
  }

  setSfxGain(linearGain) {
    this.sfxGainValue = linearGain;
    if (this.ctx && this.sfxMasterGain) {
      this.sfxMasterGain.gain.setTargetAtTime(linearGain, this.ctx.currentTime, 0.03);
    }
  }

  setSectionFilter(cutoffHz) {
    this.filterCutoffHz = cutoffHz;
    if (this.ctx && this.humFilter) {
      this.humFilter.frequency.setTargetAtTime(cutoffHz, this.ctx.currentTime, 0.18);
    }
    if (this.ctx && this.humDryFilter) {
      this.humDryFilter.frequency.setTargetAtTime(cutoffHz, this.ctx.currentTime, 0.18);
    }
  }

  getAnalyserData(targetArray) {
    if (!this.analyser) return false;
    this.analyser.getByteTimeDomainData(targetArray);
    return true;
  }
}
