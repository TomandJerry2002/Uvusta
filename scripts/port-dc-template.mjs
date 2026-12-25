// One-time port of the Claude Design prototype (prototype/src/pages/Main.dc.html)
// into React source files that render exactly what prototype/src/dc/runtime.js renders.
//
//   node scripts/port-dc-template.mjs            writes the files below
//   node scripts/port-dc-template.mjs --check    exits 1 if the template output differs
//
// Outputs:
//   app/globals.css                         the prototype <helmet> stylesheet, byte for byte
//   components/uv/legacy/Template.jsx       the <x-dc> template as JSX
//   components/uv/legacy/prototype-logic.js the logic script, as found (reference for the port)
//
// The runtime semantics reproduced here (see prototype/src/dc/runtime.js):
//   - attributes are encoded first (camelCase names, <select>/<table> wrappers) so the
//     HTML parser treats the template like the runtime's <template>.innerHTML parse
//   - text holes render as <span class="sc-interp">, null/boolean/undefined render nothing
//   - whitespace-only text is kept when it contains a space, dropped otherwise
//   - <sc-for> children are keyed by index, an explicit key="…" attribute overrides
//   - style strings are split on ';' and ':' at render time (cssToObj)
//   - value/checked holes that resolve to undefined become '' / false
//
// After the first run the JSX is maintained by hand. Re-running overwrites it, so the
// script refuses to write over an edited Template.jsx unless --force is passed.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFragment } from 'parse5';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'prototype/src/pages/Main.dc.html'), 'utf8').replace(/\r\n/g, '\n');
const args = new Set(process.argv.slice(2));

// ---------------------------------------------------------------- split the file
const open = /<x-dc(?:\s[^>]*)?>/.exec(src);
const close = src.lastIndexOf('</x-dc>');
let template = src.slice(open.index + open[0].length, close);
const helmet = /<helmet>([\s\S]*?)<\/helmet>/.exec(template);
template = template.replace(helmet[0], '');
const css = /<style>([\s\S]*?)<\/style>/.exec(helmet[1])[1];
const fontLink = /<link[^>]*>/.exec(helmet[1])[0];
const logic = /<script[^>]*data-dc-script[^>]*>([\s\S]*?)<\/script>/.exec(src)[1];

// ---------------------------------------------------------------- encodeCase (runtime)
const RAW_WRAP = { select: 'sc-raw-select', table: 'sc-raw-table', tbody: 'sc-raw-tbody', thead: 'sc-raw-thead', tfoot: 'sc-raw-tfoot', tr: 'sc-raw-tr', td: 'sc-raw-td', th: 'sc-raw-th', caption: 'sc-raw-caption' };
const RAW_UNWRAP = Object.fromEntries(Object.entries(RAW_WRAP).map(([k, v]) => [v, k]));
const CAMEL = 'sc-camel-';
function encodeCase(html) {
  html = html.replace(/(\s)([a-z]+[A-Z][A-Za-z0-9]*)(\s*=)/g, (_, sp, name, eq) => sp + CAMEL + name.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()) + eq);
  for (const [real, alias] of Object.entries(RAW_WRAP)) html = html.replace(new RegExp('(</?)' + real + '(?=[\\s>])', 'gi'), '$1' + alias);
  return html;
}
const kebabToCamel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

