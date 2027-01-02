// Regenerate the local mono PCM effects with node tools/make-effects.cjs.
const fs = require('node:fs');
const path = require('node:path');
const dir = path.join(__dirname, '../web/audio');
fs.mkdirSync(dir, { recursive: true });
const rate = 44100;
const { min, sin, exp, PI, tanh } = Math;
const tone = (cycles) => sin(2 * PI * cycles);
const envelope = (t, length, decay) =>
  t < 0 || t >= length ? 0 : min(1, t / 0.006, (length - t) / 0.04) * exp(-decay * t);

function render(name, duration, synth) {
  const count = Math.round(rate * duration);
  const wav = Buffer.alloc(44 + count * 2);
  wav.write('RIFF');
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(count * 2, 40);
  let seed = 4837,
    mid = 0,
    low = 0;
  for (let i = 0; i < count; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const noise = seed / 2147483648 - 1;
    mid += 0.23 * (noise - mid);
    low += 0.045 * (noise - low);
    const sample = synth(i / rate, mid, low);
    wav.writeInt16LE(Math.round(32767 * sample), 44 + i * 2);
  }
  fs.writeFileSync(path.join(dir, name + '.wav'), wav);
}

// Two separated radar returns for the sound check. Shorter sweeps for controls.
const ping = (t) => envelope(t, 0.48, 2.4) * (0.29 * tone(730 * t) + 0.045 * tone(1460 * t));
render('test', 1.13, (t) => ping(t) + ping(t - 0.65));
render(
  'click',
  0.19,
  (t, mid) => envelope(t, 0.19, 16) * (0.21 * tone(890 * t - 980 * t * t) + 0.12 * mid * exp(-62 * t))
);
render(
  'ready',
  0.39,
  (t) => envelope(t, 0.39, 5) * (0.22 * tone(550 * t + 810 * t * t) + 0.04 * tone(1100 * t + 1620 * t * t))
);
render(
  'alert',
  0.56,
  (t) => envelope(t, 0.56, 2.5) * (0.19 * tone(600 * t - 315 * t * t) + 0.07 * tone(615 * t - 315 * t * t))
);

// Radio squelch and a scanner sweep, followed by the confirmation ping.
render(
  'deploy',
  1.12,
  (t, mid, low) =>
    envelope(t, 0.55, 7) * (0.22 * mid + 0.5 * low) +
    envelope(t, 0.8, 2.8) * (0.14 * tone(170 * t + 310 * t * t) + 0.075 * tone(340 * t + 620 * t * t)) +
    0.75 * ping(t - 0.64)
);
render(
  'shot',
  0.33,
  (t, mid, low) =>
    envelope(t, 0.33, 10) * 0.22 * tanh(4 * mid * exp(-13 * t) + 5 * low + tone(92 * t - 55 * t * t))
);
render(
  'boom',
  0.95,
  (t, mid, low) =>
    envelope(t, 0.95, 3.8) * 0.3 * tanh(3 * mid * exp(-8 * t) + 7 * low + tone(108 * t - 40 * t * t))
);

// Harbor horn and water wash, a sonar return, deck guns and torpedo cavitation.
render(
  'launch',
  0.86,
  (t, mid, low) =>
    envelope(t, 0.62, 1.7) *
      Math.min(1, t * 15) *
      (0.17 * tone(174 * t) + 0.1 * tone(351 * t) + 0.05 * tone(519 * t)) +
    envelope(t, 0.86, 2) * (0.18 * mid + 0.38 * low)
);
const echo = (t) => envelope(t, 0.57, 6.4) * (0.23 * tone(1080 * t + 18 * t * t) + 0.05 * tone(2160 * t));
render('sonar', 0.95, (t) => echo(t) + 0.32 * echo(t - 0.28) + 0.12 * echo(t - 0.38));
render(
  'salvo',
  0.79,
  (t, mid, low) =>
    envelope(t, 0.79, 4.3) *
    0.34 *
    tanh(
      6 * mid * exp(-19 * t) + 5 * low + 1.4 * tone(69 * t - 21 * t * t) + 0.7 * tone(123 * t - 36 * t * t)
    )
);
render(
  'torpedo',
  0.52,
  (t, mid, low) =>
    envelope(t, 0.52, 3) * (0.14 * tone(410 * t - 307 * t * t) + 0.4 * low + 0.14 * mid * (1 + tone(37 * t)))
);
