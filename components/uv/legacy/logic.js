// The prototype's logic class, ported from prototype/src/pages/Main.dc.html.
// Plain JS for now: each screen moves to typed hooks when it gets real data.
/* eslint-disable */
import { DCLogic } from './dc';
import { WHY, S, N, M, ED as DEMO } from '@/lib/data/demo-source';
import { parseAppPath, pathForRoute } from '@/lib/routes';
import { HANDLE_MESSAGES, handleProblem, normalizeHandle, suggestHandle } from '@/lib/profile/handle';
import { roleLabel, roleValue, topicLabels, topicSlugs } from '@/lib/onboarding/options';
import { LIMITS, LIMIT_MESSAGES, ACCEPTED_VIDEO_TYPES } from '@/lib/limits';
import { markerProblem } from '@/lib/data/markers';
import { hlsUrl, youtubeEmbedUrl, vimeoEmbedUrl } from '@/lib/video/playback';
import { videoController, embedController } from '@/lib/video/player';
import { uploadMessage } from '@/lib/video/upload-client';
import { demoEdits } from '@/lib/data/demo';
import { MemorySearch } from '@/lib/search/memory';
import { FACET_GROUPS, PAGE_SIZE } from '@/lib/search/types';
import { EMPTY_QUERY, feedQueryString, parseFeedQuery, sameFeedQuery } from '@/lib/search/url';

// Tile chip from the real publish time.
const DAY_MS = 86400000;
const timeTag = (e, now) => {
  if (e.status === 'processing') return 'Processing';
  if (e.status === 'failed') return 'Failed';
  if (!e.publishedAt) return 'New';
  const d = (now - Date.parse(e.publishedAt)) / DAY_MS;
  if (d < 2) return 'New';
  if (d < 7) return Math.floor(d) + 'd ago';
  if (d < 56) return Math.floor(d / 7) + 'w ago';
  return new Date(e.publishedAt).toLocaleDateString('en', { month: 'short', day: 'numeric' });
};
const FMT_OF_RATIO = { '9 / 16': 'portrait', '16 / 9': 'landscape', '1 / 1': 'square' };
const RATIO_OF_FMT = { portrait: '9 / 16', landscape: '16 / 9', square: '1 / 1' };
const fmtSecs = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');

// Sign-in prompt copy, by what the visitor was trying to do.
const SIGNIN_COPY = {
  like: ['Sign in to like edits', 'Your likes shape what uvusta shows you next.'],
  save: ['Sign in to save edits', 'Saved edits wait in your boards, on any device.'],
  follow: ['Sign in to follow editors', 'New edits from the people you follow show up first.'],
  create: ['Sign in to post your edit', 'Your edits and their breakdowns go on your profile.'],
  boards: ['Sign in to see your boards', 'Boards keep the edits you save, sorted your way.'],
  any: ['Sign in to uvusta', 'Keep your picks, save edits and post your own.'],
};
const reasonForPath = (path) => (path.startsWith('/new') ? 'create' : path.startsWith('/saved') ? 'boards' : 'any');
const initialsOf = (name) => (name || '').trim().split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase();

