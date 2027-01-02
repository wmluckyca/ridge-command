const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function load(postMessage) {
  const played = [];
  class Audio {
    constructor(src) {
      this.src = src;
    }
    play() {
      this.paused = false;
      played.push(this);
      return Promise.resolve();
    }
    pause() {
      this.paused = true;
    }
  }
  const window = postMessage ? { webkit: { messageHandlers: { gameAudio: { postMessage } } } } : {};
  const source = fs.readFileSync(path.join(__dirname, '../web/audio.js'), 'utf8');
  vm.runInNewContext(source, { window, Audio, performance: { now: () => 0 } });
  return { effects: window.Effects, played };
}

test('the first click and test use Mac playback immediately, mute stops active effects', async () => {
  const actions = [];
  const { effects, played } = load(async (name) => {
    actions.push(name);
    return true;
  });
  await effects.play('click');
  await effects.play('test');
  effects.setMuted(true);
  await effects.play('alert');
  effects.setMuted(false);
  await effects.play('deploy');
  assert.deepEqual(actions, ['click', 'test', 'stop', 'deploy']);
  assert.equal(played.length, 0);
});

test('a rejected native play falls back to the bundled wave and respects mute', async () => {
  const { effects, played } = load(async () => {
    throw new Error('No native player');
  });
  assert.equal(await effects.play('test'), true);
  assert.equal(played[0].src, 'audio/test.wav');
  effects.setMuted(true);
  assert.equal(played[0].paused, true);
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

test('naval effects play through both audio paths and simultaneous contacts share a single ping', async () => {
  const names = ['salvo', 'torpedo', 'launch', 'sonar'];
  const actions = [];
  const mac = load(async (name) => {
    actions.push(name);
    return true;
  });
  const browser = load();
  for (const name of [...names, 'sonar']) {
    await mac.effects.play(name);
    await browser.effects.play(name);
  }
  assert.deepEqual(actions, names);
  assert.deepEqual(
    browser.played.map((player) => player.src),
    names.map((name) => 'audio/' + name + '.wav')
  );
});
