// The prototype's sample data (Claude Design export). Used for:
//  - the decorative posters in onboarding, the search popover and the intro, and
//  - the demo dataset shown when Supabase isn't configured (lib/data/demo.ts), which
//    keeps local development and the visual parity check working without a backend.
// Real edits come from the database (lib/data/edits.ts).
/* eslint-disable */
export const S = "'Instrument Serif',Georgia,serif", N = "'Inter Tight',Arial,sans-serif", M = "'DM Mono',monospace";

export const WHY = {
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

export const NOTES = {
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

export const ED = [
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

export const TAGS = [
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