const SUGGEST = ['Speed ramp', 'Match cut', 'Kinetic type', 'Color grade', 'Datamosh'];
const SK = ['16 / 9', '4 / 5', '9 / 16', '1 / 1', '4 / 5', '16 / 9', '9 / 16', '4 / 5'];
const DOCK = [['home', 'Home', 'M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z'], ['new', 'Add an edit', 'M12 5v14M5 12h14'], ['boards', 'Your boards', 'M7 4.5h10a.5.5 0 0 1 .5.5v14.5L12 16l-5.5 3.5V5a.5.5 0 0 1 .5-.5z'], ['galaxy', 'Galaxy view', 'M12 3.5l1.7 5.3 5.3 1.7-5.3 1.7L12 17.5l-1.7-5.3L5 10.5l5.3-1.7z']];
const PER = PAGE_SIZE;
const shape = (o) => o === 'L' ? { o, vw: '90%', vh: 'auto', vr: '16 / 9', rad: '14px' } : { o, vw: 'auto', vh: '88%', vr: '9 / 16', rad: '30px' };
const PATTERN = ['L', 'P', 'P', 'P', 'L', 'P', 'P', 'P', 'L'];
const HUES = [188, 205, 225, 255, 280, 315, 350, 12, 28, 40, 52, 95];
const LIGHT = [16, 24, 32, 41, 50, 60, 70, 80, 89];
const hsl2hex = (h, s, l) => { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return '#' + [f(0), f(8), f(4)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('').toUpperCase(); };
const SWATCHES = [...Array.from({ length: 12 }, (_, c) => hsl2hex(0, 0, 100 - c * (100 / 11))), ...LIGHT.flatMap(l => HUES.map(h => hsl2hex(h, l < 30 ? 70 : 82, l)))];
const hex2rgb = (x) => { const m = (x || '').replace('#', ''); return [0, 2, 4].map(i => parseInt(m.slice(i, i + 2), 16) || 0); };
const edRgbs = (e) => ((e.colours && e.colours.length ? e.colours : (e.bg.match(/#[0-9A-Fa-f]{6}/g) || ['#808080'])).slice(0, 3)).map(hex2rgb);
const IDEAS = [['Transitions', 3], ['Color grade', 4], ['Kinetic type', 2], ['Datamosh', 9], ['Music Videos', 7], ['Documentaries', 14]];
// Browse groups (Categories, Format, Technique, Creative Sequences). Their values,
// counts and thumbnails come from the browse data (browse_facets()).
const GROUP_LABEL = { ...Object.fromEntries(FACET_GROUPS.map(g => [g.k, g.label])), color: 'Colour' };
const SUGG_KIND = { technique: 'Technique', category: 'Category', creator: 'Editor', edit: 'Edit' };
const ROLES = ['Video Editor', 'Motion Designer', 'Colorist', 'Director', 'Creative Director', 'Producer', 'Other'];
const TOPICS = [['Transitions', 3], ['Speed ramps', 0], ['Kinetic type', 2], ['Color grading', 4], ['Music videos', 7], ['Short-form', 15], ['Documentary', 14], ['Motion graphics', 5], ['3D & CGI', 11], ['Glitch & datamosh', 9], ['Title sequences', 6], ['Film looks', 10]];

const INTRO_DUST = [{"key": "d0", "x": "47.2%", "s": "1.5px", "d": "9.7s", "dl": "-9.6s", "dx": "-16px"}, {"key": "d1", "x": "55.6%", "s": "1.5px", "d": "17.2s", "dl": "-3.9s", "dx": "-50px"}, {"key": "d2", "x": "42.9%", "s": "3px", "d": "12.8s", "dl": "-14.9s", "dx": "-45px"}, {"key": "d3", "x": "54.0%", "s": "2px", "d": "14.7s", "dl": "-10.5s", "dx": "-53px"}, {"key": "d4", "x": "47.0%", "s": "2px", "d": "9.4s", "dl": "-15.5s", "dx": "-25px"}, {"key": "d5", "x": "48.2%", "s": "2px", "d": "13.9s", "dl": "-10.3s", "dx": "7px"}, {"key": "d6", "x": "47.9%", "s": "3px", "d": "14.8s", "dl": "-6.7s", "dx": "6px"}, {"key": "d7", "x": "45.3%", "s": "1.5px", "d": "14.1s", "dl": "-11.1s", "dx": "0px"}, {"key": "d8", "x": "31.3%", "s": "2.5px", "d": "14.3s", "dl": "-8.2s", "dx": "-24px"}, {"key": "d9", "x": "46.2%", "s": "2px", "d": "15.3s", "dl": "-4.4s", "dx": "9px"}, {"key": "d10", "x": "27.8%", "s": "2.5px", "d": "11.6s", "dl": "-17.6s", "dx": "-46px"}, {"key": "d11", "x": "46.5%", "s": "2.5px", "d": "10.5s", "dl": "-6.2s", "dx": "52px"}, {"key": "d12", "x": "25.2%", "s": "1.5px", "d": "15.9s", "dl": "-10.3s", "dx": "45px"}, {"key": "d13", "x": "63.3%", "s": "2px", "d": "12.1s", "dl": "-6.3s", "dx": "0px"}, {"key": "d14", "x": "51.2%", "s": "1.5px", "d": "17.5s", "dl": "-8.5s", "dx": "20px"}, {"key": "d15", "x": "46.0%", "s": "1.5px", "d": "15.6s", "dl": "-5.6s", "dx": "9px"}, {"key": "d16", "x": "45.0%", "s": "2.5px", "d": "17.0s", "dl": "-6.2s", "dx": "53px"}, {"key": "d17", "x": "39.1%", "s": "2px", "d": "10.5s", "dl": "-2.1s", "dx": "-53px"}, {"key": "d18", "x": "50.7%", "s": "2px", "d": "12.6s", "dl": "-16.5s", "dx": "0px"}, {"key": "d19", "x": "44.2%", "s": "2px", "d": "13.0s", "dl": "-9.9s", "dx": "46px"}, {"key": "d20", "x": "59.3%", "s": "2px", "d": "15.4s", "dl": "-17.8s", "dx": "22px"}, {"key": "d21", "x": "30.1%", "s": "2.5px", "d": "17.6s", "dl": "-2.7s", "dx": "-39px"}, {"key": "d22", "x": "50.9%", "s": "2.5px", "d": "16.5s", "dl": "-3.3s", "dx": "-26px"}, {"key": "d23", "x": "58.0%", "s": "2px", "d": "12.8s", "dl": "-6.6s", "dx": "8px"}, {"key": "d24", "x": "66.1%", "s": "3px", "d": "17.6s", "dl": "-11.8s", "dx": "29px"}, {"key": "d25", "x": "45.1%", "s": "2.5px", "d": "17.1s", "dl": "-14.0s", "dx": "45px"}, {"key": "d26", "x": "53.3%", "s": "2.5px", "d": "12.5s", "dl": "-8.7s", "dx": "-12px"}, {"key": "d27", "x": "39.5%", "s": "2px", "d": "9.6s", "dl": "-3.8s", "dx": "-41px"}, {"key": "d28", "x": "48.1%", "s": "1.5px", "d": "14.1s", "dl": "-9.7s", "dx": "54px"}, {"key": "d29", "x": "53.1%", "s": "3px", "d": "9.2s", "dl": "-15.7s", "dx": "14px"}];
export class UvLogic extends DCLogic {
  constructor(props) {
    super(props);
    // Start on the screen the URL names.
    const r = props && props.route;
    // Real edits (or the prototype's samples when there's no backend). Indexes into
    // this.ed identify an edit for the session; new ones are appended.
    this.ed = []; this.byId = new Map(); this.qSeq = 0; this.sgSeq = 0;
    this.details = {};
    // The feed: the server's first page for the URL's query; later pages load on scroll.
    const feed = props && props.feed, q0 = (props && props.query) || EMPTY_QUERY;
    this.bd = (props && props.browse) || null;
    const f0 = q0.colours.length ? { k: 'color', v: q0.colours[0], list: q0.colours, g: GROUP_LABEL.color } : q0.facet ? { ...q0.facet, g: GROUP_LABEL[q0.facet.k] } : null;
    Object.assign(this.state, { q: f0 ? '' : q0.q, draft: f0 ? '' : q0.q, facet: f0 });
    this.qIn = this.queryFor(this.state.q, f0);
    this.state.res = { ids: feed ? [...new Set(this.absorb([...(feed.pinned || []), ...feed.edits]))] : [], next: feed ? feed.next : null, loading: false, more: false, error: feed ? null : 'load' };
    const dt = props && props.detail;
    if (dt) { this.details[dt.publicId] = dt; this.absorb([dt]); }
    if (props && props.demo) Object.assign(this.state, { saved: { 0: 8, 2: 7, 3: 6, 5: 5, 7: 4, 9: 3, 10: 2, 13: 1 }, boardOf: { 3: 'Transitions to steal', 9: 'Transitions to steal', 0: 'Transitions to steal', 5: 'Colour references', 13: 'Colour references', 2: 'Type in motion' }, boardList: ['Transitions to steal', 'Colour references', 'Type in motion', 'Client moodboard'] });
    if (r && r.view !== 'grid') { this.state.view = r.view; if (r.view === 'detail') { const i = this.ed.findIndex(x => x.publicId === r.id); if (i >= 0) this.state.cur = i; } }
    // Signed in: start from the account (name, answers, settings).
    const sess = props && props.session, me = sess ? { user: sess.user, profile: sess.profile } : null, pr = me && me.profile;
    this.state.me = me;
    if (pr) Object.assign(this.state, { name: pr.displayName || '', role: roleLabel(pr.role), studio: pr.studio || '', picks: topicLabels(pr.topics || []), handle: pr.handle || '', theme: pr.theme, ptOff: !pr.pageTransitions });
    // The intro plays for new visitors only: not after onboarding, nor once skipped on this device.
    if ((pr && pr.onboarded) || (props && props.introSeen)) { this.state.stage = 'app'; this.state.intro = false; }
    const ini = (props && props.initial) || {};
    // Back from Google mid-onboarding: carry on with the questions.
    if (ini.onb && me) Object.assign(this.state, { stage: 'onb', intro: false, step: 1, phase: 'q' });
    // Sent here from an account-only screen: open the sign-in prompt over the feed.
    if (ini.signin && !me) Object.assign(this.state, { stage: 'app', intro: false, signIn: { reason: reasonForPath(ini.signin), next: ini.signin } });
  }

  // ---------------------------------------------------------------- accounts
  signedIn() { return !!(this.state.me && this.state.me.user); }
  needsAuth() { return !!this.props.authEnabled && !this.signedIn(); }
  currentPath() { try { return window.location.pathname + window.location.search; } catch (e) { return '/'; } }
  // Account-only actions: true when signed in, otherwise opens the sign-in prompt.
  requireAuth(reason, next) {
    if (this.signedIn()) return true;
    this.closePops && this.closePops();
    this.setState({ signIn: { reason, next: next || this.currentPath() }, signInBusy: null, signInErr: '', setOpen: false });
    return false;
  }
  // Leaves for the provider; `errKey` is the state key that shows a failure ('toast' for a toast).
  startSignIn(provider, next, errKey) {
    const fail = (msg) => { this.setState({ signInBusy: null }); if (errKey === 'toast') this.toast(msg); else this.setState({ [errKey]: msg }); };
    if (!this.props.authEnabled || !this.props.api) { fail('Sign-in isn’t set up on this server yet.'); return; }
    this.setState({ signInBusy: provider, ...(errKey === 'toast' ? {} : { [errKey]: '' }) });
    this.props.api.signIn(provider, next).then((res) => { if (res && res.error) fail('Couldn’t reach Google. Try again.'); }, () => fail('Couldn’t reach Google. Try again.'));
  }
  applyProfile(profile) { this.setState({ me: { ...(this.state.me || {}), profile } }); }
  persistSettings(patch) {
    if (!this.signedIn() || !this.props.api) return;
    const oops = () => this.toast('Couldn’t save that to your account');
    this.props.api.saveSettings(patch).then((r) => { if (!r || !r.ok) oops(); }, oops);
  }
  // The @handle field: normalise, check the rules here, then ask the server if it's free.
  setHandle(raw, touched) {
    const h = normalizeHandle(raw), prob = handleProblem(h);
    clearTimeout(this.hT); this.hSeq = (this.hSeq || 0) + 1;
    const base = { handle: h, handleTouched: touched || !!this.state.handleTouched };
    if (prob) { this.setState({ ...base, handleStatus: h ? 'problem' : 'idle', handleMsg: h ? HANDLE_MESSAGES[prob] : '' }); return; }
    if (!this.signedIn()) { this.setState({ ...base, handleStatus: 'idle', handleMsg: '' }); return; }
    this.setState({ ...base, handleStatus: 'checking', handleMsg: 'Checking…' });
    const seq = this.hSeq;
    this.hT = setTimeout(() => this.checkHandleNow(h, seq), 350);
  }
  checkHandleNow(h, seq) {
    return this.props.api.checkHandle(h).then((r) => {
      if (seq === this.hSeq) this.setState(r.available ? { handleStatus: 'available', handleMsg: 'Available' } : { handleStatus: 'problem', handleMsg: HANDLE_MESSAGES[r.problem || 'taken'] });
      return r;
    }, () => { if (seq === this.hSeq) this.setState({ handleStatus: 'idle', handleMsg: '' }); return null; });
  }
  saveAnswers() {
    const s = this.state;
    if (s.saving) return;
    this.setState({ saving: true, saveErr: '' });
    const failed = () => this.setState({ saving: false, saveErr: 'Couldn’t save your answers. Try again.' });
    this.props.api.saveOnboarding({ displayName: s.name.trim(), handle: normalizeHandle(s.handle || ''), role: roleValue(s.role) || 'other', studio: s.studio || '', topics: topicSlugs(s.picks) }).then((r) => {
      if (r.ok) { this.applyProfile(r.profile); this.setState({ saving: false, phase: 'hello', name: r.profile.displayName, handle: r.profile.handle }); return; }
      if (r.error === 'handle_taken') this.setState({ saving: false, step: 1, handleStatus: 'problem', handleMsg: HANDLE_MESSAGES.taken });
      else if (r.error === 'not_signed_in') this.setState({ saving: false, me: null, phase: 'q' });
      else failed();
    }, failed);
  }
  pickAvatar(file) {
    const me = this.state.me; if (!me || !me.user) return;
    this.setState({ avatarBusy: true, avatarErr: '' });
    const done = (r) => { if (r && r.ok) { this.applyProfile(r.profile); this.setState({ avatarBusy: false }); } else this.setState({ avatarBusy: false, avatarErr: (r && r.error) || 'Couldn’t upload that photo. Try again.' }); };
    this.props.api.uploadAvatar(file, me.user.id).then(done, () => done(null));
  }
  revertAvatar() {
    this.setState({ avatarBusy: true, avatarErr: '' });
    const done = (r) => { if (r && r.ok) { this.applyProfile(r.profile); this.setState({ avatarBusy: false }); } else this.setState({ avatarBusy: false, avatarErr: (r && r.error) || 'Couldn’t change your photo. Try again.' }); };
    this.props.api.revertToGoogleAvatar().then(done, () => done(null));
  }
  // Keep the address bar in step with the screen, and follow back/forward.
  syncUrl() {
    if (typeof window === 'undefined') return;
    const s = this.state, e = this.ed[s.cur], view = s.view === 'detail' && !e ? 'grid' : s.view, p = pathForRoute({ view, id: e && e.publicId });
    const fq = view === 'grid' ? this.feedQuery() : EMPTY_QUERY;
    if (window.location.pathname === p && sameFeedQuery(parseFeedQuery(new URLSearchParams(window.location.search)), fq)) return;
    window.history.pushState(null, '', p + feedQueryString(fq));
  }
  onPopState() {
    const r = parseAppPath(window.location.pathname); if (!r) return;
    if (r.view === 'detail') { const i = this.ed.findIndex(x => x.publicId === r.id); if (i >= 0 && (i !== this.state.cur || this.state.view !== 'detail')) this.open(i); }
    else if (r.view === 'new') this.openCreate();
    else if (r.view === 'saved') this.openSaved();
    else if (r.view === 'galaxy') this.openGal();
    else {
      // Back or forward to another search: run it (the URL already says it).
      const fq = parseFeedQuery(new URLSearchParams(window.location.search));
      if (!sameFeedQuery(fq, this.feedQuery())) { this.stopPlay(); this.search(fq.q, fq.colours.length ? { k: 'color', v: fq.colours[0], list: fq.colours, g: GROUP_LABEL.color } : fq.facet ? { ...fq.facet, g: GROUP_LABEL[fq.facet.k] } : null); }
      else if (this.state.view !== 'grid') { this.stopPlay(); this.setState({ view: 'grid' }); }
    }
  }
  setState(o, cb) {
    const st = this.state || {};
    if (o && typeof o === 'object' && !this._ptApply) {
      if (this._pt === 'in') { Object.keys(o).forEach(k => this._ptLater.add(k)); }
      if ('view' in o && o.view !== st.view && st.stage === 'app' && !this._pt && !st.ptOff) {
        let reduce = false; try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
        if (!reduce) {
          this._pt = 'in'; this._ptLater = new Set(); clearTimeout(this.ptA); clearTimeout(this.ptB); clearTimeout(this.ptC);
          super.setState({ pt: 'in' });
          this.ptA = setTimeout(() => {
            const rest = {}; Object.keys(o).forEach(k => { if (!this._ptLater.has(k) || k === 'view') rest[k] = o[k]; });
            this._pt = 'hold'; this._ptApply = true; super.setState({ ...rest, pt: 'hold' }, cb); this._ptApply = false;
            try { window.scrollTo({ top: 0 }); } catch (e) {}
            this.ptB = setTimeout(() => super.setState({ pt: 'out' }), 560);
            this.ptC = setTimeout(() => { this._pt = null; super.setState({ pt: null }); }, 560 + 620);
          }, 470);
          return;
        }
      }
    }
    return super.setState(o, cb);
  }
  state = { recent: ['speed ramp', 'match cut'], stage: 'onb', intro: true, step: 1, name: '', role: '', studio: '', picks: [], q: '', draft: '', sugg: [], view: 'grid', cur: 0, dLoading: false, saved: {}, boardOf: {}, boardList: [], sBoard: 'all', sSort: 'recent', dock: false, cDrafts: [], ...UvLogic.prototype.blankForm() };
  slideSync() {
    try {
      document.querySelectorAll('[data-slide]').forEach(c => {
        const a = c.querySelector('[aria-checked="true"],[aria-current="true"],[aria-pressed="true"]');
        if (!a || !a.offsetWidth) { c.style.setProperty('--so', '0'); return; }
        let x = a.offsetLeft, y = a.offsetTop, e = a.offsetParent;
        while (e && e !== c && c.contains(e)) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
        const v = { '--sx': x + 'px', '--sy': y + 'px', '--sw': a.offsetWidth + 'px', '--sh': a.offsetHeight + 'px', '--sr': getComputedStyle(a).borderTopLeftRadius, '--so': '1' };
        for (const k in v) if (c.style.getPropertyValue(k) !== v[k]) c.style.setProperty(k, v[k]);
        if (!c.classList.contains('slid')) { c.classList.add('slid'); requestAnimationFrame(() => requestAnimationFrame(() => c.classList.add('ready'))); }
      });
    } catch (e) {}
  }
  introFlash() {
    if (this.state.flash || !this.state.intro || this.state.introOut) return;
    this.setState({ flash: true });
    clearTimeout(this.flT1); clearTimeout(this.flT2);
    this.flT1 = setTimeout(() => this.setState({ intro: false, introOut: false }), 320);
    this.flT2 = setTimeout(() => this.setState({ flash: false }), 1000);
  }
  componentDidUpdate() { cancelAnimationFrame(this.slR); this.slR = requestAnimationFrame(() => this.slideSync()); this.syncUrl(); }
  componentDidMount() {
    this.onPop = () => this.onPopState(); window.addEventListener('popstate', this.onPop);
    this.onSlRs = () => { cancelAnimationFrame(this.slR); this.slR = requestAnimationFrame(() => this.slideSync()); }; window.addEventListener('resize', this.onSlRs); setTimeout(() => this.slideSync(), 60);
    const pr = this.state.me && this.state.me.profile;
    if (pr) {
      // Signed in: the account's settings, copied to this device for signed-out visits.
      try { localStorage.setItem('uv-theme', pr.theme); localStorage.setItem('uv-pt', pr.pageTransitions ? 'on' : 'off'); } catch (e) {}
      this.applyTheme(pr.theme);
    } else {
      try { const t = localStorage.getItem('uv-theme'), pt = localStorage.getItem('uv-pt'); this.setState({ theme: t === 'light' || t === 'system' ? t : 'dark', ptOff: pt === 'off' }); this.applyTheme(t || 'dark'); } catch (e) { this.applyTheme('dark'); }
    }
    const flags = this.props.initial || {};
    if (flags.authError) this.toast(flags.authError === 'cancelled' ? 'Sign-in cancelled' : 'Sign-in didn’t finish. Try again.');
    // Drop the one-off ?signin / ?onb / ?auth_error flags from the address bar.
    if (flags.authError || flags.onb || flags.signin) { try { window.history.replaceState(null, '', window.location.pathname + feedQueryString(parseFeedQuery(new URLSearchParams(window.location.search)))); } catch (e) {} }
    try { this.mqDark = window.matchMedia('(prefers-color-scheme: light)'); this.onMq = () => { if ((this.state.theme || 'dark') === 'system') this.applyTheme('system'); }; this.mqDark.addEventListener && this.mqDark.addEventListener('change', this.onMq); } catch (e) {}
    this.onDocDown = (ev) => { const t = ev.target; if (t && t.closest && t.closest('[data-uv-search]')) return; this.closePops(); };
    document.addEventListener('pointerdown', this.onDocDown, true);
  }
  closePops() {
    const s = this.state, out = {};
    if (s.sOpen) out.sOut = true; if (s.cOpen) out.cOut = true;
    if (!out.sOut && !out.cOut) return;
    this.setState(out); clearTimeout(this.popT);
    this.popT = setTimeout(() => this.setState({ sOpen: false, sOut: false, cOpen: false, cOut: false }), 200);
  }
  openSearchPop() { clearTimeout(this.popT); if (this.state.sOpen && !this.state.sOut) return; this.setState({ sOpen: true, sOut: false, cOpen: false, cOut: false, browse: false }); }
  toggleColorPop() { clearTimeout(this.popT); if (this.state.cOpen && !this.state.cOut) { this.closePops(); return; } this.setState({ cOpen: true, cOut: false, sOpen: false, sOut: false, browse: false, cSel: this.state.cSel || '#000000' }); }
  componentWillUnmount() { clearTimeout(this.sgT); this.qSeq++; this.sgSeq++; clearTimeout(this.hT); clearTimeout(this.crSaveT); clearInterval(this.crPollI); if (this.crUp) this.crUp.abort(); if (this.dtCtl) this.dtCtl.destroy(); if (this.crCtl) this.crCtl.destroy(); try { window.removeEventListener('popstate', this.onPop); window.removeEventListener('resize', this.onSlRs); cancelAnimationFrame(this.slR); } catch (e) {} try { this.mqDark && this.mqDark.removeEventListener('change', this.onMq); } catch (e) {} clearTimeout(this.ptA); clearTimeout(this.ptB); clearTimeout(this.ptC); clearTimeout(this.popOff); cancelAnimationFrame(this.crRaf); this.galUnmount && this.galUnmount(); clearTimeout(this.unT); clearTimeout(this.tsT); clearInterval(this.pI); clearTimeout(this.cpT); clearTimeout(this.popOn); clearInterval(this.eggI); clearTimeout(this.eggT); clearTimeout(this.fT); document.removeEventListener('pointerdown', this.onDocDown, true); clearTimeout(this.popT); clearTimeout(this.t1); clearTimeout(this.t2); clearTimeout(this.t3); clearTimeout(this.dT); if (this.io) this.io.disconnect(); }
  // Visible edits: published ones, plus the viewer's own still processing; theirs first,
  // then newest first.
  all() {
    const rank = (e) => (e.status === 'published' ? 1 : 0);
    return this.ed.map((e, i) => ({ e, i })).filter(({ e }) => e.status === 'published' || e.mine)
      .sort((a, b) => rank(a.e) - rank(b.e) || (Date.parse(b.e.publishedAt || 0) || 0) - (Date.parse(a.e.publishedAt || 0) || 0) || a.i - b.i);
  }
  // Merges cards from the server into this.ed (one entry per edit, updated in place)
  // and returns their indexes.
  absorb(cards) {
    return (cards || []).map(c => {
      const i = this.byId.get(c.id);
      if (i != null) { Object.assign(this.ed[i], c); return i; }
      this.ed.push(c); this.byId.set(c.id, this.ed.length - 1); return this.ed.length - 1;
    });
  }
  // searchEdits() over the sample edits when there's no backend (demo mode, tests).
  mem() { return this.memo || (this.memo = new MemorySearch(this.props.demo ? demoEdits() : this.ed)); }
  local() { return !!this.props.demo || !this.props.api || !this.props.api.searchEdits; }
  browseInfo() { return this.bd || (this.bdMem || (this.bdMem = this.mem().browse())); }
  // The feed's current query, as the URL and searchEdits() take it.
  feedQuery() { const f = this.state.facet; return f && f.k === 'color' ? { q: '', facet: null, colours: f.list || [f.v] } : f ? { q: '', facet: { k: f.k, v: f.v }, colours: [] } : { q: this.state.q || '', facet: null, colours: [] }; }
  queryFor(q, f) { if (f && f.k === 'color') return { colours: (f.list || [f.v]).slice(0, 4) }; if (f) return { facet: { k: f.k, v: f.v } }; return q ? { q } : {}; }
  // The edits the grid shows, in the server's order.
  list() { return this.state.res.ids.map(i => ({ e: this.ed[i], i })).filter(o => o.e && (o.e.status === 'published' || o.e.mine)); }
  // Starts loading a page and returns the `res` to show meanwhile (or, without a
  // backend, the result itself). `more` appends the next page.
  runQuery(input, more) {
    const res = this.state.res;
    if (more && (!res.next || res.loading || res.more)) return null;
    const seq = ++this.qSeq; this.qIn = input;
    const req = { ...input, cursor: more ? res.next : null };
    const apply = (page) => {
      const cur = this.state.res, add = this.absorb([...(more ? [] : page.pinned || []), ...page.edits]);
      return { ids: more ? [...cur.ids, ...add.filter(i => !cur.ids.includes(i))] : [...new Set(add)], next: page.next, loading: false, more: false, error: null };
    };
    if (this.local()) return apply(this.mem().search(req));
    this.props.api.searchEdits(req).then(
      (page) => { if (seq === this.qSeq) this.setState({ res: apply(page) }); },
      () => { if (seq === this.qSeq) this.setState({ res: { ...(more ? this.state.res : { ids: [], next: null }), loading: false, more: false, error: more ? 'more' : 'load' } }); });
    return more ? { ...res, more: true, error: null } : { ids: [], next: null, loading: true, more: false, error: null };
  }
  search(q, facet) {
    clearTimeout(this.t1); clearTimeout(this.t2); clearTimeout(this.sgT); this.sgSeq++;
    const recent = q ? [q, ...(this.state.recent || []).filter(x => x.toLowerCase() !== q.toLowerCase())].slice(0, 2) : (this.state.recent || []);
    this.closePops();
    const res = this.runQuery(this.queryFor(q, facet || null), false);
    this.setState({ q, draft: q, recent, facet: facet || null, browse: false, view: 'grid', sugg: [], res });
    try { window.scrollTo({ top: 0 }); } catch (e) {}
  }
  loadMore() {
    if (this.state.view !== 'grid') return;
    const res = this.runQuery(this.qIn, true); if (res) this.setState({ res });
  }
  retry() {
    if (this.state.res.error === 'more') { const res = this.runQuery(this.qIn, true); if (res) this.setState({ res }); }
    else this.setState({ res: this.runQuery(this.qIn, false) });
  }
  // Suggestions under the search field while typing (debounced).
  typed(v) {
    this.setState({ draft: v });
    if (!this.state.sOpen || this.state.sOut) this.openSearchPop();
    clearTimeout(this.sgT); const q = v.trim(), seq = ++this.sgSeq;
    if (q.length < 2) { if ((this.state.sugg || []).length) this.setState({ sugg: [] }); return; }
    if (this.local()) { this.setState({ sugg: this.mem().suggest(q) }); return; }
    this.sgT = setTimeout(() => this.props.api.suggest(q).then((list) => { if (seq === this.sgSeq) this.setState({ sugg: list || [] }); }, () => {}), 160);
  }
  // A poster for a suggestion row: the edit itself, or a known edit that matches.
  suggBg(sg) {
    if (sg.edit) return sg.edit.bg;
    const v = sg.value.toLowerCase(), hit = this.ed.find(e => e.status === 'published' && (sg.kind === 'creator' ? e.by.toLowerCase() === v : sg.facet ? (e.tags[sg.facet.k] || []).includes(sg.facet.v) : e.tech.some(t => t.toLowerCase() === v)));
    return hit ? hit.bg : 'var(--u-sf3)';
  }
  pickSugg(sg) {
    if (sg.kind === 'edit' && sg.edit) { const [i] = this.absorb([sg.edit]); this.closePops(); this.setState({ draft: this.state.q, sugg: [] }); this.open(i); return; }
    if (sg.facet) { this.search(sg.facet.v, { ...sg.facet, g: GROUP_LABEL[sg.facet.k] }); return; }
    this.search(sg.value);
  }
  open(i) {
    clearTimeout(this.t3);
    const e = this.ed[i]; if (!e) return;
    const known = !!this.details[e.publicId];
    this.stopPlay(); this.setState({ from: this.state.view === 'saved' || this.state.view === 'galaxy' ? this.state.view : this.state.view === 'detail' ? (this.state.from || 'grid') : 'grid', view: 'detail', cur: i, dLoading: !known, pos: 0, playing: false, started: false, selStep: null, whyOpen: {}, copied: false, bdOpen: false });
    try { window.scrollTo({ top: 0 }); } catch (e) {}
    if (!known && this.props.api) this.props.api.fetchEdit(e.publicId).then((d) => {
      if (d) { this.details[e.publicId] = d; Object.assign(e, d); }
      if (this.state.cur === i) this.setState({ dLoading: false });
      if (!d) this.toast('Couldn’t load that edit');
    }, () => { if (this.state.cur === i) this.setState({ dLoading: false }); this.toast('Couldn’t load that edit'); });
  }
  onbNext() {
    const s = this.state;
    if (s.step === 1 && !s.name.trim()) { this.setState({ nameErr: true, shake: (s.shake || 0) + 1 }); return; }
    if (s.step === 1 && this.signedIn()) {
      const h = normalizeHandle(s.handle || ''), prob = handleProblem(h);
      if (prob) { this.setState({ handleStatus: 'problem', handleMsg: HANDLE_MESSAGES[prob] }); return; }
      if (s.handleStatus === 'problem') return;
      if (s.handleStatus === 'checking') {
        clearTimeout(this.hT); this.hSeq = (this.hSeq || 0) + 1;
        this.checkHandleNow(h, this.hSeq).then((r) => { if (r && r.available && this.state.step === 1) this.setState({ step: 2, nameErr: false }); });
        return;
      }
    }
    if (s.step === 2 && !s.role) return;
    if (s.step === 4) {
      if (s.picks.length < 3) return;
      // Signed in: save the answers to the account. Without a backend (local
      // prototype mode) the questions still run, nothing is stored.
      if (this.signedIn()) this.saveAnswers(); else this.setState({ phase: 'hello' });
      return;
    }
    this.setState({ step: s.step + 1, nameErr: false });
  }
  onbFinish() {
    if (this.state.popping) return;
    if (this.props.api) this.props.api.markIntroSeen();
    try { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { this.setState({ stage: 'app' }); return; } } catch (e) {}
    try { window.scrollTo({ top: 0 }); } catch (e) {}
    this.setState({ popping: 'suck' });
    clearTimeout(this.popOn); clearTimeout(this.popOff);
    this.popOn = setTimeout(() => this.setState({ popping: 'boom' }), 560);
    this.popOff = setTimeout(() => this.setState({ stage: 'app', popping: false }), 1560);
  }
  closeFilter() { if (!this.state.fOpen || this.state.fOut) return; this.setState({ fOut: true }); clearTimeout(this.fT); this.fT = setTimeout(() => this.setState({ fOpen: false, fOut: false }), 200); }
  filterVals(s) {
    const NAV = [['trend', 'Trending', 'M3.5 16.5l5.5-5.5 4 4 7.5-7.5M15 7.5h5.5V13'], ['cat', 'Categories', 'M6.5 4.5h11M4.5 8.5h15M4.5 12.5h15v7h-15z'], ['fmt', 'Format', 'M8 3.5h7.5a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 19V5A1.5 1.5 0 0 1 8 3.5zM19.5 7v10'], ['tq', 'Technique', 'M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'], ['seq', 'Creative Sequences', 'M4 4.5h4.5V9H4zM15.5 15h4.5v4.5h-4.5zM6.25 9v3.5a2.5 2.5 0 0 0 2.5 2.5h6.75']];
    const nav = s.fNav || 'trend', fq = (s.fq || '').trim().toLowerCase();
    const mini = (e, k) => ({ key: 'th' + k, bg: e.bg, txt: e.txt ? e.txt.split('\n')[0].slice(0, 5) : '', tf: e.tf || 'inherit', ts: Math.max(10, Math.round((e.ts || 40) * .26)) + 'px', tw: e.tw || 400, ti: e.ti || 'normal', tc: e.tc || '#FFFFFF', y: k ? '10px' : '0px' });
    let n = 0;
    const bd = this.browseInfo();
    const groups = bd.groups.filter(g => nav === 'trend' || nav === g.k).map(({ k, label, values }) => {
      const items = values.filter(x => !fq || x.label.toLowerCase().includes(fq));
      const cards = items.map(({ label: v, thumbs }, j) =>
        ({ key: k + j, label: v, span: j === 2 || j === 5 ? 2 : 1, dl: (.12 + (n++) * .025).toFixed(3) + 's', thumbs: thumbs.map((e, t) => mini(e, t)), go: () => { this.closeFilter(); this.search(v, { k, v, g: label }); } }));
      return { key: k, label, cards };
    }).filter(g => g.cards.length);
    const eds = bd.editors;
    return {
      fShow: !!s.fOpen, fAnim: s.fOut ? 'out' : 'in', fq: s.fq || '', fTrending: nav === 'trend' && !fq, fSections: groups, fEmpty: !groups.length,
      fNav: NAV.map(([k, label, d], j) => ({ key: k, label, d, cur: nav === k ? 'true' : 'false', bg: nav === k ? 'var(--u-sf3)' : 'transparent', dl: (.06 + j * .03).toFixed(2) + 's', pick: () => this.setState({ fNav: k }) })),
      fEditors: eds.slice(0, 7).map((e, j) => ({ key: e.by, by: e.by, bg: e.bg, tc: e.tc || '#FFFFFF', ini: e.by.slice(1, 3).toUpperCase(), dl: (.1 + j * .03).toFixed(2) + 's', go: () => { this.closeFilter(); this.search(e.by); } })),
      fFormats: [['Vertical Videos', 'M8 3.5h8a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 19V5A1.5 1.5 0 0 1 8 3.5z'], ['Horizontal Videos', 'M3.5 5.5h17v11h-17zM9 20.5h6M12 16.5v4'], ['YouTube Videos', 'M3.5 7.5a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3zM10 9v6l5-3z']].map(([v, d]) => ({ key: v, label: v, d, go: () => { this.closeFilter(); this.search(v, { k: 'fmt', v, g: 'Format' }); } })),
      onFq: (ev) => this.setState({ fq: ev.target.value }),
      fqKey: (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); const q = (this.state.fq || '').trim(); this.closeFilter(); this.search(q); } },
      filterKey: (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); this.closeFilter(); } },
      closeFilter: () => this.closeFilter(),
      fFocus: this.ffCb || (this.ffCb = (el) => { if (el) setTimeout(() => { try { el.focus(); } catch (e) {} }, 80); })
    };
  }
  eggSpawn() {
    const el = this.logoEl; if (!el) return;
    const r = el.getBoundingClientRect(), now = Date.now(), kinds = ['poster', 'clap', 'reel', 'play', 'strip', 'poster'];
    const alive = (this.state.drops || []).filter(d => d.end > now);
    if (alive.length > 28) { this.setState({ drops: alive }); return; }
    const add = [0, 1].map(() => { const k = kinds[Math.floor(Math.random() * kinds.length)], dur = 1.6 + Math.random() * 1.1, e = DEMO[Math.floor(Math.random() * DEMO.length)];
      this.dropN = (this.dropN || 0) + 1;
      return { key: 'd' + this.dropN, kind: k, x: (r.left + r.width / 2) + 'px', y: (r.top + r.height / 2) + 'px', dx: Math.round(60 + Math.random() * Math.min(900, innerWidth * .6)) + 'px', up: -Math.round(40 + Math.random() * 120) + 'px', r: Math.round((Math.random() < .5 ? -1 : 1) * (120 + Math.random() * 420)) + 'deg', dur: dur.toFixed(2) + 's', bg: e.bg, end: now + dur * 1000 + 100 }; });
    this.setState({ drops: [...alive, ...add] });
  }
  eggStart() {
    try { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
    if (this.eggI) return;
    this.eggSpawn(); this.eggI = setInterval(() => this.eggSpawn(), 150);
  }
  eggStop() {
    clearInterval(this.eggI); this.eggI = null;
    clearTimeout(this.eggT); this.eggT = setTimeout(() => { const now = Date.now(), d = (this.state.drops || []).filter(x => x.end > now); this.setState({ drops: d }); if (d.length) this.eggStop(); }, 1200);
  }
  dockOn(k, s) { const f = s.view === 'detail' ? s.from : s.view; return k === 'new' ? f === 'new' : k === 'boards' ? f === 'saved' : k === 'galaxy' ? f === 'galaxy' : k === 'home' ? !(f === 'new' || f === 'saved' || f === 'galaxy') : false; }
  applyTheme(t) { let light = t === 'light'; if (t === 'system') { try { light = window.matchMedia('(prefers-color-scheme: light)').matches; } catch (e) {} } try { document.documentElement.classList.toggle('uv-light', light); } catch (e) {} }
  setTheme(t) { this.setState({ theme: t }); this.applyTheme(t); try { localStorage.setItem('uv-theme', t); } catch (e) {} this.persistSettings({ theme: t }); }
  exploreGo(ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    const el = document.getElementById('uv-browse'); if (!el) return;
    const head = document.querySelector('.uv-head'), off = head ? head.getBoundingClientRect().height : 0;
    const from = window.scrollY, to = Math.max(0, from + el.getBoundingClientRect().top - off - 8), dist = to - from;
    let reduce = false; try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    cancelAnimationFrame(this.exR);
    if (reduce || Math.abs(dist) < 2) { window.scrollTo(0, to); return; }
    const dur = Math.min(1100, Math.max(650, Math.abs(dist) * .9)), t0 = performance.now();
    const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const stop = () => { cancelAnimationFrame(this.exR); window.removeEventListener('wheel', stop); window.removeEventListener('touchstart', stop); };
    window.addEventListener('wheel', stop, { passive: true, once: true }); window.addEventListener('touchstart', stop, { passive: true, once: true });
    const step = now => { const t = Math.min(1, (now - t0) / dur); window.scrollTo(0, from + dist * ease(t)); if (t < 1) this.exR = requestAnimationFrame(step); else stop(); };
    this.exR = requestAnimationFrame(step);
  }
  openGal() {
    this.closePops && this.closePops(); this.stopPlay && this.stopPlay(); this.setState({ view: 'galaxy', dock: false });
    if (this.galLoaded || this.local()) return;
    this.galLoaded = true;
    this.props.api.searchEdits({ limit: 120 }).then((p) => { this.absorb(p.edits); if (this.gx) this.gx.dirty = true; this.setState({ galN: this.ed.length }); }, () => { this.galLoaded = false; });
  }
  galVals(s) {
    const mode = s.galMode || 'grid', flt = s.galFilter || 'all';
    const MODES = [['grid', 'Grid', 'M5 5h4v4H5zM15 5h4v4h-4zM5 15h4v4H5zM15 15h4v4h-4z'], ['focus', 'Close up', 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z']];
    const n = this.galIds(flt).length;
    return {
      stageRef: this.galCb || (this.galCb = (el) => { if (el) this.galMount(el); else this.galUnmount(); }),
      stageLabel: 'Edits canvas. Arrow keys move, plus and minus zoom, Enter opens the edit in front.',
      close: () => this.search(''), count: n + (n === 1 ? ' edit' : ' edits'),
      filters: [['all', 'All'], ['v', 'Vertical'], ['w', 'Wide']].map(([k, label]) => ({ key: k, label, on: flt === k ? 'true' : 'false', go: () => { this.setState({ galFilter: k }); if (this.gx) this.gx.dirty = true; } })), helpKey: 'h' + mode,
      modes: MODES.map(([k, label, d]) => ({ key: k, label, d, fill: k === 'focus' && mode === k ? 'currentColor' : 'none', on: mode === k ? 'true' : 'false', go: () => this.setState({ galMode: k }) })),
      help: mode === 'globe' ? 'Drag or scroll to turn the globe, click an edit to open it' : 'Drag to wander, scroll to zoom, click an edit to open it', zoomIn: () => this.galZoom(1.25), zoomOut: () => this.galZoom(1 / 1.25),
    };
  }
  galIds(f) { const all = this.all().filter(o => o.e.status === 'published'); return (f === 'v' ? all.filter(o => o.e.fmt === 'portrait') : f === 'w' ? all.filter(o => o.e.fmt === 'landscape') : all).map(o => o.i); }
  galZoom(k) { if (this.gx) this.gx.zT = Math.max(.5, Math.min(2.2, this.gx.zT * k)); }
  galMount(el) {
    if (this.gx && this.gx.el === el) return;
    this.galUnmount();
    const blobs = document.createElement('div'); blobs.className = 'gx-blobs';
    const nodes = document.createElement('div'); nodes.className = 'gx-nodes';
    const tip = document.createElement('div'); tip.className = 'gx-tip'; tip.innerHTML = '<span class="gx-lt"></span><span class="gx-ld"></span>';
    el.appendChild(blobs); el.appendChild(nodes); el.appendChild(tip);
    const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const P = { grid: { cell: 188, jit: 0, off: .5, vary: 0, size: .84, fish: .08, push: 0, row: .9 }, focus: { cell: 430, jit: 0, off: .5, vary: 0, size: .8, fish: .025, push: 0, row: 1.02 } };
    const mem = this.gxMem || { u: 0, v: 0, z: 1 };
    const g = this.gx = { el, blobs, nodes, tip, pool: [], u: mem.u, v: mem.v, vu: 0, vv: 0, z: mem.z, zT: mem.z, cur: { ...P.grid }, mx: -1e4, my: -1e4, hi: -1, drag: null, moved: 0, raf: 0, reduce, dirty: true, mode: '' };
    const hash = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
    const node = () => {
      const bl = document.createElement('div'); bl.className = 'gx-blob'; blobs.appendChild(bl);
      const n = document.createElement('div'); n.className = 'gx-node';
      n.innerHTML = '<div class="gx-frame"><div class="gx-pic"><span class="gx-txt"></span></div></div><div class="gx-lab"><span class="gx-lt"></span><span class="gx-ld"></span></div>';
      nodes.appendChild(n);
      return { b: bl, n, f: n.firstChild, pic: n.firstChild.firstChild, txt: n.firstChild.firstChild.firstChild, lab: n.lastChild, lt: n.lastChild.firstChild, ld: n.lastChild.lastChild, key: '', i: -1, s: 1 };
    };
    const fill = (o, i, globe) => { const e = this.ed[i]; o.i = i; o.n.dataset.i = i; const r = e.r.split('/').map(Number), ar = r[0] / r[1], M = globe ? 96 : 92; const w = ar >= 1 ? M : M * ar, h = ar >= 1 ? M / ar : M;
      o.pic.style.width = w.toFixed(1) + 'px'; o.pic.style.height = h.toFixed(1) + 'px'; o.pic.style.background = e.bg;
      o.txt.textContent = e.txt || ''; o.txt.style.fontFamily = e.tf || 'inherit'; o.txt.style.fontWeight = e.tw || 400; o.txt.style.fontStyle = e.ti || 'normal'; o.txt.style.color = e.tc || 'inherit'; o.txt.style.letterSpacing = e.tl || '0'; o.txt.style.fontSize = Math.max(4, Math.round((e.ts || 40) * (ar >= 1 ? .16 : .2) * 62 / 62)) + 'px';
      o.lt.textContent = e.t; o.ld.textContent = e.dur; };
    const pick = (cx, cy, n) => { if (n < 3) return ((cx + cy) % n + n) % n; const b = (x, y) => Math.floor(hash(x * 1.37 + .5, y * 2.11 - .3) * n); let v = b(cx, cy); const L = b(cx - 1, cy), U = b(cx, cy - 1), U2 = b(cx + 1, cy - 1); for (let t = 0; t < n && (v === L || v === U || v === U2); t++) v = (v + 1) % n; return v; };
    const hide = (from) => { for (let j = from; j < g.pool.length; j++) { const o = g.pool[j]; o.n.style.display = 'none'; o.b.style.display = 'none'; o.key = ''; } };
    const showTip = () => { const o = g.pool.find(x => x.i === g.hi && x.n.style.display !== 'none' && x.hov); if (g.hi < 0 || g.drag || g.mode === 'focus' || !o) { g.tip.style.opacity = '0'; return; } const e = this.ed[g.hi]; if (g.tipI !== g.hi) { g.tip.firstChild.textContent = e.t; g.tip.lastChild.textContent = e.dur; g.tipI = g.hi; } const W = el.clientWidth, tx = Math.min(W - 220, g.mx + 16), ty = g.my + 18; g.tip.style.opacity = '1'; g.tip.style.transform = 'translate3d(' + tx.toFixed(0) + 'px,' + ty.toFixed(0) + 'px,0)'; };
    const tick = () => {
      g.raf = requestAnimationFrame(tick);
      const st = this.state, mode = st.galMode || 'grid', W = el.clientWidth, H = el.clientHeight, ids = this.galIds(st.galFilter || 'all'), fk = st.galFilter || 'all';
      if (mode !== g.mode) { const wasGlobe = g.mode === 'globe'; g.mode = mode; g.dirty = true; el.classList.toggle('globe', mode === 'globe'); if (!g.reduce) { nodes.animate && nodes.animate([{ opacity: 0, transform: wasGlobe || mode === 'globe' ? 'scale(.96)' : 'none' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.23,1,.32,1)' }); } }
      const dz = g.zT - g.z; g.z = Math.abs(dz) > 1e-3 && !g.reduce ? g.z + dz * .16 : g.zT;
      if (!g.drag) { g.u += g.vu; g.v += g.vv; g.vu *= .92; g.vv *= .92; if (Math.abs(g.vu) + Math.abs(g.vv) < 1e-4) { g.vu = 0; g.vv = 0; } }
      if (!ids.length) { hide(0); return; }
      g.pool.forEach(o => { o.hov = false; });
      let k = 0;
      if (mode === 'globe') {
        if (!g.drag && g.hi < 0 && !g.reduce && !g.vu) g.u += .0016;
        const COLS = 18, ROWS = 5, dLon = Math.PI * 2 / COLS, dLat = .27, Rr = Math.min(W * .5, H * .62) * g.z, tile = Rr * dLon * .8;
        g.v = Math.max(-1.6, Math.min(1.6, g.v)); const pitch = -g.v * dLat * 1.1, cp = Math.cos(pitch), sp = Math.sin(pitch);
        g.lastCell = Rr * dLon;
        for (let cy = -ROWS; cy <= ROWS; cy++) { const lat = cy * dLat, ca = Math.cos(lat), sa = Math.sin(lat);
          for (let cx = 0; cx < COLS; cx++) {
            const lon = (cx + (cy & 1 ? .5 : 0)) * dLon - g.u * dLon, cb = Math.cos(lon), sb = Math.sin(lon);
            const z = -sa * sp * Rr + ca * cb * cp * Rr; if (z < Rr * .08) continue;
            const o = g.pool[k] || (g.pool[k] = node()); k++;
            const i = ids[((cx * 5 + cy * 11) % ids.length + ids.length) % ids.length], key = 'g' + cx + ',' + cy + fk;
            if (o.key !== key || o.i !== i || g.dirty) { o.key = key; fill(o, i, true); }
            o.n.style.display = ''; o.b.style.display = 'none'; o.hov = true;
            const dim = Math.max(.25, Math.min(1, z / Rr * 1.4));
            o.n.style.transform = 'translate3d(' + (W / 2).toFixed(1) + 'px,' + (H / 2 + 10).toFixed(1) + 'px,0) rotateX(' + pitch.toFixed(4) + 'rad) rotateY(' + lon.toFixed(4) + 'rad) rotateX(' + (-lat).toFixed(4) + 'rad) translateZ(' + Rr.toFixed(1) + 'px)';
            o.n.style.opacity = dim.toFixed(2); o.n.style.zIndex = Math.round(z);
            o.f.style.transform = 'scale(' + (tile / 100 * (o.i === g.hi ? 1.06 : 1)).toFixed(3) + ')';
            o.lab.style.opacity = '0';
          } }
      } else {
        const T = P[mode], a = g.reduce ? 1 : .14; for (const kk of Object.keys(T)) { const d = T[kk] - g.cur[kk]; g.cur[kk] = Math.abs(d) > 1e-3 ? g.cur[kk] + d * a : T[kk]; }
        const c = g.cur, cell = c.cell * g.z; g.lastCell = cell;
        const cx0 = Math.floor(g.u - W / 2 / cell) - 2, cx1 = Math.ceil(g.u + W / 2 / cell) + 1, cy0 = Math.floor((g.v - H / 2 / cell) / c.row) - 1, cy1 = Math.ceil((g.v + H / 2 / cell) / c.row) + 1;
        const Rf = cell * 1.5, labOn = mode === 'focus' && cell * c.size > 230;
        for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
          const hj = hash(cx, cy), hk = hash(cy + 3.1, cx - 7.7), qk = 1 + (hash(cx * 1.7, cy * 2.3) - .5) * 2 * c.vary;
          let sx = (cx + (cy & 1 ? c.off : 0) + (hj - .5) * 2 * c.jit - g.u) * cell + W / 2, sy = (cy * c.row + (hk - .5) * 2 * c.jit - g.v) * cell + H / 2;
          const base = cell * c.size * qk; if (sx < -base || sx > W + base || sy < -base || sy > H + base) continue;
          const o = g.pool[k] || (g.pool[k] = node()); k++;
          const i = ids[pick(cx, cy, ids.length)], key = cx + ',' + cy + fk;
          if (o.key !== key || o.i !== i || g.dirty) { o.key = key; fill(o, i, false); o.s = 1; }
          o.n.style.display = ''; o.b.style.display = 'none'; o.n.style.opacity = ''; o.hov = true;
          const dx = sx - g.mx, dy = sy - g.my, d = Math.hypot(dx, dy), fe0 = Math.max(0, 1 - d / Rf), fe = fe0 * fe0 * (3 - 2 * fe0);
          const want = 1 + c.fish * fe; o.s = g.reduce ? want : o.s + (want - o.s) * .18;
          if (d > 1 && d < Rf) { const pushK = c.push * cell * fe * (1 - Math.min(1, d / (cell * .5)) * 0) * (d < cell * .45 ? d / (cell * .45) : 1); sx += dx / d * pushK; sy += dy / d * pushK; }
          const sc = base * o.s / 100;
          o.n.style.transform = 'translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0)'; o.n.style.zIndex = Math.round(o.s * 100);
          o.f.style.transform = 'scale(' + sc.toFixed(3) + ')';
          o.b.style.transform = 'translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0) scale(' + (sc * .98).toFixed(3) + ')';
          if (labOn) { o.lab.style.opacity = '1'; o.lab.style.width = (base * o.s * .78).toFixed(0) + 'px'; o.lab.style.marginLeft = (-base * o.s * .39).toFixed(0) + 'px'; o.lab.style.transform = 'translate3d(0,' + (base * o.s * .47 + 10).toFixed(1) + 'px,0)'; }
          else o.lab.style.opacity = '0';
        }
      }
      hide(k); g.dirty = false; showTip();
    };
    const local = (ev) => { const r = el.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    const hitI = (ev) => { const t = ev.target && ev.target.closest ? ev.target.closest('.gx-node') : null; return t && t.dataset.i != null ? +t.dataset.i : -1; };
    g.on = {
      down: (ev) => { if (ev.button !== 0) return; el.setPointerCapture && el.setPointerCapture(ev.pointerId); const [x, y] = local(ev); g.drag = { x, y, t: performance.now(), i: hitI(ev) }; g.moved = 0; g.vu = g.vv = 0; el.classList.add('drag'); },
      move: (ev) => { const [x, y] = local(ev); g.mx = x; g.my = y; if (!g.drag) { g.hi = hitI(ev); return; } g.hi = -1; const dx = x - g.drag.x, dy = y - g.drag.y, cell = (g.lastCell || 200); g.moved += Math.abs(dx) + Math.abs(dy); g.u -= dx / cell; g.v -= dy / cell; const cl = (v) => Math.max(-.22, Math.min(.22, v)); g.vu = cl(-dx / cell); g.vv = cl(-dy / cell); g.drag.x = x; g.drag.y = y; g.drag.t = performance.now(); },
      up: () => { if (!g.drag) return; el.classList.remove('drag'); const was = g.moved, idle = performance.now() - g.drag.t > 90, i = g.drag.i; g.drag = null; if (g.reduce || idle) { g.vu = g.vv = 0; } if (was < 6) { g.vu = g.vv = 0; if (i >= 0) this.open(i); } },
      leave: () => { if (!g.drag) { g.mx = -1e4; g.my = -1e4; g.hi = -1; } },
      wheel: (ev) => { ev.preventDefault(); const cell = g.lastCell || 200; if (ev.ctrlKey) { this.galZoom(Math.exp(-ev.deltaY * .01)); return; } if ((this.state.galMode || 'grid') === 'globe') { g.u += (ev.deltaY + ev.deltaX) / cell * .6; return; } if (ev.shiftKey || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) { g.u += (ev.deltaX || ev.deltaY) / cell; return; } this.galZoom(Math.exp(-ev.deltaY * .0015)); },
      key: (ev) => { const K = ev.key, st = .06; if (K === 'ArrowLeft') g.vu = -st; else if (K === 'ArrowRight') g.vu = st; else if (K === 'ArrowUp') g.vv = -st; else if (K === 'ArrowDown') g.vv = st; else if (K === '+' || K === '=') this.galZoom(1.2); else if (K === '-') this.galZoom(1 / 1.2); else if (K === 'Escape') this.search(''); else if (K === 'Enter') this.galPickCenter(); else return; ev.preventDefault(); if (g.reduce) { g.u += g.vu * 8; g.v += g.vv * 8; g.vu = g.vv = 0; } },
    };
    el.addEventListener('pointerdown', g.on.down); el.addEventListener('pointermove', g.on.move); el.addEventListener('pointerup', g.on.up); el.addEventListener('pointercancel', g.on.up); el.addEventListener('pointerleave', g.on.leave); el.addEventListener('wheel', g.on.wheel, { passive: false }); el.addEventListener('keydown', g.on.key);
    g.raf = requestAnimationFrame(tick);
  }
  galPickCenter() { const g = this.gx; if (!g) return; const W = g.el.clientWidth, H = g.el.clientHeight; let best = null, bd = 1e9; g.pool.forEach(o => { if (o.n.style.display === 'none') return; let d; if (g.mode === 'globe') d = -(+o.n.style.zIndex || 0); else { const m = /translate3d\(([-\d.]+)px,([-\d.]+)px/.exec(o.n.style.transform); if (!m) return; d = Math.hypot(+m[1] - W / 2, +m[2] - H / 2); } if (d < bd) { bd = d; best = o; } }); if (best) this.open(best.i); }
  galUnmount() { const g = this.gx; if (!g) return; cancelAnimationFrame(g.raf); this.gxMem = { u: g.u, v: g.v, z: g.zT }; const el = g.el; if (g.on) { el.removeEventListener('pointerdown', g.on.down); el.removeEventListener('pointermove', g.on.move); el.removeEventListener('pointerup', g.on.up); el.removeEventListener('pointercancel', g.on.up); el.removeEventListener('pointerleave', g.on.leave); el.removeEventListener('wheel', g.on.wheel); el.removeEventListener('keydown', g.on.key); } try { el.innerHTML = ''; } catch (e) {} this.gx = null; }
  openSaved() { if (!this.requireAuth('boards', '/saved')) return; this.closePops && this.closePops(); this.stopPlay && this.stopPlay(); this.setState({ view: 'saved', sAdding: false }); try { window.scrollTo({ top: 0 }); } catch (e) {} }
  savedVals(s) {
    const saved = s.saved || {}, bo = s.boardOf || {}, list = s.boardList || [];
    const ED = this.ed, ids = Object.keys(saved).map(Number).filter(i => ED[i]);
    const inB = (b) => ids.filter(i => b === 'all' ? true : b === '' ? !bo[i] : bo[i] === b);
    const sel = list.includes(s.sBoard) || s.sBoard === 'all' || s.sBoard === '' ? s.sBoard : 'all';
    const sorted = (arr) => [...arr].sort(s.sSort === 'az' ? (a, b) => ED[a].t.localeCompare(ED[b].t) : (a, b) => saved[b] - saved[a]);
    const n = (k) => k === 1 ? '1 edit' : k + ' edits';
    const cov = (arr) => { const p = sorted(arr).slice(0, 3).map(i => ED[i].bg); return { c1: p[0] || 'transparent', c2: p[1] || p[0] || 'transparent', c3: p[2] || p[1] || p[0] || 'transparent', empty: !p.length, coverCls: p.length ? '' : 'blank' }; };
    const unsorted = inB('');
    const boards = [['all', 'All saved'], ...list.map(b => [b, b]), ...(unsorted.length ? [['', 'Not on a board']] : [])].map(([k, name]) => { const arr = inB(k); return { key: 'b-' + (k || 'none'), name, count: n(arr.length), on: sel === k ? 'true' : 'false', ...cov(arr), go: () => this.setState({ sBoard: k }) }; });
    const shown = sorted(inB(sel));
    const title = sel === 'all' ? 'All saved' : sel === '' ? 'Not on a board' : sel;
    return {
      sub: ids.length ? n(ids.length) + ' across ' + list.length + (list.length === 1 ? ' board' : ' boards') : 'Edits you save from the feed collect here.',
      boards, title, shown: shown.length ? n(shown.length) : '', boardOpts: list.map(v => ({ key: v, v })),
      sorts: [['recent', 'Recent'], ['az', 'A to Z']].map(([k, label]) => ({ key: k, label, on: (s.sSort || 'recent') === k ? 'true' : 'false', go: () => this.setState({ sSort: k }) })),
      none: !shown.length, emptyHead: ids.length ? 'This board is empty' : 'Nothing saved yet',
      emptyText: ids.length ? 'Move edits here from All saved with the board menu on each one, or save new ones from the feed.' : 'Tap Save on any edit in the feed. It lands here, ready to sort into boards.',
      browse: () => this.search(''),
      gridKey: 'g-' + (sel || 'none') + '-' + (s.sSort || 'recent'), sortCls: s.sSort === 'az' ? 'is-az' : '',
      items: shown.map((i, ix) => { const e = ED[i], pp = this.poster(e); return { key: 'sv' + i, ...pp, dl: Math.min(ix, 10) * 40 + 'ms', title: e.t, by: e.by, dur: e.dur, ratio: e.r, tech: e.tech.join(', '), board: bo[i] || '', selId: 'svb' + i,
        tsS: Math.max(12, Math.round((e.ts || 40) * .55)) + 'px',
        open: () => this.open(i),
        move: (ev) => { const v = ev.target.value, m = { ...(this.state.boardOf || {}) }; if (v) m[i] = v; else delete m[i]; this.setState({ boardOf: m }); this.toast(v ? 'Moved to ' + v : 'Taken off its board'); },
        unsave: (ev) => { const go = () => { const sv = { ...this.state.saved }, was = sv[i], wb = (this.state.boardOf || {})[i]; if (was == null) return; delete sv[i]; clearTimeout(this.unT); this.setState({ saved: sv, sUndo: { i, was, wb } }); this.unT = setTimeout(() => this.setState({ sUndo: null }), 4000); }; let reduce = false; try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {} const li = ev && ev.currentTarget && ev.currentTarget.closest ? ev.currentTarget.closest('.sv-item') : null; if (!li || reduce) { go(); return; } li.classList.add('sv-out'); setTimeout(go, 200); } }; }),
      hasUndo: !!s.sUndo, undoTitle: s.sUndo && ED[s.sUndo.i] ? ED[s.sUndo.i].t : '',
      undo: () => { const u = this.state.sUndo; if (!u) return; clearTimeout(this.unT); const m = { ...(this.state.boardOf || {}) }; if (u.wb) m[u.i] = u.wb; this.setState({ saved: { ...this.state.saved, [u.i]: u.was }, boardOf: m, sUndo: null }); },
      adding: !!s.sAdding, notAdding: !s.sAdding, bName: s.sBName || '',
      startBoard: () => this.setState({ sAdding: true, sBName: '' }), cancelBoard: () => this.setState({ sAdding: false }),
      onBName: (ev) => this.setState({ sBName: ev.target.value }),
      bKey: (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); this.setState({ sAdding: false }); } },
      focusRef: this.svFocusCb || (this.svFocusCb = (el) => { if (el) try { el.focus(); } catch (e) {} }),
      addBoard: (ev) => { ev.preventDefault(); const v = (this.state.sBName || '').trim(); if (!v) return; const L = this.state.boardList || []; if (L.some(x => x.toLowerCase() === v.toLowerCase())) { this.setState({ sAdding: false, sBoard: L.find(x => x.toLowerCase() === v.toLowerCase()) }); return; } this.setState({ boardList: [...L, v], sAdding: false, sBoard: v }); this.toast('Board “' + v + '” created'); },
    };
  }
  blankForm() { return { cUrl: '', cFile: '', cSize: 0, cDur: 0, cRatio: '', cFmt: '9 / 16', cFmtTouched: false, cTitle: '', cDesc: '', cBoard: '', cTechs: [], cTq: '', cSw: [], cCredit: '', cCreditName: '', cRights: false, cMarks: [], cErr: '', cUrlDraft: '', cDraftId: null, cDirty: false, cTried: false, cDrag: false, cAdd: null, cAddText: '', cPlaying: true, cLastMark: null, cVideo: null, cUp: null, cSaving: false, cPublishing: false, cImporting: false }; }
  openCreate() {
    if (!this.requireAuth('create', '/new')) return;
    this.closePops && this.closePops(); this.setState({ view: 'new', ...(this.state.cTitle === undefined ? this.blankForm() : {}) }); try { window.scrollTo({ top: 0 }); } catch (e) {}
    this.loadDrafts();
  }
  loadDrafts() {
    if (this.crDraftsLoaded || !this.props.api || !this.signedIn()) return;
    this.crDraftsLoaded = true;
    this.props.api.listDrafts().then((list) => this.setState({ cDrafts: list || [] }), () => { this.crDraftsLoaded = false; });
  }
  // Every form change marks the draft dirty and schedules an autosave.
  cSet(o) { this.crRev = (this.crRev || 0) + 1; this.setState({ ...o, cDirty: true }); this.autosave(); }
  autosave() { clearTimeout(this.crSaveT); this.crSaveT = setTimeout(() => this.saveNow(false), 1200); }
  draftPayload() {
    const s = this.state;
    return { title: s.cTitle || '', description: s.cDesc || '', original_link: s.cCredit || '', credit_name: s.cCreditName || '', format: FMT_OF_RATIO[s.cFmt] || 'portrait',
      markers: (s.cMarks || []).filter(m => m.name.trim()).map(m => ({ t_ms: Math.round(m.sec * 1000), name: m.name.trim().slice(0, 60) })).slice(0, LIMITS.maxMarkers), rights: !!s.cRights };
  }
  // Saves the form to its draft (creating it on first save). Resolves to the draft id.
  saveNow(manual) {
    clearTimeout(this.crSaveT);
    const s = this.state, api = this.props.api;
    if (!api || !this.signedIn()) return Promise.resolve(null);
    if (this.crSaving) { this.crResave = true; return this.crSaving; }
    const empty = !s.cTitle && !s.cDesc && !s.cVideo && !(s.cMarks || []).length && !s.cCredit;
    if (!s.cDraftId && empty && !manual) return Promise.resolve(null);
    const rev = this.crRev || 0, payload = this.draftPayload(), video = s.cVideo;
    this.setState({ cSaving: true });
    this.crSaving = api.saveDraft({ id: s.cDraftId, videoId: video ? video.id : null, payload }).then((r) => {
      this.crSaving = null;
      if (!r.ok) { this.setState({ cSaving: false }); if (manual) this.toast('Couldn’t save the draft. Try again.'); return null; }
      const entry = { id: r.id, updatedAt: r.updatedAt, payload, video };
      const list = [entry, ...(this.state.cDrafts || []).filter(d => d.id !== r.id)];
      this.setState({ cSaving: false, cDraftId: r.id, cDrafts: list, ...(rev === (this.crRev || 0) ? { cDirty: false } : {}) });
      if (manual) this.toast('Draft saved');
      if (this.crResave) { this.crResave = false; return this.saveNow(false); }
      return r.id;
    }, () => { this.crSaving = null; this.setState({ cSaving: false }); if (manual) this.toast('Couldn’t save the draft. Try again.'); return null; });
    return this.crSaving;
  }
  openDraft(d) {
    if (this.state.cUp && this.state.cUp.phase === 'uploading') { this.toast('Wait for the upload to finish'); return; }
    const pl = d.payload || {}, v = d.video;
    clearInterval(this.crPollI);
    this.setState({ ...this.blankForm(), cDrafts: this.state.cDrafts, cDraftId: d.id, cTitle: pl.title || '', cDesc: pl.description || '', cCredit: pl.original_link || '', cCreditName: pl.credit_name || '', cRights: !!pl.rights,
      cFmt: RATIO_OF_FMT[pl.format] || '9 / 16', cFmtTouched: !!pl.format, cMarks: (pl.markers || []).map((m, k) => ({ id: 'm' + d.id + k, sec: m.t_ms / 1000, name: m.name })),
      cVideo: v, cFile: (v && v.filename) || '', cSize: (v && v.sizeBytes) || 0, cDur: v && v.durationMs ? v.durationMs / 1000 : 0,
      cUp: v && (v.status === 'waiting' || v.status === 'processing') ? { phase: 'processing', pct: 100 } : null,
      cErr: v && v.status === 'errored' ? this.videoError(v.error) : '', cPlaying: false });
    if (v && (v.status === 'waiting' || v.status === 'processing')) this.pollVideo(v.id);
  }
  videoError(code) { return code === 'too_long' ? LIMIT_MESSAGES.too_long : 'This video couldn’t be processed. Try another file.'; }
  // Mux transcodes in the background; check until the video is ready.
  pollVideo(id) {
    clearInterval(this.crPollI);
    const api = this.props.api; if (!api) return;
    this.crPollI = setInterval(() => {
      api.getVideo(id).then((v) => {
        if (!v || !this.state.cVideo || this.state.cVideo.id !== id) return;
        if (v.status === 'ready') { clearInterval(this.crPollI); this.setState({ cVideo: v, cUp: null, cDur: this.state.cDur || (v.durationMs || 0) / 1000 }); }
        else if (v.status === 'errored') { clearInterval(this.crPollI); this.setState({ cVideo: v, cUp: { phase: 'error', pct: 0 }, cErr: this.videoError(v.error) }); }
      }, () => {});
    }, 4000);
  }
  takeFile(f) {
    if (!f) return;
    if (!ACCEPTED_VIDEO_TYPES.includes(f.type)) { this.setState({ cErr: LIMIT_MESSAGES.wrong_type }); return; }
    if (f.size > LIMITS.maxBytes) { this.setState({ cErr: LIMIT_MESSAGES.too_big }); return; }
    if (this.crUp) { this.crUp.abort(); this.crUp = null; }
    clearInterval(this.crPollI);
    let url = ''; try { url = URL.createObjectURL(f); } catch (e) {}
    const base = f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
    this.cSet({ cUrl: url, cFile: f.name, cSize: f.size, cErr: '', cDrag: false, cMarks: this.state.cUrl || this.state.cVideo ? [] : this.state.cMarks, cAdd: null, cPlaying: true, cTitle: this.state.cTitle || (base ? base[0].toUpperCase() + base.slice(1) : ''), cVideo: null, cUp: null });
    const api = this.props.api;
    if (!api || !this.signedIn()) return;
    // Upload: our server checks the limits and returns a direct-upload URL; the file
    // then goes to the video host in resumable chunks.
    this.setState({ cUp: { phase: 'uploading', pct: 0 } });
    api.requestUpload(f).then((r) => {
      if (!r.ok) { this.setState({ cUp: null, cErr: uploadMessage(r.error) }); return; }
      const video = { id: r.videoId, status: 'waiting', source: 'upload', playbackId: null, externalId: null, externalUrl: null, thumb: null, durationMs: null, width: null, height: null, filename: f.name, sizeBytes: f.size, error: null };
      this.setState({ cVideo: video }); this.saveNow(false);
      this.crUp = api.sendFile(r.uploadUrl, f, {
        progress: (pct) => { if (!this.state.cUp || this.state.cUp.pct !== pct) this.setState({ cUp: { phase: 'uploading', pct } }); },
        done: () => { this.crUp = null; this.setState({ cUp: { phase: 'processing', pct: 100 } }); this.pollVideo(r.videoId); },
        error: (msg) => { this.crUp = null; this.setState({ cUp: { phase: 'error', pct: 0 }, cErr: msg }); },
      });
    }, () => this.setState({ cUp: null, cErr: uploadMessage('failed') }));
  }
  // The preview's <video> or <iframe> mounted: wire a controller for the timeline.
  crMount(el, kind) {
    if (this.crCtl) { this.crCtl.destroy(); this.crCtl = null; }
    if (!el) return;
    const s = this.state, v = s.cVideo;
    if (kind === 'embed' && v) this.crCtl = embedController(el, v.source);
    else if (s.cUrl) this.crCtl = videoController(el, { kind: 'file', url: s.cUrl });
    else if (v && v.playbackId) this.crCtl = videoController(el, { kind: 'hls', url: hlsUrl(v.playbackId) });
  }
  crLoop() { cancelAnimationFrame(this.crRaf); const mmss = fmtSecs; const step = () => { this.crRaf = requestAnimationFrame(step); const v = this.crCtl, b = this.crBarEl; if (!v || !b) return; const cd = v.duration(); if (cd && !this.state.cDur) this.setState({ cDur: cd }); const d = cd || this.state.cDur || 0, t = v.currentTime() || 0, x = d ? Math.min(1, t / d) : 0; if (this.crFillEl) this.crFillEl.style.transform = 'scaleX(' + x.toFixed(4) + ')'; if (this.crHeadEl) this.crHeadEl.style.transform = 'translateX(' + (x * b.clientWidth).toFixed(1) + 'px)'; if (this.crTimeEl) { const tx = mmss(t) + ' / ' + mmss(d); if (this.crTimeEl.textContent !== tx) this.crTimeEl.textContent = tx; } b.setAttribute('aria-valuenow', String(Math.round(t))); b.setAttribute('aria-valuetext', mmss(t)); if (this.state.cPlaying && v.paused() && d && t >= d - .05) this.setState({ cPlaying: false }); }; step(); }
  toast(msg) { clearTimeout(this.tsT); this.setState({ toast: msg, toastN: (this.state.toastN || 0) + 1 }); this.tsT = setTimeout(() => this.setState({ toast: '' }), 2600); }
  boardPick(s) {
    const list = s.boardList || [], saved = s.saved || {}, bo = s.boardOf || {}, open = !!s.bpOpen, q = (s.bq || '').trim(), ql = q.toLowerCase();
    const ED = this.ed, cover = (b) => { const ids = Object.keys(saved).map(Number).filter(i => ED[i] && bo[i] === b).sort((x, y) => saved[y] - saved[x]); return { c1: ids[0] != null ? ED[ids[0]].bg : 'transparent', c2: ids[1] != null ? ED[ids[1]].bg : ids[0] != null ? ED[ids[0]].bg : 'transparent', n: ids.length }; };
    const shown = list.filter(b => !ql || b.toLowerCase().includes(ql)), exact = list.some(b => b.toLowerCase() === ql), canCreate = !!q && !exact;
    const total = shown.length + (canCreate ? 1 : 0), act = Math.min(Math.max(0, s.bAct || 0), Math.max(0, total - 1));
    const choose = (b) => { this.cSet({ cBoard: b, bpOpen: false, bq: '' }); try { this.crBpBtn && this.crBpBtn.focus(); } catch (e) {} };
    const create = () => { if (!q) return; const L = this.state.boardList || []; this.setState({ boardList: [...L, q] }); choose(q); this.toast('Board “' + q + '” created'); };
    const sel = s.cBoard, sc = sel ? cover(sel) : null;
    return {
      bpOpen: open ? 'true' : 'false', bpIsOpen: open,
      bpToggle: (ev) => { this.crBpBtn = ev.currentTarget; this.setState({ bpOpen: !this.state.bpOpen, bq: '', bAct: Math.max(0, list.indexOf(this.state.cBoard)) }); },
      bpRef: this.bpFocusCb || (this.bpFocusCb = (el) => { if (el) try { el.focus({ preventScroll: true }); } catch (e) {} }),
      bLabel: sel || 'Choose a board', bValCls: sel ? '' : 'ph', bSelCls: sel ? '' : 'blank', bSel1: sc ? sc.c1 : 'transparent', bSel2: sc ? sc.c2 : 'transparent',
      bq: s.bq || '', bqTrim: q, onBq: (ev) => this.setState({ bq: ev.target.value, bAct: 0 }),
      bActId: total ? (act < shown.length ? 'cr-bo' + act : 'cr-bnew') : '',
      bOpts: shown.map((b, k) => { const cv = cover(b); return { key: b, id: 'cr-bo' + k, v: b, c1: cv.c1, c2: cv.c2, covCls: cv.n ? '' : 'blank', count: cv.n === 1 ? '1 saved edit' : cv.n ? cv.n + ' saved edits' : 'Empty', sel: b === sel ? 'true' : 'false', isSel: b === sel, cls: k === act ? 'act' : '', go: () => choose(b), hover: () => { if ((this.state.bAct || 0) !== k) this.setState({ bAct: k }); } }; }),
      bCanCreate: canCreate, bNewCls: act === shown.length ? 'act' : '', bCreate: create, bNewHover: () => { if ((this.state.bAct || 0) !== shown.length) this.setState({ bAct: shown.length }); },
      keep: (ev) => ev.preventDefault(), bpBlur: (ev) => { if (!this.state.bpOpen) return; const n = ev.relatedTarget; if (!n || !ev.currentTarget.contains(n)) this.setState({ bpOpen: false }); },
      bNone: !list.length && !q, bHasSel: !!sel, bClear: () => choose(''),
      bpKey: (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); this.setState({ bpOpen: false }); try { this.crBpBtn && this.crBpBtn.focus(); } catch (e) {} } else if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if (!total) return; this.setState({ bAct: (act + (ev.key === 'ArrowDown' ? 1 : -1) + total) % total }); } else if (ev.key === 'Enter') { ev.preventDefault(); if (act < shown.length && shown[act]) choose(shown[act]); else if (canCreate) create(); } else if (ev.key === 'Tab') this.setState({ bpOpen: false }); },
    };
  }
  createVals(s) {
    const mmss = fmtSecs;
    const v = s.cVideo, dur = s.cDur || (v && v.durationMs ? v.durationMs / 1000 : 0), title = s.cTitle || '';
    const hasMedia = !!(s.cUrl || v), up = s.cUp, uploading = !!(up && up.phase === 'uploading'), failed = !!(v && v.status === 'errored') || !!(up && up.phase === 'error');
    const ready = hasMedia && !uploading && !failed, ok = ready && title.trim().length > 0 && !!s.cRights;
    const drafts = s.cDrafts || [], now = Date.now();
    const ago = (t) => { const m = Math.round((now - t) / 60000); return m < 1 ? 'Saved just now' : m < 60 ? 'Saved ' + m + ' min ago' : m < 1440 ? 'Saved ' + Math.round(m / 60) + ' h ago' : 'Saved ' + Math.round(m / 1440) + ' d ago'; };
    const mb = s.cSize ? (s.cSize / 1048576).toFixed(s.cSize > 104857600 ? 0 : 1) + ' MB' : '';
    const embed = v && (v.source === 'youtube' || v.source === 'vimeo') && !s.cUrl;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const embedSrc = embed ? (v.source === 'youtube' ? youtubeEmbedUrl(v.externalId, origin) : vimeoEmbedUrl(v.externalId)) : '';
    const processing = !s.cUrl && !embed && !!v && !v.playbackId && !failed;
    const PUB_MSG = { rights_required: 'Confirm you can share this edit to publish.', video_required: 'Add a video to publish.', video_failed: 'This video couldn’t be processed. Try another file.', too_long: LIMIT_MESSAGES.too_long, invalid_title: 'Give it a title to publish.', invalid_link: 'The original link needs to start with https://', draft_not_found: 'That draft is gone. Save it again.', not_signed_in: 'Sign in again to publish.' };
    return {
      owner: (s.name ? s.name.trim() + '’s' : 'your') + ' profile', draftN: drafts.length ? String(drafts.length) : '', noDrafts: !drafts.length,
      drafts: drafts.map(d => { const thumb = d.video && d.video.thumb, url = d.id === s.cDraftId ? s.cUrl : ''; return { key: d.id, title: (d.payload && d.payload.title) || 'Untitled draft', when: ago(Date.parse(d.updatedAt)), thumb: thumb || '', hasThumb: !!thumb, url, hasUrl: !!url && !thumb, cur: d.id === s.cDraftId ? 'true' : 'false', open: () => this.openDraft(d) }; }),
      fresh: () => { if (uploading) { this.toast('Wait for the upload to finish'); return; } clearInterval(this.crPollI); this.setState({ ...this.blankForm(), cDrafts: drafts }); },
      status: s.cSaving ? 'Saving…' : s.cDirty ? 'Unsaved changes' : s.cDraftId ? 'Draft saved' : '',
      saveDraft: () => this.saveNow(true),
      blocked: ok && !s.cPublishing ? 'false' : 'true',
      hint: !hasMedia ? 'Add a video and a title to publish.' : uploading ? 'Publishing opens when the upload finishes.' : failed ? 'Replace the video to publish.' : !title.trim() ? 'Give it a title to publish.' : !s.cRights ? 'Confirm you can share this edit to publish.' : 'Ready when you are. Markers become the breakdown on your edit’s page.',
      publish: () => {
        if (!ok || s.cPublishing) { this.setState({ cTried: true }); return; }
        const api = this.props.api; if (!api) return;
        this.setState({ cPublishing: true, cErr: '' });
        const t = title.trim();
        this.saveNow(false).then((id) => {
          const draftId = id || this.state.cDraftId;
          if (!draftId) { this.setState({ cPublishing: false, cErr: 'Couldn’t save the draft. Try again.' }); return null; }
          return api.publishDraft({ draftId, rights: true, credit: (this.state.cCreditName || '').trim() || undefined }).then((r) => {
            if (!r.ok) { this.setState({ cPublishing: false, cErr: PUB_MSG[r.error] || 'Couldn’t publish. Try again.' }); return; }
            const done = (d) => {
              if (d) { this.details[d.publicId] = d; this.absorb([d]); }
              clearInterval(this.crPollI);
              this.setState({ ...this.blankForm(), cDrafts: (this.state.cDrafts || []).filter(x => x.id !== draftId) });
              this.search('');
              this.toast(r.status === 'published' ? 'Published “' + t + '”' : 'Published. “' + t + '” appears once processing finishes');
            };
            api.fetchEdit(r.publicId).then(done, () => done(null));
          });
        }).catch(() => this.setState({ cPublishing: false, cErr: 'Couldn’t publish. Try again.' }));
      },
      noMedia: !hasMedia, hasMedia, url: s.cUrl || undefined, srcKey: s.cUrl || (v && (v.playbackId || v.externalId)) || 'none', embedSrc, processing, isVideo: hasMedia && !embed && !processing,
      fileName: s.cFile || (v && v.source === 'youtube' ? 'YouTube link' : v && v.source === 'vimeo' ? 'Vimeo link' : 'Imported video'),
      fileInfo: uploading ? 'Uploading ' + up.pct + '%' : up && up.phase === 'processing' ? 'Processing…' : [mb, dur ? mmss(dur) : ''].filter(Boolean).join(', '),
      ratioCss: s.cRatio || s.cFmt, dropCls: s.cDrag ? 'over' : '', dropTitle: s.cDrag ? 'Drop it' : 'Drop your edit here',
      fileErr: !!s.cErr, errText: s.cErr,
      dragOver: (ev) => { ev.preventDefault(); if (!this.state.cDrag) this.setState({ cDrag: true }); },
      dragLeave: () => this.setState({ cDrag: false }),
      drop: (ev) => { ev.preventDefault(); this.setState({ cDrag: false }); this.takeFile(ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0]); },
      pick: (ev) => { this.takeFile(ev.target.files && ev.target.files[0]); try { ev.target.value = ''; } catch (e) {} },
      remove: () => { if (this.crUp) { this.crUp.abort(); this.crUp = null; } clearInterval(this.crPollI); this.cSet({ cUrl: '', cFile: '', cSize: 0, cDur: 0, cRatio: '', cVideo: null, cUp: null, cErr: '' }); },
      vidRef: this.crVidCb || (this.crVidCb = (el) => this.crMount(el, 'video')),
      embedRef: this.crEmbCb || (this.crEmbCb = (el) => this.crMount(el, 'embed')),
      meta: (ev) => { const el = ev.currentTarget, w = el.videoWidth, hh = el.videoHeight; const r = w && hh ? w + ' / ' + hh : ''; const fmt = this.state.cFmtTouched || !w ? this.state.cFmt : w / hh > 1.2 ? '16 / 9' : w / hh < .85 ? '9 / 16' : '1 / 1'; this.setState({ cDur: el.duration || this.state.cDur || 0, cRatio: r, cFmt: fmt }); },
      urlDraft: s.cUrlDraft || '', onUrl: (ev) => this.setState({ cUrlDraft: ev.target.value }),
      importUrl: (ev) => {
        ev.preventDefault();
        const url = (this.state.cUrlDraft || '').trim();
        if (!/^https?:\/\/\S+\.\S+/.test(url)) { this.setState({ cErr: 'Paste a full link, starting with https://' }); return; }
        const api = this.props.api; if (!api || this.state.cImporting) return;
        this.setState({ cImporting: true, cErr: '' });
        api.importLink(url).then((r) => {
          if (!r.ok) { this.setState({ cImporting: false, cErr: uploadMessage(r.error) }); return; }
          const st = this.state, i = r.info;
          this.cSet({ cImporting: false, cUrl: '', cFile: '', cSize: 0, cErr: '', cUrlDraft: '', cMarks: [], cDur: i.durationMs ? i.durationMs / 1000 : 0, cRatio: '',
            cFmt: st.cFmtTouched ? st.cFmt : r.vertical ? '9 / 16' : '16 / 9', cTitle: st.cTitle || i.title, cCredit: st.cCredit || r.url, cCreditName: st.cCreditName || i.authorName || '',
            cVideo: { id: r.videoId, status: 'ready', source: r.source, playbackId: null, externalId: r.externalId, externalUrl: r.url, thumb: i.thumbnailUrl, durationMs: i.durationMs, width: i.width, height: i.height, filename: null, sizeBytes: null, error: null } });
          this.saveNow(false);
        }, () => this.setState({ cImporting: false, cErr: uploadMessage('failed') }));
      },
      markN: s.cMarks.length ? (s.cMarks.length === 1 ? '1 marker' : s.cMarks.length + ' markers') : '',
      durN: Math.round(dur), adding: !!s.cAdd, addAt: s.cAdd && dur ? Math.min(100, s.cAdd.sec / dur * 100).toFixed(2) + '%' : '0%', addTime: s.cAdd ? mmss(s.cAdd.sec) : '', ...(() => { const x = s.cAdd && dur ? s.cAdd.sec / dur : .5; return x < .25 ? { popML: '-24px', popArrow: '24px' } : x > .75 ? { popML: '-256px', popArrow: '256px' } : { popML: '-140px', popArrow: '140px' }; })(), addText: s.cAddText || '', addBlocked: (s.cAddText || '').trim() ? 'false' : 'true',
      playLabel: s.cPlaying ? 'Pause' : 'Play', playD: s.cPlaying ? 'M5.5 3.5h3v13h-3zM11.5 3.5h3v13h-3z' : 'M6.5 3.5v13l10.5-6.5z',
      playToggle: () => { const c = this.crCtl; if (!c) return; if (c.paused()) { c.play(); this.setState({ cPlaying: true, cAdd: null }); } else { c.pause(); this.setState({ cPlaying: false }); } },
      timeRef: this.crTimeCb || (this.crTimeCb = (el) => { this.crTimeEl = el; }), fillRef: this.crFillCb || (this.crFillCb = (el) => { this.crFillEl = el; }), headRef: this.crHeadCb || (this.crHeadCb = (el) => { this.crHeadEl = el; }), ghostRef: this.crGhostCb || (this.crGhostCb = (el) => { this.crGhostEl = el; }),
      barRef: this.crBarCb || (this.crBarCb = (el) => { this.crBarEl = el; if (el) this.crLoop(); else cancelAnimationFrame(this.crRaf); }),
      addRef: this.crAddCb || (this.crAddCb = (el) => { if (el) try { el.focus({ preventScroll: true }); } catch (e) {} }),
      barMove: (ev) => { const g = this.crGhostEl, b = this.crBarEl; if (!g || !b || !dur) return; const r = b.getBoundingClientRect(), x = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)); g.style.opacity = this.state.cAdd ? '0' : '1'; g.style.transform = 'translateX(' + (x * r.width).toFixed(1) + 'px)'; g.firstChild.textContent = mmss(x * dur); },
      barLeave: () => { if (this.crGhostEl) this.crGhostEl.style.opacity = '0'; },
      barClick: (ev) => { if (ev.target.closest && (ev.target.closest('.cr-pin') || ev.target.closest('.cr-pop'))) return; const b = this.crBarEl, c = this.crCtl; if (!b || !dur) return; const r = b.getBoundingClientRect(), x = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)), sec = Math.round(x * dur * 10) / 10; if (c) { c.pause(); c.seek(sec); } this.setState({ cPlaying: false, cAdd: { sec }, cAddText: '' }); },
      barKey: (ev) => { const c = this.crCtl; if (!c || ev.target !== ev.currentTarget) return; if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); c.seek(Math.max(0, Math.min(dur, c.currentTime() + (ev.key === 'ArrowRight' ? 1 : -1)))); } else if (ev.key === 'm' || ev.key === 'M' || ev.key === 'Enter') { ev.preventDefault(); c.pause(); this.setState({ cPlaying: false, cAdd: { sec: Math.round(c.currentTime() * 10) / 10 }, cAddText: '' }); } else if (ev.key === ' ') { ev.preventDefault(); if (c.paused()) { c.play(); this.setState({ cPlaying: true }); } else { c.pause(); this.setState({ cPlaying: false }); } } },
      stop: (ev) => ev.stopPropagation(),
      onAddText: (ev) => this.setState({ cAddText: ev.target.value }),
      addKey: (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); this.setState({ cAdd: null }); try { this.crBarEl.focus(); } catch (e) {} } },
      addCancel: (ev) => { ev.stopPropagation(); this.setState({ cAdd: null }); },
      addSave: (ev) => { ev.preventDefault(); ev.stopPropagation(); const name = (this.state.cAddText || '').trim(), a = this.state.cAdd; if (!name || !a) return;
        const others = this.state.cMarks.filter(m => Math.abs(m.sec - a.sec) > .05), prob = markerProblem({ t_ms: Math.round(a.sec * 1000), name }, dur ? Math.round(dur * 1000) : null, others.length);
        if (prob) { this.toast(prob === 'too_many' ? 'An edit can have up to ' + LIMITS.maxMarkers + ' markers' : prob === 'out_of_range' ? 'That point is past the end of the video' : 'Name the transition'); return; }
        const list = [...others, { id: 'm' + Date.now(), sec: a.sec, name }].sort((x, y) => x.sec - y.sec); this.cSet({ cMarks: list, cAdd: null, cAddText: '', cLastMark: list.find(m => m.sec === a.sec).id }); try { this.crBarEl.focus({ preventScroll: true }); } catch (e) {} },
      marks: s.cMarks.map((m, k) => ({ key: m.id, n: k + 1, time: mmss(m.sec), name: m.name, short: m.name.length > 18 ? m.name.slice(0, 17) + '…' : m.name, aria: (m.name || 'Untitled transition') + ' at ' + mmss(m.sec), at: dur ? Math.min(100, m.sec / dur * 100).toFixed(2) + '%' : '0%',
        pinCls: m.id === s.cLastMark ? 'new' : '', rowCls: m.id === s.cLastMark ? 'new' : '',
        seek: () => { const c = this.crCtl; if (c) { c.pause(); c.seek(m.sec); this.setState({ cPlaying: false }); } },
        pin: (ev) => { ev.stopPropagation(); const c = this.crCtl; if (c) { c.pause(); c.seek(m.sec); } this.setState({ cPlaying: false, cAdd: null, cLastMark: m.id }); },
        onName: (ev) => { const val = ev.target.value; this.cSet({ cMarks: this.state.cMarks.map(x => x.id === m.id ? { ...x, name: val } : x) }); },
        del: () => this.cSet({ cMarks: this.state.cMarks.filter(x => x.id !== m.id) }) })),
      noSubmit: (ev) => ev.preventDefault(),
      title, titleBad: s.cTried && !title.trim() ? 'true' : 'false', titleCls: s.cTried && !title.trim() ? 'bad' : '', onTitle: (ev) => this.cSet({ cTitle: ev.target.value }),
      desc: s.cDesc, onDesc: (ev) => this.cSet({ cDesc: ev.target.value }),
      ...this.boardPick(s),
      formats: [['9 / 16', 'Vertical'], ['16 / 9', 'Wide'], ['1 / 1', 'Square']].map(([val, label]) => ({ key: val, label, on: s.cFmt === val ? 'true' : 'false', go: () => this.cSet({ cFmt: val, cFmtTouched: true }) })),
      credit: s.cCredit, onCredit: (ev) => this.cSet({ cCredit: ev.target.value }),
      creditName: s.cCreditName || '', onCreditName: (ev) => this.cSet({ cCreditName: ev.target.value }),
      rights: !!s.cRights, rightsBad: s.cTried && !s.cRights ? 'bad' : '', onRights: (ev) => this.cSet({ cRights: !!ev.target.checked }),
    };
  }
  stopPlay() { clearInterval(this.pI); this.pI = null; if (this.dtCtl) this.dtCtl.pause(); }
  // The edit page player. Real edits play through a MediaController (HLS or embed);
  // the prototype's sample edits keep their simulated playback.
  dtSecs() { const e = this.ed[this.state.cur]; const d = this.dtCtl && this.dtCtl.duration(); return d || (e && e.durMs ? e.durMs / 1000 : 0); }
  dtTrack() {
    clearInterval(this.pI);
    this.pI = setInterval(() => {
      const c = this.dtCtl, d = this.dtSecs(); if (!c || !d) return;
      const pos = Math.min(100, c.currentTime() / d * 100), playing = !c.paused();
      if (Math.abs(pos - (this.state.pos || 0)) > .05 || playing !== !!this.state.playing) this.setState({ pos, playing, ...(playing ? { selStep: null } : {}) });
    }, 100);
  }
  dtSeek(pct) {
    const p = Math.max(0, Math.min(100, pct)); this.dtPending = p;
    if (this.dtCtl) this.dtCtl.seek(p / 100 * this.dtSecs());
    return p;
  }
  setPlay(on) {
    const e = this.ed[this.state.cur]; if (!e) return;
    const m = e.media || { kind: 'demo' };
    if (m.kind === 'none') { this.toast(e.status === 'failed' ? 'This video couldn’t be processed' : 'Still processing. Try again in a minute.'); return; }
    if (m.kind !== 'demo') {
      if (!on) { if (this.dtCtl) this.dtCtl.pause(); this.setState({ playing: false }); return; }
      this.setState({ playing: true, started: true, selStep: null });
      if (this.dtCtl) { if ((this.state.pos || 0) >= 99.5) this.dtSeek(0); this.dtCtl.play(); }
      this.dtTrack();
      return;
    }
    this.stopPlay();
    if (!on) { this.setState({ playing: false }); return; }
    const secs = (e.durMs || 15000) / 1000;
    this.setState({ playing: true, started: true, selStep: null, pos: (this.state.pos || 0) >= 100 ? 0 : (this.state.pos || 0) });
    this.pI = setInterval(() => { const p = (this.state.pos || 0) + 100 * .2 / secs; if (p >= 100) { this.stopPlay(); this.setState({ pos: 100, playing: false }); } else this.setState({ pos: p }); }, 200);
  }
  // <video> / <iframe> on the edit page mounts: wire its controller.
  dtMount(el, kind) {
    if (this.dtCtl) { this.dtCtl.destroy(); this.dtCtl = null; }
    clearInterval(this.pI); this.pI = null;
    if (!el) return;
    const e = this.ed[this.state.cur]; if (!e) return;
    const m = e.media;
    this.dtCtl = kind === 'video' ? videoController(el, { kind: 'hls', url: hlsUrl(m.playbackId) }) : embedController(el, m.kind);
    this.dtCtl.setMuted(!!this.state.muted);
    if (kind === 'video' && (this.state.pos || 0) > 0) this.dtSeek(this.state.pos);
    if (kind === 'embed') { const p = this.state.pos || 0; setTimeout(() => { if (this.dtCtl && p > 0) this.dtSeek(p); }, 1200); }
    if (this.state.playing) { this.dtCtl.play(); this.dtTrack(); }
  }
  toggleSave(i) { if (!this.requireAuth('save')) return; const saved = { ...this.state.saved }; if (saved[i]) delete saved[i]; else saved[i] = Date.now(); this.setState({ saved }); }
  detailVals(s, e, dsecs, steps0) {
    const pos = s.pos || 0, ft = (t) => String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(Math.round(t) % 60).padStart(2, '0'), ft1 = (t) => Math.floor(t / 60) + ':' + String(Math.round(t) % 60).padStart(2, '0');
    let act = -1; steps0.forEach((st, k) => { if (pos >= parseFloat(st.at) - .01) act = k; });
    if (s.selStep != null && s.selStep > act && !s.playing) act = s.selStep;
    const ED = this.ed, base = this.list(), order = base.length ? base.map(o => o.i) : ED.map((x, i) => i), ix = Math.max(0, order.indexOf(s.cur)), n = order.length;
    const go = (i) => { this.open(i); };
    const fol = !!(s.follow || {})[e.by], lk = !!(s.liked || {})[s.cur], open = s.whyOpen || {};
    const rel = this.all().map(({ e: x, i }) => ({ x, i, sc: x.tech.filter(t => e.tech.includes(t)).length })).filter(o => o.i !== s.cur && o.x.status === 'published').sort((a, b) => b.sc - a.sc || a.i - b.i).slice(0, 6);
    const HUE = ['#3A2F5C', '#20444A', '#5A2A2A', '#2F3D5C', '#4A3A20'];
    const seekTo = (k) => { const at = this.dtSeek(parseFloat(steps0[k].at)); this.setState({ pos: at, selStep: k }); };
    const name = e.byName || e.by.replace(/^@/, '');
    const m = e.media || { kind: 'demo' }, live = m.kind === 'hls' || m.kind === 'youtube' || m.kind === 'vimeo';
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const embedSrc = !s.started ? '' : m.kind === 'youtube' ? youtubeEmbedUrl(m.id, origin) + '&autoplay=1' + (s.muted ? '&mute=1' : '') : m.kind === 'vimeo' ? vimeoEmbedUrl(m.id) + '&autoplay=1' + (s.muted ? '&muted=1' : '') : '';
    const uniq = [...new Set(steps0.map(st => st.label.toLowerCase()))].length;
    return {
      crumb: s.facet ? s.facet.g + ' / ' + s.facet.v : s.q ? 'Results for “' + s.q + '”' : 'Showcase', pos: String(ix + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0'),
      prev: () => go(order[(ix - 1 + n) % n]), next: () => go(order[(ix + 1) % n]),
      vW: 'auto', vH: '100%', anim: s.playing ? 'running' : 'paused',
      toggle: () => this.setPlay(!this.state.playing), playing: !!s.playing, ctrlCls: s.started ? 'on' : 'pre', playLabel: s.playing ? 'Pause' : 'Play',
      playD: s.playing ? 'M5.5 3.5h3v13h-3zM11.5 3.5h3v13h-3z' : 'M6.5 3.5v13l10.5-6.5z', ovOp: s.playing ? 0 : 1, ovSc: s.playing ? .92 : 1,
      now: ft1(dsecs * pos / 100), dur: e.dur, pct: pos.toFixed(2) + '%', frac: (pos / 100).toFixed(4), posN: Math.round(pos),
      seek: (ev) => { if (ev.target.closest && ev.target.closest('.dt-mark')) return; const r = ev.currentTarget.getBoundingClientRect(); this.setState({ pos: this.dtSeek((ev.clientX - r.left) / r.width * 100), selStep: null }); },
      seekKey: (ev) => { const d = ev.key === 'ArrowRight' ? 5 : ev.key === 'ArrowLeft' ? -5 : 0; if (ev.key === ' ') { ev.preventDefault(); this.setPlay(!this.state.playing); } if (d) { ev.preventDefault(); this.setState({ pos: this.dtSeek((this.state.pos || 0) + d), selStep: null }); } },
      mute: () => { const muted = !this.state.muted; if (this.dtCtl) this.dtCtl.setMuted(muted); this.setState({ muted }); },
      hls: m.kind === 'hls', embedSrc, mediaOp: s.started ? 1 : 0, muted: !!s.muted,
      vidRef: this.dtVidCb || (this.dtVidCb = (el) => this.dtMount(el, 'video')),
      embedRef: this.dtEmbCb || (this.dtEmbCb = (el) => this.dtMount(el, 'embed')),
      avatar: e.byAvatar || '', live, bdOpen: !!s.bdOpen, bdOpenA: s.bdOpen ? 'true' : 'false', nSteps: String(steps0.length), bdToggle: (ev) => { ev && ev.stopPropagation && ev.stopPropagation(); this.setState({ bdOpen: !this.state.bdOpen }); }, bdKey: (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); this.setState({ bdOpen: false }); } }, muteLabel: s.muted ? 'Unmute' : 'Mute',
      volD: s.muted ? 'M4 9v6h4l5 4V5L8 9zM17 9.5l5 5M22 9.5l-5 5' : 'M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12',
      steps: steps0.map((st, k) => { const w = WHY[st.label] || WHY._, op = !!open[k];
        return { ...st, key: 'step' + k, nn: String(k + 1).padStart(2, '0'), time: ft(Math.round(dsecs * parseFloat(st.at) / 100)), cur: k === act ? 'step' : 'false',
          mCls: k === act ? 'on' : k < act ? 'past' : '', prog: k === act ? Math.max(.04, Math.min(1, (pos - parseFloat(st.at)) / ((k < steps0.length - 1 ? parseFloat(steps0[k + 1].at) : 100) - parseFloat(st.at)))).toFixed(3) : '0', iCls: (k === act ? 'on' : '') + (op ? ' open' : ''), open: op ? 'true' : 'false',
          what: st.note || w[0], whyT: st.why || w[1], use: st.use || w[2],
          mark: (ev) => { ev.stopPropagation(); seekTo(k); },
          go: () => seekTo(k),
          why: () => { const o = { ...(this.state.whyOpen || {}) }; if (o[k]) delete o[k]; else o[k] = true; this.setState({ whyOpen: o, selStep: k, pos: this.dtSeek(parseFloat(st.at)) }); } }; }),
      tech: e.tech.map(label => ({ key: label, label })), name,
      avBg: 'linear-gradient(140deg,' + HUE[s.cur % 5] + ',#17171A)',
      follow: () => { if (!this.requireAuth('follow')) return; const f = { ...(this.state.follow || {}) }; if (f[e.by]) delete f[e.by]; else f[e.by] = true; this.setState({ follow: f }); },
      following: fol, followLabel: fol ? 'Following' : 'Follow', fCls: fol ? 'dt-following' : 'dt-follow',
      ar: e.r.replace(/ /g, ''), bdCount: String(steps0.length).padStart(2, '0') + ' techniques', nTech: steps0.length + ' techniques', nUniq: String(uniq),
      liked: lk, likeLabel: lk ? 'Liked' : 'Like', likeFill: lk ? 'currentColor' : 'none',
      like: () => { if (!this.requireAuth('like')) return; const l = { ...(this.state.liked || {}) }; if (l[s.cur]) delete l[s.cur]; else l[s.cur] = true; this.setState({ liked: l }); },
      shareLabel: s.copied ? 'Link copied' : 'Copy link', shareD: s.copied ? 'M5 12.5l4.5 4.5L19 7.5' : 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
      share: () => { try { navigator.clipboard && navigator.clipboard.writeText(location.origin + '/e/' + e.publicId); } catch (er) {} clearTimeout(this.cpT); this.setState({ copied: true }); this.cpT = setTimeout(() => this.setState({ copied: false }), 1600); },
      relWhy: e.tech[0] ? e.tech[0] + ' and related cuts' : '', 
      rel: rel.map(({ x, i }) => { const pp = this.poster(x);
        return { key: 'rel' + i, ...pp, title: x.t, by: x.by, dur: x.dur, aria: x.t + ', by ' + x.by, ratio: x.r, tags: x.tech.join(' · '),
          tsS: Math.max(10, Math.round((x.ts || 40) * .4)) + 'px', go: () => go(i) }; }),
    };
  }
  poster(e) {
    return { bg: e.bg, hasTxt: !!e.txt, txt: e.txt || '', tf: e.tf || N, tw: e.tw || 400, ti: e.ti || 'normal', tl: e.tl || '0', tc: e.tc || '#FFFFFF', ts: (e.ts || 40) + 'px', tsBig: Math.round((e.ts || 40) * 1.6) + 'px', ratio: e.r };
  }
  renderVals() {
    const s = this.state, base = this.list(), items = [];
    const now = Date.now();
    base.forEach(({ e, i }, idx) => { const p = Math.floor(idx / PER), k = idx % PER;
      const sv = !!s.saved[i];
      items.push({ key: p + '-' + i, ...this.poster(e), fmt: e.fmt, when: timeTag(e, now), title: e.t, by: e.by, dur: e.dur, secs: Math.round((e.durMs || 0) / 1000) + 's',
        aria: e.t + ', by ' + e.by + ', ' + e.dur, tech: e.tech.map(label => ({ label })), dl: (k % 8 * .05).toFixed(2) + 's',
        streaks: !!e.streak, streak: e.streak || 'transparent', ring: !!e.ring, ringC: e.ring || 'transparent', ui: !!e.ui, grid: !!e.grid,
        saved: sv, saveLabel: sv ? 'Saved' : 'Save', saveBg: sv ? 'var(--u-bg)' : 'var(--u-tx)', saveC: sv ? 'var(--u-tx)' : 'var(--u-bg)', liked: !!(s.liked || {})[i], likeLabel: (s.liked || {})[i] ? 'Liked' : 'Like', likeFill: (s.liked || {})[i] ? '#FFFFFF' : 'none', like: (ev) => { ev.stopPropagation(); if (!this.requireAuth('like')) return; const l = { ...(this.state.liked || {}) }; if (l[i]) delete l[i]; else l[i] = true; this.setState({ liked: l }); },
        open: (ev) => { ev.preventDefault(); this.open(i); }, save: (ev) => { ev.stopPropagation(); this.toggleSave(i); } }); });
    // The edit page: a placeholder record keeps the screen renderable with no edits.
    const e = this.ed[s.cur] || { id: '', publicId: '', t: '', by: '@', byName: '', byAvatar: null, tech: [], tags: { cat: [], fmt: [], tq: [], seq: [] }, dur: '0:00', durMs: 0, r: '16 / 9', fmt: 'landscape', bg: 'var(--u-sf2)', colours: [], status: 'published', media: { kind: 'none' }, markers: [] };
    const dsv = !!s.saved[s.cur];
    const dsecs = (e.durMs || 0) / 1000 || this.dtSecs();
    const detail = this.details[e.publicId], dur = dsecs || 1;
    // Breakdown steps: the edit's markers, with the technique copy behind each.
    const steps = ((detail && detail.markers) || []).map((m) => { const t = Math.round(m.tMs / 1000), tq = m.technique || {}; return { label: m.name, note: m.note || tq.note || '', why: tq.why || '', use: tq.use || '', at: Math.min(100, m.tMs / 1000 / dur * 100).toFixed(2) + '%', time: Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') }; });
    const savedN = Object.keys(s.saved).length;
    const ang = Math.min(.999, savedN / 150) * Math.PI * 2, ex = 8 + 6.5 * Math.sin(ang), ey = 8 - 6.5 * Math.cos(ang);
    let ph = s.phase || 'q'; if (ph === 'q' && this.needsAuth()) ph = 'auth';
    const tn = s.tourN || 0, me = s.me, pr = me && me.profile, api = this.props.api, providers = api ? api.providers : [];
    const TOUR = [['BREAKDOWNS', 'See how every edit was made', 'Each edit carries its breakdown: transitions, speed ramps, sound design and the software used.'], ['BOARDS', 'Save the exact moment', 'Save a whole edit, or just the frame that matters, to a board for you or your client.'], ['PORTFOLIO', 'Get found for your work', 'Publish your edits, switch on Available for work, and let clients find you.']];
    const st = s.step, nm = s.name.trim(), okNext = st === 1 ? !!nm : st === 2 ? !!s.role : st === 4 ? s.picks.length >= 3 : true;
    const onb = {
      isOnb: s.stage === 'onb' && (!s.intro || !!s.introOut),
      introOn: s.stage === 'onb' && !!s.intro, introCls: (s.introFast ? 'fast ' : '') + (s.introOut ? 'out' : ''),
      introBg: this.poster(DEMO[0]).bg, introStreak: DEMO[0].streak || 'rgba(140,170,255,.5)', introC1: this.poster(DEMO[2]).bg, introC2: this.poster(DEMO[3]).bg,
      flashOn: !!s.flash,
      introDust: INTRO_DUST,
      introWheel: this.inWhCb || (this.inWhCb = (ev) => { if (ev.deltaY > 8) this.introFlash(); }),
      introTs: this.inTsCb || (this.inTsCb = (ev) => { const t = ev.touches && ev.touches[0]; this.inTy = t ? t.clientY : null; }),
      introTm: this.inTmCb || (this.inTmCb = (ev) => { const t = ev.touches && ev.touches[0]; if (t && this.inTy != null && this.inTy - t.clientY > 40) { this.inTy = null; this.introFlash(); } }),
      introFast: this.inFCb || (this.inFCb = () => { if (!this.state.introFast) this.setState({ introFast: true }); }),
      introGo: this.inGoCb || (this.inGoCb = (ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); if (this.state.introOut) return; this.setState({ introOut: true }); clearTimeout(this.inT); this.inT = setTimeout(() => this.setState({ intro: false, introOut: false }), 700); }),
      introOwn: this.inOwnCb || (this.inOwnCb = (ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); this.setState({ intro: false, introOut: false }); setTimeout(() => this.onbFinish(), 30); }), isApp: true, appCls: s.popping === 'boom' ? 'boom' : s.stage === 'onb' ? 'blur' : '', popping: s.popping === 'boom', sucking: !!s.popping, popCls: s.popping === 'suck' ? 'suck' : s.popping === 'boom' ? 'suck gone' : '', dimCls: s.popping === 'suck' ? 'deep' : s.popping === 'boom' ? 'pop' : '', sparks: Array.from({ length: 18 }, (_, k) => ({ key: 'sp' + k, a: (k * 20 + (k % 3) * 7) + 'deg', d: (28 + (k * 37) % 26) + 'vmax', z: (3 + (k * 5) % 5) + 'px', dl: ((k % 4) * 25) + 'ms', c: ['#FF7AC6', 'var(--u-ac)', '#7FE0FF', '#FFE27A', 'var(--u-tx)'][k % 5] })),
      stepN: st, st1: ph === 'q' && st === 1, st2: ph === 'q' && st === 2, st3: ph === 'q' && st === 3, st4: ph === 'q' && st === 4, isHello: ph === 'hello', isTour: ph === 'tour',
      isAuth: ph === 'auth', providers, authBusy: s.signInBusy || null, authErr: s.authErr || '', authPick: (id) => this.startSignIn(id, '/?onb=1', 'authErr'),
      handleField: { value: s.handle || '', status: s.handleStatus || 'idle', message: s.handleMsg || '', onChange: (val) => this.setHandle(val, true) },
      st4Btn: s.saving ? 'Saving…' : 'Continue', saveErr: s.saveErr || '',
      showOwl: ph !== 'tour', showBack: ph === 'q' && st > 1, cardW: ph === 'q' && st === 4 ? '760px' : '540px', warmOp: ph === 'hello' ? 1 : 0,
      nameErr: !!s.nameErr, shakeCls: s.nameErr ? 'uv-shake' : '', 
      tourStart: () => this.setState({ phase: 'tour', tourN: 0 }), finish: () => this.onbFinish(),
      tour: { tag: TOUR[tn][0], title: TOUR[tn][1], text: TOUR[tn][2] }, tourKey: 'tour' + tn, tourBtn: tn < 2 ? 'Next' : 'Start exploring',
      tourNext: () => { if (tn < 2) this.setState({ tourN: tn + 1 }); else this.onbFinish(); },
      tourDots: [0, 1, 2].map(k => ({ key: 'td' + k, w: k === tn ? '22px' : '6px', bg: k === tn ? 'var(--u-tx)' : 'rgba(var(--u-ink),.25)' })),
      fan: [0, 2, 4, 7, 9, 10, 11, 12, 13, 15].map((ix, k) => { const e = DEMO[ix]; return { key: 'fa' + k, bg: e.bg, a: ((k - 2 - tn * 1.5) * 17) + 'deg', dl: (.1 + k * .05).toFixed(2) + 's', txt: e.txt ? e.txt.split('\n')[0].slice(0, 7) : '', tf: e.tf || 'inherit', ts: Math.max(11, Math.round((e.ts || 40) * .35)) + 'px', tw: e.tw || 400, ti: e.ti || 'normal', tc: e.tc || '#FFFFFF' }; }),
      bars: [1, 2, 3, 4].map(n => ({ key: 'b' + n, bg: n <= st ? 'var(--u-tx)' : 'var(--u-sf3)' })),
      name: s.name, nameShow: nm || 'there', onName: (ev) => { const v = ev.target.value; this.setState({ name: v, nameErr: false }); if (!this.state.handleTouched && !(pr && pr.onboarded)) { const h = suggestHandle(v); if (h) this.setHandle(h, false); } },
      studio: s.studio, onStudio: (ev) => this.setState({ studio: ev.target.value }),
      autoFocus: this.afCb || (this.afCb = (el) => { if (el && el !== this.afEl) { this.afEl = el; setTimeout(() => { try { el.focus(); } catch (e) {} }, 60); } }),
      roles: ROLES.map(label => { const on = s.role === label; return { label, on, bg: on ? 'var(--u-tx)' : 'var(--u-sf2)', color: on ? 'var(--u-bg)' : 'var(--u-tx)', pick: () => this.setState({ role: on ? '' : label }) }; }),
      topics: TOPICS.map(([label, ix]) => { const on = s.picks.includes(label), p = this.poster(DEMO[ix]), e = DEMO[ix];
        return { key: label, label, on, ...p, k: TOPICS.findIndex(t => t[0] === label), word: label.replace(' & ', '\n& '), ts: Math.round((e.ts || 40) * .7) + 'px', streaks: !!e.streak, streak: e.streak || 'transparent', ring2: !!e.ring, ringC: e.ring || 'transparent',
          ring: on ? '3px solid var(--u-tx)' : '3px solid transparent', chk: on ? 'var(--u-tx)' : 'transparent', tick: on ? '✓' : '',
          pick: () => this.setState({ picks: on ? s.picks.filter(x => x !== label) : [...s.picks, label] }) }; }),
      pickedN: s.picks.length, canBack: st > 1,
      prev: () => this.setState({ step: Math.max(1, st - 1), nameErr: false }),
      next: (ev) => { if (ev && ev.preventDefault) ev.preventDefault(); this.onbNext(); },
      nextOff: !okNext, nextBg: okNext ? 'var(--u-tx)' : 'var(--u-sf3)', nextC: okNext ? 'var(--u-bg)' : 'var(--u-mu)', nextCur: okNext ? 'pointer' : 'not-allowed',
      nextLabel: st === 3 && !s.studio.trim() ? 'Skip' : st === 4 ? 'Enter uvusta' : 'Continue',
      ini: initialsOf((pr && pr.displayName) || (this.signedIn() || !this.props.authEnabled ? nm : '')),
      avatarUrl: (pr && pr.avatarUrl) || '',
      signIn: s.signIn ? { title: (SIGNIN_COPY[s.signIn.reason] || SIGNIN_COPY.any)[0], text: (SIGNIN_COPY[s.signIn.reason] || SIGNIN_COPY.any)[1], providers, busy: s.signInBusy || null, error: s.signInErr || '',
        onPick: (id) => this.startSignIn(id, s.signIn.next, 'signInErr'), onClose: () => this.setState({ signIn: null, signInBusy: null }) } : null,
      account: { signedIn: this.signedIn(), authEnabled: !!this.props.authEnabled, name: (pr && pr.displayName) || '', handle: (pr && pr.handle) || '', initials: initialsOf(pr && pr.displayName), avatarUrl: (pr && pr.avatarUrl) || null,
        canRevertAvatar: !!(pr && pr.hasUploadedAvatar && pr.googleAvatarUrl), avatarBusy: !!s.avatarBusy, avatarError: s.avatarErr || '', providers, signInBusy: s.signInBusy || null,
        onSignIn: (id) => this.startSignIn(id, this.currentPath(), 'toast'), onSignOut: () => api && api.signOut(), onPickAvatar: (f) => this.pickAvatar(f), onRevertAvatar: () => this.revertAvatar() }
    };
    return {
      ...onb,
      headCls: s.view === 'galaxy' ? 'gx-hide' : '', ptOn: !!s.pt, setOpen: !!s.setOpen, openSettings: () => this.setState({ setOpen: true }), closeSettings: () => this.setState({ setOpen: false }),
      setKey: (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); this.setState({ setOpen: false }); } },
      themes: [['dark', 'Dark'], ['light', 'Light'], ['system', 'System']].map(([k, label]) => ({ key: k, label, on: (s.theme || 'dark') === k ? 'true' : 'false', go: () => this.setTheme(k), ref: (s.theme || 'dark') === k ? (this.stFocusCb || (this.stFocusCb = (el) => { if (el && !this.stFocused) { this.stFocused = true; try { el.focus({ preventScroll: true }); } catch (e) {} } if (!el) this.stFocused = false; })) : null })),
      themeNote: (s.theme || 'dark') === 'system' ? 'Follows your device. Changes on its own when your device switches.' : (s.theme || 'dark') === 'light' ? 'Light paper tones. Video colours stay as they are.' : 'The original uvusta look.',
      ptOnTxt: s.ptOff ? 'false' : 'true', togglePt: () => { const off = !this.state.ptOff; this.setState({ ptOff: off }); try { localStorage.setItem('uv-pt', off ? 'off' : 'on'); } catch (e) {} this.persistSettings({ pageTransitions: !off }); }, ptCls: s.pt || '', isGrid: s.view === 'grid', isDetail: s.view === 'detail', isNew: s.view === 'new', isSaved: s.view === 'saved', isGal: s.view === 'galaxy', g: s.view === 'galaxy' ? this.galVals(s) : {}, v: s.view === 'saved' ? this.savedVals(s) : {}, c: s.view === 'new' ? this.createVals(s) : {}, hasToast: !!s.toast, toast: s.toast || '', toastKey: 't' + (s.toastN || 0),
      headA: s.facet ? s.facet.g + ': ' : s.q ? 'Showing results for ' : nm ? 'Fresh for ' : 'Fresh this week', headB: s.facet ? s.facet.v : s.q ? s.q.toLowerCase() : nm,
      suggest: SUGGEST.map(label => ({ label, go: () => this.search(label) })),
      loading: s.res.loading, ready: !s.res.loading, empty: !s.res.loading && !s.res.error && !base.length,
      failed: s.res.error === 'load', moreFailed: s.res.error === 'more', retry: () => this.retry(),
      emptyText: s.facet && s.facet.k === 'color' ? 'No edits in these colours yet. Try a nearby shade, or fewer colours.' : 'Nothing in this part of the sky yet. Try a technique, like “speed ramp”.',
      items: (() => { const Lq = items.filter(x => x.fmt === 'landscape' || x.fmt === 'square'), Pq = items.filter(x => !(x.fmt === 'landscape' || x.fmt === 'square')), out = [];
        while (Lq.length || Pq.length) { const want = PATTERN[out.length % 9], src = want === 'L' ? (Lq.length ? Lq : Pq) : (Pq.length ? Pq : Lq), it = src.shift(), n = out.length;
          const tg = [it.when];
          out.push({ ...it, ...shape(want), tags: tg.map((label, j) => ({ key: 't' + j, label })) }); }
        return out; })(),
      skel: [0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => ({ key: 'sk' + k, ...shape(PATTERN[k % 9]), dl: (k * .08).toFixed(2) + 's' })),
      more: s.res.more, skelMore: [0, 1, 2].map(k => ({ key: 'sm' + k, ...shape(PATTERN[k]), dl: (k * .08).toFixed(2) + 's' })),
      end: !s.res.loading && !s.res.more && !s.res.error && base.length > 0 && !s.res.next,
      sentinel: this.sentinelCb || (this.sentinelCb = (el) => {
        if (this.io) { this.io.disconnect(); this.io = null; }
        if (!el) return;
        try { this.io = new IntersectionObserver((en) => { if (en.some(x => x.isIntersecting)) this.loadMore(); }, { rootMargin: '600px 0px' }); this.io.observe(el); } catch (err) {}
      }),
      draft: s.draft, hasDraft: !!s.draft, onDraft: (ev) => this.typed(ev.target.value),
      sOn: !!s.sOpen && !s.sOut, sShow: !!s.sOpen, sAnim: s.sOut ? 'out' : 'in',
      openSearch: () => this.openSearchPop(),
      searchKey: (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); this.closePops(); } },
      hasSugg: (s.draft || '').trim().length >= 2 && (s.sugg || []).length > 0, showIdeas: !((s.draft || '').trim().length >= 2 && (s.sugg || []).length > 0),
      sugg: (s.sugg || []).map((sg, k) => ({ key: 'sg' + k, label: sg.label, kind: SUGG_KIND[sg.kind] || '', bg: this.suggBg(sg), dl: (.1 + k * .04).toFixed(2) + 's', go: () => this.pickSugg(sg) })),
      hasRecent: (s.recent || []).length > 0 && !((s.draft || '').trim().length >= 2 && (s.sugg || []).length > 0),
      recent: (s.recent || ['speed ramp', 'match cut']).map((label, k) => { const hit = this.ed.find(e => e.status === 'published' && (e.t + ' ' + e.tech.join(' ')).toLowerCase().includes(label.toLowerCase())) || (this.props.demo ? DEMO[k % DEMO.length] : { bg: 'var(--u-sf3)' }); return { key: 'r' + k, label, bg: hit.bg, dl: (.1 + k * .04).toFixed(2) + 's', go: () => this.search(label) }; }),
      ideas: IDEAS.map(([label, ix], k) => { const e = this.props.demo ? DEMO[ix] : (this.ed.find(x => x.status === 'published' && (x.t + ' ' + x.tech.join(' ') + ' ' + Object.values(x.tags).flat().join(' ')).toLowerCase().includes(label.toLowerCase())) || { bg: 'var(--u-sf3)' }); return { key: label, label, bg: e.bg, txt: e.txt ? e.txt.split('\n')[0].slice(0, 6) : '', tf: e.tf || 'inherit', ts: Math.max(11, Math.round((e.ts || 40) * .32)) + 'px', tw: e.tw || 400, ti: e.ti || 'normal', tc: e.tc || '#FFFFFF', dl: (.18 + k * .04).toFixed(2) + 's', go: () => this.search(label) }; }),
      cOn: !!s.cOpen && !s.cOut, cShow: !!s.cOpen, cAnim: s.cOut ? 'out' : 'in', orbCls: s.cOpen && !s.cOut ? 'on' : '',
      toggleColor: () => this.toggleColorPop(), closeColor: () => this.closePops(),
      cTabs: [['grid', 'Grid'], ['spec', 'Spectrum']].map(([k, label]) => { const on = (s.cTab || 'grid') === k; return { key: k, label, on, bg: on ? 'var(--u-tx)' : 'transparent', color: on ? 'var(--u-bg)' : 'var(--u-mu)', pick: () => this.setState({ cTab: k }) }; }),
      cGrid: (s.cTab || 'grid') === 'grid', cSpec: s.cTab === 'spec',
      swatches: SWATCHES.map((hex, n) => { const r = Math.floor(n / 12), c = n % 12, on = (s.cSel || '#000000') === hex;
        return { key: 'sw' + n, hex, on, ring: on ? 'inset 0 0 0 2px #FFFFFF' : 'none', rad: on ? '8px' : '0', dl: ((9 - r) * .035 + c * .006).toFixed(3) + 's', pick: () => this.setState({ cSel: hex }) }; }),
      specX: (s.spec ? s.spec[0] * 100 : 50) + '%', specY: (s.spec ? s.spec[1] * 100 : 50) + '%',
      pickSpec: (ev) => { const r = ev.currentTarget.getBoundingClientRect(), x = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)), y = Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height)); this.setState({ spec: [x, y], cSel: hsl2hex(x * 360, 100, Math.round((1 - y) * 100)) }); },
      cSelHex: s.cSel || '#000000',
      palette: (s.palette || []).map((hex, k) => ({ key: 'p' + k, hex, remove: () => this.setState({ palette: (this.state.palette || []).filter((_, j) => j !== k) }) })),
      addColor: () => { const c = this.state.cSel || '#000000', p = this.state.palette || []; if (p.length < 3 && !p.includes(c)) this.setState({ palette: [...p, c] }); },
      colorSearch: () => { const list = [...new Set([...(this.state.palette || []), this.state.cSel || '#000000'])]; this.search('', { k: 'color', v: list[0], list, g: 'Colour' }); },
      hasColor: !!(s.facet && s.facet.k === 'color'), colorHex: s.facet && s.facet.k === 'color' ? s.facet.v : 'transparent', clearColor: () => this.search(''),
      browseOn: !!s.browse, headBg: s.browse ? 'var(--u-bg)' : 'var(--u-head)',
      openBrowse: () => { if (!this.state.browse && !this.state.draft) this.setState({ browse: true }); },
      closeBrowse: () => this.setState({ browse: false }),
      browseKey: (ev) => { if (ev.key === 'Escape' && this.state.browse) { ev.preventDefault(); this.setState({ browse: false }); } },
      tabs: this.browseInfo().groups.map(({ k, label }) => { const open = !!s.browse && s.btab === k, val = s.facet && s.facet.k === k ? s.facet.v : '', act = open || !!val;
        return { key: k, open, hasVal: !!val, text: val ? label + ': ' + val : label, padR: val ? '8px' : '16px', rot: open ? '180deg' : '0deg',
          bg: act ? 'var(--u-tx)' : 'transparent', color: act ? 'var(--u-bg)' : 'var(--u-tx)', border: act ? 'var(--u-tx)' : 'rgba(var(--u-ink),.16)', clearLabel: 'Clear ' + label,
          toggle: () => this.setState(open ? { browse: false } : { browse: true, btab: k }), clear: () => this.search('') }; }),
      drops: (s.drops || []).map(d => ({ ...d, poster: d.kind === 'poster', clap: d.kind === 'clap', reel: d.kind === 'reel', play: d.kind === 'play', strip: d.kind === 'strip' })),
      logoRef: this.logoCb || (this.logoCb = (el) => { this.logoEl = el; }),
      eggStart: () => this.eggStart(), eggStop: () => this.eggStop(),
      heroFaces: [0, 6, 10].map(k => ({ key: 'hf' + k, bg: DEMO[k].bg })),
      toggleFilter: () => { clearTimeout(this.fT); this.closePops(); this.setState({ fOpen: true, fOut: false, fNav: 'trend', fq: '', browse: false }); },
      ...this.filterVals(s),
      browse: this.browseInfo().groups.map(({ k, label, q, values }) => { const dim = s.btab && s.btab !== k, list = values.map(x => x.label);
        return { key: k, label, q, op: dim ? .7 : 1, labelC: s.btab === k ? 'var(--u-tx)' : 'var(--u-tx2)',
          items: list.slice(0, 3).map(v => ({ key: v, label: v, color: s.facet && s.facet.v === v ? 'var(--u-ac)' : 'var(--u-tx)', go: () => this.search(v, { k, v, g: label }) })) }; }),
      submit: (ev) => { ev.preventDefault(); this.search(this.state.draft.trim()); },
      clear: () => this.search(''),
      goHome: (ev) => { ev.preventDefault(); this.search(''); },
      savedN, saveArc: savedN ? 'M8 1.5A6.5 6.5 0 ' + (ang > Math.PI ? 1 : 0) + ' 1 ' + ex.toFixed(2) + ' ' + ey.toFixed(2) : 'M8 1.5',
      dLoading: s.dLoading, dReady: !s.dLoading, back: () => { this.stopPlay(); this.setState({ view: s.from === 'saved' || s.from === 'galaxy' ? s.from : 'grid', playing: false }); },
      d: { ...this.poster(e), ...this.detailVals(s, e, dsecs, steps), title: e.t, by: e.by, av: !!e.byAvatar, ini: ((e.byName || '').trim().split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2) || e.by.slice(1, 3)).toUpperCase(),
        w: e.r === '9 / 16' ? 'min(100%,420px)' : e.r === '1 / 1' || e.r === '4 / 5' ? 'min(100%,640px)' : '100%',
        saved: dsv, saveLabel: dsv ? 'Saved to board' : 'Save to a board', saveBg: dsv ? 'var(--u-sf3)' : 'var(--u-tx)', saveC: dsv ? 'var(--u-tx)' : 'var(--u-bg)', saveFill: dsv ? 'currentColor' : 'none', save: () => this.toggleSave(s.cur) },
      dock: DOCK.map(([k, label, d]) => k === '|' ? { key: 'sep', sep: true, btn: false, label: '', d: '', bg: 'transparent', color: 'transparent', cur: 'false', go: () => {} } :
        { key: k, sep: false, btn: true, label, d, cur: this.dockOn(k, s) ? 'page' : 'false', bg: this.dockOn(k, s) ? 'rgba(var(--u-ink),.08)' : 'transparent', color: this.dockOn(k, s) ? 'var(--u-tx)' : 'var(--u-mu)', go: () => { if (k === 'home') this.search(''); if (k === 'new') this.openCreate(); if (k === 'boards') this.openSaved(); if (k === 'galaxy') this.openGal(); } }),
      replayIntro: this.rpCb || (this.rpCb = () => { window.scrollTo(0, 0); const pr = this.state.me && this.state.me.profile; this.setState({ setOpen: false, stage: 'onb', intro: true, introOut: false, introFast: false, step: 1, phase: 'q', tourN: 0, popping: false, view: 'grid', nameErr: false, saveErr: '', authErr: '', handleTouched: false, ...(pr ? { handle: pr.handle, handleStatus: 'idle', handleMsg: '' } : {}) }); }),
      goCreate: this.goCrCb || (this.goCrCb = () => this.openCreate()),
      exploreGo: this.exGoCb || (this.exGoCb = (ev) => this.exploreGo(ev)),
      dockCls: s.dock ? 'on' : '', hintCls: s.dock ? 'off' : '',
      dockShow: () => { clearTimeout(this.dT); if (!this.state.dock) this.setState({ dock: true }); },
      dockHide: () => { clearTimeout(this.dT); this.dT = setTimeout(() => this.setState({ dock: false }), 350); }
    };
  }
}
