const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function load({ blockFirstPlay = false } = {}) {
  const played = [];
  class Audio {
    constructor(src) {
      this.src = src;
      this.paused = true;
    }
    play() {
      if (blockFirstPlay) {
        blockFirstPlay = false;
        return Promise.reject(new Error('Playback blocked'));
      }
      this.paused = false;
      played.push(this);
      return Promise.resolve();
    }
    pause() {
      this.paused = true;
    }
  }
  const window = {};
  const source = fs.readFileSync(path.join(__dirname, '../web/audio.js'), 'utf8');
  vm.runInNewContext(source, { window, Audio, performance: { now: () => 0 } });
  return { effects: window.Effects, played };
}

test('the first click plays immediately, mute pauses every effect and unmute restores playback', async () => {
  const { effects, played } = load();
  const first = effects.play('click');
  assert.equal(played[0].src, 'audio/click.wav');
  assert.equal(await first, true);
  await effects.play('test');
  effects.setMuted(true);
  assert.ok(played.every((player) => player.paused));
  assert.equal(await effects.play('alert'), false);
  effects.setMuted(false);
  assert.equal(await effects.play('deploy'), true);
  assert.deepEqual(
    played.map((p) => p.src),
    ['audio/click.wav', 'audio/test.wav', 'audio/deploy.wav']
  );
});

test('unmuting restarts the two-ping sound check from the beginning', async () => {
  const { effects, played } = load();
  await effects.play('test');
  played[0].currentTime = 0.7;
  effects.setMuted(true);
  effects.setMuted(false);
  assert.equal(await effects.play('test'), true);
  assert.equal(played[1].src, 'audio/test.wav');
  assert.equal(played[1].currentTime, 0);
  assert.equal(played[1].paused, false);
});

test('a blocked browser sound check can be retried', async () => {
  const { effects, played } = load({ blockFirstPlay: true });
  assert.equal(await effects.play('test'), false);
  assert.equal(await effects.play('test'), true);
  assert.equal(played[0].src, 'audio/test.wav');
});

test('browser playback handles the first shot and limits simultaneous gunfire', async () => {
  const { effects, played } = load();
  await effects.play('shot');
  await effects.play('shot');
  await effects.play('boom');
  assert.deepEqual(
    played.map((p) => p.src),
    ['audio/shot.wav', 'audio/boom.wav']
  );
});

test('bundled effects have audible PCM samples and the sound check has two distinct pulses', () => {
  for (const name of [
    'click',
    'test',
    'deploy',
    'shot',
    'boom',
    'ready',
    'alert',
    'sonar',
    'torpedo',
    'launch',
    'salvo',
  ]) {
    const wav = fs.readFileSync(path.join(__dirname, '../web/audio', name + '.wav'));
    assert.equal(wav.toString('ascii', 8, 12), 'WAVE');
    assert.equal(wav.readUInt16LE(22), 1);
    assert.equal(wav.readUInt16LE(34), 16);
    const rate = wav.readUInt32LE(24);
    const samples = new Int16Array(wav.buffer, wav.byteOffset + 44, (wav.length - 44) / 2);
    const rms = (s) => Math.sqrt(s.reduce((sum, v) => sum + (v / 32768) ** 2, 0) / s.length);
    assert.ok(samples.length >= rate * 0.15 && rms(samples) > 0.02, name);
    if (name === 'test') {
      assert.ok(rms(samples.slice(0, rate * 0.4)) > 0.08);
      assert.equal(rms(samples.slice(rate * 0.5, rate * 0.6)), 0);
      assert.ok(rms(samples.slice(rate * 0.65)) > 0.08);
    }
  }
});

test('naval effects use the bundled WAV files and simultaneous contacts share a single ping', async () => {
  const names = ['salvo', 'torpedo', 'launch', 'sonar'];
  const { effects, played } = load();
  for (const name of [...names, 'sonar']) await effects.play(name);
  assert.deepEqual(
    played.map((player) => player.src),
    names.map((name) => 'audio/' + name + '.wav')
  );
});
