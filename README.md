# uvusta

A quiet home for video edits and the techniques behind them. This is the uvusta
prototype from the design canvas, packaged as a Vite project.

## Run it

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build in dist/
npm run preview   # serve the build locally
```

Needs Node 18 or newer.

## What's inside

```
index.html               the page shell; loads the app
src/pages/Main.dc.html   the whole app: markup, styles and logic
src/dc/boot.js           puts React (from npm) in place and starts the runtime
src/dc/runtime.js        the .dc.html runtime that turns the page into React
public/fonts/            Uvusta Sans (400, 500, 600)
public/assets/           the owl logo
```

`Main.dc.html` is written in the canvas's `.dc.html` format: an `<x-dc>` template
with `{{ holes }}`, `<sc-if>` and `<sc-for>`, plus a `class Component extends DCLogic`
script. Edit it directly; Vite reloads on save.

## Screens

- Onboarding: intro hero (owl, curtain, projector beam), name, role, topics, tour
- Home feed with browse tabs, filters, search and colour search
- Edit page with player, Breakdown panel, info card and related edits
- Add an edit: upload, details, transition markers, drafts
- Saved: boards, sorting, move and remove with undo
- Galaxy view: drag-and-zoom canvas in Grid or Close up
- Settings: Dark / Light / System, page transitions, replay intro

The layout is responsive, so the same build is the mobile version.

## Notes

- There is no backend yet. Edits, creators and videos are sample data in the page,
  and saves, boards, drafts and follows last only until reload. Theme and the
  page-transition switch are kept in localStorage.
- Fonts other than Uvusta Sans (Inter Tight, Instrument Serif, DM Mono, Fraunces)
  load from Google Fonts, so the first load needs a connection.