// ---------------------------------------------------------------- expressions
// The template only uses paths (a.b.c), !path and literals. Anything else is an error,
// so a template edit that the port can't express fails loudly.
function expr(raw, scope) {
  const e = raw.trim();
  if (e === 'true' || e === 'false' || e === 'null') return e;
  if (e === 'undefined') return 'undefined';
  if (/^-?\d+(\.\d+)?$/.test(e)) return e;
  if (e.startsWith('!')) return '!(' + expr(e.slice(1), scope) + ')';
  if (!/^[A-Za-z_$][\w$]*(\.[A-Za-z_$\d][\w$]*)*$/.test(e)) throw new Error('Unsupported template expression: ' + e);
  const [head, ...rest] = e.split('.');
  const base = scope.has(head) ? head : 'v.' + head;
  return [base, ...rest].join('?.');
}
// The runtime's whole-hole regex also matched '{{ a }}, {{ b }}' as one unresolvable
// expression, so such attributes rendered empty (an aria-label on the breakdown rows).
// The port treats them as mixed text, which is what the template meant.
const WHOLE = /^\s*\{\{((?:(?!\}\})[\s\S])+?)\}\}\s*$/;
const splitHoles = (s) => s.split(/\{\{([\s\S]+?)\}\}/g);
// A mixed attribute joins parts with `?? ''` (compileAttr).
function attrValue(raw, scope) {
  const whole = raw.match(WHOLE);
  if (whole) return { code: expr(whole[1], scope), dynamic: true };
  if (raw.includes('{{')) {
    const parts = splitHoles(raw).map((p, i) => (i & 1 ? '${S(' + expr(p, scope) + ')}' : p.replace(/[`\\$]/g, (c) => '\\' + c)));
    return { code: '`' + parts.join('') + '`', dynamic: true };
  }
  return { code: JSON.stringify(raw), dynamic: false };
}

// ---------------------------------------------------------------- attribute names
// The runtime hands raw names to React (which tolerates `tabindex`, `stroke-width` but
// warns). The port uses React's canonical names; the DOM output is the same.
const RENAME = { class: 'className', for: 'htmlFor', tabindex: 'tabIndex', maxlength: 'maxLength', autocomplete: 'autoComplete', inputmode: 'inputMode', playsinline: 'playsInline', autoplay: 'autoPlay', readonly: 'readOnly', 'accept-charset': 'acceptCharset' };
function propName(name) {
  if (name.startsWith(CAMEL)) return kebabToCamel(name.slice(CAMEL.length));
  if (RENAME[name]) return RENAME[name];
  if (name.startsWith('aria-') || name.startsWith('data-')) return name;
  if (name.includes('-')) return kebabToCamel(name);
  return name;
}

// ---------------------------------------------------------------- walk
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const ind = (n) => '  '.repeat(n);

function walkChildren(node, scope, depth, inOption = false) {
  return node.childNodes.map((c) => walk(c, scope, depth, inOption)).filter((x) => x != null);
}

function walk(node, scope, depth, inOption) {
  if (node.nodeName === '#text') return walkText(node.value, scope, depth, inOption);
  if (node.nodeName === '#comment') return null;
  const tag = node.tagName;
  if (tag === 'sc-for') return walkFor(node, scope, depth);
  if (tag === 'sc-if') return walkIf(node, scope, depth);
  if (tag === 'template' && node.content) return walkChildren(node.content, scope, depth).join('\n');
  return walkElement(node, scope, depth);
}

function walkText(txt, scope, depth, inOption) {
  if (!txt.includes('{{')) {
    if (!txt.trim() && !txt.includes(' ')) return null;
    return ind(depth) + '{' + JSON.stringify(txt) + '}';
  }
  const parts = splitHoles(txt).map((p, i) => {
    if (!(i & 1)) return p ? '{' + JSON.stringify(p) + '}' : '';
    // <option> children must stay plain text for React; the rendered text is identical.
    return inOption ? '{S(' + expr(p, scope) + ')}' : '{I(' + expr(p, scope) + ')}';
  });
  return ind(depth) + parts.join('');
}

function attr(node, name) {
  const a = node.attrs.find((x) => x.name === name);
  return a ? a.value : null;
}

function walkFor(node, scope, depth) {
  const list = attr(node, 'list').match(WHOLE)[1];
  const as = attr(node, 'as') || 'item';
  const inner = new Set(scope).add(as);
  const kids = walkChildren(node, inner, depth + 2);
  return (
    ind(depth) + '{L(' + expr(list, scope) + ').map((' + as + ', $i) => (\n' +
    ind(depth + 1) + '<Fragment key={$i}>\n' + kids.join('\n') + '\n' + ind(depth + 1) + '</Fragment>\n' +
    ind(depth) + '))}'
  );
}

function walkIf(node, scope, depth) {
  const v = attr(node, 'value').match(WHOLE)[1];
  const kids = walkChildren(node, scope, depth + 1);
  return ind(depth) + '{' + expr(v, scope) + ' ? (\n' + ind(depth + 1) + '<>\n' + kids.join('\n') + '\n' + ind(depth + 1) + '</>\n' + ind(depth) + ') : null}';
}

function walkElement(node, scope, depth) {
  const tag = RAW_UNWRAP[node.tagName] || node.tagName;
  const props = [];
  for (const { name, value } of node.attrs) {
    if (name === 'hint-size' || name.startsWith('hint-placeholder')) continue;
    if (name.startsWith('style-')) throw new Error('style-* pseudo attributes are not used by this template; add support before porting one');
    const key = propName(name);
    const { code, dynamic } = attrValue(value, scope);
    if (key === 'style') props.push('style={css(' + code + ')}');
    else if ((key === 'value' || key === 'checked') && dynamic) props.push(key + '={' + (key === 'checked' ? 'CHK' : 'VAL') + '(' + code + ')}');
    else props.push(key + '=' + (dynamic ? '{' + code + '}' : code));
  }
  const kids = walkChildren(node, scope, depth + 1, tag === 'option');
  const openTag = '<' + tag + (props.length ? ' ' + props.join(' ') : '');
  if (!kids.length) return ind(depth) + openTag + ' />';
  return ind(depth) + openTag + '>\n' + kids.join('\n') + '\n' + ind(depth) + '</' + tag + '>';
}

const frag = parseFragment(encodeCase(template));
const body = walkChildren(frag, new Set(), 3).join('\n');

const jsx = `// Ported from prototype/src/pages/Main.dc.html by scripts/port-dc-template.mjs,
// then maintained by hand. It renders what the prototype's dc-runtime rendered:
// text holes as <span class="sc-interp">, index-keyed lists, style strings parsed at
// render time. Keep those rules when editing (helpers in ./dc).
/* eslint-disable */
import { Fragment } from 'react';
import { css, I, S, L, VAL, CHK } from './dc';

export function Template({ v }) {
  return (
    <>
${body}
    </>
  );
}
`;

const outTpl = join(root, 'components/uv/legacy/Template.jsx');
if (args.has('--check')) {
  const cur = existsSync(outTpl) ? readFileSync(outTpl, 'utf8') : '';
  process.exit(cur === jsx ? 0 : 1);
}
if (existsSync(outTpl) && !args.has('--force')) {
  console.error('components/uv/legacy/Template.jsx exists and is hand-maintained. Pass --force to overwrite.');
  process.exit(1);
}
mkdirSync(dirname(outTpl), { recursive: true });
writeFileSync(outTpl, jsx);

// The runtime's BASE_CSS print block (the rest of BASE_CSS only styles streaming placeholders).
const PRINT_CSS = `
/* From the prototype's dc-runtime BASE_CSS: print baseline */
@media print {
  @page { margin: 0.5cm; }
  figure, table { break-inside: avoid; }
  #dc-root, #dc-root > .sc-host { height: auto; }
  *, *::before, *::after {
    print-color-adjust: exact; -webkit-print-color-adjust: exact;
    backdrop-filter: none !important; -webkit-backdrop-filter: none !important;
    animation-delay: -99s !important; animation-duration: .001s !important;
    animation-iteration-count: 1 !important; animation-fill-mode: both !important;
    animation-play-state: running !important; transition-duration: 0s !important;
  }
}
`;
writeFileSync(join(root, 'app/globals.css'), `/* uvusta: the prototype stylesheet, moved verbatim from prototype/src/pages/Main.dc.html.
   Order matters (later rules and !important patches override earlier ones). Do not split or reorder. */\n` + css.replace(/^\n/, '') + PRINT_CSS);
writeFileSync(join(root, 'components/uv/legacy/prototype-logic.js'), '// Reference copy of the prototype logic script. Not imported.\n/* eslint-disable */\n' + logic);
console.log('Wrote Template.jsx, app/globals.css, prototype-logic.js');
console.log('Google Fonts link:', fontLink);
