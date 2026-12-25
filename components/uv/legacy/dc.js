// The parts of the prototype's dc-runtime that Template.jsx and the logic class rely on.
// Behaviour matches prototype/src/dc/runtime.js; see the notes on each helper.
import { createElement, Component } from 'react';

// Inline style strings become style objects exactly like the runtime's cssToObj:
// split on ';', first ':' separates name and value, custom properties kept as-is.
const cssCache = new Map();
const kebabToCamel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
export function css(str) {
  let o = cssCache.get(str);
  if (o) return o;
  o = {};
  for (const decl of str.split(';')) {
    const i = decl.indexOf(':');
    if (i < 0) continue;
    const prop = decl.slice(0, i).trim();
    o[prop.startsWith('--') ? prop : kebabToCamel(prop)] = decl.slice(i + 1).trim();
  }
  if (cssCache.size > 4000) cssCache.clear();
  cssCache.set(str, o);
  return o;
}

// A text hole: nothing for undefined/null/boolean, otherwise <span class="sc-interp">.
export function I(v) {
  if (v === undefined || v === null || typeof v === 'boolean') return null;
  return createElement('span', { className: 'sc-interp' }, String(v));
}
// A hole inside a mixed attribute or <option>: `?? ''`.
export const S = (v) => (v ?? '');
// <sc-for list>: anything that isn't an array renders no items.
export const L = (v) => (Array.isArray(v) ? v : []);
// value/checked holes that resolve to undefined stay controlled.
export const VAL = (v) => (v === undefined ? '' : v);
export const CHK = (v) => (v === undefined ? false : v);

// DCLogic: the prototype's logic base class. State updates merge synchronously into
// `this.state` (the logic reads them back immediately), then re-render the host.
export class DCLogic {
  constructor(props) {
    this.props = props || {};
    this.state = {};
    this.__host = null;
  }
  setState(update, cb) {
    if (this.__host) this.__host.__setLogicState(update, cb);
  }
  forceUpdate() {
    if (this.__host) this.__host.forceUpdate();
  }
  componentDidMount() {}
  componentDidUpdate() {}
  componentWillUnmount() {}
  renderVals() {
    return {};
  }
}

// Hosts a DCLogic instance the way the runtime's StreamableComponent does, inside the
// same #dc-root > .sc-host wrappers the prototype rendered into.
export class DCHost extends Component {
  constructor(props) {
    super(props);
    this.state = { v: 0 };
    const { Logic, logicProps } = props;
    this.logic = new Logic(logicProps);
    this.logic.__host = this;
  }
  __setLogicState(update, cb) {
    const prev = this.logic.state;
    const patch = typeof update === 'function' ? update(prev) : update;
    this.logic.state = { ...prev, ...patch };
    this.setState((s) => ({ v: s.v + 1 }), cb);
  }
  componentDidMount() {
    this.logic.componentDidMount();
  }
  componentDidUpdate(prevProps) {
    this.logic.props = this.props.logicProps;
    this.logic.componentDidUpdate(prevProps.logicProps);
  }
  componentWillUnmount() {
    this.logic.componentWillUnmount();
  }
  render() {
    const { Template, logicProps } = this.props;
    this.logic.props = logicProps;
    const v = { ...logicProps, ...this.logic.renderVals() };
    return createElement(
      'div',
      { id: 'dc-root' },
      createElement('div', { className: 'sc-host', 'data-sc-name': 'Root' }, createElement(Template, { v })),
    );
  }
}
