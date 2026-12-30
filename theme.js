(function void2() {
  const S = window.Spicetify;
  if (!S?.Player?.origin || !S?.Platform?.History || !document.querySelector('.Root__main-view')) return setTimeout(void2, 300);
  if (document.getElementById('v-dock')) return;
  const P = S.Player, H = S.Platform.History, B = document.body;
  const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const I = {
    home:'M3 11l9-8 9 8v10h-6v-6H9v6H3z', search:'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4',
    lib:'M4 4v16M9 4v16M14 4l6 16', heart:'M12 20S4 15 4 9a4 4 0 018-1 4 4 0 018 1c0 6-8 11-8 11z',
    queue:'M4 6h16M4 12h16M4 18h10', prev:'M19 5L8 12l11 7zM5 5v14', next:'M5 5l11 7-11 7zM19 5v14',
    play:'M8 5l11 7-11 7z', pause:'M8 5v14M16 5v14',
    shuffle:'M3 6h4l10 12h4M3 18h4L17 6h4', repeat:'M4 11V7h16l-3-3M20 13v4H4l3 3'
  };
  const el = (id, html) => { const e = document.createElement('div'); e.id = id; e.innerHTML = html; B.appendChild(e); return e; };
  el('v-bg', '');
  const btn = (a, t) => `<button data-a="${a}" title="${t}" aria-label="${t}">${ic(I[a])}</button>`;
  const dock = el('v-dock', btn('home','Home')+btn('search','Search')+btn('lib','Library')+btn('heart','Liked Songs')+btn('queue','Queue'));
  const pl = el('v-player', `<div id="v-art"></div><div id="v-meta"><b></b><span></span></div>
    <div id="v-mid"><div id="v-btns">${btn('shuffle','Shuffle')}${btn('prev','Previous')}${btn('play','Play / pause')}${btn('next','Next')}${btn('repeat','Repeat')}</div>
    <div id="v-seek"><i></i><input type="range" max="1000" value="0" aria-label="Seek"><i></i></div></div>
    <input id="v-vol" type="range" max="100" aria-label="Volume">`);
  const act = {
    home:() => H.push('/'), search:() => H.push('/search'), heart:() => H.push('/collection/tracks'), queue:() => H.push('/queue'),
    lib:() => B.classList.toggle('v-drawer'),
    prev:() => P.back(), next:() => P.next(), play:() => P.togglePlay(), shuffle:() => P.toggleShuffle(), repeat:() => P.toggleRepeat()
  };
  [dock, pl].forEach(r => r.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a !== 'lib') B.classList.remove('v-drawer');
    act[b.dataset.a]?.();
  }));
  H.listen?.(() => B.classList.remove('v-drawer'));
  const q = s => pl.querySelector(s), seek = q('#v-seek input'), vol = q('#v-vol'), T = pl.querySelectorAll('#v-seek i');
  let drag = false, hold = 0, volHold = 0, volTimer = null, raw = -1, stamp = 0;
  const fill = () => {
    seek.style.setProperty('--p', seek.value / 10 + '%');
    vol.style.setProperty('--p', vol.value + '%');
  };
  seek.step = 'any';
  seek.oninput = () => { drag = true; fill(); };
  seek.onchange = () => { P.seek(Math.round(seek.value / 1000 * P.getDuration())); drag = false; hold = performance.now() + 700; };
  // throttle: at most one volume command per 80ms, always ending on the final value
  vol.oninput = () => {
    fill(); volHold = performance.now() + 700;
    if (!volTimer) volTimer = setTimeout(() => { volTimer = null; P.setVolume(vol.value / 100); }, 80);
  };
  (function frame() {
    requestAnimationFrame(frame);
    const now = performance.now(), r = P.getProgress() || 0, n = P.getDuration() || 1;
    if (r !== raw) { raw = r; stamp = now; }
    if (!drag && now > hold) seek.value = Math.min(1000, (r + (P.isPlaying() ? Math.min(now - stamp, 1000) : 0)) / n * 1000);
    fill();
  })();
  const fmt = ms => { const s = Math.floor((ms || 0) / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  let last = null, playing = null;
  function tick() {
    const d = P.data?.item, m = d?.metadata || {};
    if (d?.uri !== last) {
      last = d?.uri;
      let u = m.image_xlarge_url || m.image_url || '';
      u = u.replace('spotify:image:', 'https://i.scdn.co/image/');
      const bg = u ? `url("${u}")` : 'none';
      q('#v-art').style.backgroundImage = bg;
      document.getElementById('v-bg').style.backgroundImage = bg;
      q('#v-meta b').textContent = m.title || 'Nothing playing';
      q('#v-meta span').textContent = m.artist_name || '';
    }
    const on = !!P.isPlaying();
    if (on !== playing) {
      playing = on;
      pl.classList.toggle('on', on);
      q('[data-a=play]').innerHTML = ic(on ? I.pause : I.play);
    }
    q('[data-a=shuffle]').classList.toggle('lit', !!P.getShuffle());
    q('[data-a=repeat]').classList.toggle('lit', P.getRepeat() > 0);
    const p = P.getProgress() || 0, n = P.getDuration() || 1;
    T[0].textContent = fmt(p); T[1].textContent = fmt(n > 1 ? n : 0);
    if (performance.now() > volHold) vol.value = (P.getVolume() || 0) * 100;
  }
  setInterval(tick, 250); tick();
  B.classList.add('v-on');
  document.addEventListener('keydown', e => {
    if (e.ctrlKey && e.shiftKey && e.code === 'KeyU') B.classList.toggle('v-on');
    if (e.key === 'Escape') B.classList.remove('v-drawer');
  });
})();

