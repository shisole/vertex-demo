// Demo only: picks a side, saves the climber's progress on this device, plays YouTube videos.
const KEY = 'vertex-demo', LOOKS = 'vertex-looks', readLooks = () => { try { return JSON.parse(localStorage.getItem(LOOKS)); } catch (e) { return null; } }, $ = id => document.getElementById(id), apps = {};

function restore(a) {
  a.load('s');
  try {
    let s = JSON.parse(localStorage.getItem(KEY));
    if (!s) return;
    if (s.d) s = { cur: 's', l: s.warm.l, bag: { s: { ...s, warm: s.warm.d } } }; // saved before Power Day existed
    for (const k in s.bag) if (s.bag[k].d.length !== a.plan[k].c) delete s.bag[k]; // one day's list saved as the other's
    for (const k in s.bag) { const c = s.bag[k].clk; if (c && c.t && c.a + (Date.now() - c.t) / 1000 > 10800) s.bag[k].clk = null; } // left running for over 3 hours
    a.S.Warmup.state.l = s.l; a.sel = s.sel ?? 2; a.bag = s.bag; a.load(s.cur, s.bag[s.cur]);
  } catch (e) { a.bag = {}; a.load('s'); /* no storage, or a broken save: start fresh */ }
}
function save(a) {
  try { localStorage.setItem(KEY, JSON.stringify({ cur: a.cur, sel: a.sel, l: a.S.Warmup.state.l, bag: { ...a.bag, [a.cur]: a.keep() } })); } catch (e) { /* private mode */ }
}
let lock = null;
async function awake(on) { // keep the screen on while a session runs
  if (!navigator.wakeLock) return;
  try {
    if (on && !lock) { lock = 'asking'; lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); }
    else if (!on && lock && lock.release) { const l = lock; lock = null; await l.release(); }
  } catch (e) { lock = null; }
}
let playing = '';
function video(a) {
  const x = a.S.Exercise, id = a.at === 'Exercise' && x.state.v >= 0 && !x.state.bye ? x.renderVals().vid : '';
  if (id === playing) return;
  playing = id;
  $('yt').replaceChildren();
  if (!id) return;
  $('yt').closest('.scr').scrollTop = 0;
  const f = document.createElement('iframe');
  f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?playsinline=1&rel=0&autoplay=1';
  f.title = 'Exercise video'; f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true;
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  $('yt').append(f);
}
function open(side) {
  if (apps[side]) return apps[side];
  const a = apps[side] = side === 'climber' ? new Climber() : side === 'new' ? new Newcomer() : new Coach(), go = a.go.bind(a);
  a.move = k => { go(k); const el = $(side).querySelectorAll('.scr')[Object.keys(a.S).indexOf(k)]; if (el) el.scrollTop = 0; };
  a.go = k => { if (k !== a.at) history.pushState({ side, k }, '', '#' + side); a.move(k); };
  if (side === 'climber') {
    restore(a);
    a.after = () => { save(a); awake(!!(a.clk && a.clk.t)); if ($('yt')) video(a); };
    const sv = a.S.Done.renderVals.bind(a.S.Done);
    a.S.Done.renderVals = () => { const v = sv(), f = v.sv; v.sv = () => { a.day = new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', ''); f(); }; return v; };
  }
  if (side === 'coach') { Object.assign(a.looks, readLooks()); a.onLooks = () => { try { localStorage.setItem(LOOKS, JSON.stringify(a.looks)); } catch (e) { /* private mode */ } }; }
  mount(a, $('t-' + side), $(side));
  if (a.componentDidMount) a.componentDidMount();
  return a;
}
function route(state) {
  const side = location.hash.slice(1) || 'start', known = ['start', 'new', 'climber', 'coach'].includes(side) ? side : 'start';
  for (const id of ['start', 'new', 'climber', 'coach']) $(id).hidden = id !== known;
  if (known !== 'start') { const a = open(known), l = known === 'climber' && readLooks(); if (l && l[0]) { a.looks = l[0]; a.setState({}); } a.move(state && state.k || (known === 'coach' ? 'CoachHome' : 'Plan')); }
}
window.addEventListener('popstate', e => route(e.state));
document.addEventListener('visibilitychange', () => { const a = apps.climber; if (a && !document.hidden) awake(!!(a.clk && a.clk.t)); });
$('reset').addEventListener('click', () => { try { localStorage.removeItem(KEY); localStorage.removeItem(LOOKS); } catch (e) {} delete apps.climber; delete apps.coach; location.replace(location.pathname); });
route(history.state);
