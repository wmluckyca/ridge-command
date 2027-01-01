(function () {
  'use strict';
  const native = window.webkit?.messageHandlers?.gameAudio;
  const players = new Map();
  const last = { shot: -Infinity, boom: -Infinity };
  let muted = false;

  async function play(name) {
    if (muted) return false;
    if (name === 'shot' || name === 'boom') {
      const now = performance.now();
      if (now - last[name] < (name === 'shot' ? 85 : 200)) return false;
      last[name] = now;
    }
    if (native) {
      try {
        if (await native.postMessage(name)) return true;
      } catch {
        // A missing or unavailable native player can use the browser path.
      }
      if (muted) return false;
    }
    try {
      // Start inside the click handler, including on the first interaction.
      const pool = players.get(name) || [];
      let player = pool.find((p) => p.paused || p.ended);
      if (!player) {
        const limit = name === 'shot' || name === 'boom' ? 4 : 1;
        player = pool.length < limit ? new Audio('audio/' + name + '.wav') : pool.shift();
        pool.push(player);
        players.set(name, pool);
      }
      player.currentTime = 0;
      await player.play();
      return true;
    } catch {
      return false;
    }
  }
  function setMuted(value) {
    muted = value;
    if (muted) {
      native?.postMessage('stop').catch(() => {});
      for (const pool of players.values()) for (const player of pool) player.pause();
    }
  }
  window.Effects = {
    play,
    setMuted,
    get muted() {
      return muted;
    },
  };
})();