/* ===== lyrics + extra animations ===== */
(function voidLyrics() {
  const S = window.Spicetify, pl = document.getElementById('v-player');
  if (!pl || !S?.Player) return setTimeout(voidLyrics, 300);
  if (document.getElementById('v-lyrics')) return;
  const P = S.Player, B = document.body;
  const b = document.createElement('button');
  b.id = 'v-lybtn'; b.title = 'Lyrics'; b.setAttribute('aria-label', 'Lyrics');
  b.innerHTML = '<span>Lyrics</span>';
  pl.insertBefore(b, pl.querySelector('#v-vol'));
  const eq = document.createElement('div');
  eq.id = 'v-eq'; eq.innerHTML = '<i></i><i></i><i></i><i></i>';
  pl.querySelector('#v-meta').appendChild(eq);
  const L = document.createElement('div');
  L.id = 'v-lyrics';
  L.innerHTML = '<button id="v-lyclose" aria-label="Close lyrics">✕</button><div id="v-lines"></div>';
  B.appendChild(L);
  const box = L.querySelector('#v-lines');
  let uri = null, lines = [], synced = false, cur = -1, req = 0, userScroll = 0, failed = false;
  const limit = (pr, ms) => Promise.race([pr, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);

  async function fromSpotify(id) {
    const r = await limit(S.CosmosAsync.get(`https://spclient.wg.spotify.com/color-lyrics/v2/track/${id}?format=json&vocalRemoval=false&market=from_token`), 6000);
    const ls = r?.lyrics?.lines;
    if (!ls?.length) throw 0;
    return { synced: r.lyrics.syncType === 'LINE_SYNCED', lines: ls.map(l => ({ t: +l.startTimeMs, s: l.words || '♪' })) };
  }
  async function fromLrclib(m) {
    const q = new URLSearchParams({ track_name: m.title || '', artist_name: m.artist_name || '' });
    const r = await fetch('https://lrclib.net/api/search?' + q, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw 0;
    const all = await r.json(), d = (+m.duration || P.getDuration()) / 1000;
    const ok = all.filter(x => !d || Math.abs(x.duration - d) < 5).sort((x, y) => Math.abs(x.duration - d) - Math.abs(y.duration - d));
    const hit = ok.find(x => x.syncedLyrics) || ok.find(x => x.plainLyrics);
    if (!hit) throw 0;
    if (!hit.syncedLyrics) return { synced: false, lines: hit.plainLyrics.split('\n').map(s => ({ t: 0, s })) };
    const out = [];
    for (const row of hit.syncedLyrics.split('\n')) {
      const x = row.match(/^((?:\[\d+:\d+(?:\.\d+)?\]\s*)+)(.*)/);
      if (x) for (const g of x[1].matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)) out.push({ t: (g[1] * 60 + +g[2]) * 1000, s: x[2].trim() || '♪' });
    }
    out.sort((a, b) => a.t - b.t);
    if (!out.length) throw 0;
    return { synced: true, lines: out };
  }
  S.Platform?.History?.listen?.(() => open(false));
  function note(t) { box.textContent = ''; const p = document.createElement('p'); p.className = t.startsWith('Finding') ? 'note loading' : 'note'; p.textContent = t; box.appendChild(p); }
  async function load() {
    const it = P.data?.item, me = ++req;
    uri = it?.uri; lines = []; cur = -1; synced = false; failed = false; userScroll = 0;
    note('Finding lyrics…');
    let res = null;
    if (uri?.startsWith('spotify:track:')) {
      try { res = await fromSpotify(uri.split(':')[2]); }
      catch { try { res = await fromLrclib(it.metadata || {}); } catch {} }
    }
    if (me !== req) return;
    if (!res) { failed = true; return note('No lyrics found. Close and open Lyrics to try again'); }
    ({ lines, synced } = res);
    box.textContent = ''; box.scrollTop = 0;
    for (const l of lines) {
      const p = document.createElement('p');
      if (synced) l.s.split(/\s+/).filter(Boolean).forEach((w, k) => {
        if (k) p.append(' ');
        const e = document.createElement('span'); e.textContent = w; p.appendChild(e);
      });
      else p.textContent = l.s;
      if (synced) p.onclick = () => { userScroll = 0; P.seek(Math.round(l.t)); };
      p.style.setProperty('--i', Math.min(box.children.length, 12));
      box.appendChild(p);
    }
    box.classList.toggle('plain', !synced);
  }
  const open = v => { B.classList.toggle('v-ly', v); b.classList.toggle('lit', v); if (v && (failed || uri !== P.data?.item?.uri)) load(); };
  b.title = 'Lyrics (right-click: Spicy Lyrics)';
  b.oncontextmenu = e => { e.preventDefault(); open(false); S.Platform.History.push('/SpicyLyrics'); };
  let base = 0, stamp = 0;
  (function frame() {
    requestAnimationFrame(frame);
    const pg = document.getElementById('SpicyLyricsPage');
    B.classList.toggle('v-spicy', !!pg && (!!document.fullscreenElement || !pg.closest('.Root__main-view')));
    if (!synced || cur < 0 || !B.classList.contains('v-ly')) return;
    // Player progress updates in steps; interpolate between them so the fill is continuous
    const raw = P.getProgress(), now = performance.now();
    if (raw !== base) { base = raw; stamp = now; }
    const t = raw + (P.isPlaying() ? Math.min(now - stamp, 1000) : 0);
    const l = lines[cur], p = box.children[cur]; if (!l || !p) return;
    const end = lines[cur + 1]?.t ?? l.t + 4000;
    const len = Math.max(400, Math.min(end - l.t, l.s.length * 95 + 500) * .94);
    const words = p.children; let total = 0;
    for (const w of words) total += w.textContent.length + 1;
    let at = Math.max(0, Math.min(1, (t - l.t) / len)) * total;
    for (const w of words) {
      const n = w.textContent.length + 1, f = Math.max(0, Math.min(1, at / n));
      w.style.setProperty('--f', (f * 100).toFixed(1) + '%');
      w.style.setProperty('--y', (-Math.sin(f * Math.PI) * .09).toFixed(3) + 'em');
      at -= n;
    }
  })();
  b.onclick = () => open(!B.classList.contains('v-ly'));
  L.querySelector('#v-lyclose').onclick = () => open(false);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') open(false); });
  document.getElementById('v-dock').addEventListener('click', () => open(false));
  ['wheel', 'touchmove'].forEach(ev => box.addEventListener(ev, () => userScroll = Date.now(), { passive: true }));
  let last = P.data?.item?.uri;
  setInterval(() => {
    const u = P.data?.item?.uri;
    if (u !== last) {
      last = u;
      pl.classList.remove('swap'); void pl.offsetWidth; pl.classList.add('swap');
    }
    if (!B.classList.contains('v-ly')) return;
    if (u !== uri) return void load();
    if (!synced) return;
    const t = P.getProgress() + 250;
    let i = -1;
    while (i + 1 < lines.length && lines[i + 1].t <= t) i++;
    if (i === cur) return;
    cur = i;
    [...box.children].forEach((p, k) => { p.classList.toggle('now', k === i); p.classList.toggle('past', k < i); });
    const p = box.children[Math.max(i, 0)];
    if (p && Date.now() - userScroll > 3000) box.scrollTo({ top: p.offsetTop - box.clientHeight * .38, behavior: 'smooth' });
  }, 120);
  document.addEventListener('pointerdown', e => {
    if (!B.classList.contains('v-on') || !e.target.closest('#v-dock button, #v-player button')) return;
    const r = document.createElement('span'); r.className = 'v-ripple';
    r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px';
    B.appendChild(r); setTimeout(() => r.remove(), 650);
  });
})();

/* ===== volume percent ===== */
(function voidVolume() {
  const vol = document.getElementById('v-vol');
  if (!vol) return setTimeout(voidVolume, 300);
  if (document.getElementById('v-volpct')) return;
  const tip = document.createElement('div');
  tip.id = 'v-volpct'; document.body.appendChild(tip);
  let timer;
  const show = () => {
    const r = vol.getBoundingClientRect();
    tip.textContent = Math.round(vol.value) + '%';
    tip.style.left = r.left + 6.5 + (r.width - 13) * vol.value / 100 + 'px';
    tip.style.top = r.top - 42 + 'px';
    tip.classList.add('show');
    clearTimeout(timer); timer = setTimeout(() => tip.classList.remove('show'), 1200);
  };
  ['input', 'pointerdown', 'pointerenter'].forEach(e => vol.addEventListener(e, () => requestAnimationFrame(show)));
})();

/* ===== even more animations ===== */
(function voidFx() {
  const pl = document.getElementById('v-player');
  if (!pl) return setTimeout(voidFx, 300);
  if (document.getElementById('v-stars')) return;
  const B = document.body, st = document.createElement('div');
  st.id = 'v-stars';
  for (let i = 0; i < 28; i++) {
    const e = document.createElement('i');
    e.style.cssText = `left:${Math.random() * 100}%;animation-duration:${14 + Math.random() * 20}s;animation-delay:-${Math.random() * 30}s`;
    st.appendChild(e);
  }
  B.appendChild(st);
  const replay = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
  const S = window.Spicetify;
  S.Platform?.History?.listen?.(() => { const m = document.querySelector('.Root__main-view'); if (m) replay(m, 'v-page'); });
  let last = S.Player.data?.item?.uri;
  setInterval(() => {
    const u = S.Player.data?.item?.uri;
    if (u !== last) { last = u; replay(pl, 'artpop'); setTimeout(() => pl.classList.remove('artpop'), 900); }
  }, 250);
})();


/* ===== QOL: settings, shortcuts, toasts, accent colours ===== */
(function voidQol() {
  const S = window.Spicetify, B = document.body, pl = document.getElementById('v-player'), dock = document.getElementById('v-dock');
  if (!S?.Player || !pl || !dock) return setTimeout(voidQol, 300);
  if (document.getElementById('v-set')) return;
  const P = S.Player, $ = id => document.getElementById(id);
  const DEF = { accent: '#8b5cf6', rainbow: false, particles: true, aurora: true, perf: false, anim: true, toasts: true, remain: false, size: 100 };
  let cfg = { ...DEF };
  try { cfg = { ...DEF, ...JSON.parse(localStorage.getItem('void-cfg') || '{}') }; } catch {}
  const save = () => { try { localStorage.setItem('void-cfg', JSON.stringify(cfg)); } catch {} };

  /* ---- colour ---- */
  const hex2rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const hsl2rgb = (h, s, l) => { const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)].map(x => Math.round(x * 255)); };
  const root = document.documentElement.style;
  const paint = ([r, g, b]) => {
    const lift = c => Math.round(c + (255 - c) * .3);
    root.setProperty('--spice-button', `rgb(${r},${g},${b})`);
    root.setProperty('--spice-button-active', `rgb(${lift(r)},${lift(g)},${lift(b)})`);
    root.setProperty('--spice-rgb-button', `${r},${g},${b}`);
    root.setProperty('--spice-selected-row', `rgb(${lift(r)},${lift(g)},${lift(b)})`);
  };
  let hue = 270, rt = null;
  const applyColour = () => {
    clearInterval(rt);
    if (cfg.rainbow) rt = setInterval(() => { hue = (hue + 1.2) % 360; paint(hsl2rgb(hue, .85, .62)); }, 60);
    else paint(hex2rgb(cfg.accent));
  };
  const applyFlags = () => {
    B.classList.toggle('v-noparticles', !cfg.particles);
    B.classList.toggle('v-noaurora', !cfg.aurora);
    B.classList.toggle('v-perf', cfg.perf);
    B.classList.toggle('v-noanim', !cfg.anim);
    B.classList.toggle('v-notoast', !cfg.toasts);
    root.setProperty('--v-ly-size', cfg.size / 100);
  };

  /* ---- toast ---- */
  const toast = document.createElement('div'); toast.id = 'v-toast'; B.appendChild(toast);
  let tt; const say = t => { if (!cfg.toasts) return; toast.textContent = t; toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('show'), 1100); };

  /* ---- actions ---- */
  const vol = $('v-vol'); let prevVol = .5;
  const setVol = v => { v = Math.max(0, Math.min(1, v)); P.setVolume(v); vol.value = v * 100; vol.dispatchEvent(new Event('input')); return v; };
  const nudgeVol = d => say('Volume ' + Math.round(setVol((P.getVolume() || 0) + d) * 100) + '%');
  const mute = () => { const v = P.getVolume() || 0; if (v > 0) { prevVol = v; setVol(0); say('Muted'); } else { setVol(prevVol || .5); say('Unmuted'); } };
  const skip = ms => { P.seek(Math.max(0, Math.min(P.getDuration() - 500, P.getProgress() + ms))); say((ms > 0 ? '+' : '−') + Math.abs(ms / 1000) + 's'); };
  const heart = () => { try { P.toggleHeart(); say(P.getHeart() ? 'Liked ♥' : 'Removed from Liked'); } catch { say('Could not like this'); } };
  const lyBtn = $('v-lybtn');
  const KEYS = {
    ' ': () => { P.togglePlay(); say(P.isPlaying() ? 'Playing' : 'Paused'); },
    ArrowRight: () => skip(5000), ArrowLeft: () => skip(-5000),
    ArrowUp: () => nudgeVol(.05), ArrowDown: () => nudgeVol(-.05),
    m: mute, l: () => lyBtn?.click(), h: heart,
    s: () => { P.toggleShuffle(); say('Shuffle ' + (P.getShuffle() ? 'on' : 'off')); },
    r: () => { P.toggleRepeat(); say(['Repeat off', 'Repeat all', 'Repeat one'][P.getRepeat()] || 'Repeat'); },
    n: () => P.next(), p: () => P.back(),
    '?': () => panel.classList.toggle('open'),
  };
  document.addEventListener('keydown', e => {
    if (!B.classList.contains('v-on') || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target, tag = t?.tagName;
    if (tag === 'INPUT' && t.type !== 'range' || tag === 'TEXTAREA' || tag === 'SELECT' || t?.isContentEditable) return;
    if (tag === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;
    if (tag === 'INPUT' && t.type === 'range' && e.key.startsWith('Arrow')) return;
    const f = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (f) { e.preventDefault(); f(); }
  });
  vol.addEventListener('wheel', e => { e.preventDefault(); nudgeVol(e.deltaY < 0 ? .03 : -.03); }, { passive: false });

  /* ---- heart + mute buttons in the player ---- */
  const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const hb = document.createElement('button'); hb.id = 'v-like'; hb.title = 'Like (H)'; hb.setAttribute('aria-label', 'Like');
  hb.innerHTML = svg('M12 20S4 15 4 9a4 4 0 018-1 4 4 0 018 1c0 6-8 11-8 11z');
  $('v-meta').after(hb); hb.onclick = heart;
  const mb = document.createElement('button'); mb.id = 'v-mute'; mb.title = 'Mute (M)'; mb.setAttribute('aria-label', 'Mute');
  mb.innerHTML = svg('M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 010 6'); vol.before(mb); mb.onclick = mute;

  /* ---- remaining time ---- */
  const times = pl.querySelectorAll('#v-seek i');
  times[1].title = 'Click: show time left'; times[1].style.cursor = 'pointer';
  times[1].onclick = () => { cfg.remain = !cfg.remain; save(); };

  /* ---- settings panel ---- */
  const panel = document.createElement('div'); panel.id = 'v-set';
  const SW = ['#8b5cf6', '#3b82f6', '#06b6d4', '#22c55e', '#eab308', '#f97316', '#ef4444', '#ec4899'];
  const ROWS = [['particles', 'Floating particles'], ['aurora', 'Lyrics background glow'], ['anim', 'Animations'], ['perf', 'Performance mode (no blur)'], ['toasts', 'Pop-up messages'], ['remain', 'Show time left']];
  panel.innerHTML = `<h3>Settings</h3>
    <div class="v-sec">Accent colour</div>
    <div id="v-sw">${SW.map(c => `<button data-c="${c}" style="--c:${c}" aria-label="${c}"></button>`).join('')}<label title="Custom colour"><input type="color" id="v-cust">+</label></div>
    <label class="v-row"><span>🌈 Rainbow mode</span><input type="checkbox" data-k="rainbow"></label>
    <div class="v-sec">Options</div>
    ${ROWS.map(([k, t]) => `<label class="v-row"><span>${t}</span><input type="checkbox" data-k="${k}"></label>`).join('')}
    <div class="v-sec">Lyrics size</div><input type="range" id="v-size" min="70" max="140" step="5" aria-label="Lyrics size">
    <div class="v-sec">Shortcuts</div>
    <div id="v-keys"><b>Space</b> play/pause <b>← →</b> seek 5s <b>↑ ↓</b> volume <b>M</b> mute <b>L</b> lyrics <b>H</b> like <b>S</b> shuffle <b>R</b> repeat <b>N</b>/<b>P</b> next/back <b>?</b> this panel</div>
    <button id="v-reset">Reset to default</button>`;
  B.appendChild(panel);
  const sync = () => {
    panel.querySelectorAll('input[data-k]').forEach(i => i.checked = !!cfg[i.dataset.k]);
    panel.querySelectorAll('#v-sw button').forEach(b => b.classList.toggle('on', !cfg.rainbow && b.dataset.c === cfg.accent));
    $('v-size').value = cfg.size; $('v-cust').value = cfg.accent;
    pl.classList.toggle('remain', cfg.remain);
  };
  const apply = () => { applyFlags(); applyColour(); sync(); save(); };
  panel.addEventListener('change', e => { const k = e.target.dataset?.k; if (k) { cfg[k] = e.target.checked; apply(); } });
  panel.addEventListener('click', e => {
    const c = e.target.closest('#v-sw button'); if (c) { cfg.accent = c.dataset.c; cfg.rainbow = false; apply(); }
    if (e.target.id === 'v-reset') { cfg = { ...DEF }; apply(); say('Settings reset'); }
  });
  $('v-cust').oninput = e => { cfg.accent = e.target.value; cfg.rainbow = false; apply(); };
  $('v-size').oninput = e => { cfg.size = +e.target.value; apply(); };
  const gear = document.createElement('button'); gear.id = 'v-gear'; gear.title = 'Settings (?)'; gear.setAttribute('aria-label', 'Settings');
  gear.innerHTML = svg('M12 9a3 3 0 100 6 3 3 0 000-6zM19 12l2-1-1-3-2 .5-1.5-1.5.5-2-3-1-1 2h-2l-1-2-3 1 .5 2L6 8.5 4 8l-1 3 2 1v0l-2 1 1 3 2-.5L7.5 17l-.5 2 3 1 1-2h2l1 2 3-1-.5-2 1.5-1.5 2 .5 1-3z');
  gear.onclick = e => { e.stopPropagation(); panel.classList.toggle('open'); };
  dock.appendChild(gear);
  document.addEventListener('pointerdown', e => { if (panel.classList.contains('open') && !e.target.closest('#v-set, #v-gear')) panel.classList.remove('open'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') panel.classList.remove('open'); });

  /* ---- live state: like heart, time left ---- */
  setInterval(() => {
    let liked = false; try { liked = !!P.getHeart(); } catch {}
    hb.classList.toggle('lit', liked);
    mb.classList.toggle('lit', (P.getVolume() || 0) === 0);
    if (cfg.remain) times[1].textContent = '-' + (() => { const s = Math.max(0, Math.floor(((P.getDuration() || 0) - (P.getProgress() || 0)) / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); })();
  }, 250);
  apply();
})();

/* ===== seals ===== */
(function sealSpawner() {
  const S = window.Spicetify, B = document.body, dock = document.getElementById('v-dock'), gear = document.getElementById('v-gear');
  if (!S?.Player || !dock || !gear) return setTimeout(sealSpawner, 300);
  if (document.getElementById('v-sealbtn')) return;
  const P = S.Player;
  const SEAL = `<svg viewBox="0 0 110 72" aria-hidden="true">
    <ellipse class="sl-b" cx="13" cy="49" rx="11" ry="5" transform="rotate(-28 13 49)"/><ellipse class="sl-b" cx="13" cy="59" rx="11" ry="5" transform="rotate(28 13 59)"/>
    <ellipse class="sl-b" cx="52" cy="48" rx="42" ry="20"/><circle class="sl-b" cx="84" cy="32" r="17"/>
    <ellipse class="sl-w" cx="50" cy="58" rx="30" ry="9"/><ellipse class="sl-w" cx="94" cy="38" rx="9.5" ry="7"/>
    <ellipse class="sl-b sl-fl" cx="68" cy="60" rx="12" ry="5" transform="rotate(32 68 60)"/>
    <circle cx="79" cy="37" r="3.2" fill="#ff9fb5" opacity=".55"/>
    <ellipse cx="101" cy="34" rx="3.2" ry="2.5" fill="#17171f"/><circle cx="86" cy="27" r="3.3" fill="#14141a"/><circle cx="87.2" cy="25.8" r="1.1" fill="#fff"/>
    <path d="M95 39l13-4M95 41l13 3M94 37l12-8" stroke="#fff" stroke-opacity=".75" stroke-width="1" stroke-linecap="round" fill="none"/></svg>`;
  const PAL = [['#8fa3b8', '#d3dce6'], ['#b59a7a', '#ead9c1'], ['#5f6b7d', '#a3afbf'], ['#f1f3f8', '#ffffff'], ['#7d8fa0', '#c6d0dc'],
    ['var(--spice-button)', 'var(--spice-button-active)']];
  const WORDS = ['arf!', 'arf arf!', 'orp!', 'hi!', 'fish?', 'vibes', 'awoo', 'snacc', 'clap clap'];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const seals = []; let raf = 0, last = 0, clock = 0;
  const btn = document.createElement('button'); btn.id = 'v-sealbtn';
  btn.title = 'Spawn a seal (Z) · Shift+click for 8 · right-click to send them home'; btn.setAttribute('aria-label', 'Spawn a seal');
  btn.innerHTML = SEAL; dock.insertBefore(btn, gear);

  function kill(o) { o.el.classList.add('bye'); o.dead = true; setTimeout(() => o.el.remove(), 600); }
  function spawn() {
    while (seals.filter(o => !o.dead).length >= 30) kill(seals.find(o => !o.dead));
    const sz = rnd(58, 110), c = PAL[Math.random() < .12 ? 5 : Math.floor(Math.random() * 5)];
    const el = document.createElement('div'); el.className = 'v-seal';
    el.style.cssText = `width:${sz}px;--s:${c[0]};--w:${c[1]}`;
    el.innerHTML = `<div class="flip">${SEAL}</div>`;
    const o = { el, sz, h: sz * .655, x: rnd(30, innerWidth - sz - 30), y: -sz - rnd(0, 260), vx: (Math.random() < .5 ? -1 : 1) * rnd(22, 60), vy: 0, hop: rnd(1, 5), ph: rnd(0, 6.3), ground: false, dead: false };
    el.onclick = e => { e.stopPropagation(); bark(o); };
    el.oncontextmenu = e => { e.preventDefault(); kill(o); };
    document.body.appendChild(el); seals.push(o); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function bark(o) {
    o.vy = -rnd(420, 620); o.ground = false; o.el.classList.remove('bark'); void o.el.offsetWidth; o.el.classList.add('bark');
    const t = document.createElement('div'); t.className = 'v-say'; t.textContent = WORDS[Math.floor(Math.random() * WORDS.length)];
    o.el.appendChild(t); setTimeout(() => t.remove(), 1100);
  }
  function tick(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; clock += dt;
    const playing = !!P.isPlaying(), floorY = innerHeight - 96;
    for (const o of seals) {
      if (o.dead) continue;
      const fl = floorY - o.h;
      if (!o.ground) {
        o.vy += 1900 * dt; o.y += o.vy * dt;
        if (o.y >= fl) { o.y = fl; if (o.vy > 260) { o.vy *= -.32; o.el.classList.remove('land'); void o.el.offsetWidth; o.el.classList.add('land'); } else { o.vy = 0; o.ground = true; } }
      } else {
        o.x += o.vx * dt;
        if (o.x < 8) { o.x = 8; o.vx = Math.abs(o.vx); } else if (o.x > innerWidth - o.sz - 8) { o.x = innerWidth - o.sz - 8; o.vx = -Math.abs(o.vx); }
        o.hop -= dt; if (o.hop < 0) { o.hop = rnd(1.5, 5); if (Math.random() < .3) o.vx = -o.vx; o.vy = -rnd(260, 420); o.ground = false; }
      }
      const bob = o.ground && playing ? -Math.abs(Math.sin(clock * 7 + o.ph)) * 7 : 0;
      o.el.style.transform = `translate(${o.x}px,${o.y + bob}px)`;
      o.el.firstChild.style.transform = o.vx < 0 ? 'scaleX(-1)' : '';
      o.el.classList.toggle('walk', o.ground);
    }
    for (let i = seals.length - 1; i >= 0; i--) if (seals[i].dead && !seals[i].el.isConnected) seals.splice(i, 1);
    raf = seals.length ? requestAnimationFrame(tick) : 0;
  }
  const burst = n => { for (let i = 0; i < n; i++) setTimeout(spawn, i * 110); };
  btn.onclick = e => { e.stopPropagation(); burst(e.shiftKey ? 8 : 1); btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop'); };
  btn.oncontextmenu = e => { e.preventDefault(); seals.forEach(o => !o.dead && kill(o)); };
  document.addEventListener('keydown', e => {
    if (!B.classList.contains('v-on') || e.ctrlKey || e.metaKey || e.altKey || e.key.toLowerCase() !== 'z') return;
    const t = e.target; if (t?.tagName === 'TEXTAREA' || t?.tagName === 'SELECT' || t?.isContentEditable || (t?.tagName === 'INPUT' && t.type !== 'range')) return;
    burst(e.shiftKey ? 8 : 1);
  });
})();
