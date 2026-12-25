// The prototype's logic class, ported from prototype/src/pages/Main.dc.html.
// Plain JS for now: each screen moves to typed hooks when it gets real data.
/* eslint-disable */
import { DCLogic } from './dc';
import { parseAppPath, pathForRoute } from '@/lib/routes';
import { HANDLE_MESSAGES, handleProblem, normalizeHandle, suggestHandle } from '@/lib/profile/handle';
import { roleLabel, roleValue, topicLabels, topicSlugs } from '@/lib/onboarding/options';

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

const WHY = {
  _: ['A deliberate edit choice at this moment.', 'It guides attention exactly where the story needs it.', 'Use it where the viewer’s focus must move without effort.'],
  'Speed ramp': ['', 'The slowdown builds anticipation, so the return to speed lands like a release.', 'Ramp into your strongest beat. Slow for 4–6 frames before the hit, never longer.'],
  'Light streaks': ['', 'Streaks imply speed and energy without changing the footage itself.', 'Add them on movement peaks only. Fewer streaks read as faster.'],
  'Match cut': ['', 'The brain tracks the shape, not the shot, so the cut feels invisible and clever.', 'Frame your next shot to echo the last one’s shape or position.'],
  'Sound bridge': ['', 'Hearing the next scene first pulls you forward before the picture asks you to.', 'Start the next clip’s audio 12–24 frames early on scene changes.'],
  'Kinetic type': ['', 'Text that moves with speech is read in rhythm, so it is remembered.', 'Key each word to its syllable and keep one easing curve throughout.'],
  'Masking': ['', 'Text behind a subject places it inside the world rather than on top of it.', 'Track a soft mask on the foreground and slip titles behind it.'],
  'Spin transition': ['', 'Matching rotation and blur trick the eye into reading one continuous move.', 'Use it between two energetic shots; keep blur equal on both sides.'],
  'Whip pan': ['', 'The blur hides the cut, so two places feel joined by one camera move.', 'Shoot a fast pan out and in, and cut on the blurriest frames.'],
  'Color grade': ['', 'Contrasting hues separate subject from background and set the mood.', 'Push shadows one way, protect skin tones, then stop.'],
  'LUT': ['', 'A partial LUT adds film character without fighting the main grade.', 'Apply it under your grade at 40–70% opacity.'],
  'Screen recording': ['', 'Extra resolution means every zoom stays crisp and readable.', 'Record at 2× your export size whenever you plan to zoom.'],
  'Zoom & pan': ['', 'Motion on each click tells the viewer exactly where to look.', 'Ease both ends of every move and time it to the action.'],
  'Fluid sim': ['', 'Organic motion makes clean type feel tactile and alive.', 'Film real ink or paint and use it as a matte for titles.'],
  'Title design': ['', 'Restraint in type lets motion and spacing carry the emotion.', 'One family, few weights; animate tracking instead of position.'],
  'Rhythm cut': ['', 'Cuts on the beat make the edit feel inevitable and physical.', 'Mark the kicks first, then cut on them; save double cuts for fills.'],
  'J-cut': ['', 'Leading with sound prepares the viewer for what they are about to see.', 'Pull the next clip’s audio half a second ahead of the picture.'],
  'Split screen': ['', 'Seeing moments side by side invites comparison and rhythm.', 'Sync the takes, then reveal panels one at a time on beats.'],
  'L-cut': ['', 'Holding the voice over a reaction keeps the conversation flowing.', 'Let dialogue run under the listener’s face for a beat or two.'],
  'Datamosh': ['', 'The smear breaks the frame on purpose, signalling chaos or transition.', 'Use it once, on a hard moment. It loses power when repeated.'],
  'Frame blending': ['', 'Generated in-betweens keep slow footage smooth instead of stuttery.', 'Turn on optical flow only where speed changes, and check edges.'],
  'Light leaks': ['', 'Leaks warm up a cut and add an analogue, nostalgic texture.', 'Fade them on cuts in Add or Screen mode, never on every shot.'],
  'Film grain': ['', 'A shared texture makes footage from different cameras feel unified.', 'Add one grain layer over everything at low opacity.'],
  '3D camera': ['', 'Orbiting reveals form and makes a product feel tangible.', 'Pair each turn with a focus pull to guide the eye.'],
  'Audio sync': ['', 'Visuals that hit the sound feel intentional and satisfying.', 'Place a visual event on every audio transient you want felt.'],
  'Overlay': ['', 'A soft plate in front of the subject adds depth and atmosphere.', 'Composite it slightly defocused so it reads as foreground.'],
  'Slow motion': ['', 'Stretched time lets the viewer notice detail and emotion.', 'Shoot at 4–5× your timeline frame rate for clean slow motion.'],
  'Room tone': ['', 'Constant ambience hides cuts that would otherwise pop in silence.', 'Lay room tone under every dialogue cut, even quiet ones.'],
  'Loop': ['', 'A seamless loop makes a short clip feel endless and rewatchable.', 'Match last and first frames in position, light and motion.'],
  'Hard cut': ['', 'No transition means nothing stands between the viewer and the rhythm.', 'Trust the beat. Cut hard and let the music do the joining.'],
  'Sound design': ['', 'Sound tells the body a transition happened before the eye confirms it.', 'Time a whoosh or riser to each transition and duck it under music.'],
};
const NOTES = {
  'Speed ramp': 'Footage drops to 25% just before the beat, then curves back to full speed on the hit.',
  'Light streaks': 'Long-exposure streaks layered in Screen mode, offset two frames for drag.',
  'Match cut': 'Two shots share one shape and position, so the eye carries straight across the cut.',
  'Sound bridge': 'The next scene’s audio starts under the last shot, a second before the picture changes.',
  'Kinetic type': 'Each word is keyed to a syllable and eased in with a fast-out, slow-in curve.',
  'Masking': 'A soft-edged mask tracks the subject so the text seems to pass behind it.',
  'Spin transition': 'Both clips rotate 90° across the cut with matching motion blur.',
  'Whip pan': 'A blurred pan out meets a blurred pan in, cut on the fastest frame.',
  'Color grade': 'Shadows pushed teal, skin tones protected with a qualifier.',
  'LUT': 'A film-emulation LUT at 60% opacity, under the main grade.',
  'Screen recording': 'Captured at twice the resolution so every zoom stays sharp.',
  'Zoom & pan': 'Smooth push-ins timed to each click, eased at both ends.',
  'Fluid sim': 'Ink drops filmed in water, keyed and used as a matte for the titles.',
  'Title design': 'One typeface, three weights, letter spacing opening as the shot slows.',
  'Rhythm cut': 'Every cut lands on a kick drum, with double cuts on the snare fills.',
  'J-cut': 'Audio from the next clip leads the picture by about twelve frames.',
  'Split screen': 'Four synced takes in a grid, revealed one panel at a time.',
  'L-cut': 'The speaker’s voice carries on over the listener’s reaction.',
  'Datamosh': 'Keyframes removed so motion from one clip smears into the next.',
  'Frame blending': 'Optical flow fills the in-between frames when the clip slows down.',
  'Light leaks': 'Scanned film leaks in Add mode, faded on each cut.',
  'Film grain': '16mm grain at low opacity to tie the shots together.',
  '3D camera': 'A virtual camera orbits the product, with focus pulls on each turn.',
  'Audio sync': 'Letters type on to the vocal, one per transient.',
  'Overlay': 'A rain-on-glass plate composited over the shot, slightly out of focus.',
  'Slow motion': 'Shot at 120 fps and conformed to 24 for a five-times slowdown.',
  'Room tone': 'Room tone under every cut keeps the silence from jumping.',
  'Loop': 'The last frame matches the first, so the clip plays forever.',
  'Hard cut': 'No transitions at all: every cut lands on the beat.',
  'Sound design': 'Whooshes and risers timed to each transition, ducked under the music.'
};
const S = "'Instrument Serif',Georgia,serif", N = "'Inter Tight',Arial,sans-serif", M = "'DM Mono',monospace";
const ED = [
  { t: 'Night drive, Shibuya', by: '@kaito.cuts', av: true, tech: ['Speed ramp', 'Light streaks'], sw: ['Premiere Pro', 'After Effects'], dur: '0:14', r: '16 / 9', bg: 'radial-gradient(120% 90% at 20% 80%,#43207A,transparent 60%),radial-gradient(90% 80% at 90% 10%,#0E3A6B,transparent 60%),#07070C', streak: 'rgba(160,190,255,.55)' },
  { t: 'We cut on the breath', by: '@noor.frames', av: false, tech: ['Match cut', 'Sound bridge'], sw: ['DaVinci Resolve'], dur: '0:22', r: '4 / 5', bg: 'radial-gradient(80% 60% at 50% 0%,#2B3BA8,transparent 70%),radial-gradient(70% 50% at 50% 110%,#1C2580,transparent 70%),#0A0D2A', txt: 'We cut\non the\nbreath', tf: S, ts: 52, tc: '#F1EEE6' },
  { t: 'Glass type reveal', by: '@mira.motion', av: true, tech: ['Kinetic type', 'Masking'], sw: ['After Effects'], dur: '0:08', r: '16 / 9', bg: 'linear-gradient(160deg,#1A0B33,#3A0F6B 45%,#0B0716)', txt: 'reveal', tf: N, ts: 56, tw: 500, tc: '#FFFFFF', streak: 'rgba(200,150,255,.35)' },
  { t: 'Orbit transition', by: '@lio.edits', av: false, tech: ['Spin transition', 'Whip pan'], sw: ['Premiere Pro'], dur: '0:06', r: '1 / 1', bg: 'radial-gradient(60% 60% at 50% 50%,#F7F7F5,#DEDEDB)', ring: '#2A2A30' },
  { t: 'Teal and orange, pushed', by: '@gradehouse', av: true, tech: ['Color grade', 'LUT'], sw: ['DaVinci Resolve'], dur: '0:18', r: '4 / 5', bg: 'linear-gradient(135deg,#0F5257,#1D8A8A 35%,#E0873A 70%,#7A2E12)', txt: 'before / after', tf: M, ts: 15, tc: '#FFFFFF' },
  { t: 'Interface walkthrough', by: '@pixelorbit', av: true, tech: ['Screen recording', 'Zoom & pan'], sw: ['Screen Studio', 'After Effects'], dur: '0:31', r: '16 / 9', bg: 'linear-gradient(180deg,#F4F4F1,#E3E6EE)', ui: true },
  { t: 'Ink bleed titles', by: '@hana.ink', av: false, tech: ['Fluid sim', 'Title design'], sw: ['After Effects', 'Blender'], dur: '0:12', r: '9 / 16', bg: 'radial-gradient(60% 40% at 50% 55%,#8A1218,transparent 70%),#0A0606', txt: 'BLEED', tf: N, ts: 60, tw: 700, tl: '.06em', tc: '#F3E9E4' },
  { t: 'Side B montage', by: '@tapedeck', av: true, tech: ['Rhythm cut', 'J-cut'], sw: ['Premiere Pro'], dur: '0:45', r: '4 / 5', bg: 'linear-gradient(160deg,#FF6A2B,#C2261F 60%,#3A0A0A)', txt: 'SIDE B', tf: N, ts: 70, tw: 700, tl: '-.03em', tc: '#1A0A06' },
  { t: 'Split-screen dialogue', by: '@noor.frames', av: false, tech: ['Split screen', 'L-cut'], sw: ['Final Cut Pro'], dur: '0:27', r: '16 / 9', bg: '#121214', grid: true },
  { t: 'Datamosh chorus', by: '@glitchgarden', av: true, tech: ['Datamosh', 'Frame blending'], sw: ['Avidemux', 'After Effects'], dur: '0:16', r: '9 / 16', bg: 'linear-gradient(180deg,#1BFFB4 0 16%,#FF2BD6 16% 33%,#121212 33% 51%,#7B5CFF 51% 70%,#0E0E0E 70%)', streak: 'rgba(255,255,255,.35)' },
  { t: 'Dust and light leaks', by: '@sunday.reel', av: false, tech: ['Light leaks', 'Film grain'], sw: ['DaVinci Resolve'], dur: '0:20', r: '4 / 5', bg: 'radial-gradient(70% 60% at 80% 20%,#FFC27A,transparent 60%),radial-gradient(60% 60% at 10% 90%,#B5452A,transparent 60%),#2A1710', txt: 'August', tf: S, ts: 64, ti: 'italic', tc: '#FFF4E3' },
  { t: 'Product orbit 360', by: '@studio.halo', av: true, tech: ['3D camera', 'Speed ramp'], sw: ['Cinema 4D', 'After Effects'], dur: '0:10', r: '1 / 1', bg: 'radial-gradient(50% 50% at 50% 50%,#2C2C38,#0B0B0E 72%)', ring: 'rgba(185,194,255,.7)' },
  { t: 'Typewriter lyric', by: '@kaito.cuts', av: true, tech: ['Kinetic type', 'Audio sync'], sw: ['After Effects'], dur: '0:09', r: '16 / 9', bg: '#EFE9DC', txt: 'and the city hums back_', tf: M, ts: 24, tc: '#1B1B1B' },
  { t: 'Rain on the lens', by: '@mira.motion', av: true, tech: ['Overlay', 'Slow motion'], sw: ['Premiere Pro'], dur: '0:15', r: '9 / 16', bg: 'linear-gradient(180deg,#0C2C33,#145A5E 55%,#0A1F24)', streak: 'rgba(200,240,240,.25)' },
  { t: 'J-cut interview', by: '@docuframe', av: false, tech: ['J-cut', 'Room tone'], sw: ['Avid Media Composer'], dur: '1:04', r: '16 / 9', bg: 'radial-gradient(80% 90% at 30% 40%,#5A3B24,transparent 60%),#120D0A', txt: '“I never planned\nto stay.”', tf: S, ts: 34, tc: '#F5ECE0' },
  { t: 'Countdown loop', by: '@lio.edits', av: false, tech: ['Loop', 'Hard cut'], sw: ['Premiere Pro'], dur: '0:03', r: '1 / 1', bg: '#F2F2EE', txt: '3', tf: N, ts: 200, tw: 600, tl: '-.04em', tc: '#0C0C0E' }
];
const SUGGEST = ['Speed ramp', 'Match cut', 'Kinetic type', 'Color grade', 'Datamosh'];
const SK = ['16 / 9', '4 / 5', '9 / 16', '1 / 1', '4 / 5', '16 / 9', '9 / 16', '4 / 5'];
const DOCK = [['home', 'Home', 'M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z'], ['new', 'Add an edit', 'M12 5v14M5 12h14'], ['boards', 'Your boards', 'M7 4.5h10a.5.5 0 0 1 .5.5v14.5L12 16l-5.5 3.5V5a.5.5 0 0 1 .5-.5z'], ['galaxy', 'Galaxy view', 'M12 3.5l1.7 5.3 5.3 1.7-5.3 1.7L12 17.5l-1.7-5.3L5 10.5l5.3-1.7z']];
const PER = 16, MAXP = 3;
const shape = (o) => o === 'L' ? { o, vw: '90%', vh: 'auto', vr: '16 / 9', rad: '14px' } : { o, vw: 'auto', vh: '88%', vr: '9 / 16', rad: '30px' };
const PATTERN = ['L', 'P', 'P', 'P', 'L', 'P', 'P', 'P', 'L'];
const AGO = ['New', 'Updated', '2d ago', '3d ago', '5d ago', '1w ago'];
const HUES = [188, 205, 225, 255, 280, 315, 350, 12, 28, 40, 52, 95];
const LIGHT = [16, 24, 32, 41, 50, 60, 70, 80, 89];
const hsl2hex = (h, s, l) => { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return '#' + [f(0), f(8), f(4)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('').toUpperCase(); };
const SWATCHES = [...Array.from({ length: 12 }, (_, c) => hsl2hex(0, 0, 100 - c * (100 / 11))), ...LIGHT.flatMap(l => HUES.map(h => hsl2hex(h, l < 30 ? 70 : 82, l)))];
const hex2rgb = (x) => { const m = (x || '').replace('#', ''); return [0, 2, 4].map(i => parseInt(m.slice(i, i + 2), 16) || 0); };
const edRgb = (e) => { const m = e.bg.match(/#[0-9A-Fa-f]{6}/g) || ['#808080']; const pick = m.length > 1 ? m[m.length > 2 ? 1 : 0] : m[0]; return hex2rgb(pick); };
const IDEAS = [['Transitions', 3], ['Color grade', 4], ['Kinetic type', 2], ['Datamosh', 9], ['Music Videos', 7], ['Documentaries', 14]];
const BROWSE = [
  ['cat', 'Categories', 'What kind of work is it?', ['Cinematic', 'Short-form Content', 'Music Videos', 'Commercials & Ads', 'Motion Design', 'Documentaries']],
  ['fmt', 'Format', 'What format or style of video are you exploring?', ['Reels', 'TikTok', 'YouTube Shorts', 'YouTube Videos', 'Vertical Videos', 'Horizontal Videos']],
  ['tq', 'Technique', 'What editing technique do you want to discover?', ['Speed Ramping', 'Match Cuts', 'Masking', 'Motion Tracking', 'Transitions', 'Motion Blur']],
  ['seq', 'Creative Sequences', 'How is the video structured, or how does the edit progress?', ['Intro & Hooks', 'Scene Transitions', 'Beat Synchronization', 'Build-ups & Drops', 'Montage Sequences', 'Before & After']]
];
const TAGS = [
  { cat: ['Cinematic'], fmt: ['YouTube Videos', 'Horizontal Videos'], tq: ['Speed Ramping', 'Motion Blur'], seq: ['Intro & Hooks', 'Beat Synchronization'] },
  { cat: ['Cinematic', 'Documentaries'], fmt: ['Reels'], tq: ['Match Cuts', 'Transitions'], seq: ['Scene Transitions'] },
  { cat: ['Motion Design'], fmt: ['YouTube Videos', 'Horizontal Videos'], tq: ['Masking', 'Motion Tracking'], seq: ['Intro & Hooks'] },
  { cat: ['Short-form Content'], fmt: ['Reels', 'TikTok'], tq: ['Transitions', 'Motion Blur'], seq: ['Scene Transitions'] },
  { cat: ['Cinematic', 'Commercials & Ads'], fmt: ['Reels'], tq: ['Masking'], seq: ['Before & After'] },
  { cat: ['Commercials & Ads', 'Motion Design'], fmt: ['YouTube Videos', 'Horizontal Videos'], tq: ['Motion Tracking', 'Masking'], seq: ['Montage Sequences'] },
  { cat: ['Motion Design', 'Music Videos'], fmt: ['TikTok', 'YouTube Shorts', 'Vertical Videos'], tq: ['Masking', 'Transitions'], seq: ['Intro & Hooks'] },
  { cat: ['Music Videos'], fmt: ['Reels'], tq: ['Match Cuts', 'Transitions'], seq: ['Beat Synchronization', 'Montage Sequences'] },
  { cat: ['Documentaries', 'Cinematic'], fmt: ['YouTube Videos', 'Horizontal Videos'], tq: ['Masking'], seq: ['Scene Transitions'] },
  { cat: ['Music Videos', 'Short-form Content'], fmt: ['TikTok', 'YouTube Shorts', 'Vertical Videos'], tq: ['Transitions', 'Motion Blur'], seq: ['Build-ups & Drops'] },
  { cat: ['Cinematic', 'Documentaries'], fmt: ['Reels'], tq: ['Transitions'], seq: ['Montage Sequences'] },
  { cat: ['Commercials & Ads', 'Motion Design'], fmt: ['Reels'], tq: ['Speed Ramping', 'Motion Tracking'], seq: ['Build-ups & Drops'] },
  { cat: ['Music Videos', 'Motion Design'], fmt: ['YouTube Videos', 'Horizontal Videos'], tq: ['Motion Tracking'], seq: ['Beat Synchronization'] },
  { cat: ['Cinematic', 'Short-form Content'], fmt: ['TikTok', 'YouTube Shorts', 'Vertical Videos'], tq: ['Motion Blur', 'Speed Ramping'], seq: ['Intro & Hooks'] },
  { cat: ['Documentaries'], fmt: ['YouTube Videos', 'Horizontal Videos'], tq: ['Match Cuts'], seq: ['Scene Transitions'] },
  { cat: ['Short-form Content', 'Commercials & Ads'], fmt: ['Reels', 'TikTok'], tq: ['Transitions'], seq: ['Intro & Hooks', 'Build-ups & Drops'] }
];
const ROLES = ['Video Editor', 'Motion Designer', 'Colorist', 'Director', 'Creative Director', 'Producer', 'Other'];
const TOPICS = [['Transitions', 3], ['Speed ramps', 0], ['Kinetic type', 2], ['Color grading', 4], ['Music videos', 7], ['Short-form', 15], ['Documentary', 14], ['Motion graphics', 5], ['3D & CGI', 11], ['Glitch & datamosh', 9], ['Title sequences', 6], ['Film looks', 10]];

const INTRO_DUST = [{"key": "d0", "x": "47.2%", "s": "1.5px", "d": "9.7s", "dl": "-9.6s", "dx": "-16px"}, {"key": "d1", "x": "55.6%", "s": "1.5px", "d": "17.2s", "dl": "-3.9s", "dx": "-50px"}, {"key": "d2", "x": "42.9%", "s": "3px", "d": "12.8s", "dl": "-14.9s", "dx": "-45px"}, {"key": "d3", "x": "54.0%", "s": "2px", "d": "14.7s", "dl": "-10.5s", "dx": "-53px"}, {"key": "d4", "x": "47.0%", "s": "2px", "d": "9.4s", "dl": "-15.5s", "dx": "-25px"}, {"key": "d5", "x": "48.2%", "s": "2px", "d": "13.9s", "dl": "-10.3s", "dx": "7px"}, {"key": "d6", "x": "47.9%", "s": "3px", "d": "14.8s", "dl": "-6.7s", "dx": "6px"}, {"key": "d7", "x": "45.3%", "s": "1.5px", "d": "14.1s", "dl": "-11.1s", "dx": "0px"}, {"key": "d8", "x": "31.3%", "s": "2.5px", "d": "14.3s", "dl": "-8.2s", "dx": "-24px"}, {"key": "d9", "x": "46.2%", "s": "2px", "d": "15.3s", "dl": "-4.4s", "dx": "9px"}, {"key": "d10", "x": "27.8%", "s": "2.5px", "d": "11.6s", "dl": "-17.6s", "dx": "-46px"}, {"key": "d11", "x": "46.5%", "s": "2.5px", "d": "10.5s", "dl": "-6.2s", "dx": "52px"}, {"key": "d12", "x": "25.2%", "s": "1.5px", "d": "15.9s", "dl": "-10.3s", "dx": "45px"}, {"key": "d13", "x": "63.3%", "s": "2px", "d": "12.1s", "dl": "-6.3s", "dx": "0px"}, {"key": "d14", "x": "51.2%", "s": "1.5px", "d": "17.5s", "dl": "-8.5s", "dx": "20px"}, {"key": "d15", "x": "46.0%", "s": "1.5px", "d": "15.6s", "dl": "-5.6s", "dx": "9px"}, {"key": "d16", "x": "45.0%", "s": "2.5px", "d": "17.0s", "dl": "-6.2s", "dx": "53px"}, {"key": "d17", "x": "39.1%", "s": "2px", "d": "10.5s", "dl": "-2.1s", "dx": "-53px"}, {"key": "d18", "x": "50.7%", "s": "2px", "d": "12.6s", "dl": "-16.5s", "dx": "0px"}, {"key": "d19", "x": "44.2%", "s": "2px", "d": "13.0s", "dl": "-9.9s", "dx": "46px"}, {"key": "d20", "x": "59.3%", "s": "2px", "d": "15.4s", "dl": "-17.8s", "dx": "22px"}, {"key": "d21", "x": "30.1%", "s": "2.5px", "d": "17.6s", "dl": "-2.7s", "dx": "-39px"}, {"key": "d22", "x": "50.9%", "s": "2.5px", "d": "16.5s", "dl": "-3.3s", "dx": "-26px"}, {"key": "d23", "x": "58.0%", "s": "2px", "d": "12.8s", "dl": "-6.6s", "dx": "8px"}, {"key": "d24", "x": "66.1%", "s": "3px", "d": "17.6s", "dl": "-11.8s", "dx": "29px"}, {"key": "d25", "x": "45.1%", "s": "2.5px", "d": "17.1s", "dl": "-14.0s", "dx": "45px"}, {"key": "d26", "x": "53.3%", "s": "2.5px", "d": "12.5s", "dl": "-8.7s", "dx": "-12px"}, {"key": "d27", "x": "39.5%", "s": "2px", "d": "9.6s", "dl": "-3.8s", "dx": "-41px"}, {"key": "d28", "x": "48.1%", "s": "1.5px", "d": "14.1s", "dl": "-9.7s", "dx": "54px"}, {"key": "d29", "x": "53.1%", "s": "3px", "d": "9.2s", "dl": "-15.7s", "dx": "14px"}];
export class UvLogic extends DCLogic {
  constructor(props) {
    super(props);
    // Start on the screen the URL names.
    const r = props && props.route;
    if (r && r.view !== 'grid') { this.state.view = r.view; if (r.view === 'detail' && ED[r.cur]) this.state.cur = r.cur; }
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
    const s = this.state, p = pathForRoute({ view: s.view, cur: s.cur });
    if (window.location.pathname !== p) window.history.pushState(null, '', p);
  }
  onPopState() {
    const r = parseAppPath(window.location.pathname); if (!r) return;
    if (r.view === 'detail') { if (r.cur !== this.state.cur || this.state.view !== 'detail') this.open(ED[r.cur] ? r.cur : 0); }
    else if (r.view === 'new') this.openCreate();
    else if (r.view === 'saved') this.openSaved();
    else if (r.view === 'galaxy') this.openGal();
    else if (this.state.view !== 'grid') { this.stopPlay(); this.setState({ view: 'grid' }); }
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
  state = { recent: ['speed ramp', 'match cut'], stage: 'onb', intro: true, step: 1, name: '', role: '', studio: '', picks: [], q: '', draft: '', loading: true, pages: 1, more: false, view: 'grid', cur: 0, dLoading: false, saved: { 0: 8, 2: 7, 3: 6, 5: 5, 7: 4, 9: 3, 10: 2, 13: 1 }, boardOf: { 3: 'Transitions to steal', 9: 'Transitions to steal', 0: 'Transitions to steal', 5: 'Colour references', 13: 'Colour references', 2: 'Type in motion' }, boardList: ['Transitions to steal', 'Colour references', 'Type in motion', 'Client moodboard'], sBoard: 'all', sSort: 'recent', dock: false, cDrafts: [], ...UvLogic.prototype.blankForm() };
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
    if (flags.authError || flags.onb || flags.signin) { try { window.history.replaceState(null, '', window.location.pathname); } catch (e) {} }
    try { this.mqDark = window.matchMedia('(prefers-color-scheme: light)'); this.onMq = () => { if ((this.state.theme || 'dark') === 'system') this.applyTheme('system'); }; this.mqDark.addEventListener && this.mqDark.addEventListener('change', this.onMq); } catch (e) {}
    this.t1 = setTimeout(() => this.setState({ loading: false }), 1100);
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
  componentWillUnmount() { clearTimeout(this.hT); try { window.removeEventListener('popstate', this.onPop); window.removeEventListener('resize', this.onSlRs); cancelAnimationFrame(this.slR); } catch (e) {} try { this.mqDark && this.mqDark.removeEventListener('change', this.onMq); } catch (e) {} clearTimeout(this.ptA); clearTimeout(this.ptB); clearTimeout(this.ptC); clearTimeout(this.popOff); cancelAnimationFrame(this.crRaf); this.galUnmount && this.galUnmount(); clearTimeout(this.unT); clearTimeout(this.tsT); clearInterval(this.pI); clearTimeout(this.cpT); clearTimeout(this.popOn); clearInterval(this.eggI); clearTimeout(this.eggT); clearTimeout(this.fT); document.removeEventListener('pointerdown', this.onDocDown, true); clearTimeout(this.popT); clearTimeout(this.t1); clearTimeout(this.t2); clearTimeout(this.t3); clearTimeout(this.dT); if (this.io) this.io.disconnect(); }
  maxP(base) { return base.length >= 12 ? MAXP : 1; }
  list() { const f = this.state.facet, q = this.state.q.trim().toLowerCase(), all = ED.map((e, i) => ({ e, i }));
    if (f && f.k === 'color') { const want = (f.list || [f.v]).map(hex2rgb), d = (e) => Math.min(...want.map(w => { const r = edRgb(e); return Math.hypot(r[0] - w[0], (r[1] - w[1]) * 1.2, r[2] - w[2]); })); return all.slice().sort((a, b) => d(a.e) - d(b.e)).slice(0, 6); }
    if (f) return all.filter(({ i }) => TAGS[i][f.k].includes(f.v));
    return (q ? all.filter(({ e, i }) => (e.t + ' ' + e.by + ' ' + e.tech.join(' ') + ' ' + Object.values(TAGS[i]).flat().join(' ')).toLowerCase().includes(q)) : all).sort((a, b) => (b.e.mine ? 1 : 0) - (a.e.mine ? 1 : 0)); }
  search(q, facet) {
    clearTimeout(this.t1); clearTimeout(this.t2);
    const recent = q ? [q, ...(this.state.recent || []).filter(x => x.toLowerCase() !== q.toLowerCase())].slice(0, 2) : (this.state.recent || []);
    this.closePops();
    this.setState({ q, draft: q, recent, facet: facet || null, browse: false, loading: true, pages: 1, more: false, view: 'grid' });
    try { window.scrollTo({ top: 0 }); } catch (e) {}
    this.t1 = setTimeout(() => this.setState({ loading: false }), 800);
  }
  loadMore() {
    const s = this.state; if (s.loading || s.more || s.view !== 'grid' || s.pages >= this.maxP(this.list()) || !this.list().length) return;
    this.setState({ more: true });
    this.t2 = setTimeout(() => this.setState({ more: false, pages: this.state.pages + 1 }), 1000);
  }
  open(i) {
    clearTimeout(this.t3);
    this.stopPlay(); this.setState({ from: this.state.view === 'saved' || this.state.view === 'galaxy' ? this.state.view : this.state.view === 'detail' ? (this.state.from || 'grid') : 'grid', view: 'detail', cur: i, dLoading: true, pos: 0, playing: false, started: false, selStep: null, whyOpen: {}, copied: false, bdOpen: false });
    try { window.scrollTo({ top: 0 }); } catch (e) {}
    this.t3 = setTimeout(() => this.setState({ dLoading: false }), 900);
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
    const groups = BROWSE.filter(([k]) => nav === 'trend' || nav === k).map(([k, label, q, list]) => {
      const items = list.filter(v => !fq || v.toLowerCase().includes(fq));
      const cards = items.map((v, j) => { const hits = ED.map((e, i) => ({ e, i })).filter(({ i }) => TAGS[i][k].includes(v)).slice(0, 2);
        return { key: k + j, label: v, span: j === 2 || j === 5 ? 2 : 1, dl: (.12 + (n++) * .025).toFixed(3) + 's', thumbs: hits.map(({ e }, t) => mini(e, t)), go: () => { this.closeFilter(); this.search(v, { k, v, g: label }); } }; });
      return { key: k, label, cards };
    }).filter(g => g.cards.length);
    const eds = []; ED.forEach(e => { if (!eds.find(x => x.by === e.by)) eds.push(e); });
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
    const add = [0, 1].map(() => { const k = kinds[Math.floor(Math.random() * kinds.length)], dur = 1.6 + Math.random() * 1.1, e = ED[Math.floor(Math.random() * ED.length)];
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
  openGal() { this.closePops && this.closePops(); this.stopPlay && this.stopPlay(); this.setState({ view: 'galaxy', dock: false }); }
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
  galIds(f) { const all = ED.map((e, i) => ({ e, i })); return (f === 'v' ? all.filter(o => o.e.r === '9 / 16' || o.e.r === '4 / 5') : f === 'w' ? all.filter(o => o.e.r === '16 / 9') : all).map(o => o.i); }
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
    const fill = (o, i, globe) => { const e = ED[i]; o.i = i; o.n.dataset.i = i; const r = e.r.split('/').map(Number), ar = r[0] / r[1], M = globe ? 96 : 92; const w = ar >= 1 ? M : M * ar, h = ar >= 1 ? M / ar : M;
      o.pic.style.width = w.toFixed(1) + 'px'; o.pic.style.height = h.toFixed(1) + 'px'; o.pic.style.background = e.bg;
      o.txt.textContent = e.txt || ''; o.txt.style.fontFamily = e.tf || 'inherit'; o.txt.style.fontWeight = e.tw || 400; o.txt.style.fontStyle = e.ti || 'normal'; o.txt.style.color = e.tc || 'inherit'; o.txt.style.letterSpacing = e.tl || '0'; o.txt.style.fontSize = Math.max(4, Math.round((e.ts || 40) * (ar >= 1 ? .16 : .2) * 62 / 62)) + 'px';
      o.lt.textContent = e.t; o.ld.textContent = e.dur; };
    const pick = (cx, cy, n) => { if (n < 3) return ((cx + cy) % n + n) % n; const b = (x, y) => Math.floor(hash(x * 1.37 + .5, y * 2.11 - .3) * n); let v = b(cx, cy); const L = b(cx - 1, cy), U = b(cx, cy - 1), U2 = b(cx + 1, cy - 1); for (let t = 0; t < n && (v === L || v === U || v === U2); t++) v = (v + 1) % n; return v; };
    const hide = (from) => { for (let j = from; j < g.pool.length; j++) { const o = g.pool[j]; o.n.style.display = 'none'; o.b.style.display = 'none'; o.key = ''; } };
    const showTip = () => { const o = g.pool.find(x => x.i === g.hi && x.n.style.display !== 'none' && x.hov); if (g.hi < 0 || g.drag || g.mode === 'focus' || !o) { g.tip.style.opacity = '0'; return; } const e = ED[g.hi]; if (g.tipI !== g.hi) { g.tip.firstChild.textContent = e.t; g.tip.lastChild.textContent = e.dur; g.tipI = g.hi; } const W = el.clientWidth, tx = Math.min(W - 220, g.mx + 16), ty = g.my + 18; g.tip.style.opacity = '1'; g.tip.style.transform = 'translate3d(' + tx.toFixed(0) + 'px,' + ty.toFixed(0) + 'px,0)'; };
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
    const ids = Object.keys(saved).map(Number).filter(i => ED[i]);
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
      hasUndo: !!s.sUndo, undoTitle: s.sUndo ? ED[s.sUndo.i].t : '',
      undo: () => { const u = this.state.sUndo; if (!u) return; clearTimeout(this.unT); const m = { ...(this.state.boardOf || {}) }; if (u.wb) m[u.i] = u.wb; this.setState({ saved: { ...this.state.saved, [u.i]: u.was }, boardOf: m, sUndo: null }); },
      adding: !!s.sAdding, notAdding: !s.sAdding, bName: s.sBName || '',
      startBoard: () => this.setState({ sAdding: true, sBName: '' }), cancelBoard: () => this.setState({ sAdding: false }),
      onBName: (ev) => this.setState({ sBName: ev.target.value }),
      bKey: (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); this.setState({ sAdding: false }); } },
      focusRef: this.svFocusCb || (this.svFocusCb = (el) => { if (el) try { el.focus(); } catch (e) {} }),
      addBoard: (ev) => { ev.preventDefault(); const v = (this.state.sBName || '').trim(); if (!v) return; const L = this.state.boardList || []; if (L.some(x => x.toLowerCase() === v.toLowerCase())) { this.setState({ sAdding: false, sBoard: L.find(x => x.toLowerCase() === v.toLowerCase()) }); return; } this.setState({ boardList: [...L, v], sAdding: false, sBoard: v }); this.toast('Board “' + v + '” created'); },
    };
  }
  blankForm() { return { cUrl: '', cFile: '', cSize: 0, cDur: 0, cRatio: '', cFmt: '9 / 16', cTitle: '', cDesc: '', cBoard: '', cTechs: [], cTq: '', cSw: [], cCredit: '', cMarks: [], cErr: '', cUrlDraft: '', cDraftId: null, cDirty: false, cTried: false, cDrag: false, cAdd: null, cAddText: '', cPlaying: true, cLastMark: null }; }
  openCreate() { if (!this.requireAuth('create', '/new')) return; this.closePops && this.closePops(); this.setState({ view: 'new', ...(this.state.cTitle === undefined ? this.blankForm() : {}) }); try { window.scrollTo({ top: 0 }); } catch (e) {} }
  cSet(o) { this.setState({ ...o, cDirty: true }); }
  crLoop() { cancelAnimationFrame(this.crRaf); const mmss = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); const step = () => { this.crRaf = requestAnimationFrame(step); const v = this.crVid, b = this.crBarEl; if (!v || !b) return; const d = v.duration || this.state.cDur || 0, t = v.currentTime || 0, x = d ? t / d : 0; if (this.crFillEl) this.crFillEl.style.transform = 'scaleX(' + x.toFixed(4) + ')'; if (this.crHeadEl) this.crHeadEl.style.transform = 'translateX(' + (x * b.clientWidth).toFixed(1) + 'px)'; if (this.crTimeEl) { const tx = mmss(t) + ' / ' + mmss(d); if (this.crTimeEl.textContent !== tx) this.crTimeEl.textContent = tx; } b.setAttribute('aria-valuenow', String(Math.round(t))); b.setAttribute('aria-valuetext', mmss(t)); if (this.state.cPlaying && v.paused && !v.seeking && t >= d - .05) this.setState({ cPlaying: false }); }; step(); }
  takeFile(f) {
    if (!f) return;
    if (!/^video\//.test(f.type)) { this.setState({ cErr: 'That file is not a video. Use MP4, MOV or WebM.' }); return; }
    if (f.size > 500 * 1024 * 1024) { this.setState({ cErr: 'That video is over 500 MB. Export a smaller version and try again.' }); return; }
    let url = ''; try { url = URL.createObjectURL(f); } catch (e) {}
    const base = f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
    this.cSet({ cUrl: url, cFile: f.name, cSize: f.size, cErr: '', cDrag: false, cMarks: this.state.cUrl ? [] : this.state.cMarks, cAdd: null, cPlaying: true, cTitle: this.state.cTitle || (base ? base[0].toUpperCase() + base.slice(1) : '') });
  }
  toast(msg) { clearTimeout(this.tsT); this.setState({ toast: msg, toastN: (this.state.toastN || 0) + 1 }); this.tsT = setTimeout(() => this.setState({ toast: '' }), 2600); }
  boardPick(s) {
    const list = s.boardList || [], saved = s.saved || {}, bo = s.boardOf || {}, open = !!s.bpOpen, q = (s.bq || '').trim(), ql = q.toLowerCase();
    const cover = (b) => { const ids = Object.keys(saved).map(Number).filter(i => ED[i] && bo[i] === b).sort((x, y) => saved[y] - saved[x]); return { c1: ids[0] != null ? ED[ids[0]].bg : 'transparent', c2: ids[1] != null ? ED[ids[1]].bg : ids[0] != null ? ED[ids[0]].bg : 'transparent', n: ids.length }; };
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
    const TECHS = Object.keys(NOTES), mmss = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
    const parseT = (v) => { const m = String(v).match(/^(\d+):(\d{1,2})$/); return m ? +m[1] * 60 + +m[2] : (/^\d+$/.test(v) ? +v : NaN); };
    const dur = s.cDur || 0, hasMedia = !!s.cUrl, title = s.cTitle || '', ok = hasMedia && title.trim().length > 0;
    const drafts = s.cDrafts || [], now = Date.now();
    const ago = (t) => { const m = Math.round((now - t) / 60000); return m < 1 ? 'Saved just now' : m < 60 ? 'Saved ' + m + ' min ago' : 'Saved ' + Math.round(m / 60) + ' h ago'; };
    const mb = s.cSize ? (s.cSize / 1048576).toFixed(s.cSize > 104857600 ? 0 : 1) + ' MB' : '';
    const snapshot = () => ({ id: s.cDraftId || 'd' + now, t: now, url: s.cUrl, file: s.cFile, size: s.cSize, dur: s.cDur, ratio: s.cRatio, fmt: s.cFmt, title: s.cTitle, desc: s.cDesc, board: s.cBoard, techs: s.cTechs, sw: s.cSw, credit: s.cCredit, marks: s.cMarks });
    const q = (s.cTq || '').trim().toLowerCase();
    return {
      owner: (s.name ? s.name.trim() + '’s' : 'your') + ' profile', draftN: drafts.length ? String(drafts.length) : '', noDrafts: !drafts.length,
      drafts: drafts.map(d => ({ key: d.id, title: d.title || 'Untitled draft', when: ago(d.t), url: d.url, hasUrl: !!d.url, cur: d.id === s.cDraftId ? 'true' : 'false',
        open: () => this.setState({ cDraftId: d.id, cUrl: d.url, cFile: d.file, cSize: d.size, cDur: d.dur, cRatio: d.ratio, cFmt: d.fmt, cTitle: d.title, cDesc: d.desc, cBoard: d.board, cTechs: d.techs, cSw: d.sw, cCredit: d.credit, cMarks: d.marks, cErr: '', cDirty: false, cTried: false }) })),
      fresh: () => this.setState(this.blankForm()),
      status: s.cDirty ? 'Unsaved changes' : s.cDraftId ? 'Draft saved' : '',
      saveDraft: () => { const d = snapshot(); const list = [d, ...drafts.filter(x => x.id !== d.id)]; this.setState({ cDrafts: list, cDraftId: d.id, cDirty: false }); this.toast('Draft saved'); },
      blocked: ok ? 'false' : 'true',
      hint: ok ? 'Ready when you are. Markers become the breakdown on your edit’s page.' : !hasMedia ? 'Add a video and a title to publish.' : 'Give it a title to publish.',
      publish: () => {
        if (!ok) { this.setState({ cTried: true }); return; }
        const techs = s.cMarks.length ? [...new Set(s.cMarks.map(m => m.name.trim()).filter(Boolean))] : [];
        const HUE = ['#3A2F5C', '#20444A', '#5A2A2A', '#2F3D5C', '#4A3A20'], h = HUE[ED.length % 5];
        ED.push({ t: title.trim(), by: '@' + ((s.name || 'you').trim().toLowerCase().replace(/[^a-z0-9]+/g, '.') || 'you'), av: false, tech: techs.length ? techs.slice(0, 3) : ['Edit'], sw: ['Premiere Pro'], marks: s.cMarks, dur: dur ? mmss(dur) : '0:15', r: s.cFmt, bg: 'radial-gradient(70% 60% at 30% 30%,' + h + ',transparent 70%),#0E0E10', txt: title.trim().split(' ').slice(0, 2).join('\n').toUpperCase(), tf: "'Inter Tight',sans-serif", ts: 34, tw: 700, tc: '#F2F0EB', mine: true });
        TAGS.push({ cat: [], fmt: [s.cFmt === '9 / 16' ? 'Reels' : 'Horizontal Videos'], tq: techs, seq: [] });
        const left = drafts.filter(x => x.id !== s.cDraftId);
        this.setState({ ...this.blankForm(), cDrafts: left }); this.search(''); this.toast('Published “' + title.trim() + '”');
      },
      noMedia: !hasMedia, hasMedia, url: s.cUrl, fileName: s.cFile || 'Imported video', fileInfo: [mb, dur ? mmss(dur) : ''].filter(Boolean).join(', '),
      ratioCss: s.cRatio || s.cFmt, dropCls: s.cDrag ? 'over' : '', dropTitle: s.cDrag ? 'Drop it' : 'Drop your edit here',
      fileErr: !!s.cErr, errText: s.cErr,
      dragOver: (ev) => { ev.preventDefault(); if (!this.state.cDrag) this.setState({ cDrag: true }); },
      dragLeave: () => this.setState({ cDrag: false }),
      drop: (ev) => { ev.preventDefault(); this.setState({ cDrag: false }); this.takeFile(ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0]); },
      pick: (ev) => { this.takeFile(ev.target.files && ev.target.files[0]); try { ev.target.value = ''; } catch (e) {} },
      remove: () => this.cSet({ cUrl: '', cFile: '', cSize: 0, cDur: 0, cRatio: '' }),
      vidRef: this.crVidCb || (this.crVidCb = (el) => { this.crVid = el; }),
      meta: (ev) => { const v = ev.currentTarget, w = v.videoWidth, hh = v.videoHeight; const r = w && hh ? w + ' / ' + hh : ''; const fmt = !w ? this.state.cFmt : w / hh > 1.2 ? '16 / 9' : w / hh < .85 ? '9 / 16' : '1 / 1'; this.setState({ cDur: v.duration || 0, cRatio: r, cFmt: fmt }); },
      urlDraft: s.cUrlDraft || '', onUrl: (ev) => this.setState({ cUrlDraft: ev.target.value }),
      importUrl: (ev) => { ev.preventDefault(); const v = (this.state.cUrlDraft || '').trim(); if (!/^https?:\/\/\S+\.\S+/.test(v)) { this.setState({ cErr: 'Paste a full link, starting with https://' }); return; } this.setState({ cErr: 'Link import needs the uvusta backend. Upload the file for now.' }); },
      markN: s.cMarks.length ? (s.cMarks.length === 1 ? '1 marker' : s.cMarks.length + ' markers') : '',
      durN: Math.round(dur), adding: !!s.cAdd, addAt: s.cAdd && dur ? Math.min(100, s.cAdd.sec / dur * 100).toFixed(2) + '%' : '0%', addTime: s.cAdd ? mmss(s.cAdd.sec) : '', ...(() => { const x = s.cAdd && dur ? s.cAdd.sec / dur : .5; return x < .25 ? { popML: '-24px', popArrow: '24px' } : x > .75 ? { popML: '-256px', popArrow: '256px' } : { popML: '-140px', popArrow: '140px' }; })(), addText: s.cAddText || '', addBlocked: (s.cAddText || '').trim() ? 'false' : 'true',
      playLabel: s.cPlaying ? 'Pause' : 'Play', playD: s.cPlaying ? 'M5.5 3.5h3v13h-3zM11.5 3.5h3v13h-3z' : 'M6.5 3.5v13l10.5-6.5z',
      playToggle: () => { const v = this.crVid; if (!v) return; if (v.paused) { v.play && v.play().catch(() => {}); this.setState({ cPlaying: true, cAdd: null }); } else { v.pause(); this.setState({ cPlaying: false }); } },
      timeRef: this.crTimeCb || (this.crTimeCb = (el) => { this.crTimeEl = el; }), fillRef: this.crFillCb || (this.crFillCb = (el) => { this.crFillEl = el; }), headRef: this.crHeadCb || (this.crHeadCb = (el) => { this.crHeadEl = el; }), ghostRef: this.crGhostCb || (this.crGhostCb = (el) => { this.crGhostEl = el; }),
      barRef: this.crBarCb || (this.crBarCb = (el) => { this.crBarEl = el; if (el) this.crLoop(); else cancelAnimationFrame(this.crRaf); }),
      addRef: this.crAddCb || (this.crAddCb = (el) => { if (el) try { el.focus({ preventScroll: true }); } catch (e) {} }),
      barMove: (ev) => { const g = this.crGhostEl, b = this.crBarEl; if (!g || !b || !dur) return; const r = b.getBoundingClientRect(), x = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)); g.style.opacity = this.state.cAdd ? '0' : '1'; g.style.transform = 'translateX(' + (x * r.width).toFixed(1) + 'px)'; g.firstChild.textContent = mmss(x * dur); },
      barLeave: () => { if (this.crGhostEl) this.crGhostEl.style.opacity = '0'; },
      barClick: (ev) => { if (ev.target.closest && (ev.target.closest('.cr-pin') || ev.target.closest('.cr-pop'))) return; const b = this.crBarEl, v = this.crVid; if (!b || !dur) return; const r = b.getBoundingClientRect(), x = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)), sec = Math.round(x * dur * 10) / 10; if (v) { v.pause(); try { v.currentTime = sec; } catch (e) {} } this.setState({ cPlaying: false, cAdd: { sec }, cAddText: '' }); },
      barKey: (ev) => { const v = this.crVid; if (!v || ev.target !== ev.currentTarget) return; if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); v.currentTime = Math.max(0, Math.min(dur, v.currentTime + (ev.key === 'ArrowRight' ? 1 : -1))); } else if (ev.key === 'm' || ev.key === 'M' || ev.key === 'Enter') { ev.preventDefault(); v.pause(); this.setState({ cPlaying: false, cAdd: { sec: Math.round(v.currentTime * 10) / 10 }, cAddText: '' }); } else if (ev.key === ' ') { ev.preventDefault(); if (v.paused) { v.play && v.play().catch(() => {}); this.setState({ cPlaying: true }); } else { v.pause(); this.setState({ cPlaying: false }); } } },
      stop: (ev) => ev.stopPropagation(),
      onAddText: (ev) => this.setState({ cAddText: ev.target.value }),
      addKey: (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); this.setState({ cAdd: null }); try { this.crBarEl.focus(); } catch (e) {} } },
      addCancel: (ev) => { ev.stopPropagation(); this.setState({ cAdd: null }); },
      addSave: (ev) => { ev.preventDefault(); ev.stopPropagation(); const name = (this.state.cAddText || '').trim(), a = this.state.cAdd; if (!name || !a) return; const list = [...this.state.cMarks.filter(m => Math.abs(m.sec - a.sec) > .05), { id: 'm' + Date.now(), sec: a.sec, name }].sort((x, y) => x.sec - y.sec); this.cSet({ cMarks: list, cAdd: null, cAddText: '', cLastMark: list.find(m => m.sec === a.sec).id }); try { this.crBarEl.focus({ preventScroll: true }); } catch (e) {} },
      marks: s.cMarks.map((m, k) => ({ key: m.id, n: k + 1, time: mmss(m.sec), name: m.name, short: m.name.length > 18 ? m.name.slice(0, 17) + '…' : m.name, aria: (m.name || 'Untitled transition') + ' at ' + mmss(m.sec), at: dur ? Math.min(100, m.sec / dur * 100).toFixed(2) + '%' : '0%',
        pinCls: m.id === s.cLastMark ? 'new' : '', rowCls: m.id === s.cLastMark ? 'new' : '',
        seek: () => { const v = this.crVid; if (v) { v.pause(); try { v.currentTime = m.sec; } catch (e) {} this.setState({ cPlaying: false }); } },
        pin: (ev) => { ev.stopPropagation(); const v = this.crVid; if (v) { v.pause(); try { v.currentTime = m.sec; } catch (e) {} } this.setState({ cPlaying: false, cAdd: null, cLastMark: m.id }); },
        onName: (ev) => { const v = ev.target.value; this.cSet({ cMarks: this.state.cMarks.map(x => x.id === m.id ? { ...x, name: v } : x) }); },
        del: () => this.cSet({ cMarks: this.state.cMarks.filter(x => x.id !== m.id) }) })),
      noSubmit: (ev) => ev.preventDefault(),
      title, titleBad: s.cTried && !title.trim() ? 'true' : 'false', titleCls: s.cTried && !title.trim() ? 'bad' : '', onTitle: (ev) => this.cSet({ cTitle: ev.target.value }),
      desc: s.cDesc, onDesc: (ev) => this.cSet({ cDesc: ev.target.value }),
      ...this.boardPick(s),
      formats: [['9 / 16', 'Vertical'], ['16 / 9', 'Wide'], ['1 / 1', 'Square']].map(([v, label]) => ({ key: v, label, on: s.cFmt === v ? 'true' : 'false', go: () => this.cSet({ cFmt: v }) })),
      credit: s.cCredit, onCredit: (ev) => this.cSet({ cCredit: ev.target.value }),
    };
  }
  stopPlay() { clearInterval(this.pI); this.pI = null; }
  setPlay(on) {
    this.stopPlay();
    if (!on) { this.setState({ playing: false }); return; }
    const e = ED[this.state.cur], secs = parseInt(e.dur.split(':')[0]) * 60 + parseInt(e.dur.split(':')[1]);
    this.setState({ playing: true, started: true, selStep: null, pos: (this.state.pos || 0) >= 100 ? 0 : (this.state.pos || 0) });
    this.pI = setInterval(() => { const p = (this.state.pos || 0) + 100 * .2 / secs; if (p >= 100) { this.stopPlay(); this.setState({ pos: 100, playing: false }); } else this.setState({ pos: p }); }, 200);
  }
  toggleSave(i) { if (!this.requireAuth('save')) return; const saved = { ...this.state.saved }; if (saved[i]) delete saved[i]; else saved[i] = Date.now(); this.setState({ saved }); }
  detailVals(s, e, dsecs, steps0) {
    const pos = s.pos || 0, ft = (t) => String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(Math.round(t) % 60).padStart(2, '0'), ft1 = (t) => Math.floor(t / 60) + ':' + String(Math.round(t) % 60).padStart(2, '0');
    let act = -1; steps0.forEach((st, k) => { if (pos >= parseFloat(st.at) - .01) act = k; });
    if (s.selStep != null && s.selStep > act && !s.playing) act = s.selStep;
    const base = this.list(), order = base.length ? base.map(o => o.i) : ED.map((x, i) => i), ix = Math.max(0, order.indexOf(s.cur)), n = order.length;
    const go = (i) => { this.open(i); };
    const fol = !!(s.follow || {})[e.by], lk = !!(s.liked || {})[s.cur], open = s.whyOpen || {};
    const rel = ED.map((x, i) => ({ x, i, sc: x.tech.filter(t => e.tech.includes(t)).length })).filter(o => o.i !== s.cur).sort((a, b) => b.sc - a.sc || a.i - b.i).slice(0, 6);
    const HUE = ['#3A2F5C', '#20444A', '#5A2A2A', '#2F3D5C', '#4A3A20'];
    const seekTo = (k) => { const at = parseFloat(steps0[k].at); this.setState({ pos: at, selStep: k }); };
    const name = e.by.replace(/^@/, '').split(/[._]/).map(w => w ? w[0].toUpperCase() + w.slice(1) : '').join(' ');
    return {
      crumb: s.facet ? s.facet.g + ' / ' + s.facet.v : s.q ? 'Results for “' + s.q + '”' : 'Showcase', pos: String(ix + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0'),
      prev: () => go(order[(ix - 1 + n) % n]), next: () => go(order[(ix + 1) % n]),
      vW: 'auto', vH: '100%', anim: s.playing ? 'running' : 'paused',
      toggle: () => this.setPlay(!this.state.playing), playing: !!s.playing, ctrlCls: s.started ? 'on' : 'pre', playLabel: s.playing ? 'Pause' : 'Play',
      playD: s.playing ? 'M5.5 3.5h3v13h-3zM11.5 3.5h3v13h-3z' : 'M6.5 3.5v13l10.5-6.5z', ovOp: s.playing ? 0 : 1, ovSc: s.playing ? .92 : 1,
      now: ft1(dsecs * pos / 100), dur: e.dur, pct: pos.toFixed(2) + '%', frac: (pos / 100).toFixed(4), posN: Math.round(pos),
      seek: (ev) => { if (ev.target.closest && ev.target.closest('.dt-mark')) return; const r = ev.currentTarget.getBoundingClientRect(); this.setState({ pos: Math.max(0, Math.min(100, (ev.clientX - r.left) / r.width * 100)), selStep: null }); },
      seekKey: (ev) => { const d = ev.key === 'ArrowRight' ? 5 : ev.key === 'ArrowLeft' ? -5 : 0; if (ev.key === ' ') { ev.preventDefault(); this.setPlay(!this.state.playing); } if (d) { ev.preventDefault(); this.setState({ pos: Math.max(0, Math.min(100, (this.state.pos || 0) + d)), selStep: null }); } },
      mute: () => this.setState({ muted: !this.state.muted }), bdOpen: !!s.bdOpen, bdOpenA: s.bdOpen ? 'true' : 'false', nSteps: String(steps0.length), bdToggle: (ev) => { ev && ev.stopPropagation && ev.stopPropagation(); this.setState({ bdOpen: !this.state.bdOpen }); }, bdKey: (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); this.setState({ bdOpen: false }); } }, muteLabel: s.muted ? 'Unmute' : 'Mute',
      volD: s.muted ? 'M4 9v6h4l5 4V5L8 9zM17 9.5l5 5M22 9.5l-5 5' : 'M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12',
      steps: steps0.map((st, k) => { const w = WHY[st.label] || WHY._, op = !!open[k];
        return { ...st, key: 'step' + k, nn: String(k + 1).padStart(2, '0'), time: ft(Math.round(dsecs * parseFloat(st.at) / 100)), cur: k === act ? 'step' : 'false',
          mCls: k === act ? 'on' : k < act ? 'past' : '', prog: k === act ? Math.max(.04, Math.min(1, (pos - parseFloat(st.at)) / ((k < steps0.length - 1 ? parseFloat(steps0[k + 1].at) : 100) - parseFloat(st.at)))).toFixed(3) : '0', iCls: (k === act ? 'on' : '') + (op ? ' open' : ''), open: op ? 'true' : 'false',
          what: st.note || w[0], whyT: w[1], use: w[2],
          mark: (ev) => { ev.stopPropagation(); seekTo(k); },
          go: () => seekTo(k),
          why: () => { const o = { ...(this.state.whyOpen || {}) }; if (o[k]) delete o[k]; else o[k] = true; this.setState({ whyOpen: o, selStep: k, pos: parseFloat(st.at) }); } }; }),
      tech: e.tech.map(label => ({ key: label, label })), name,
      avBg: 'linear-gradient(140deg,' + HUE[s.cur % 5] + ',#17171A)',
      follow: () => { if (!this.requireAuth('follow')) return; const f = { ...(this.state.follow || {}) }; if (f[e.by]) delete f[e.by]; else f[e.by] = true; this.setState({ follow: f }); },
      following: fol, followLabel: fol ? 'Following' : 'Follow', fCls: fol ? 'dt-following' : 'dt-follow',
      ar: e.r.replace(/ /g, ''), bdCount: String(steps0.length).padStart(2, '0') + ' techniques', nTech: steps0.length + ' techniques',
      liked: lk, likeLabel: lk ? 'Liked' : 'Like', likeFill: lk ? 'currentColor' : 'none',
      like: () => { if (!this.requireAuth('like')) return; const l = { ...(this.state.liked || {}) }; if (l[s.cur]) delete l[s.cur]; else l[s.cur] = true; this.setState({ liked: l }); },
      shareLabel: s.copied ? 'Link copied' : 'Copy link', shareD: s.copied ? 'M5 12.5l4.5 4.5L19 7.5' : 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
      share: () => { try { navigator.clipboard && navigator.clipboard.writeText(location.href); } catch (er) {} clearTimeout(this.cpT); this.setState({ copied: true }); this.cpT = setTimeout(() => this.setState({ copied: false }), 1600); },
      swList: e.sw.map(w => ({ key: w, label: w })), swNote: (e.sw.length > 1 ? 'Cut in ' + e.sw[0] + ', finished in ' + e.sw[e.sw.length - 1] + '.' : 'Cut and finished in one app.'),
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
    if (base.length) for (let p = 0; p < s.pages; p++) { const run = p % 2 ? [...base].reverse() : base; run.slice(0, PER).forEach(({ e, i }, k) => {
      const sv = !!s.saved[i];
      items.push({ key: p + '-' + i, ...this.poster(e), title: e.t, by: e.by, dur: e.dur, secs: (parseInt(e.dur.split(':')[0]) * 60 + parseInt(e.dur.split(':')[1])) + 's',
        aria: e.t + ', by ' + e.by + ', ' + e.dur, tech: e.tech.map(label => ({ label })), dl: (k % 8 * .05).toFixed(2) + 's',
        streaks: !!e.streak, streak: e.streak || 'transparent', ring: !!e.ring, ringC: e.ring || 'transparent', ui: !!e.ui, grid: !!e.grid,
        saved: sv, saveLabel: sv ? 'Saved' : 'Save', saveBg: sv ? 'var(--u-bg)' : 'var(--u-tx)', saveC: sv ? 'var(--u-tx)' : 'var(--u-bg)', liked: !!(s.liked || {})[i], likeLabel: (s.liked || {})[i] ? 'Liked' : 'Like', likeFill: (s.liked || {})[i] ? '#FFFFFF' : 'none', like: (ev) => { ev.stopPropagation(); if (!this.requireAuth('like')) return; const l = { ...(this.state.liked || {}) }; if (l[i]) delete l[i]; else l[i] = true; this.setState({ liked: l }); },
        open: (ev) => { ev.preventDefault(); this.open(i); }, save: (ev) => { ev.stopPropagation(); this.toggleSave(i); } }); }); }
    const e = ED[s.cur], dsv = !!s.saved[s.cur], ats = ['18%', '47%', '74%'];
    const dsecs = parseInt(e.dur.split(':')[0]) * 60 + parseInt(e.dur.split(':')[1]);
    const steps = [...e.tech, 'Sound design'].slice(0, 3).map((label, k) => { const t = Math.round(dsecs * parseFloat(ats[k]) / 100); return { label, note: NOTES[label] || '', at: ats[k], time: Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') }; });
    const savedN = Object.keys(s.saved).length;
    const ang = Math.min(.999, savedN / 150) * Math.PI * 2, ex = 8 + 6.5 * Math.sin(ang), ey = 8 - 6.5 * Math.cos(ang);
    let ph = s.phase || 'q'; if (ph === 'q' && this.needsAuth()) ph = 'auth';
    const tn = s.tourN || 0, me = s.me, pr = me && me.profile, api = this.props.api, providers = api ? api.providers : [];
    const TOUR = [['BREAKDOWNS', 'See how every edit was made', 'Each edit carries its breakdown: transitions, speed ramps, sound design and the software used.'], ['BOARDS', 'Save the exact moment', 'Save a whole edit, or just the frame that matters, to a board for you or your client.'], ['PORTFOLIO', 'Get found for your work', 'Publish your edits, switch on Available for work, and let clients find you.']];
    const st = s.step, nm = s.name.trim(), okNext = st === 1 ? !!nm : st === 2 ? !!s.role : st === 4 ? s.picks.length >= 3 : true;
    const onb = {
      isOnb: s.stage === 'onb' && (!s.intro || !!s.introOut),
      introOn: s.stage === 'onb' && !!s.intro, introCls: (s.introFast ? 'fast ' : '') + (s.introOut ? 'out' : ''),
      introBg: this.poster(ED[0]).bg, introStreak: ED[0].streak || 'rgba(140,170,255,.5)', introC1: this.poster(ED[2]).bg, introC2: this.poster(ED[3]).bg,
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
      fan: [0, 2, 4, 7, 9, 10, 11, 12, 13, 15].map((ix, k) => { const e = ED[ix]; return { key: 'fa' + k, bg: e.bg, a: ((k - 2 - tn * 1.5) * 17) + 'deg', dl: (.1 + k * .05).toFixed(2) + 's', txt: e.txt ? e.txt.split('\n')[0].slice(0, 7) : '', tf: e.tf || 'inherit', ts: Math.max(11, Math.round((e.ts || 40) * .35)) + 'px', tw: e.tw || 400, ti: e.ti || 'normal', tc: e.tc || '#FFFFFF' }; }),
      bars: [1, 2, 3, 4].map(n => ({ key: 'b' + n, bg: n <= st ? 'var(--u-tx)' : 'var(--u-sf3)' })),
      name: s.name, nameShow: nm || 'there', onName: (ev) => { const v = ev.target.value; this.setState({ name: v, nameErr: false }); if (!this.state.handleTouched && !(pr && pr.onboarded)) { const h = suggestHandle(v); if (h) this.setHandle(h, false); } },
      studio: s.studio, onStudio: (ev) => this.setState({ studio: ev.target.value }),
      autoFocus: this.afCb || (this.afCb = (el) => { if (el && el !== this.afEl) { this.afEl = el; setTimeout(() => { try { el.focus(); } catch (e) {} }, 60); } }),
      roles: ROLES.map(label => { const on = s.role === label; return { label, on, bg: on ? 'var(--u-tx)' : 'var(--u-sf2)', color: on ? 'var(--u-bg)' : 'var(--u-tx)', pick: () => this.setState({ role: on ? '' : label }) }; }),
      topics: TOPICS.map(([label, ix]) => { const on = s.picks.includes(label), p = this.poster(ED[ix]), e = ED[ix];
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
      loading: s.loading, ready: !s.loading, empty: !s.loading && !base.length,
      items: (() => { const Lq = items.filter(x => x.ratio === '16 / 9' || x.ratio === '1 / 1'), Pq = items.filter(x => !(x.ratio === '16 / 9' || x.ratio === '1 / 1')), out = [];
        while (Lq.length || Pq.length) { const want = PATTERN[out.length % 9], src = want === 'L' ? (Lq.length ? Lq : Pq) : (Pq.length ? Pq : Lq), it = src.shift(), n = out.length;
          const tg = n % 4 === 0 ? ['New', AGO[2 + n % 4]] : [AGO[(n * 7) % 6]];
          out.push({ ...it, ...shape(want), tags: tg.map((label, j) => ({ key: 't' + j, label })) }); }
        return out; })(),
      skel: [0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => ({ key: 'sk' + k, ...shape(PATTERN[k % 9]), dl: (k * .08).toFixed(2) + 's' })),
      more: s.more, skelMore: [0, 1, 2].map(k => ({ key: 'sm' + k, ...shape(PATTERN[k]), dl: (k * .08).toFixed(2) + 's' })),
      end: !s.loading && !s.more && base.length > 0 && s.pages >= this.maxP(base),
      sentinel: this.sentinelCb || (this.sentinelCb = (el) => {
        if (this.io) { this.io.disconnect(); this.io = null; }
        if (!el) return;
        try { this.io = new IntersectionObserver((en) => { if (en.some(x => x.isIntersecting)) this.loadMore(); }, { rootMargin: '600px 0px' }); this.io.observe(el); } catch (err) {}
      }),
      draft: s.draft, hasDraft: !!s.draft, onDraft: (ev) => this.setState({ draft: ev.target.value }),
      sOn: !!s.sOpen && !s.sOut, sShow: !!s.sOpen, sAnim: s.sOut ? 'out' : 'in',
      openSearch: () => this.openSearchPop(),
      searchKey: (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); this.closePops(); } },
      hasRecent: (s.recent || []).length > 0,
      recent: (s.recent || ['speed ramp', 'match cut']).map((label, k) => { const hit = ED.find(e => (e.t + ' ' + e.tech.join(' ')).toLowerCase().includes(label.toLowerCase())) || ED[k]; return { key: 'r' + k, label, bg: hit.bg, dl: (.1 + k * .04).toFixed(2) + 's', go: () => this.search(label) }; }),
      ideas: IDEAS.map(([label, ix], k) => { const e = ED[ix]; return { key: label, label, bg: e.bg, txt: e.txt ? e.txt.split('\n')[0].slice(0, 6) : '', tf: e.tf || 'inherit', ts: Math.max(11, Math.round((e.ts || 40) * .32)) + 'px', tw: e.tw || 400, ti: e.ti || 'normal', tc: e.tc || '#FFFFFF', dl: (.18 + k * .04).toFixed(2) + 's', go: () => this.search(label) }; }),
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
      tabs: BROWSE.map(([k, label]) => { const open = !!s.browse && s.btab === k, val = s.facet && s.facet.k === k ? s.facet.v : '', act = open || !!val;
        return { key: k, open, hasVal: !!val, text: val ? label + ': ' + val : label, padR: val ? '8px' : '16px', rot: open ? '180deg' : '0deg',
          bg: act ? 'var(--u-tx)' : 'transparent', color: act ? 'var(--u-bg)' : 'var(--u-tx)', border: act ? 'var(--u-tx)' : 'rgba(var(--u-ink),.16)', clearLabel: 'Clear ' + label,
          toggle: () => this.setState(open ? { browse: false } : { browse: true, btab: k }), clear: () => this.search('') }; }),
      drops: (s.drops || []).map(d => ({ ...d, poster: d.kind === 'poster', clap: d.kind === 'clap', reel: d.kind === 'reel', play: d.kind === 'play', strip: d.kind === 'strip' })),
      logoRef: this.logoCb || (this.logoCb = (el) => { this.logoEl = el; }),
      eggStart: () => this.eggStart(), eggStop: () => this.eggStop(),
      heroFaces: [0, 6, 10].map(k => ({ key: 'hf' + k, bg: ED[k].bg })),
      toggleFilter: () => { clearTimeout(this.fT); this.closePops(); this.setState({ fOpen: true, fOut: false, fNav: 'trend', fq: '', browse: false }); },
      ...this.filterVals(s),
      browse: BROWSE.map(([k, label, q, list]) => { const dim = s.btab && s.btab !== k;
        return { key: k, label, q, op: dim ? .7 : 1, labelC: s.btab === k ? 'var(--u-tx)' : 'var(--u-tx2)',
          items: list.slice(0, 3).map(v => ({ key: v, label: v, color: s.facet && s.facet.v === v ? 'var(--u-ac)' : 'var(--u-tx)', go: () => this.search(v, { k, v, g: label }) })) }; }),
      submit: (ev) => { ev.preventDefault(); this.search(this.state.draft.trim()); },
      clear: () => this.search(''),
      goHome: (ev) => { ev.preventDefault(); this.search(''); },
      savedN, saveArc: savedN ? 'M8 1.5A6.5 6.5 0 ' + (ang > Math.PI ? 1 : 0) + ' 1 ' + ex.toFixed(2) + ' ' + ey.toFixed(2) : 'M8 1.5',
      dLoading: s.dLoading, dReady: !s.dLoading, back: () => { this.stopPlay(); this.setState({ view: s.from === 'saved' || s.from === 'galaxy' ? s.from : 'grid', playing: false }); },
      d: { ...this.poster(e), ...this.detailVals(s, e, dsecs, steps), title: e.t, by: e.by, av: e.av, ini: e.by.slice(1, 3).toUpperCase(),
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
