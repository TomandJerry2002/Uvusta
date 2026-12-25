// Boots the uvusta app.
//
// Each screen is written in the ".dc.html" format: an <x-dc> template with
// {{ holes }}, <sc-if> and <sc-for>, plus a `class Component extends DCLogic`
// script. src/dc/runtime.js (the project's own support.js) turns that into React.
// Here we give it React from npm instead of a CDN, put the page's template into
// the document, and start the runtime.
import React from 'react';
import ReactDOM from 'react-dom';
import { createRoot, hydrateRoot } from 'react-dom/client';

window.React = React;
window.ReactDOM = { ...ReactDOM, createRoot, hydrateRoot };

export async function boot(source) {
  const parsed = new DOMParser().parseFromString(source, 'text/html');
  const dc = parsed.querySelector('x-dc');
  const logic = parsed.querySelector('script[data-dc-script]');
  if (!dc) throw new Error('This page has no <x-dc> template.');
  document.body.appendChild(document.importNode(dc, true));
  // Imported <script> nodes never run; the runtime only reads their text.
  if (logic) document.body.appendChild(document.importNode(logic, true));
  await import('./runtime.js');
}
