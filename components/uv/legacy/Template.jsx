// Ported from prototype/src/pages/Main.dc.html by scripts/port-dc-template.mjs,
// then maintained by hand. It renders what the prototype's dc-runtime rendered:
// text holes as <span class="sc-interp">, index-keyed lists, style strings parsed at
// render time. Keep those rules when editing (helpers in ./dc).
/* eslint-disable */
import { Fragment } from 'react';
import { css, I, S, L, VAL, CHK } from './dc';
import { SignInButtons } from '../auth/SignInButtons';
import { SignInDialog } from '../auth/SignInDialog';
import { HandleField } from '../auth/HandleField';
import { AccountSection } from '../auth/AccountSection';

export function Template({ v }) {
  return (
    <>
      <div data-screen-label="uvusta showcase" style={css("min-height:100vh;background:var(--u-bg);color:var(--u-tx);font-family:'Uvusta Sans',Inter,'Helvetica Neue',Arial,sans-serif;font-weight:500;-webkit-font-smoothing:antialiased")}>
        {"\n\n  "}
        {v.isApp ? (
          <>
          {"\n  "}
          <div className={`uv-app ${S(v.appCls)}`}>
            {"\n  "}
            <header className={`uv-head ${S(v.headCls)}`} style={css(`position:sticky;top:0;z-index:30;display:grid;grid-template-columns:minmax(max-content,1fr) minmax(0,460px) minmax(max-content,1fr);align-items:center;gap:24px;padding:16px clamp(20px,4vw,64px);background:${S(v.headBg)};backdrop-filter:blur(14px)`)}>
              {"\n    "}
              <div style={css("display:flex;align-items:center;gap:20px")}>
                {"\n      "}
                <a href="#" ref={v.logoRef} onClick={v.goHome} aria-label="uvusta, home" className="uv-logo" style={css("display:flex;align-items:center;gap:10px;color:var(--u-tx);text-decoration:none")}>
                  {"\n        "}
                  <img src="/assets/uvusta-owl.png" alt="" style={css("display:block;height:24px;width:auto")} />
                  {"\n      "}
                </a>
                {"\n    "}
              </div>
              {"\n    "}
              <div data-uv-search="1" style={css("position:relative;min-width:0")}>
                {"\n    "}
                <form onSubmit={v.submit} role="search" style={css("display:flex;align-items:center;gap:8px;height:52px;padding:0 8px 0 20px;border-radius:999px;background:var(--u-sf2);color:var(--u-mu)")}>
                  {"\n      "}
                  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                    <path d="M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                  </svg>
                  {"\n      "}
                  {v.hasColor ? (
                    <>
                    <button type="button" onClick={v.clearColor} aria-label="Clear colour" title="Clear colour" style={css("flex:none;display:flex;align-items:center;gap:6px;height:30px;padding:0 8px 0 4px;border:0;border-radius:999px;background:var(--u-sf3);color:var(--u-tx);font-size:12px;cursor:pointer")}>
                      <span style={css(`width:22px;height:22px;border-radius:50%;background:${S(v.colorHex)};box-shadow:inset 0 0 0 1px rgba(var(--u-ink),.2)`)} />
                      {"×"}
                    </button>
                    </>
                  ) : null}
                  {"\n      "}
                  <input value={VAL(v.draft)} onChange={v.onDraft} onFocus={v.openSearch} onClick={v.openSearch} onKeyDown={v.searchKey} aria-expanded={v.sOn} aria-controls="uv-sdrop" aria-label="Search edits, techniques or editors" placeholder="Search edits, techniques or editors" style={css("flex:1;min-width:0;height:100%;border:0;background:transparent;color:var(--u-tx);font-size:16px;outline:none")} />
                  {"\n      "}
                  {v.hasDraft ? (
                    <>
                    <button type="button" onClick={v.clear} aria-label="Clear search" className="uv-ghost" style={css("width:36px;height:36px;padding:0;border:0;border-radius:50%;background:transparent;display:grid;place-items:center;cursor:pointer")}>
                      <span style={css("width:22px;height:22px;border-radius:50%;background:var(--u-mu);color:var(--u-sf2);display:grid;place-items:center;font-size:13px;font-weight:700")}>
                        {"×"}
                      </span>
                    </button>
                    </>
                  ) : null}
                  {"\n      "}
                  <button type="button" onClick={v.toggleColor} aria-label="Search by colour" title="Search by colour" aria-expanded={v.cOn} aria-controls="uv-cpanel" className={`uv-ghost uv-orbb ${S(v.orbCls)}`} style={css("width:36px;height:36px;padding:0;border:0;border-radius:50%;background:transparent;display:grid;place-items:center;cursor:pointer")}>
                    <span className="uv-orb" aria-hidden="true" />
                  </button>
                  {"\n    "}
                </form>
                {"\n    "}
                {v.sShow ? (
                  <>
                  {"\n      "}
                  <div id="uv-sdrop" role="region" aria-label="Search suggestions" className={`uv-pop ${S(v.sAnim)}`} style={css("position:absolute;left:50%;top:calc(100% + 10px);width:min(640px,92vw);display:flex;flex-direction:column;gap:12px;padding:20px 16px 16px;border-radius:24px;background:var(--u-sf);border:1px solid rgba(var(--u-ink),.06);box-shadow:0 40px 90px -30px rgba(0,0,0,.95);transform-origin:50% 0")}>
                    {"\n        "}
                    {v.hasSugg ? (
                      <>
                      <h2 className="uv-pi" style={css("margin:0 4px;font-size:16px;font-weight:600;color:var(--u-tx);animation-delay:.08s")}>
                        {"Suggestions"}
                      </h2>
                      <div style={css("display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px")}>
                        {L(v.sugg).map((sg, $i) => (
                          <Fragment key={sg?.key ?? $i}>
                            <button type="button" onClick={sg?.go} className="uv-pi uv-srow" style={css(`display:flex;align-items:center;gap:14px;height:84px;padding:8px;border:0;border-radius:16px;background:var(--u-sf2);color:var(--u-tx);text-align:left;font-size:16px;font-weight:500;cursor:pointer;animation-delay:${S(sg?.dl)}`)}>
                              <span style={css(`flex:none;width:68px;height:68px;border-radius:10px;background:${S(sg?.bg)}`)} />
                              <span style={css("display:flex;flex-direction:column;gap:4px;min-width:0")}>
                                <span style={css("overflow:hidden;text-overflow:ellipsis;white-space:nowrap")}>{I(sg?.label)}</span>
                                <span style={css("font-size:13px;font-weight:500;color:var(--u-mu)")}>{I(sg?.kind)}</span>
                              </span>
                            </button>
                          </Fragment>
                        ))}
                      </div>
                      </>
                    ) : null}
                    {v.hasRecent ? (
                      <>
                      {"\n          "}
                      <h2 className="uv-pi" style={css("margin:0 4px;font-size:16px;font-weight:600;color:var(--u-tx);animation-delay:.08s")}>
                        {"Recent"}
                      </h2>
                      {"\n          "}
                      <div style={css("display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px")}>
                        {"\n            "}
                        {L(v.recent).map((rc, $i) => (
                          <Fragment key={$i}>
                            <button type="button" onClick={rc?.go} className="uv-pi uv-srow" style={css(`display:flex;align-items:center;gap:14px;height:84px;padding:8px;border:0;border-radius:16px;background:var(--u-sf2);color:var(--u-tx);text-align:left;font-size:16px;font-weight:500;cursor:pointer;animation-delay:${S(rc?.dl)}`)}>
                              <span style={css(`flex:none;width:68px;height:68px;border-radius:10px;background:${S(rc?.bg)}`)} />
                              {I(rc?.label)}
                            </button>
                          </Fragment>
                        ))}
                        {"\n          "}
                      </div>
                      {"\n        "}
                      </>
                    ) : null}
                    {"\n        "}
                    {v.showIdeas ? (
                    <>
                    <h2 className="uv-pi" style={css("margin:6px 4px 0;font-size:16px;font-weight:600;color:var(--u-tx);animation-delay:.16s")}>
                      {"Ideas for you"}
                    </h2>
                    {"\n        "}
                    <div style={css("display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px")}>
                      {"\n          "}
                      {L(v.ideas).map((id, $i) => (
                        <Fragment key={$i}>
                          <button type="button" onClick={id?.go} className="uv-pi uv-srow" style={css(`display:flex;align-items:center;gap:14px;height:84px;padding:8px;border:0;border-radius:16px;background:var(--u-sf2);color:var(--u-tx);text-align:left;font-size:16px;font-weight:500;cursor:pointer;animation-delay:${S(id?.dl)}`)}>
                            <span style={css(`flex:none;position:relative;width:68px;height:68px;border-radius:10px;overflow:hidden;background:${S(id?.bg)};display:grid;place-items:center;font-family:${S(id?.tf)};font-size:${S(id?.ts)};font-weight:${S(id?.tw)};font-style:${S(id?.ti)};line-height:.95;color:${S(id?.tc)};text-align:center;white-space:pre-line`)}>
                              {I(id?.txt)}
                            </span>
                            {I(id?.label)}
                          </button>
                        </Fragment>
                      ))}
                      {"\n        "}
                    </div>
                    </>
                    ) : null}
                    {"\n      "}
                  </div>
                  {"\n    "}
                  </>
                ) : null}
                {"\n    "}
                {v.cShow ? (
                  <>
                  {"\n      "}
                  <div id="uv-cpanel" role="dialog" aria-label="Search by colour" className={`uv-pop ${S(v.cAnim)}`} style={css("position:absolute;right:-8px;top:calc(100% + 10px);width:360px;max-width:92vw;display:flex;flex-direction:column;gap:14px;padding:16px;border-radius:24px;background:var(--u-sf);border:1px solid rgba(var(--u-ink),.06);box-shadow:0 40px 90px -30px rgba(0,0,0,.95);transform-origin:calc(100% - 26px) 0")}>
                    {"\n        "}
                    <div style={css("display:flex;align-items:center;justify-content:space-between;gap:12px")}>
                      {"\n          "}
                      <span style={css("font-size:15px;font-weight:600;color:var(--u-mu)")}>
                        {"Colors"}
                      </span>
                      {"\n          "}
                      <div role="group" aria-label="Colour picker style" style={css("display:flex;gap:2px;padding:3px;border-radius:999px;background:var(--u-sf2)")}>
                        {L(v.cTabs).map((ct, $i) => (
                          <Fragment key={$i}>
                            <button type="button" onClick={ct?.pick} aria-pressed={ct?.on} style={css(`height:30px;padding:0 14px;border:0;border-radius:999px;background:${S(ct?.bg)};color:${S(ct?.color)};font-size:13px;font-weight:600;cursor:pointer;transition:background .2s ease,color .2s ease`)}>
                              {I(ct?.label)}
                            </button>
                          </Fragment>
                        ))}
                      </div>
                      {"\n          "}
                      <button type="button" onClick={v.closeColor} aria-label="Close colours" style={css("width:32px;height:32px;padding:0;border:0;border-radius:50%;background:var(--u-sf3);color:var(--u-tx);display:grid;place-items:center;cursor:pointer")}>
                        <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
                          <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                        </svg>
                      </button>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    {v.cGrid ? (
                      <>
                      {"\n          "}
                      <div role="listbox" aria-label="Colours" style={css("display:grid;grid-template-columns:repeat(12,minmax(0,1fr));border-radius:14px;overflow:hidden")}>
                        {"\n            "}
                        {L(v.swatches).map((sw, $i) => (
                          <Fragment key={$i}>
                            <button type="button" role="option" aria-selected={sw?.on} aria-label={sw?.hex} onClick={sw?.pick} className="uv-sw" style={css(`aspect-ratio:1;padding:0;border:0;background:${S(sw?.hex)};box-shadow:${S(sw?.ring)};border-radius:${S(sw?.rad)};cursor:pointer;animation-delay:${S(sw?.dl)}`)} />
                          </Fragment>
                        ))}
                        {"\n          "}
                      </div>
                      {"\n        "}
                      </>
                    ) : null}
                    {"\n        "}
                    {v.cSpec ? (
                      <>
                      {"\n          "}
                      <button type="button" onClick={v.pickSpec} aria-label="Pick a colour from the spectrum" className="uv-spec" style={css("position:relative;height:270px;padding:0;border:0;border-radius:14px;background:linear-gradient(to bottom,#FFFFFF 0%,rgba(var(--u-ink),0) 42%,rgba(0,0,0,0) 58%,#000000 100%),linear-gradient(to right,#FF0000,#FFFF00,#00FF00,#00FFFF,#0000FF,#FF00FF,#FF0000);cursor:crosshair")}>
                        <span style={css(`position:absolute;left:${S(v.specX)};top:${S(v.specY)};width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;border:2px solid #FFFFFF;box-shadow:0 0 0 1px rgba(0,0,0,.4);pointer-events:none`)} />
                      </button>
                      {"\n        "}
                      </>
                    ) : null}
                    {"\n        "}
                    <div style={css("display:flex;align-items:center;gap:8px")}>
                      {"\n          "}
                      <span title={v.cSelHex} style={css(`width:30px;height:30px;border-radius:50%;background:${S(v.cSelHex)};box-shadow:0 0 0 2px var(--u-sf),0 0 0 3px rgba(var(--u-ink),.5)`)} />
                      {"\n          "}
                      {L(v.palette).map((pl, $i) => (
                        <Fragment key={$i}>
                          <button type="button" onClick={pl?.remove} aria-label={`Remove ${S(pl?.hex)}`} title="Remove" style={css(`width:30px;height:30px;padding:0;border:0;border-radius:50%;background:${S(pl?.hex)};box-shadow:inset 0 0 0 1px rgba(var(--u-ink),.18);cursor:pointer`)} />
                        </Fragment>
                      ))}
                      {"\n          "}
                      <button type="button" onClick={v.addColor} aria-label="Add another colour" title="Add another colour" style={css("width:30px;height:30px;padding:0;border:1px dashed rgba(var(--u-ink),.3);border-radius:50%;background:transparent;color:var(--u-mu);display:grid;place-items:center;font-size:16px;cursor:pointer")}>
                        {"+"}
                      </button>
                      {"\n          "}
                      <span style={css("flex:1")} />
                      {"\n          "}
                      <button type="button" onClick={v.colorSearch} style={css("height:36px;padding:0 18px;border:0;border-radius:999px;background:var(--u-tx);color:var(--u-bg);font-size:14px;font-weight:600;cursor:pointer")}>
                        {"Search"}
                      </button>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n    "}
                  </>
                ) : null}
                {"\n    "}
              </div>
              {"\n    "}
              <div style={css("display:flex;justify-content:flex-end;align-items:center;gap:10px")}>
                {"\n      "}
                <button type="button" onClick={v.goCreate} aria-label="Create a new edit" title="Add an edit" className="uv-create">
                  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                    <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                  <span>
                    {"Create"}
                  </span>
                </button>
                {"\n      "}
                <button onClick={v.openSettings} aria-label="Your profile and settings" title="Settings" className="uv-ghost" style={css("display:flex;align-items:center;gap:6px;height:44px;padding:0 8px 0 2px;border:0;border-radius:999px;background:transparent;color:var(--u-mu);cursor:pointer")}>
                  <span style={css("width:40px;height:40px;border-radius:50%;background:linear-gradient(140deg,#3A3F7A,#16182C);color:#F2F2F3;font-size:14px;font-weight:600;display:grid;place-items:center")}>
                    {v.avatarUrl ? (
                      <img src={v.avatarUrl} alt="" referrerPolicy="no-referrer" style={css("width:100%;height:100%;border-radius:50%;object-fit:cover;display:block")} />
                    ) : v.ini ? (
                      I(v.ini)
                    ) : (
                      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 12.2a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2zM5.5 19.5c.9-3.1 3.5-5 6.5-5s5.6 1.9 6.5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    )}
                  </span>
                  <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                    <path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                {"\n    "}
              </div>
              {"\n  "}
            </header>
            {"\n  "}
            {v.isGrid ? (
              <>
              {"\n    "}
              <section aria-labelledby="uv-hero-h" className="uv-in" style={css("display:flex;flex-direction:column;align-items:center;gap:20px;padding:72px clamp(20px,4vw,64px) 40px;text-align:center")}>
                {"\n      "}
                <h1 id="uv-hero-h" style={css("margin:0;max-width:820px;font-family:'Fraunces',Georgia,serif;font-weight:300;font-variation-settings:'opsz' 144,'SOFT' 100,'WONK' 1;font-size:clamp(50px,6.4vw,90px);line-height:.96;letter-spacing:-.035em;color:var(--u-tx);text-wrap:balance")}>
                  {"The edits behind "}
                  <em style={css("font-style:italic;font-weight:400;font-variation-settings:'opsz' 144,'SOFT' 100,'WONK' 1;background:linear-gradient(100deg,var(--u-tx) 10%,var(--u-ac) 55%,#E9B8FF 95%);-webkit-background-clip:text;background-clip:text;color:transparent;padding-right:.06em")}>
                    {"the world’s best"}
                  </em>
                  {" videos."}
                </h1>
                {"\n      "}
                <p style={css("margin:0;max-width:620px;font-size:clamp(17px,1.5vw,20px);line-height:1.5;color:var(--u-tx2);text-wrap:balance")}>
                  {"Video references and the techniques that made them, for you and your next edit. Updated weekly."}
                </p>
                {"\n      "}
                <div style={css("display:flex;align-items:center;justify-content:center;gap:20px;flex-wrap:wrap;margin-top:12px")}>
                  {"\n        "}
                  <a href="#uv-browse" onClick={v.exploreGo} className="uv-tb uv-roll" aria-label="Start exploring" style={css("display:flex;align-items:center;gap:12px;height:52px;padding:0 20px 0 24px;border-radius:999px;background:var(--u-tx);color:var(--u-bg);font-size:18px;font-weight:600;letter-spacing:-.01em;text-decoration:none")}>
                    <span className="uv-roll-t" aria-hidden="true">
                      <span data-t="Start exploring">
                        {"Start exploring"}
                      </span>
                    </span>
                    <svg className="uv-roll-a" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                      <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </a>
                  {"\n      "}
                </div>
                {"\n    "}
              </section>
              {"\n    "}
              <div id="uv-browse" role="region" aria-label="Browse" onKeyDown={v.browseKey} style={css("position:relative;z-index:26;padding:20px clamp(20px,4vw,64px) 4px")}>
                {"\n      "}
                <div style={css("display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap")}>
                  {"\n        "}
                  <div style={css("display:flex;align-items:center;gap:12px;flex-wrap:wrap")}>
                    {"\n          "}
                    {L(v.tabs).map((tb, $i) => (
                      <Fragment key={$i}>
                        {"\n            "}
                        <span style={css(`display:flex;align-items:center;height:44px;border:1px solid ${S(tb?.border)};border-radius:999px;background:${S(tb?.bg)};transition:background .2s ease,border-color .2s ease`)}>
                          {"\n              "}
                          <button onClick={tb?.toggle} aria-expanded={tb?.open} aria-controls="uv-browse-panel" className="uv-tab" style={css(`display:flex;align-items:center;gap:8px;height:100%;padding:0 ${S(tb?.padR)} 0 16px;border:0;border-radius:999px;background:transparent;color:${S(tb?.color)};font-size:15px;font-weight:600;white-space:nowrap;cursor:pointer`)}>
                            {I(tb?.text)}
                            <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" style={css(`transform:rotate(${S(tb?.rot)});transition:transform .25s ease`)}>
                              <path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </button>
                          {"\n              "}
                          {tb?.hasVal ? (
                            <>
                            <button onClick={tb?.clear} aria-label={tb?.clearLabel} style={css(`width:30px;height:30px;margin-right:6px;padding:0;border:0;border-radius:50%;background:rgba(12,12,14,.12);color:${S(tb?.color)};display:grid;place-items:center;font-size:15px;font-weight:600;cursor:pointer`)}>
                              {"×"}
                            </button>
                            </>
                          ) : null}
                          {"\n            "}
                        </span>
                        {"\n          "}
                      </Fragment>
                    ))}
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <button onClick={v.toggleFilter} aria-expanded={v.browseOn} aria-controls="uv-browse-panel" className="uv-ghost" style={css("display:flex;align-items:center;gap:8px;height:44px;padding:0 16px;border:0;border-radius:999px;background:transparent;color:var(--u-tx);font-size:15px;font-weight:600;cursor:pointer")}>
                    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                      <path d="M4 8h9M17 8h3M4 16h3M11 16h9M15 5.5v5M9 13.5v5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                    </svg>
                    {"Filter"}
                  </button>
                  {"\n      "}
                </div>
                {"\n      "}
                {v.browseOn ? (
                  <>
                  {"\n        "}
                  <div onClick={v.closeBrowse} aria-hidden="true" style={css("position:fixed;inset:0;z-index:-1;background:rgba(6,6,8,.45)")} />
                  {"\n        "}
                  <div id="uv-browse-panel" className="uv-in" style={css("position:absolute;left:clamp(20px,4vw,64px);right:clamp(20px,4vw,64px);top:calc(100% + 8px);display:grid;grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr));gap:32px;padding:28px 32px 32px;border:1px solid rgba(var(--u-ink),.08);border-radius:20px;background:var(--u-sf);box-shadow:0 40px 80px -30px rgba(0,0,0,.95);animation-duration:.3s")}>
                    {"\n          "}
                    {L(v.browse).map((bc, $i) => (
                      <Fragment key={$i}>
                        {"\n            "}
                        <section aria-label={bc?.label} style={css(`display:flex;flex-direction:column;gap:16px;opacity:${S(bc?.op)};transition:opacity .2s ease`)}>
                          {"\n              "}
                          <div style={css("display:flex;flex-direction:column;gap:4px")}>
                            <h2 style={css(`margin:0;font-size:15px;font-weight:600;color:${S(bc?.labelC)}`)}>
                              {I(bc?.label)}
                            </h2>
                            <p style={css("margin:0;font-size:14px;line-height:1.5;color:var(--u-tx2)")}>
                              {I(bc?.q)}
                            </p>
                          </div>
                          {"\n              "}
                          <ul style={css("margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:4px")}>
                            {"\n                "}
                            {L(bc?.items).map((bi, $i) => (
                              <Fragment key={$i}>
                                <li>
                                  <button onClick={bi?.go} className="uv-bi" style={css(`padding:2px 0;border:0;background:transparent;color:${S(bi?.color)};font-size:21px;font-weight:600;letter-spacing:0;line-height:1.3;text-align:left;cursor:pointer;transition:color .2s ease`)}>
                                    {I(bi?.label)}
                                  </button>
                                </li>
                              </Fragment>
                            ))}
                            {"\n              "}
                          </ul>
                          {"\n            "}
                        </section>
                        {"\n          "}
                      </Fragment>
                    ))}
                    {"\n        "}
                  </div>
                  {"\n      "}
                  </>
                ) : null}
                {"\n    "}
              </div>
              {"\n  "}
              </>
            ) : null}
            {"\n\n  "}
            <main style={css("padding:16px clamp(20px,4vw,64px) 160px")}>
              {"\n    "}
              {v.isGrid ? (
                <>
                {"\n      "}
                <h2 style={css("position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap")}>
                  {I(v.headA)}{I(v.headB)}
                </h2>
                {"\n\n      "}
                {v.loading ? (
                  <>
                  {"\n        "}
                  <div role="status" aria-label="Loading edits" className="uv-grid" style={css("display:grid;gap:20px")}>
                    {"\n          "}
                    {L(v.skel).map((k, $i) => (
                      <Fragment key={$i}>
                        <div className={`uv-${S(k?.o)}`} style={css("height:100%;border-radius:28px;background:var(--u-sf2);display:grid;place-items:center")}>
                          <div className="uv-sk" style={css(`width:${S(k?.vw)};height:${S(k?.vh)};aspect-ratio:${S(k?.vr)};border-radius:${S(k?.rad)};animation-delay:${S(k?.dl)}`)} />
                        </div>
                      </Fragment>
                    ))}
                    {"\n        "}
                  </div>
                  {"\n      "}
                  </>
                ) : null}
                {"\n      "}
                {v.ready ? (
                  <>
                  {"\n        "}
                  {v.empty ? (
                    <>
                    <p style={css("margin:80px 0;text-align:center;font-size:16px;color:var(--u-mu)")}>
                      {I(v.emptyText)}
                    </p>
                    </>
                  ) : null}
                  {v.failed ? (
                    <>
                    <div role="alert" style={css("margin:80px 0;display:flex;flex-direction:column;align-items:center;gap:16px;text-align:center;font-size:16px;color:var(--u-mu)")}>
                      {"Couldn’t load edits. Check your connection and try again."}
                      <button type="button" onClick={v.retry} className="uv-tb" style={css("height:40px;padding:0 18px;border:0;border-radius:999px;background:var(--u-tx);color:var(--u-bg);font-size:15px;font-weight:600;cursor:pointer")}>
                        {"Try again"}
                      </button>
                    </div>
                    </>
                  ) : null}
                  {"\n        "}
                  <div className="uv-grid" style={css("display:grid;gap:20px")}>
                    {"\n          "}
                    {L(v.items).map((e, $i) => (
                      <Fragment key={$i}>
                        {"\n            "}
                        <article className={`uv-tile uv-in uv-card uv-${S(e?.o)}`} style={css(`position:relative;height:100%;border-radius:28px;background:var(--u-sf2);border:1px solid rgba(var(--u-ink),.04);display:grid;place-items:center;animation-delay:${S(e?.dl)}`)}>
                          {"\n              "}
                          <div style={css("position:absolute;left:18px;top:18px;z-index:5;display:flex;gap:4px")}>
                            {L(e?.tags).map((tg, $i) => (
                              <Fragment key={$i}>
                                <span style={css("height:30px;padding:0 12px;border-radius:999px;background:var(--u-chip);backdrop-filter:blur(8px);box-shadow:inset 0 0 0 1px rgba(var(--u-ink),.06);color:var(--u-tx);font-size:14px;font-weight:600;display:flex;align-items:center")}>
                                  {I(tg?.label)}
                                </span>
                              </Fragment>
                            ))}
                          </div>
                          {"\n              "}
                          <a href="#" onClick={e?.open} aria-label={e?.aria} className="uv-vid" style={css(`position:relative;display:block;width:${S(e?.vw)};height:${S(e?.vh)};aspect-ratio:${S(e?.vr)};border-radius:${S(e?.rad)};overflow:hidden;box-shadow:0 30px 60px -30px rgba(0,0,0,.9);background:var(--u-sf2);color:var(--u-tx);text-decoration:none`)}>
                            {"\n                "}
                            <span className="uv-a" style={css(`position:absolute;inset:0;background:${S(e?.bg)};animation:uvPush 8s ease-out infinite alternate`)} />
                            {"\n                "}
                            {e?.streaks ? (
                              <>
                              <span className="uv-a" aria-hidden="true" style={css(`position:absolute;inset:-10% -40%;background:repeating-linear-gradient(180deg,transparent 0 22px,${S(e?.streak)} 22px 24px,transparent 24px 61px);filter:blur(1.2px);animation:uvRun 1.6s linear infinite`)} />
                              </>
                            ) : null}
                            {"\n                "}
                            {e?.ring ? (
                              <>
                              <span className="uv-a" aria-hidden="true" style={css(`position:absolute;left:50%;top:50%;width:62%;aspect-ratio:1;margin:-31% 0 0 -31%;border-radius:50%;border:1.5px dashed ${S(e?.ringC)};animation:uvSpin 9s linear infinite`)}>
                                <span style={css(`position:absolute;top:-6px;left:50%;width:11px;height:11px;margin-left:-5px;border-radius:50%;background:${S(e?.ringC)}`)} />
                              </span>
                              </>
                            ) : null}
                            {"\n                "}
                            {e?.ui ? (
                              <>
                              <span aria-hidden="true" style={css("position:absolute;left:12%;right:12%;top:14%;bottom:0;border-radius:10px 10px 0 0;background:#FFFFFF;box-shadow:0 20px 40px -20px rgba(0,0,0,.25);display:flex;flex-direction:column;gap:8%;padding:7% 9%")}>
                                <span style={css("height:9%;width:40%;border-radius:4px;background:#1C1C22")} />
                                <span style={css("height:5%;width:80%;border-radius:4px;background:#D9DBE2")} />
                                <span style={css("height:5%;width:64%;border-radius:4px;background:#D9DBE2")} />
                                <span className="uv-a" style={css("height:34%;border-radius:8px;background:linear-gradient(120deg,#DCE3FF,#F1E3FF);transform-origin:left;animation:uvPush 3s ease-in-out infinite alternate")} />
                              </span>
                              </>
                            ) : null}
                            {"\n                "}
                            {e?.grid ? (
                              <>
                              <span aria-hidden="true" style={css("position:absolute;inset:8%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px")}>
                                <span style={css("border-radius:6px;background:linear-gradient(140deg,#3B2A22,#7A5640)")} />
                                <span style={css("border-radius:6px;background:linear-gradient(140deg,#22303B,#40667A)")} />
                                <span style={css("border-radius:6px;background:linear-gradient(140deg,#2A223B,#5C407A)")} />
                                <span className="uv-a" style={css("border-radius:6px;background:linear-gradient(140deg,#3B3522,#7A6D40);animation:uvPush 2s ease-in-out infinite alternate")} />
                              </span>
                              </>
                            ) : null}
                            {"\n                "}
                            {e?.hasTxt ? (
                              <>
                              <span style={css(`position:absolute;inset:0;display:grid;place-items:center;padding:10%;text-align:center;white-space:pre-line;font-family:${S(e?.tf)};font-size:${S(e?.ts)};font-weight:${S(e?.tw)};font-style:${S(e?.ti)};line-height:1.02;letter-spacing:${S(e?.tl)};color:${S(e?.tc)}`)}>
                                {I(e?.txt)}
                              </span>
                              </>
                            ) : null}
                            {"\n                "}
                            <span style={css("position:absolute;left:14px;top:14px;height:24px;padding:0 9px;border-radius:6px;background:rgba(12,12,14,.7);backdrop-filter:blur(6px);display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:#F2F2F3")}>
                              <svg viewBox="0 0 10 10" width="8" height="8" aria-hidden="true">
                                <path d="M2 1.5v7l6-3.5z" fill="currentColor" />
                              </svg>
                              {I(e?.dur)}
                            </span>
                            {"\n              "}
                          </a>
                          {"\n              "}
                          <button onClick={e?.save} aria-pressed={e?.saved} className="uv-ov uv-tb" style={css(`position:absolute;right:18px;top:14px;z-index:2;height:40px;padding:0 18px;border:0;border-radius:999px;background:${S(e?.saveBg)};color:${S(e?.saveC)};font-size:15px;font-weight:600;cursor:pointer;box-shadow:0 4px 14px -6px rgba(0,0,0,.5)`)}>
                            {I(e?.saveLabel)}
                          </button>
                          {"\n              "}
                          <div className="uv-ov" style={css("position:absolute;right:18px;bottom:18px;z-index:2;display:flex;gap:8px")}>
                            {"\n                "}
                            <button onClick={e?.like} aria-pressed={e?.liked} aria-label={e?.likeLabel} title={e?.likeLabel} className="uv-tb" style={css("width:36px;height:36px;padding:0;border:0;border-radius:50%;background:rgba(12,12,14,.5);backdrop-filter:blur(10px);color:#FFFFFF;display:grid;place-items:center;cursor:pointer")}>
                              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                                <path d="M12 20.2s-7.2-4.4-7.2-10a4.1 4.1 0 0 1 7.2-2.7 4.1 4.1 0 0 1 7.2 2.7c0 5.6-7.2 10-7.2 10z" fill={e?.likeFill} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                              </svg>
                            </button>
                            {"\n                "}
                            <button aria-label="More options" title="More options" className="uv-tb" style={css("width:36px;height:36px;padding:0;border:0;border-radius:50%;background:rgba(12,12,14,.5);backdrop-filter:blur(10px);color:#FFFFFF;display:grid;place-items:center;cursor:pointer")}>
                              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                                <circle cx="6" cy="12" r="1.8" fill="currentColor" />
                                <circle cx="12" cy="12" r="1.8" fill="currentColor" />
                                <circle cx="18" cy="12" r="1.8" fill="currentColor" />
                              </svg>
                            </button>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </article>
                        {"\n          "}
                      </Fragment>
                    ))}
                    {"\n          "}
                    {v.more ? (
                      <>
                      {"\n            "}
                      {L(v.skelMore).map((k, $i) => (
                        <Fragment key={$i}>
                          <div className={`uv-${S(k?.o)}`} style={css("height:100%;border-radius:28px;background:var(--u-sf2);display:grid;place-items:center")}>
                            <div className="uv-sk" style={css(`width:${S(k?.vw)};height:${S(k?.vh)};aspect-ratio:${S(k?.vr)};border-radius:${S(k?.rad)};animation-delay:${S(k?.dl)}`)} />
                          </div>
                        </Fragment>
                      ))}
                      {"\n          "}
                      </>
                    ) : null}
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <div ref={v.sentinel} style={css("height:1px")} />
                  {"\n        "}
                  {v.end ? (
                    <>
                    <p style={css("margin:24px 0 0;text-align:center;font-size:14px;color:var(--u-mu)")}>
                      {"✦ You’ve reached the edge of this sky."}
                    </p>
                    </>
                  ) : null}
                  {v.moreFailed ? (
                    <>
                    <p role="alert" style={css("margin:24px 0 0;display:flex;justify-content:center;align-items:center;gap:12px;font-size:14px;color:var(--u-mu)")}>
                      {"Couldn’t load more edits."}
                      <button type="button" onClick={v.retry} className="uv-ghost" style={css("height:32px;padding:0 14px;border:0;border-radius:999px;background:var(--u-sf3);color:var(--u-tx);font-size:14px;font-weight:600;cursor:pointer")}>
                        {"Try again"}
                      </button>
                    </p>
                    </>
                  ) : null}
                  {"\n      "}
                  </>
                ) : null}
                {"\n    "}
                </>
              ) : null}
              {"\n\n    "}
              {v.isDetail ? (
                <>
                {"\n      "}
                <div className="dt">
                  {"\n      "}
                  <div className="dt-top">
                    {"\n        "}
                    <button onClick={v.back} className="dt-btn dt-ghost" style={css("margin-left:-10px;padding:0 12px 0 8px")}>
                      <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
                        <path d="M10 3.5 5.5 8l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      {"Back"}
                    </button>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div className="dt-grid">
                    {"\n        "}
                    {v.dLoading ? (
                      <>
                      {"\n          "}
                      <div role="status" aria-label="Loading edit" style={css("min-width:0;display:flex;flex-direction:column;gap:18px")}>
                        <div className="uv-sk" style={css("width:100%;aspect-ratio:16 / 9;max-height:min(72vh,760px);border-radius:20px")} />
                      </div>
                      {"\n          "}
                      <div style={css("display:flex;flex-direction:column;gap:14px;padding-top:4px")}>
                        <div className="uv-sk" style={css("width:40%;height:10px;border-radius:4px")} />
                        <div className="uv-sk" style={css("width:85%;height:28px;border-radius:6px")} />
                        <div className="uv-sk" style={css("width:55%;height:14px;border-radius:4px")} />
                        <div className="uv-sk" style={css("height:1px;margin:14px 0")} />
                        <div className="uv-sk" style={css("height:62px;border-radius:6px")} />
                        <div className="uv-sk" style={css("height:62px;border-radius:6px")} />
                        <div className="uv-sk" style={css("height:62px;border-radius:6px")} />
                      </div>
                      {"\n        "}
                      </>
                    ) : null}
                    {"\n        "}
                    {v.dReady ? (
                      <>
                      {"\n          "}
                      <div className="dt-left dt-in" style={css("--i:0")}>
                        {"\n            "}
                        <div className="dt-player">
                          {"\n            "}
                          <div className="dt-stage">
                            {"\n              "}
                            <span aria-hidden="true" className="dt-amb" style={css(`background:${S(v.d?.bg)}`)} />
                            {"\n              "}
                            <div onClick={v.d?.toggle} className="dt-vid" role="button" aria-label={v.d?.playLabel} style={css(`width:${S(v.d?.vW)};height:${S(v.d?.vH)};aspect-ratio:${S(v.d?.ratio)}`)}>
                              {"\n                "}
                              <span className="uv-a" style={css(`position:absolute;inset:0;background:${S(v.d?.bg)};animation:uvPush 8s ease-out infinite alternate;animation-play-state:${S(v.d?.anim)}`)} />
                              {v.d?.hls ? (
                                <video ref={v.d?.vidRef} key={v.d?.by + v.d?.title} playsInline preload="metadata" muted={!!v.d?.muted} aria-hidden="true" style={css(`position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:${S(v.d?.mediaOp)};transition:opacity .3s ease`)} />
                              ) : null}
                              {v.d?.embedSrc ? (
                                <iframe ref={v.d?.embedRef} src={v.d?.embedSrc} title={v.d?.title} allow="autoplay; fullscreen; picture-in-picture; encrypted-media" style={css("position:absolute;inset:0;width:100%;height:100%;border:0")} />
                              ) : null}
                              {"\n                "}
                              {v.d?.hasTxt ? (
                                <>
                                <span style={css(`position:absolute;inset:0;display:grid;place-items:center;padding:10%;text-align:center;white-space:pre-line;font-family:${S(v.d?.tf)};font-size:${S(v.d?.tsBig)};font-weight:${S(v.d?.tw)};font-style:${S(v.d?.ti)};line-height:1.02;letter-spacing:${S(v.d?.tl)};color:${S(v.d?.tc)}`)}>
                                  {I(v.d?.txt)}
                                </span>
                                </>
                              ) : null}
                              {"\n                "}
                              <span aria-hidden="true" className="dt-bigplay" style={css(`opacity:${S(v.d?.ovOp)};transform:translate(-50%,-50%) scale(${S(v.d?.ovSc)})`)}>
                                <svg viewBox="0 0 20 20" width="22" height="22">
                                  <path d="M6.5 3.5v13l10.5-6.5z" fill="currentColor" />
                                </svg>
                              </span>
                              {"\n              "}
                            </div>
                            {"\n              "}
                            {v.d?.bdOpen ? (
                              <>
                              <section id="dt-bdp" aria-labelledby="bd-h" className="dt-bdp" onKeyDown={v.d?.bdKey}>
                                {"\n                "}
                                <div className="dt-bdh">
                                  <h2 id="bd-h" className="dt-h2">
                                    {"The Breakdown"}
                                  </h2>
                                  <span className="dt-mono dt-mute" style={css("font-size:11px;margin-left:auto")}>
                                    {I(v.d?.bdCount)}
                                  </span>
                                  <button onClick={v.d?.bdToggle} aria-label="Close breakdown" title="Close" className="dt-btn dt-ghost dt-bdx">
                                    <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
                                      <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                                    </svg>
                                  </button>
                                </div>
                                {"\n                "}
                                <ol className="dt-list">
                                  {"\n                "}
                                  {L(v.d?.steps).map((s, $i) => (
                                    <Fragment key={$i}>
                                      <li className={`dt-item ${S(s?.iCls)}`}>
                                        {"\n                  "}
                                        <span aria-hidden="true" className="dt-rail2">
                                          <span className="dt-prog" style={css(`transform:scaleY(${S(s?.prog)})`)} />
                                        </span>
                                        {"\n                  "}
                                        <button onClick={s?.go} aria-current={s?.cur} aria-label={`${S(s?.label)}, ${S(s?.time)}`} className="dt-row">
                                          {"\n                    "}
                                          <span className="dt-mono dt-n">
                                            {I(s?.nn)}
                                          </span>
                                          {"\n                    "}
                                          <span className="dt-name">
                                            {I(s?.label)}
                                          </span>
                                          {"\n                    "}
                                          <span className="dt-mono dt-ts">
                                            {I(s?.time)}
                                          </span>
                                          {"\n                  "}
                                        </button>
                                        {"\n                  "}
                                        <div className="dt-more">
                                          <div>
                                            {"\n                    "}
                                            <p className="dt-note">
                                              {I(s?.note)}
                                            </p>
                                            {"\n                    "}
                                            <button onClick={s?.why} aria-expanded={s?.open} className="dt-whyb">
                                              <span>
                                                {"Why it works"}
                                              </span>
                                              <svg viewBox="0 0 12 12" width="9" height="9" aria-hidden="true" className="dt-chev">
                                                <path d="M3 4.5 6 7.5l3-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                                              </svg>
                                            </button>
                                            {"\n                    "}
                                            <div className="dt-why">
                                              <div>
                                                <dl>
                                                  {"\n                      "}
                                                  <dt>
                                                    {"What happened"}
                                                  </dt>
                                                  <dd>
                                                    {I(s?.what)}
                                                  </dd>
                                                  {"\n                      "}
                                                  <dt>
                                                    {"Why it works"}
                                                  </dt>
                                                  <dd>
                                                    {I(s?.whyT)}
                                                  </dd>
                                                  {"\n                      "}
                                                  <dt>
                                                    {"Use it"}
                                                  </dt>
                                                  <dd>
                                                    {I(s?.use)}
                                                  </dd>
                                                  {"\n                    "}
                                                </dl>
                                              </div>
                                            </div>
                                            {"\n                  "}
                                          </div>
                                        </div>
                                        {"\n                "}
                                      </li>
                                    </Fragment>
                                  ))}
                                  {"\n              "}
                                </ol>
                                {"\n              "}
                              </section>
                              </>
                            ) : null}
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <div className={`dt-ctrl ${S(v.d?.ctrlCls)}`}>
                            {"\n              "}
                            <button onClick={v.d?.toggle} aria-label={v.d?.playLabel} title={v.d?.playLabel} className="dt-btn dt-ghost dt-ic">
                              <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true">
                                <path d={v.d?.playD} fill="currentColor" />
                              </svg>
                            </button>
                            {"\n              "}
                            <span className="dt-mono" style={css("min-width:92px")}>
                              <span style={css("color:var(--u-tx)")}>
                                {I(v.d?.now)}
                              </span>
                              <span className="dt-mute">
                                {" / "}{I(v.d?.dur)}
                              </span>
                            </span>
                            {"\n              "}
                            <div onClick={v.d?.seek} role="slider" aria-label="Seek" aria-valuemin="0" aria-valuemax="100" aria-valuenow={v.d?.posN} tabIndex="0" onKeyDown={v.d?.seekKey} className="dt-line">
                              {"\n                "}
                              <span className="dt-track" />
                              {"\n                "}
                              <span className="dt-fill" style={css(`transform:scaleX(${S(v.d?.frac)})`)} />
                              {"\n                "}
                              {L(v.d?.steps).map((s, $i) => (
                                <Fragment key={$i}>
                                  <button onClick={s?.mark} aria-label={`${S(s?.label)} at ${S(s?.time)}`} className={`dt-mark ${S(s?.mCls)}`} style={css(`left:${S(s?.at)}`)}>
                                    <span className="dt-tick" />
                                    <span className="dt-tip" role="tooltip">
                                      <span>
                                        {I(s?.label)}
                                      </span>
                                      <span className="dt-mono dt-mute">
                                        {I(s?.time)}
                                      </span>
                                    </span>
                                  </button>
                                </Fragment>
                              ))}
                              {"\n                "}
                              <span className="dt-head" style={css(`left:${S(v.d?.pct)}`)} />
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <button onClick={v.d?.bdToggle} aria-expanded={v.d?.bdOpenA} aria-controls="dt-bdp" className="dt-btn dt-ghost dt-bdbtn">
                              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                                <path d="M2.5 4h1M6 4h7.5M2.5 8h1M6 8h7.5M2.5 12h1M6 12h7.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                              </svg>
                              <span>
                                {"Breakdown"}
                              </span>
                              <span className="dt-mono dt-bdn">
                                {I(v.d?.nSteps)}
                              </span>
                            </button>
                            {"\n              "}
                            <button onClick={v.d?.mute} aria-label={v.d?.muteLabel} title={v.d?.muteLabel} className="dt-btn dt-ghost dt-ic">
                              <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
                                <path d={v.d?.volD} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            </button>
                            {"\n            "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <aside className="dt-side">
                        {"\n            "}
                        <div className="dt-in dt-hd dt-info" style={css("--i:1")}>
                          {"\n              "}
                          <h1 className="dt-title">
                            {I(v.d?.title)}
                          </h1>
                          {"\n              "}
                          <div className="dt-by">
                            {"\n                "}
                            <span className="dt-av" style={css(`background:${S(v.d?.avBg)};overflow:hidden`)}>
                              {v.d?.avatar ? <img src={v.d?.avatar} alt="" referrerPolicy="no-referrer" style={css("width:100%;height:100%;object-fit:cover;display:block")} /> : I(v.d?.ini)}
                            </span>
                            {"\n                "}
                            <span className="dt-byt">
                              <span className="dt-byn">
                                {I(v.d?.name)}
                              </span>
                              <span className="dt-mute" style={css("font-size:13px")}>
                                {I(v.d?.by)}
                              </span>
                            </span>
                            {"\n                "}
                            <button onClick={v.d?.follow} aria-pressed={v.d?.following} className={`dt-btn ${S(v.d?.fCls)} dt-fol`}>
                              {I(v.d?.followLabel)}
                            </button>
                            {"\n              "}
                          </div>
                          {"\n                            "}
                          <dl className="dt-facts">
                            {"\n                "}
                            <div>
                              <dt>
                                {"Length"}
                              </dt>
                              <dd>
                                {I(v.d?.dur)}
                              </dd>
                            </div>
                            {"\n                "}
                            <div>
                              <dt>
                                {"Techniques"}
                              </dt>
                              <dd>
                                {I(v.d?.nUniq)}
                              </dd>
                            </div>
                            {"\n              "}
                          </dl>
                          {"\n              "}
                          <div className="dt-acts">
                            {"\n                "}
                            <button onClick={v.d?.save} aria-pressed={v.d?.saved} className="dt-btn dt-act dt-save" style={css("flex:1")}>
                              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                                <path d="M7 4h10v16l-5-3.6L7 20z" fill={v.d?.saveFill} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                              </svg>
                              {I(v.d?.saveLabel)}
                            </button>
                            {"\n                "}
                            <button onClick={v.d?.like} aria-pressed={v.d?.liked} aria-label={v.d?.likeLabel} title={v.d?.likeLabel} className="dt-btn dt-act dt-ic40">
                              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                                <path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z" fill={v.d?.likeFill} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                              </svg>
                            </button>
                            {"\n                "}
                            <button onClick={v.d?.share} aria-label={v.d?.shareLabel} title={v.d?.shareLabel} className="dt-btn dt-act dt-ic40">
                              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                                <path d={v.d?.shareD} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            </button>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </aside>
                      {"\n        "}
                      </>
                    ) : null}
                    {"\n      "}
                  </div>
                  {"\n      "}
                  {v.dReady ? (
                    <>
                    {"\n        "}
                    <section aria-labelledby="ex-h" className="dt-ex dt-in" style={css("--i:3")}>
                      {"\n          "}
                      <div className="dt-exh">
                        <h2 id="ex-h" className="dt-h3">
                          {"Explore this technique further"}
                        </h2>
                        <span className="dt-mute" style={css("font-size:14px")}>
                          {I(v.d?.relWhy)}
                        </span>
                      </div>
                      {"\n          "}
                      <div className="dt-relg">
                        {"\n            "}
                        {L(v.d?.rel).map((r, $i) => (
                          <Fragment key={$i}>
                            <button onClick={r?.go} aria-label={r?.aria} className="dt-th">
                              {"\n              "}
                              <span className="dt-thimg">
                                <span className="dt-thbg" style={css(`background:${S(r?.bg)}`)} />
                                {r?.hasTxt ? (
                                  <>
                                  <span style={css(`position:absolute;inset:0;display:grid;place-items:center;text-align:center;white-space:pre-line;font-family:${S(r?.tf)};font-size:${S(r?.tsS)};font-weight:${S(r?.tw)};font-style:${S(r?.ti)};line-height:1;letter-spacing:${S(r?.tl)};color:${S(r?.tc)}`)}>
                                    {I(r?.txt)}
                                  </span>
                                  </>
                                ) : null}
                                <span className="dt-thdur dt-mono">
                                  {I(r?.dur)}
                                </span>
                              </span>
                              {"\n              "}
                              <span className="dt-thtitle">
                                {I(r?.title)}
                              </span>
                              {"\n              "}
                              <span className="dt-thtags">
                                {I(r?.tags)}
                              </span>
                              {"\n            "}
                            </button>
                          </Fragment>
                        ))}
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </section>
                    {"\n      "}
                    </>
                  ) : null}
                  {"\n      "}
                </div>
                {"\n    "}
                </>
              ) : null}
              {"\n    "}
              {v.isNew ? (
                <>
                {"\n      "}
                <div className="cr">
                  {"\n        "}
                  <aside className="cr-drafts" aria-labelledby="cr-dh">
                    {"\n          "}
                    <div className="cr-dhead">
                      <h2 id="cr-dh" className="cr-h2">
                        {"Drafts"}
                      </h2>
                      <span className="cr-mute cr-small">
                        {I(v.c?.draftN)}
                      </span>
                    </div>
                    {"\n          "}
                    <button type="button" onClick={v.c?.fresh} className="cr-btn cr-btn-soft cr-wide">
                      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                        <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      </svg>
                      {"New draft"}
                    </button>
                    {"\n          "}
                    {v.c?.noDrafts ? (
                      <>
                      <p className="cr-empty">
                        {"Save a draft and it waits here, with its video and notes."}
                      </p>
                      </>
                    ) : null}
                    {"\n          "}
                    <ul className="cr-dlist">
                      {"\n            "}
                      {L(v.c?.drafts).map((df, $i) => (
                        <Fragment key={$i}>
                          <li>
                            <button type="button" onClick={df?.open} aria-current={df?.cur} className="cr-draft">
                              {"\n              "}
                              <span className="cr-dthumb">
                                {df?.hasThumb ? (
                                  <img src={df?.thumb} alt="" style={css("width:100%;height:100%;object-fit:cover;display:block")} />
                                ) : df?.hasUrl ? (
                                  <>
                                  <video src={df?.url} muted="muted" preload="metadata" playsInline="playsinline" />
                                  </>
                                ) : null}
                              </span>
                              {"\n              "}
                              <span className="cr-dtext">
                                <span className="cr-dtitle">
                                  {I(df?.title)}
                                </span>
                                <span className="cr-mute cr-small">
                                  {I(df?.when)}
                                </span>
                              </span>
                              {"\n            "}
                            </button>
                          </li>
                        </Fragment>
                      ))}
                      {"\n          "}
                    </ul>
                    {"\n        "}
                  </aside>
                  {"\n\n        "}
                  <section className="cr-main" aria-labelledby="cr-h">
                    {"\n          "}
                    <header className="cr-head">
                      {"\n            "}
                      <div style={css("min-width:0")}>
                        <h1 id="cr-h" className="cr-h1">
                          {"Add an edit"}
                        </h1>
                        <p className="cr-mute cr-small" style={css("margin:4px 0 0")}>
                          {"Posting to "}{I(v.c?.owner)}
                        </p>
                      </div>
                      {"\n            "}
                      <span className="cr-status cr-small" aria-live="polite">
                        {I(v.c?.status)}
                      </span>
                      {"\n            "}
                      <button type="button" onClick={v.c?.saveDraft} className="cr-btn cr-btn-ghost">
                        {"Save draft"}
                      </button>
                      {"\n            "}
                      <button type="button" onClick={v.c?.publish} aria-disabled={v.c?.blocked} className="cr-btn cr-btn-main">
                        {"Publish"}
                      </button>
                      {"\n          "}
                    </header>
                    {"\n\n          "}
                    <div className="cr-body">
                      {"\n            "}
                      <div className="cr-left">
                        {"\n              "}
                        {v.c?.noMedia ? (
                          <>
                          {"\n                "}
                          <label onDragOver={v.c?.dragOver} onDragLeave={v.c?.dragLeave} onDrop={v.c?.drop} className={`cr-drop ${S(v.c?.dropCls)}`}>
                            {"\n                  "}
                            <input type="file" accept="video/mp4,video/quicktime,video/webm" onChange={v.c?.pick} className="cr-file" aria-describedby="cr-spec" />
                            {"\n                  "}
                            <span className="cr-dropicon" aria-hidden="true">
                              <svg viewBox="0 0 24 24" width="26" height="26">
                                <path d="M12 15.5V4.5M7.5 9 12 4.5 16.5 9M5 15v3.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            </span>
                            {"\n                  "}
                            <span className="cr-droptitle">
                              {I(v.c?.dropTitle)}
                            </span>
                            {"\n                  "}
                            <span className="cr-mute cr-small">
                              {"or "}
                              <span className="cr-link">
                                {"choose a file"}
                              </span>
                              {" from your computer"}
                            </span>
                            {"\n                  "}
                            <span id="cr-spec" className="cr-spec cr-small">
                              {"MP4, MOV or WebM, up to 500 MB"}
                            </span>
                            {"\n                "}
                          </label>
                          {"\n              "}
                          </>
                        ) : null}
                        {"\n              "}
                        {v.c?.hasMedia ? (
                          <>
                          {"\n                "}
                          <figure className="cr-preview">
                            {"\n                  "}
                            <div className="cr-pframe" style={css(`aspect-ratio:${S(v.c?.ratioCss)}`)}>
                              {"\n                    "}
                              {v.c?.embedSrc ? (
                                <iframe key={v.c?.srcKey} ref={v.c?.embedRef} src={v.c?.embedSrc} title={v.c?.fileName} allow="autoplay; fullscreen; picture-in-picture; encrypted-media" style={css("display:block;width:100%;height:100%;border:0")} />
                              ) : v.c?.processing ? (
                                <div role="status" style={css("width:100%;height:100%;min-height:200px;display:grid;place-items:center;color:var(--cr-mu);font-size:14px")}>{"Processing your video…"}</div>
                              ) : (
                                <video key={v.c?.srcKey} ref={v.c?.vidRef} src={v.c?.url} muted="muted" loop="loop" autoPlay="autoplay" playsInline="playsinline" onLoadedMetadata={v.c?.meta} />
                              )}
                              {"\n                  "}
                            </div>
                            {"\n                  "}
                            <figcaption className="cr-pbar">
                              {"\n                    "}
                              <span className="cr-pname">
                                {I(v.c?.fileName)}
                              </span>
                              {"\n                    "}
                              <span className="cr-mute cr-small">
                                {I(v.c?.fileInfo)}
                              </span>
                              {"\n                    "}
                              <span style={css("flex:1")} />
                              {"\n                    "}
                              <label className="cr-btn cr-btn-ghost cr-sm">
                                {"Replace"}
                                <input type="file" accept="video/mp4,video/quicktime,video/webm" onChange={v.c?.pick} className="cr-file" />
                              </label>
                              {"\n                    "}
                              <button type="button" onClick={v.c?.remove} className="cr-btn cr-btn-ghost cr-sm">
                                {"Remove"}
                              </button>
                              {"\n                  "}
                            </figcaption>
                            {"\n                "}
                          </figure>
                          {"\n              "}
                          </>
                        ) : null}
                        {"\n              "}
                        {v.c?.fileErr ? (
                          <>
                          <p role="alert" className="cr-err cr-small">
                            {I(v.c?.errText)}
                          </p>
                          </>
                        ) : null}
                        {"\n\n              "}
                        {v.c?.noMedia ? (
                          <>
                          {"\n                "}
                          <form onSubmit={v.c?.importUrl} className="cr-import">
                            {"\n                  "}
                            <label htmlFor="cr-url" className="cr-label">
                              {"Or bring it in from a link"}
                            </label>
                            {"\n                  "}
                            <div className="cr-irow">
                              <input id="cr-url" value={VAL(v.c?.urlDraft)} onChange={v.c?.onUrl} placeholder="Paste a Vimeo or YouTube link" className="cr-input" inputMode="url" />
                              <button className="cr-btn cr-btn-soft">
                                {"Import"}
                              </button>
                            </div>
                            {"\n                "}
                          </form>
                          {"\n              "}
                          </>
                        ) : null}
                        {"\n\n              "}
                        <section aria-labelledby="cr-mk" className="cr-marks">
                          {"\n                "}
                          <div className="cr-mhead">
                            <h2 id="cr-mk" className="cr-h2">
                              {"Transitions"}
                            </h2>
                            <span className="cr-mute cr-small">
                              {I(v.c?.markN)}
                            </span>
                          </div>
                          {"\n                "}
                          {v.c?.noMedia ? (
                            <>
                            <p className="cr-mute cr-small" style={css("margin:0")}>
                              {"Upload your edit, then click the timeline wherever a transition happens and name it."}
                            </p>
                            </>
                          ) : null}
                          {"\n                "}
                          {v.c?.hasMedia ? (
                            <>
                            {"\n                  "}
                            <p className="cr-mute cr-small" style={css("margin:0")}>
                              {"Click the timeline where a transition happens and write what it is. Press M to mark the current frame."}
                            </p>
                            {"\n                  "}
                            <div className="cr-player">
                              {"\n                    "}
                              <button type="button" onClick={v.c?.playToggle} aria-label={v.c?.playLabel} className="cr-btn cr-btn-soft cr-icon">
                                <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
                                  <path d={v.c?.playD} fill="currentColor" />
                                </svg>
                              </button>
                              {"\n                    "}
                              <span ref={v.c?.timeRef} className="cr-clock">
                                {"0:00"}
                              </span>
                              {"\n                    "}
                              <div ref={v.c?.barRef} onClick={v.c?.barClick} onKeyDown={v.c?.barKey} onPointerMove={v.c?.barMove} onPointerLeave={v.c?.barLeave} role="slider" tabIndex="0" aria-label="Timeline. Click to add a transition marker" aria-valuemin="0" aria-valuemax={v.c?.durN} aria-valuenow="0" className="cr-bar">
                                {"\n                      "}
                                <span className="cr-btrack" />
                                {"\n                      "}
                                <span ref={v.c?.fillRef} className="cr-bfill" />
                                {"\n                      "}
                                <span ref={v.c?.ghostRef} className="cr-ghost">
                                  <span className="cr-gtime" />
                                </span>
                                {"\n                      "}
                                {L(v.c?.marks).map((m, $i) => (
                                  <Fragment key={$i}>
                                    <button type="button" onClick={m?.pin} aria-label={m?.aria} className={`cr-pin ${S(m?.pinCls)}`} style={css(`left:${S(m?.at)}`)}>
                                      <span className="cr-pinl">
                                        {I(m?.short)}
                                      </span>
                                    </button>
                                  </Fragment>
                                ))}
                                {"\n                      "}
                                <span ref={v.c?.headRef} className="cr-head2" />
                                {"\n                      "}
                                {v.c?.adding ? (
                                  <>
                                  {"\n                        "}
                                  <form onSubmit={v.c?.addSave} onClick={v.c?.stop} className="cr-pop" style={css(`left:${S(v.c?.addAt)};margin-left:${S(v.c?.popML)};--arrow:${S(v.c?.popArrow)}`)}>
                                    {"\n                          "}
                                    <span className="cr-poptime">
                                      {"Transition at "}{I(v.c?.addTime)}
                                    </span>
                                    {"\n                          "}
                                    <input ref={v.c?.addRef} value={VAL(v.c?.addText)} onChange={v.c?.onAddText} onKeyDown={v.c?.addKey} maxLength="60" placeholder="What happens here?" aria-label={`Name the transition at ${S(v.c?.addTime)}`} className="cr-input cr-popin" />
                                    {"\n                          "}
                                    <span className="cr-popact">
                                      <button type="button" onClick={v.c?.addCancel} className="cr-btn cr-btn-ghost cr-sm">
                                        {"Cancel"}
                                      </button>
                                      <button className="cr-btn cr-btn-main cr-sm" aria-disabled={v.c?.addBlocked}>
                                        {"Add marker"}
                                      </button>
                                    </span>
                                    {"\n                        "}
                                  </form>
                                  {"\n                      "}
                                  </>
                                ) : null}
                                {"\n                    "}
                              </div>
                              {"\n                  "}
                            </div>
                            {"\n                "}
                            </>
                          ) : null}
                          {"\n                "}
                          <ol className="cr-mlist">
                            {"\n                  "}
                            {L(v.c?.marks).map((m, $i) => (
                              <Fragment key={$i}>
                                <li className={`cr-mrow ${S(m?.rowCls)}`}>
                                  {"\n                    "}
                                  <button type="button" onClick={m?.seek} aria-label={`Jump to ${S(m?.time)}`} className="cr-tchip">
                                    {I(m?.time)}
                                  </button>
                                  {"\n                    "}
                                  <input value={VAL(m?.name)} onChange={m?.onName} aria-label={`Transition at ${S(m?.time)}`} placeholder="Name this transition" maxLength="60" className="cr-input cr-mname" />
                                  {"\n                    "}
                                  <button type="button" onClick={m?.del} aria-label={`Remove the marker at ${S(m?.time)}`} className="cr-btn cr-btn-ghost cr-icon">
                                    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                                      <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                                    </svg>
                                  </button>
                                  {"\n                  "}
                                </li>
                              </Fragment>
                            ))}
                            {"\n                "}
                          </ol>
                          {"\n              "}
                        </section>
                        {"\n            "}
                      </div>
                      {"\n\n            "}
                      <form onSubmit={v.c?.noSubmit} className="cr-form" aria-label="Edit details">
                        {"\n              "}
                        <div className={`cr-field ${S(v.c?.titleCls)}`}>
                          {"\n                "}
                          <label htmlFor="cr-title" className="cr-label">
                            {"Title"}
                          </label>
                          {"\n                "}
                          <input id="cr-title" value={VAL(v.c?.title)} onChange={v.c?.onTitle} maxLength="80" placeholder="What is this edit called?" className="cr-input cr-bare" aria-invalid={v.c?.titleBad} />
                          {"\n              "}
                        </div>
                        {"\n              "}
                        <div className="cr-field">
                          {"\n                "}
                          <label htmlFor="cr-desc" className="cr-label">
                            {"What makes it work"}
                          </label>
                          {"\n                "}
                          <textarea id="cr-desc" value={VAL(v.c?.desc)} onChange={v.c?.onDesc} rows="4" maxLength="500" placeholder="The idea behind the cut, the brief, anything another editor should know" className="cr-input cr-bare cr-area" />
                          {"\n              "}
                        </div>
                        {"\n              "}
                        <div className="cr-two cr-one">
                          {"\n                "}
                          <div className="cr-field">
                            {"\n                  "}
                            <span className="cr-label" id="cr-fmt">
                              {"Format"}
                            </span>
                            {"\n                  "}
                            <div role="radiogroup" aria-labelledby="cr-fmt" className="cr-seg" data-slide="">
                              {L(v.c?.formats).map((f, $i) => (
                                <Fragment key={$i}>
                                  <button type="button" role="radio" aria-checked={f?.on} onClick={f?.go} className="cr-segb">
                                    {I(f?.label)}
                                  </button>
                                </Fragment>
                              ))}
                            </div>
                            {"\n                "}
                          </div>
                          {"\n              "}
                        </div>
                        {"\n              "}
                        <div className="cr-field">
                          {"\n                "}
                          <label htmlFor="cr-credit" className="cr-label">
                            {"Original link "}
                            <span className="cr-mute">
                              {"(optional)"}
                            </span>
                          </label>
                          {"\n                "}
                          <input id="cr-credit" value={VAL(v.c?.credit)} onChange={v.c?.onCredit} placeholder="Where the full piece lives, to credit the work" className="cr-input cr-bare" inputMode="url" />
                          {"\n              "}
                        </div>
                        <div className="cr-field">
                          <label htmlFor="cr-cname" className="cr-label">
                            {"Credit the original creator "}
                            <span className="cr-mute">{"(optional)"}</span>
                          </label>
                          <input id="cr-cname" value={VAL(v.c?.creditName)} onChange={v.c?.onCreditName} maxLength="80" placeholder="Who made the original, if it isn’t you" className="cr-input cr-bare" />
                        </div>
                        <label className={`cr-field ${S(v.c?.rightsBad)}`} style={css("flex-direction:row;align-items:flex-start;gap:12px;cursor:pointer")}>
                          <input type="checkbox" checked={CHK(v.c?.rights)} onChange={v.c?.onRights} style={css("flex:none;width:18px;height:18px;margin:2px 0 0;accent-color:var(--cr-tx);cursor:pointer")} />
                          <span className="cr-small" style={css("line-height:1.55;color:var(--cr-soft)")}>{"I made this edit or have the right to share it, and I’ve credited the original work where it’s due."}</span>
                        </label>
                        {"\n              "}
                        <p className="cr-mute cr-small" style={css("margin:4px 2px 0")}>
                          {I(v.c?.hint)}
                        </p>
                        {"\n            "}
                      </form>
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </section>
                  {"\n      "}
                </div>
                {"\n    "}
                </>
              ) : null}
              {"\n    "}
              {v.isSaved ? (
                <>
                {"\n      "}
                <div className="sv sv2">
                  {"\n        "}
                  <aside className="sv-side">
                    {"\n          "}
                    <div className="sv-sidehd">
                      <h1 className="sv-h1">
                        {"Saved"}
                      </h1>
                      <p className="sv-mute sv-sub">
                        {I(v.v?.sub)}
                      </p>
                    </div>
                    {"\n          "}
                    <nav aria-label="Boards" className="sv-boards" data-slide="">
                      {"\n          "}
                      {L(v.v?.boards).map((b, $i) => (
                        <Fragment key={$i}>
                          <button type="button" onClick={b?.go} aria-pressed={b?.on} className="sv-board">
                            {"\n            "}
                            <span className={`sv-cover ${S(b?.coverCls)}`}>
                              {"\n              "}
                              <span className="sv-c1" style={css(`background:${S(b?.c1)}`)} />
                              <span className="sv-c2" style={css(`background:${S(b?.c2)}`)} />
                              <span className="sv-c3" style={css(`background:${S(b?.c3)}`)} />
                              {"\n              "}
                              {b?.empty ? (
                                <>
                                <span className="sv-cempty sv-mute">
                                  {"Empty"}
                                </span>
                                </>
                              ) : null}
                              {"\n            "}
                            </span>
                            {"\n            "}
                            <span className="sv-btxt">
                              <span className="sv-bname">
                                {I(b?.name)}
                              </span>
                              <span className="sv-mute sv-small">
                                {I(b?.count)}
                              </span>
                            </span>
                            {"\n          "}
                          </button>
                        </Fragment>
                      ))}
                      {"\n          "}
                    </nav>
                    {"\n          "}
                    {v.v?.adding ? (
                      <>
                      {"\n            "}
                      <form onSubmit={v.v?.addBoard} className="sv-newform">
                        <label htmlFor="sv-bn" className="sv-vh">
                          {"Board name"}
                        </label>
                        <input id="sv-bn" ref={v.v?.focusRef} value={VAL(v.v?.bName)} onChange={v.v?.onBName} onKeyDown={v.v?.bKey} maxLength="40" placeholder="Name your board" className="sv-input" />
                        <span className="sv-formacts">
                          <button className="sv-btn sv-btn-main">
                            {"Create"}
                          </button>
                          <button type="button" onClick={v.v?.cancelBoard} className="sv-btn sv-btn-ghost">
                            {"Cancel"}
                          </button>
                        </span>
                      </form>
                      {"\n          "}
                      </>
                    ) : null}
                    {"\n          "}
                    {v.v?.notAdding ? (
                      <>
                      <button type="button" onClick={v.v?.startBoard} className="sv-btn sv-newb">
                        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                          <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                        </svg>
                        {"New board"}
                      </button>
                      </>
                    ) : null}
                    {"\n        "}
                  </aside>
                  {"\n        "}
                  <section className="sv-main" aria-labelledby="sv-title">
                    {"\n        "}
                    <div className="sv-bar">
                      {"\n          "}
                      <div className="sv-bt">
                        <h2 id="sv-title" className="sv-h2">
                          {I(v.v?.title)}
                        </h2>
                        <span className="sv-mute sv-count">
                          {I(v.v?.shown)}
                        </span>
                      </div>
                      {"\n          "}
                      <div role="radiogroup" aria-label="Sort" className="sv-seg" data-slide="">
                        {L(v.v?.sorts).map((o, $i) => (
                          <Fragment key={$i}>
                            <button type="button" role="radio" aria-checked={o?.on} onClick={o?.go} className="sv-segb">
                              {I(o?.label)}
                            </button>
                          </Fragment>
                        ))}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    {v.v?.none ? (
                      <>
                      {"\n          "}
                      <div className="sv-empty">
                        {"\n            "}
                        <h3 className="sv-h3">
                          {I(v.v?.emptyHead)}
                        </h3>
                        {"\n            "}
                        <p className="sv-mute" style={css("margin:0;max-width:40ch")}>
                          {I(v.v?.emptyText)}
                        </p>
                        {"\n            "}
                        <button type="button" onClick={v.v?.browse} className="sv-btn sv-btn-main">
                          {"Browse edits"}
                        </button>
                        {"\n          "}
                      </div>
                      {"\n        "}
                      </>
                    ) : null}
                    {"\n\n        "}
                    <ul className="sv-grid" key={v.v?.gridKey}>
                      {"\n          "}
                      {L(v.v?.items).map((it, $i) => (
                        <Fragment key={$i}>
                          <li className="sv-item" style={css(`--d:${S(it?.dl)}`)}>
                            {"\n            "}
                            <div className="sv-thumb" style={css(`aspect-ratio:${S(it?.ratio)}`)}>
                              {"\n              "}
                              <button type="button" onClick={it?.open} aria-label={`Open ${S(it?.title)}`} className="sv-open">
                                <span className="sv-poster" style={css(`background:${S(it?.bg)}`)} />
                                {it?.hasTxt ? (
                                  <>
                                  <span className="sv-ptxt" style={css(`font-family:${S(it?.tf)};font-size:${S(it?.tsS)};font-weight:${S(it?.tw)};font-style:${S(it?.ti)};letter-spacing:${S(it?.tl)};color:${S(it?.tc)}`)}>
                                    {I(it?.txt)}
                                  </span>
                                  </>
                                ) : null}
                              </button>
                              {"\n              "}
                              <span className="sv-dur">
                                {I(it?.dur)}
                              </span>
                              {"\n              "}
                              <div className="sv-tools">
                                {"\n                "}
                                <label className="sv-vh" htmlFor={it?.selId}>
                                  {"Board for "}{I(it?.title)}
                                </label>
                                {"\n                "}
                                <select id={it?.selId} value={VAL(it?.board)} onChange={it?.move} className="sv-sel">
                                  <option value="">
                                    {"No board"}
                                  </option>
                                  {L(v.v?.boardOpts).map((o, $i) => (
                                    <Fragment key={$i}>
                                      <option value={VAL(o?.v)}>
                                        {S(o?.v)}
                                      </option>
                                    </Fragment>
                                  ))}
                                </select>
                                {"\n                "}
                                <button type="button" onClick={it?.unsave} aria-label={`Remove ${S(it?.title)} from saved`} title="Remove from saved" className="sv-rm">
                                  <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
                                    <path d="M7 4h10v16l-5-3.6L7 20z" fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                                  </svg>
                                </button>
                                {"\n              "}
                              </div>
                              {"\n            "}
                            </div>
                            {"\n            "}
                            <button type="button" onClick={it?.open} className="sv-meta" tabIndex="-1" aria-hidden="true">
                              <span className="sv-title">
                                {I(it?.title)}
                              </span>
                            </button>
                            {"\n            "}
                            <span className="sv-tq">
                              {I(it?.tech)}
                            </span>
                            {"\n          "}
                          </li>
                        </Fragment>
                      ))}
                      {"\n        "}
                    </ul>
                    {"\n        "}
                  </section>
                  {"\n        "}
                  {v.v?.hasUndo ? (
                    <>
                    <div role="status" className="sv-undo">
                      {"Removed “"}{I(v.v?.undoTitle)}{"”"}
                      <button type="button" onClick={v.v?.undo} className="sv-undob">
                        {"Undo"}
                      </button>
                    </div>
                    </>
                  ) : null}
                  {"\n      "}
                </div>
                {"\n    "}
                </>
              ) : null}
              {"\n  "}
            </main>
            {"\n\n  "}
            {v.isGal ? (
              <>
              {"\n    "}
              <div className="gx" role="region" aria-label="Galaxy view of edits">
                {"\n      "}
                <svg width="0" height="0" aria-hidden="true" style={css("position:absolute")}>
                  <defs>
                    <filter id="gx-goo">
                      <feGaussianBlur in="SourceGraphic" stdDeviation="12" result="b" />
                      <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10" />
                    </filter>
                  </defs>
                </svg>
                {"\n      "}
                <div ref={v.g?.stageRef} tabIndex="0" aria-label={v.g?.stageLabel} aria-describedby="gx-help" className="gx-stage" />
                {"\n      "}
                <div className="gx-top">
                  {"\n        "}
                  <button type="button" onClick={v.g?.close} aria-label="uvusta, back to the showcase" title="Back to the showcase" className="gx-logo">
                    <img src="/assets/uvusta-owl.png" alt="" style={css("display:block;height:26px;width:auto")} />
                  </button>
                  {"\n        "}
                  <div role="radiogroup" aria-label="Show" className="gx-seg" data-slide="">
                    {L(v.g?.filters).map((f, $i) => (
                      <Fragment key={$i}>
                        <button type="button" role="radio" aria-checked={f?.on} onClick={f?.go} className="gx-segb">
                          {I(f?.label)}
                        </button>
                      </Fragment>
                    ))}
                  </div>
                  {"\n        "}
                  <span className="gx-count">
                    {I(v.g?.count)}
                  </span>
                  {"\n      "}
                </div>
                {"\n      "}
                <div role="radiogroup" aria-label="Layout" className="gx-modes" data-slide="">
                  {L(v.g?.modes).map((m, $i) => (
                    <Fragment key={$i}>
                      <button type="button" role="radio" aria-checked={m?.on} aria-label={m?.label} title={m?.label} onClick={m?.go} className="gx-mode">
                        <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
                          <path d={m?.d} fill={m?.fill} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <span>
                          {I(m?.label)}
                        </span>
                      </button>
                    </Fragment>
                  ))}
                </div>
                {"\n      "}
                <div className="gx-zoom">
                  <button type="button" onClick={v.g?.zoomOut} aria-label="Zoom out" className="gx-zb">
                    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                      <path d="M3.5 8h9" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                    </svg>
                  </button>
                  <button type="button" onClick={v.g?.zoomIn} aria-label="Zoom in" className="gx-zb">
                    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                      <path d="M3.5 8h9M8 3.5v9" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                    </svg>
                  </button>
                </div>
                {"\n      "}
                <p id="gx-help" key={v.g?.helpKey} className="gx-help">
                  {I(v.g?.help)}
                </p>
                {"\n    "}
              </div>
              {"\n  "}
              </>
            ) : null}
            {"\n  "}
            {v.ptOn ? (
              <>
              <div aria-hidden="true" className={`pt ${S(v.ptCls)}`}>
                <span className="pt-mark">
                  <svg className="pt-owl" viewBox="0 0 500 233" aria-hidden="true">
                    <g className="pt-brow">
                      <path className="pt-p" pathLength="1" d="M7.0 7.0C7.0 7.0 7.3 11.7 9.0 15.0C11.5 20.0 18.2 31.5 22.0 37.0C25.8 42.5 27.8 44.3 32.0 48.0C36.2 51.7 42.8 56.3 47.0 59.0C51.2 61.7 52.3 62.1 57.0 64.0C62.0 66.0 72.3 69.7 77.0 71.0C80.5 72.0 82.2 71.3 85.0 72.0C87.8 72.7 89.8 74.2 94.0 75.0C100.8 76.3 117.3 78.2 126.0 80.0C134.7 81.8 141.2 84.3 146.0 86.0C150.2 87.4 151.2 87.8 155.0 90.0C159.3 92.5 166.2 96.3 172.0 101.0C177.8 105.7 184.3 111.8 190.0 118.0C195.7 124.2 199.3 128.7 206.0 138.0C212.7 147.3 222.7 162.0 230.0 174.0C237.3 186.0 250.0 210.0 250.0 210.0C250.0 210.0 259.2 191.0 265.0 181.0C270.8 171.0 278.0 160.0 285.0 150.0C292.0 140.0 300.3 128.8 307.0 121.0C313.7 113.2 319.7 107.7 325.0 103.0C330.3 98.3 333.8 96.0 339.0 93.0C344.2 90.0 349.5 87.3 356.0 85.0C362.5 82.7 372.7 80.2 378.0 79.0C382.4 78.0 383.6 78.8 388.0 78.0C395.3 76.7 413.3 73.2 422.0 71.0C430.3 68.9 435.0 67.0 440.0 65.0C445.0 63.0 448.5 61.0 452.0 59.0C455.5 57.0 457.3 56.0 461.0 53.0C464.7 50.0 470.2 45.3 474.0 41.0C477.8 36.7 481.0 32.2 484.0 27.0C487.0 21.8 490.7 13.3 492.0 10.0C492.5 8.7 492.0 7.0 492.0 7.0C492.0 7.0 491.4 6.7 491.0 7.0C489.5 8.2 486.8 11.3 483.0 14.0C479.2 16.7 474.5 20.0 468.0 23.0C461.5 26.0 450.5 30.0 444.0 32.0C437.5 34.0 432.7 34.5 429.0 35.0C425.9 35.4 422.0 35.0 422.0 35.0C422.0 35.0 421.6 35.9 421.0 36.0C415.3 36.5 393.7 37.5 388.0 38.0C387.4 38.1 387.6 38.9 387.0 39.0C383.0 39.5 371.8 39.7 364.0 41.0C356.2 42.3 347.3 44.5 340.0 47.0C332.7 49.5 326.3 52.5 320.0 56.0C313.7 59.5 308.2 63.0 302.0 68.0C295.8 73.0 289.5 78.7 283.0 86.0C276.5 93.3 268.0 104.8 263.0 112.0C258.0 119.2 255.3 125.7 253.0 129.0C251.7 130.8 249.0 132.0 249.0 132.0C249.0 132.0 236.0 111.3 230.0 103.0C224.0 94.7 218.3 87.8 213.0 82.0C207.7 76.2 202.8 72.0 198.0 68.0C193.2 64.0 189.8 61.3 184.0 58.0C178.2 54.7 169.3 50.5 163.0 48.0C156.7 45.5 152.7 44.3 146.0 43.0C139.3 41.7 127.0 40.7 123.0 40.0C122.4 39.9 122.6 39.1 122.0 39.0C113.2 38.2 82.3 36.5 70.0 35.0C59.9 33.8 55.5 32.5 48.0 30.0C40.5 27.5 31.8 23.8 25.0 20.0C18.2 16.2 7.0 7.0 7.0 7.0Z" />
                    </g>
                    <g className="pt-cheek">
                      <path className="pt-p" pathLength="1" d="M26.0 71.0C26.0 71.0 25.3 125.5 26.0 140.0C26.4 148.3 29.0 154.5 30.0 158.0C30.4 159.6 31.5 159.7 32.0 161.0C32.5 162.3 32.0 163.9 33.0 166.0C34.8 169.8 38.2 177.7 43.0 184.0C47.8 190.3 57.2 199.5 62.0 204.0C66.0 207.7 67.7 208.5 72.0 211.0C76.3 213.5 83.3 217.0 88.0 219.0C92.7 221.0 96.3 222.2 100.0 223.0C103.7 223.8 108.2 223.7 110.0 224.0C110.6 224.1 110.4 224.9 111.0 225.0C114.8 225.3 133.0 226.0 133.0 226.0C133.0 226.0 133.4 225.1 134.0 225.0C137.0 224.5 145.8 224.2 151.0 223.0C156.2 221.8 159.7 220.5 165.0 218.0C170.3 215.5 178.7 210.7 183.0 208.0C186.8 205.6 187.8 205.2 191.0 202.0C195.7 197.3 211.0 180.0 211.0 180.0C211.0 180.0 211.2 176.9 210.0 175.0C206.7 169.8 191.0 149.0 191.0 149.0C191.0 149.0 189.6 149.2 189.0 150.0C187.8 151.5 186.9 154.9 184.0 158.0C180.7 161.7 174.2 168.2 169.0 172.0C163.8 175.8 157.2 179.0 153.0 181.0C149.2 182.8 147.3 183.3 144.0 184.0C140.7 184.7 135.0 184.7 133.0 185.0C132.4 185.1 132.0 186.0 132.0 186.0C132.0 186.0 123.7 186.3 120.0 186.0C116.3 185.7 114.0 185.3 110.0 184.0C106.0 182.7 99.3 179.7 96.0 178.0C93.1 176.5 92.4 176.2 90.0 174.0C86.8 171.0 80.3 165.0 77.0 160.0C73.7 155.0 71.3 148.5 70.0 144.0C68.7 139.5 69.3 135.0 69.0 133.0C68.9 132.4 68.0 132.0 68.0 132.0C68.0 132.0 68.0 124.0 68.0 124.0C68.0 124.0 69.0 123.0 69.0 123.0C69.0 123.0 68.0 121.4 68.0 120.0C67.8 114.3 68.0 89.0 68.0 89.0C68.0 89.0 51.3 83.8 45.0 81.0C38.7 78.2 33.2 73.7 30.0 72.0C28.4 71.1 26.0 71.0 26.0 71.0Z" />
                      <path className="pt-p" pathLength="1" d="M473.0 71.0C473.0 71.0 461.0 78.0 454.0 81.0C447.0 84.0 431.0 89.0 431.0 89.0C431.0 89.0 431.0 100.0 431.0 100.0C431.0 100.0 430.0 101.0 430.0 101.0C430.0 101.0 430.0 108.0 430.0 108.0C430.0 108.0 431.0 109.0 431.0 109.0C431.0 109.0 430.0 123.5 430.0 127.0C430.0 128.4 431.0 130.0 431.0 130.0C431.0 130.0 430.1 130.4 430.0 131.0C429.7 133.3 430.2 139.5 429.0 144.0C427.8 148.5 424.8 154.5 423.0 158.0C421.2 161.4 420.2 162.5 418.0 165.0C415.8 167.5 412.5 170.8 410.0 173.0C407.5 175.2 406.4 176.2 403.0 178.0C399.5 179.8 393.2 182.8 389.0 184.0C384.8 185.2 380.0 184.7 378.0 185.0C377.4 185.1 377.0 186.0 377.0 186.0C377.0 186.0 370.2 186.5 366.0 186.0C361.8 185.5 356.3 184.3 352.0 183.0C347.7 181.7 344.0 180.2 340.0 178.0C336.0 175.8 332.2 173.5 328.0 170.0C323.8 166.5 318.2 160.7 315.0 157.0C311.8 153.3 309.0 148.0 309.0 148.0C309.0 148.0 293.5 169.0 290.0 174.0C288.8 175.6 288.0 178.0 288.0 178.0C288.0 178.0 288.2 179.8 289.0 181.0C290.7 183.3 294.8 188.5 298.0 192.0C301.2 195.5 305.0 199.3 308.0 202.0C311.0 204.7 312.2 205.5 316.0 208.0C319.8 210.5 325.0 214.3 331.0 217.0C337.0 219.7 346.3 222.7 352.0 224.0C357.7 225.3 362.7 224.7 365.0 225.0C365.6 225.1 366.0 226.0 366.0 226.0C366.0 226.0 383.5 225.5 389.0 225.0C393.6 224.6 394.6 224.5 399.0 223.0C404.5 221.2 415.7 217.2 422.0 214.0C428.3 210.8 432.5 207.5 437.0 204.0C441.5 200.5 445.2 197.3 449.0 193.0C452.8 188.7 457.0 182.8 460.0 178.0C463.0 173.2 465.2 168.3 467.0 164.0C468.8 159.7 470.2 155.7 471.0 152.0C471.8 148.3 471.7 143.8 472.0 142.0C472.1 141.4 473.0 141.0 473.0 141.0C473.0 141.0 473.0 71.0 473.0 71.0Z" />
                    </g>
                    <g className="pt-eyes">
                      <path className="pt-p" pathLength="1" fillRule="evenodd" d="M116.1 131.7a19.6 19.6 0 1 0 39.2 0a19.6 19.6 0 1 0 -39.2 0ZM119.8 123.0a4.7 4.7 0 1 0 9.4 0a4.7 4.7 0 1 0 -9.4 0Z" />
                      <path className="pt-p" pathLength="1" fillRule="evenodd" d="M343.8 131.6a19.6 19.6 0 1 0 39.2 0a19.6 19.6 0 1 0 -39.2 0ZM345.6 123.5a5.4 5.4 0 1 0 10.8 0a5.4 5.4 0 1 0 -10.8 0Z" />
                    </g>
                  </svg>
                </span>
              </div>
              </>
            ) : null}
            {"\n  "}
            {v.setOpen ? (
              <>
              {"\n    "}
              <div className="st-scrim" onClick={v.closeSettings} aria-hidden="true" />
              {"\n    "}
              <div role="dialog" aria-modal="true" aria-labelledby="st-h" onKeyDown={v.setKey} className="st">
                {"\n      "}
                <div className="st-head">
                  <h2 id="st-h" className="st-h">
                    {"Settings"}
                  </h2>
                  <button type="button" onClick={v.closeSettings} aria-label="Close settings" className="st-x">
                    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                      <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                    </svg>
                  </button>
                </div>
                {"\n      "}
                <AccountSection {...v.account} />
                <section aria-labelledby="st-ap" className="st-sec">
                  {"\n        "}
                  <h3 id="st-ap" className="st-h3">
                    {"Appearance"}
                  </h3>
                  {"\n        "}
                  <div role="radiogroup" aria-labelledby="st-ap" className="st-themes" data-slide="">
                    {"\n          "}
                    {L(v.themes).map((t, $i) => (
                      <Fragment key={$i}>
                        <button type="button" role="radio" aria-checked={t?.on} onClick={t?.go} ref={t?.ref} className="st-theme">
                          {"\n            "}
                          <span className={`st-prev st-prev-${S(t?.key)}`} aria-hidden="true">
                            <span className="st-pbar" />
                            <span className="st-pcard" />
                            <span className="st-pcard" />
                            <span className="st-pcard" />
                          </span>
                          {"\n            "}
                          <span className="st-tl">
                            {I(t?.label)}
                          </span>
                          {"\n          "}
                        </button>
                      </Fragment>
                    ))}
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <p className="st-note">
                    {I(v.themeNote)}
                  </p>
                  {"\n      "}
                </section>
                {"\n      "}
                <section aria-labelledby="st-mo" className="st-sec">
                  {"\n        "}
                  <h3 id="st-mo" className="st-h3">
                    {"Motion"}
                  </h3>
                  {"\n        "}
                  <div className="st-row">
                    {"\n          "}
                    <span className="st-rt">
                      <span className="st-rl" id="st-pt">
                        {"Page transitions"}
                      </span>
                      <span className="st-note" style={css("margin:0")}>
                        {"The owl cover that slides between pages"}
                      </span>
                    </span>
                    {"\n          "}
                    <button type="button" role="switch" aria-checked={v.ptOnTxt} aria-labelledby="st-pt" onClick={v.togglePt} className="st-sw">
                      <span className="st-knob" />
                    </button>
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <div className="st-row">
                    {"\n          "}
                    <span className="st-rt">
                      <span className="st-rl">
                        {"Welcome intro"}
                      </span>
                      <span className="st-note" style={css("margin:0")}>
                        {"Watch the opening and onboarding again"}
                      </span>
                    </span>
                    {"\n          "}
                    <button type="button" onClick={v.replayIntro} className="st-replay">
                      {"Replay"}
                    </button>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </section>
                {"\n    "}
              </div>
              {"\n  "}
              </>
            ) : null}
            {"\n  "}
            {v.signIn ? <SignInDialog {...v.signIn} /> : null}
            {v.hasToast ? (
              <>
              <div role="status" className="cr-toast" key={v.toastKey}>
                {I(v.toast)}
              </div>
              </>
            ) : null}
            {"\n  "}
            {v.fShow ? (
              <>
              {"\n    "}
              <div onClick={v.closeFilter} aria-hidden="true" className={`uv-fade ${S(v.fAnim)}`} style={css("position:fixed;inset:0;z-index:60;background:rgba(4,4,6,.62);backdrop-filter:blur(6px)")} />
              {"\n    "}
              <div role="dialog" aria-modal="true" aria-label="Browse and filter" onKeyDown={v.filterKey} className={`uv-pop ${S(v.fAnim)}`} style={css("position:fixed;left:50%;top:50%;z-index:61;--tx:-50%;width:min(1060px,94vw);height:min(660px,86vh);margin-top:calc(min(660px,86vh) / -2);display:flex;flex-direction:column;border-radius:28px;background:var(--u-sf);border:1px solid rgba(var(--u-ink),.07);box-shadow:0 60px 120px -40px rgba(0,0,0,.95);overflow:hidden;transform-origin:50% 30%")}>
                {"\n      "}
                <div style={css("flex:none;display:flex;align-items:center;gap:12px;padding:20px 24px 12px 32px")}>
                  {"\n        "}
                  <input ref={v.fFocus} value={VAL(v.fq)} onChange={v.onFq} onKeyDown={v.fqKey} aria-label="Search uvusta" placeholder="Search uvusta…" style={css("flex:1;min-width:0;height:40px;border:0;background:transparent;color:var(--u-tx);font-size:20px;font-weight:500;outline:none;caret-color:var(--u-ac)")} />
                  {"\n        "}
                  {L(v.fFormats).map((ff, $i) => (
                    <Fragment key={$i}>
                      <button onClick={ff?.go} aria-label={ff?.label} title={ff?.label} className="uv-ghost" style={css("width:40px;height:40px;padding:0;border:0;border-radius:12px;background:transparent;color:var(--u-tx2);display:grid;place-items:center;cursor:pointer")}>
                        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                          <path d={ff?.d} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                    </Fragment>
                  ))}
                  {"\n      "}
                </div>
                {"\n      "}
                <div style={css("flex:1;min-height:0;display:flex")}>
                  {"\n        "}
                  <nav aria-label="Browse sections" data-slide="" className="sl-fnav" style={css("flex:none;width:300px;display:flex;flex-direction:column;gap:4px;padding:12px 16px 24px 24px")}>
                    {"\n          "}
                    {L(v.fNav).map((fn, $i) => (
                      <Fragment key={$i}>
                        <button onClick={fn?.pick} aria-current={fn?.cur} className="uv-pi uv-fnav" style={css(`display:flex;align-items:center;gap:14px;height:48px;padding:0 16px;border:0;border-radius:14px;background:transparent;color:var(--u-tx);font-size:19px;font-weight:600;text-align:left;cursor:pointer;animation-delay:${S(fn?.dl)};transition:background .2s ease`)}>
                          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" style={css("flex:none")}>
                            <path d={fn?.d} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                          {I(fn?.label)}
                        </button>
                      </Fragment>
                    ))}
                    {"\n        "}
                  </nav>
                  {"\n        "}
                  <div style={css("flex:1;min-width:0;overflow-y:auto;padding:12px 24px 32px 8px")}>
                    {"\n          "}
                    {v.fTrending ? (
                      <>
                      {"\n            "}
                      <div style={css("display:flex;gap:12px;flex-wrap:wrap;margin-bottom:28px")}>
                        {"\n              "}
                        {L(v.fEditors).map((fe, $i) => (
                          <Fragment key={$i}>
                            <button onClick={fe?.go} aria-label={`Edits by ${S(fe?.by)}`} title={fe?.by} className="uv-pi uv-fcard" style={css(`position:relative;width:80px;height:80px;padding:0;border:0;border-radius:22px;overflow:hidden;background:${S(fe?.bg)};color:${S(fe?.tc)};display:grid;place-items:center;font-size:22px;font-weight:600;cursor:pointer;animation-delay:${S(fe?.dl)}`)}>
                              {I(fe?.ini)}
                            </button>
                          </Fragment>
                        ))}
                        {"\n            "}
                      </div>
                      {"\n          "}
                      </>
                    ) : null}
                    {"\n          "}
                    {L(v.fSections).map((fs, $i) => (
                      <Fragment key={$i}>
                        {"\n            "}
                        <section aria-label={fs?.label} style={css("display:flex;flex-direction:column;gap:14px;margin-bottom:28px")}>
                          {"\n              "}
                          <h2 style={css("margin:0;font-size:17px;font-weight:600;color:var(--u-mu)")}>
                            {I(fs?.label)}
                          </h2>
                          {"\n              "}
                          <div style={css("display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:156px;gap:12px")}>
                            {"\n                "}
                            {L(fs?.cards).map((fc, $i) => (
                              <Fragment key={$i}>
                                {"\n                  "}
                                <button onClick={fc?.go} className="uv-pi uv-fcard" style={css(`position:relative;grid-column:span ${S(fc?.span)};padding:16px;border:0;border-radius:22px;overflow:hidden;background:var(--u-sf3);color:var(--u-tx);text-align:left;font-size:20px;font-weight:600;letter-spacing:-.01em;cursor:pointer;animation-delay:${S(fc?.dl)}`)}>
                                  {"\n                    "}
                                  <span style={css("position:relative;z-index:2")}>
                                    {I(fc?.label)}
                                  </span>
                                  {"\n                    "}
                                  <span aria-hidden="true" style={css("position:absolute;right:16px;bottom:-10px;display:flex;align-items:flex-end")}>
                                    {"\n                      "}
                                    {L(fc?.thumbs).map((th, $i) => (
                                      <Fragment key={$i}>
                                        <span className="uv-fth" style={css(`position:relative;width:58px;height:96px;margin-left:-14px;border-radius:9px;overflow:hidden;background:${S(th?.bg)};box-shadow:0 8px 18px -6px rgba(0,0,0,.7);display:grid;place-items:center;font-family:${S(th?.tf)};font-size:${S(th?.ts)};font-weight:${S(th?.tw)};font-style:${S(th?.ti)};color:${S(th?.tc)};line-height:.95;text-align:center;white-space:pre-line;transform:translateY(${S(th?.y)})`)}>
                                          {I(th?.txt)}
                                        </span>
                                      </Fragment>
                                    ))}
                                    {"\n                    "}
                                  </span>
                                  {"\n                  "}
                                </button>
                                {"\n                "}
                              </Fragment>
                            ))}
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </section>
                        {"\n          "}
                      </Fragment>
                    ))}
                    {"\n          "}
                    {v.fEmpty ? (
                      <>
                      <p style={css("margin:40px 0;text-align:center;font-size:15px;color:var(--u-mu)")}>
                        {"Nothing matches “"}{I(v.fq)}{"”. Press Enter to search every edit."}
                      </p>
                      </>
                    ) : null}
                    {"\n        "}
                  </div>
                  {"\n      "}
                </div>
                {"\n    "}
              </div>
              {"\n  "}
              </>
            ) : null}
            {"\n  "}
            <div aria-hidden="true" style={css("position:fixed;inset:0;z-index:70;pointer-events:none;overflow:hidden")}>
              {"\n    "}
              {L(v.drops).map((dp, $i) => (
                <Fragment key={$i}>
                  {"\n      "}
                  <span className="uv-dx" style={css(`position:absolute;left:${S(dp?.x)};top:${S(dp?.y)};--dx:${S(dp?.dx)};--dur:${S(dp?.dur)}`)}>
                    <span className="uv-dy" style={css(`display:block;--r:${S(dp?.r)};--up:${S(dp?.up)};--dur:${S(dp?.dur)};margin:-30px 0 0 -30px`)}>
                      {"\n        "}
                      {dp?.poster ? (
                        <>
                        <span style={css(`display:block;width:54px;height:72px;border-radius:8px;background:${S(dp?.bg)};box-shadow:0 10px 24px -8px rgba(0,0,0,.8),inset 0 0 0 1px rgba(var(--u-ink),.12)`)} />
                        </>
                      ) : null}
                      {"\n        "}
                      {dp?.clap ? (
                        <>
                        <svg viewBox="0 0 64 56" width="64" height="56">
                          <rect x="4" y="20" width="56" height="32" rx="4" fill="#EDEDED" />
                          <g transform="rotate(-14 6 18)">
                            <rect x="4" y="7" width="56" height="11" rx="2" fill="var(--u-sf2)" stroke="#EDEDED" strokeWidth="1.5" />
                            <path d="M15 7l-6 11M27 7l-6 11M39 7l-6 11M51 7l-6 11" stroke="#EDEDED" strokeWidth="3" />
                          </g>
                          <rect x="10" y="28" width="22" height="3" rx="1.5" fill="var(--u-mu)" />
                          <rect x="10" y="36" width="36" height="3" rx="1.5" fill="var(--u-mu)" />
                          <rect x="10" y="44" width="16" height="3" rx="1.5" fill="var(--u-mu)" />
                        </svg>
                        </>
                      ) : null}
                      {"\n        "}
                      {dp?.reel ? (
                        <>
                        <svg viewBox="0 0 60 60" width="58" height="58">
                          <circle cx="30" cy="30" r="27" fill="var(--u-sf3)" stroke="var(--u-tx2)" strokeWidth="2" />
                          <circle cx="30" cy="14" r="6" fill="var(--u-bg)" />
                          <circle cx="45" cy="25" r="6" fill="var(--u-bg)" />
                          <circle cx="39" cy="43" r="6" fill="var(--u-bg)" />
                          <circle cx="21" cy="43" r="6" fill="var(--u-bg)" />
                          <circle cx="15" cy="25" r="6" fill="var(--u-bg)" />
                          <circle cx="30" cy="30" r="3.5" fill="var(--u-tx2)" />
                        </svg>
                        </>
                      ) : null}
                      {"\n        "}
                      {dp?.play ? (
                        <>
                        <svg viewBox="0 0 72 44" width="72" height="44">
                          <rect x="1" y="1" width="70" height="42" rx="21" fill="var(--u-tx)" />
                          <path d="M30 13v18l15-9z" fill="var(--u-bg)" />
                        </svg>
                        </>
                      ) : null}
                      {"\n        "}
                      {dp?.strip ? (
                        <>
                        <svg viewBox="0 0 100 36" width="100" height="36">
                          <rect x="0" y="0" width="100" height="36" rx="4" fill="var(--u-sf2)" />
                          <rect x="6" y="8" width="26" height="20" rx="2" fill="#43207A" />
                          <rect x="37" y="8" width="26" height="20" rx="2" fill="#E0873A" />
                          <rect x="68" y="8" width="26" height="20" rx="2" fill="#1D8A8A" />
                          <path d="M6 3h4M18 3h4M30 3h4M42 3h4M54 3h4M66 3h4M78 3h4M90 3h4M6 33h4M18 33h4M30 33h4M42 33h4M54 33h4M66 33h4M78 33h4M90 33h4" stroke="var(--u-mu)" strokeWidth="2.5" strokeLinecap="round" />
                        </svg>
                        </>
                      ) : null}
                      {"\n      "}
                    </span>
                  </span>
                  {"\n    "}
                </Fragment>
              ))}
              {"\n  "}
            </div>
            {"\n  "}
            <div onMouseEnter={v.dockShow} aria-hidden="true" style={css("position:fixed;left:0;right:0;bottom:0;height:72px;z-index:39")} />
            {"\n  "}
            <span aria-hidden="true" className={`uv-hint ${S(v.hintCls)}`} style={css("position:fixed;left:50%;bottom:10px;z-index:39;width:44px;height:4px;margin-left:-22px;border-radius:4px;background:rgba(var(--u-ink),.22);pointer-events:none")} />
            {"\n  "}
            <nav aria-label="Main" onMouseEnter={v.dockShow} onMouseLeave={v.dockHide} className={`uv-dock ${S(v.dockCls)}`} style={css("position:fixed;left:50%;bottom:20px;z-index:40;display:flex;align-items:center;gap:4px;padding:8px;border:1px solid rgba(var(--u-ink),.08);border-radius:22px;background:rgba(23,23,26,.92);backdrop-filter:blur(16px);box-shadow:0 24px 60px -20px rgba(0,0,0,.9)")}>
              {"\n    "}
              {L(v.dock).map((dk, $i) => (
                <Fragment key={$i}>
                  {"\n      "}
                  {dk?.sep ? (
                    <>
                    <span style={css("width:1px;height:28px;margin:0 6px;background:rgba(var(--u-ink),.1)")} />
                    </>
                  ) : null}
                  {"\n      "}
                  {dk?.btn ? (
                    <>
                    <button onClick={dk?.go} aria-label={dk?.label} title={dk?.label} aria-current={dk?.cur} className="uv-ghost" style={css(`position:relative;width:48px;height:48px;padding:0;border:0;border-radius:14px;background:${S(dk?.bg)};color:${S(dk?.color)};display:grid;place-items:center;cursor:pointer`)}>
                      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                        <path d={dk?.d} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                    </>
                  ) : null}
                  {"\n    "}
                </Fragment>
              ))}
              {"\n  "}
            </nav>
            {"\n  "}
          </div>
          {"\n  "}
          </>
        ) : null}
        {"\n  "}
        {v.introOn ? (
          <>
          {"\n  "}
          <div role="dialog" aria-modal="true" aria-labelledby="oi-h" onClick={v.introFast} onWheel={v.introWheel} onTouchStart={v.introTs} onTouchMove={v.introTm} className={`oi ${S(v.introCls)}`}>
            {"\n  "}
            <div className="oi-stage">
              {"\n    "}
              <div aria-hidden="true" className="oi-film">
                <span className="oi-wash oi-w1" />
                <span className="oi-wash oi-w2" />
                <span className="oi-beam">
                  <i className="oi-cone" />
                  <i className="oi-cone oi-core" />
                </span>
                <span className="oi-glow" />
                <span className="oi-dust">
                  {L(v.introDust).map((dm, $i) => (
                    <Fragment key={$i}>
                      <i style={css(`--x:${S(dm?.x)};--s:${S(dm?.s)};--d:${S(dm?.d)};--dl:${S(dm?.dl)};--dx:${S(dm?.dx)}`)} />
                    </Fragment>
                  ))}
                </span>
                <svg className="oi-grain" width="100%" height="100%">
                  <filter id="oiGrainF">
                    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch" />
                    <feColorMatrix type="saturate" values="0" />
                  </filter>
                  <rect width="100%" height="100%" filter="url(#oiGrainF)" />
                </svg>
                <span className="oi-shade" />
              </div>
              {"\n    "}
              <div aria-hidden="true" className="oi-mark">
                {"\n      "}
                <svg viewBox="0 0 500 233" className="oi-owl">
                  <g className="oi-brow">
                    <path d="M7.0 7.0C7.0 7.0 7.3 11.7 9.0 15.0C11.5 20.0 18.2 31.5 22.0 37.0C25.8 42.5 27.8 44.3 32.0 48.0C36.2 51.7 42.8 56.3 47.0 59.0C51.2 61.7 52.3 62.1 57.0 64.0C62.0 66.0 72.3 69.7 77.0 71.0C80.5 72.0 82.2 71.3 85.0 72.0C87.8 72.7 89.8 74.2 94.0 75.0C100.8 76.3 117.3 78.2 126.0 80.0C134.7 81.8 141.2 84.3 146.0 86.0C150.2 87.4 151.2 87.8 155.0 90.0C159.3 92.5 166.2 96.3 172.0 101.0C177.8 105.7 184.3 111.8 190.0 118.0C195.7 124.2 199.3 128.7 206.0 138.0C212.7 147.3 222.7 162.0 230.0 174.0C237.3 186.0 250.0 210.0 250.0 210.0C250.0 210.0 259.2 191.0 265.0 181.0C270.8 171.0 278.0 160.0 285.0 150.0C292.0 140.0 300.3 128.8 307.0 121.0C313.7 113.2 319.7 107.7 325.0 103.0C330.3 98.3 333.8 96.0 339.0 93.0C344.2 90.0 349.5 87.3 356.0 85.0C362.5 82.7 372.7 80.2 378.0 79.0C382.4 78.0 383.6 78.8 388.0 78.0C395.3 76.7 413.3 73.2 422.0 71.0C430.3 68.9 435.0 67.0 440.0 65.0C445.0 63.0 448.5 61.0 452.0 59.0C455.5 57.0 457.3 56.0 461.0 53.0C464.7 50.0 470.2 45.3 474.0 41.0C477.8 36.7 481.0 32.2 484.0 27.0C487.0 21.8 490.7 13.3 492.0 10.0C492.5 8.7 492.0 7.0 492.0 7.0C492.0 7.0 491.4 6.7 491.0 7.0C489.5 8.2 486.8 11.3 483.0 14.0C479.2 16.7 474.5 20.0 468.0 23.0C461.5 26.0 450.5 30.0 444.0 32.0C437.5 34.0 432.7 34.5 429.0 35.0C425.9 35.4 422.0 35.0 422.0 35.0C422.0 35.0 421.6 35.9 421.0 36.0C415.3 36.5 393.7 37.5 388.0 38.0C387.4 38.1 387.6 38.9 387.0 39.0C383.0 39.5 371.8 39.7 364.0 41.0C356.2 42.3 347.3 44.5 340.0 47.0C332.7 49.5 326.3 52.5 320.0 56.0C313.7 59.5 308.2 63.0 302.0 68.0C295.8 73.0 289.5 78.7 283.0 86.0C276.5 93.3 268.0 104.8 263.0 112.0C258.0 119.2 255.3 125.7 253.0 129.0C251.7 130.8 249.0 132.0 249.0 132.0C249.0 132.0 236.0 111.3 230.0 103.0C224.0 94.7 218.3 87.8 213.0 82.0C207.7 76.2 202.8 72.0 198.0 68.0C193.2 64.0 189.8 61.3 184.0 58.0C178.2 54.7 169.3 50.5 163.0 48.0C156.7 45.5 152.7 44.3 146.0 43.0C139.3 41.7 127.0 40.7 123.0 40.0C122.4 39.9 122.6 39.1 122.0 39.0C113.2 38.2 82.3 36.5 70.0 35.0C59.9 33.8 55.5 32.5 48.0 30.0C40.5 27.5 31.8 23.8 25.0 20.0C18.2 16.2 7.0 7.0 7.0 7.0Z" />
                  </g>
                  <g className="oi-cheeks">
                    <path d="M26.0 71.0C26.0 71.0 25.3 125.5 26.0 140.0C26.4 148.3 29.0 154.5 30.0 158.0C30.4 159.6 31.5 159.7 32.0 161.0C32.5 162.3 32.0 163.9 33.0 166.0C34.8 169.8 38.2 177.7 43.0 184.0C47.8 190.3 57.2 199.5 62.0 204.0C66.0 207.7 67.7 208.5 72.0 211.0C76.3 213.5 83.3 217.0 88.0 219.0C92.7 221.0 96.3 222.2 100.0 223.0C103.7 223.8 108.2 223.7 110.0 224.0C110.6 224.1 110.4 224.9 111.0 225.0C114.8 225.3 133.0 226.0 133.0 226.0C133.0 226.0 133.4 225.1 134.0 225.0C137.0 224.5 145.8 224.2 151.0 223.0C156.2 221.8 159.7 220.5 165.0 218.0C170.3 215.5 178.7 210.7 183.0 208.0C186.8 205.6 187.8 205.2 191.0 202.0C195.7 197.3 211.0 180.0 211.0 180.0C211.0 180.0 211.2 176.9 210.0 175.0C206.7 169.8 191.0 149.0 191.0 149.0C191.0 149.0 189.6 149.2 189.0 150.0C187.8 151.5 186.9 154.9 184.0 158.0C180.7 161.7 174.2 168.2 169.0 172.0C163.8 175.8 157.2 179.0 153.0 181.0C149.2 182.8 147.3 183.3 144.0 184.0C140.7 184.7 135.0 184.7 133.0 185.0C132.4 185.1 132.0 186.0 132.0 186.0C132.0 186.0 123.7 186.3 120.0 186.0C116.3 185.7 114.0 185.3 110.0 184.0C106.0 182.7 99.3 179.7 96.0 178.0C93.1 176.5 92.4 176.2 90.0 174.0C86.8 171.0 80.3 165.0 77.0 160.0C73.7 155.0 71.3 148.5 70.0 144.0C68.7 139.5 69.3 135.0 69.0 133.0C68.9 132.4 68.0 132.0 68.0 132.0C68.0 132.0 68.0 124.0 68.0 124.0C68.0 124.0 69.0 123.0 69.0 123.0C69.0 123.0 68.0 121.4 68.0 120.0C67.8 114.3 68.0 89.0 68.0 89.0C68.0 89.0 51.3 83.8 45.0 81.0C38.7 78.2 33.2 73.7 30.0 72.0C28.4 71.1 26.0 71.0 26.0 71.0Z" />
                    <path d="M473.0 71.0C473.0 71.0 461.0 78.0 454.0 81.0C447.0 84.0 431.0 89.0 431.0 89.0C431.0 89.0 431.0 100.0 431.0 100.0C431.0 100.0 430.0 101.0 430.0 101.0C430.0 101.0 430.0 108.0 430.0 108.0C430.0 108.0 431.0 109.0 431.0 109.0C431.0 109.0 430.0 123.5 430.0 127.0C430.0 128.4 431.0 130.0 431.0 130.0C431.0 130.0 430.1 130.4 430.0 131.0C429.7 133.3 430.2 139.5 429.0 144.0C427.8 148.5 424.8 154.5 423.0 158.0C421.2 161.4 420.2 162.5 418.0 165.0C415.8 167.5 412.5 170.8 410.0 173.0C407.5 175.2 406.4 176.2 403.0 178.0C399.5 179.8 393.2 182.8 389.0 184.0C384.8 185.2 380.0 184.7 378.0 185.0C377.4 185.1 377.0 186.0 377.0 186.0C377.0 186.0 370.2 186.5 366.0 186.0C361.8 185.5 356.3 184.3 352.0 183.0C347.7 181.7 344.0 180.2 340.0 178.0C336.0 175.8 332.2 173.5 328.0 170.0C323.8 166.5 318.2 160.7 315.0 157.0C311.8 153.3 309.0 148.0 309.0 148.0C309.0 148.0 293.5 169.0 290.0 174.0C288.8 175.6 288.0 178.0 288.0 178.0C288.0 178.0 288.2 179.8 289.0 181.0C290.7 183.3 294.8 188.5 298.0 192.0C301.2 195.5 305.0 199.3 308.0 202.0C311.0 204.7 312.2 205.5 316.0 208.0C319.8 210.5 325.0 214.3 331.0 217.0C337.0 219.7 346.3 222.7 352.0 224.0C357.7 225.3 362.7 224.7 365.0 225.0C365.6 225.1 366.0 226.0 366.0 226.0C366.0 226.0 383.5 225.5 389.0 225.0C393.6 224.6 394.6 224.5 399.0 223.0C404.5 221.2 415.7 217.2 422.0 214.0C428.3 210.8 432.5 207.5 437.0 204.0C441.5 200.5 445.2 197.3 449.0 193.0C452.8 188.7 457.0 182.8 460.0 178.0C463.0 173.2 465.2 168.3 467.0 164.0C468.8 159.7 470.2 155.7 471.0 152.0C471.8 148.3 471.7 143.8 472.0 142.0C472.1 141.4 473.0 141.0 473.0 141.0C473.0 141.0 473.0 71.0 473.0 71.0Z" />
                  </g>
                </svg>
                {"\n      "}
                <span className="oi-dot oi-d1" />
                <span className="oi-dot oi-d2" />
                {"\n    "}
              </div>
              {"\n    "}
              <header className="oi-head">
                <span className="oi-kick">
                  {"Video edits, broken down"}
                </span>
                <span aria-hidden="true" className="oi-hlogo">
                  <svg viewBox="0 0 500 233">
                    <path d="M7.0 7.0C7.0 7.0 7.3 11.7 9.0 15.0C11.5 20.0 18.2 31.5 22.0 37.0C25.8 42.5 27.8 44.3 32.0 48.0C36.2 51.7 42.8 56.3 47.0 59.0C51.2 61.7 52.3 62.1 57.0 64.0C62.0 66.0 72.3 69.7 77.0 71.0C80.5 72.0 82.2 71.3 85.0 72.0C87.8 72.7 89.8 74.2 94.0 75.0C100.8 76.3 117.3 78.2 126.0 80.0C134.7 81.8 141.2 84.3 146.0 86.0C150.2 87.4 151.2 87.8 155.0 90.0C159.3 92.5 166.2 96.3 172.0 101.0C177.8 105.7 184.3 111.8 190.0 118.0C195.7 124.2 199.3 128.7 206.0 138.0C212.7 147.3 222.7 162.0 230.0 174.0C237.3 186.0 250.0 210.0 250.0 210.0C250.0 210.0 259.2 191.0 265.0 181.0C270.8 171.0 278.0 160.0 285.0 150.0C292.0 140.0 300.3 128.8 307.0 121.0C313.7 113.2 319.7 107.7 325.0 103.0C330.3 98.3 333.8 96.0 339.0 93.0C344.2 90.0 349.5 87.3 356.0 85.0C362.5 82.7 372.7 80.2 378.0 79.0C382.4 78.0 383.6 78.8 388.0 78.0C395.3 76.7 413.3 73.2 422.0 71.0C430.3 68.9 435.0 67.0 440.0 65.0C445.0 63.0 448.5 61.0 452.0 59.0C455.5 57.0 457.3 56.0 461.0 53.0C464.7 50.0 470.2 45.3 474.0 41.0C477.8 36.7 481.0 32.2 484.0 27.0C487.0 21.8 490.7 13.3 492.0 10.0C492.5 8.7 492.0 7.0 492.0 7.0C492.0 7.0 491.4 6.7 491.0 7.0C489.5 8.2 486.8 11.3 483.0 14.0C479.2 16.7 474.5 20.0 468.0 23.0C461.5 26.0 450.5 30.0 444.0 32.0C437.5 34.0 432.7 34.5 429.0 35.0C425.9 35.4 422.0 35.0 422.0 35.0C422.0 35.0 421.6 35.9 421.0 36.0C415.3 36.5 393.7 37.5 388.0 38.0C387.4 38.1 387.6 38.9 387.0 39.0C383.0 39.5 371.8 39.7 364.0 41.0C356.2 42.3 347.3 44.5 340.0 47.0C332.7 49.5 326.3 52.5 320.0 56.0C313.7 59.5 308.2 63.0 302.0 68.0C295.8 73.0 289.5 78.7 283.0 86.0C276.5 93.3 268.0 104.8 263.0 112.0C258.0 119.2 255.3 125.7 253.0 129.0C251.7 130.8 249.0 132.0 249.0 132.0C249.0 132.0 236.0 111.3 230.0 103.0C224.0 94.7 218.3 87.8 213.0 82.0C207.7 76.2 202.8 72.0 198.0 68.0C193.2 64.0 189.8 61.3 184.0 58.0C178.2 54.7 169.3 50.5 163.0 48.0C156.7 45.5 152.7 44.3 146.0 43.0C139.3 41.7 127.0 40.7 123.0 40.0C122.4 39.9 122.6 39.1 122.0 39.0C113.2 38.2 82.3 36.5 70.0 35.0C59.9 33.8 55.5 32.5 48.0 30.0C40.5 27.5 31.8 23.8 25.0 20.0C18.2 16.2 7.0 7.0 7.0 7.0Z" />
                    <path d="M26.0 71.0C26.0 71.0 25.3 125.5 26.0 140.0C26.4 148.3 29.0 154.5 30.0 158.0C30.4 159.6 31.5 159.7 32.0 161.0C32.5 162.3 32.0 163.9 33.0 166.0C34.8 169.8 38.2 177.7 43.0 184.0C47.8 190.3 57.2 199.5 62.0 204.0C66.0 207.7 67.7 208.5 72.0 211.0C76.3 213.5 83.3 217.0 88.0 219.0C92.7 221.0 96.3 222.2 100.0 223.0C103.7 223.8 108.2 223.7 110.0 224.0C110.6 224.1 110.4 224.9 111.0 225.0C114.8 225.3 133.0 226.0 133.0 226.0C133.0 226.0 133.4 225.1 134.0 225.0C137.0 224.5 145.8 224.2 151.0 223.0C156.2 221.8 159.7 220.5 165.0 218.0C170.3 215.5 178.7 210.7 183.0 208.0C186.8 205.6 187.8 205.2 191.0 202.0C195.7 197.3 211.0 180.0 211.0 180.0C211.0 180.0 211.2 176.9 210.0 175.0C206.7 169.8 191.0 149.0 191.0 149.0C191.0 149.0 189.6 149.2 189.0 150.0C187.8 151.5 186.9 154.9 184.0 158.0C180.7 161.7 174.2 168.2 169.0 172.0C163.8 175.8 157.2 179.0 153.0 181.0C149.2 182.8 147.3 183.3 144.0 184.0C140.7 184.7 135.0 184.7 133.0 185.0C132.4 185.1 132.0 186.0 132.0 186.0C132.0 186.0 123.7 186.3 120.0 186.0C116.3 185.7 114.0 185.3 110.0 184.0C106.0 182.7 99.3 179.7 96.0 178.0C93.1 176.5 92.4 176.2 90.0 174.0C86.8 171.0 80.3 165.0 77.0 160.0C73.7 155.0 71.3 148.5 70.0 144.0C68.7 139.5 69.3 135.0 69.0 133.0C68.9 132.4 68.0 132.0 68.0 132.0C68.0 132.0 68.0 124.0 68.0 124.0C68.0 124.0 69.0 123.0 69.0 123.0C69.0 123.0 68.0 121.4 68.0 120.0C67.8 114.3 68.0 89.0 68.0 89.0C68.0 89.0 51.3 83.8 45.0 81.0C38.7 78.2 33.2 73.7 30.0 72.0C28.4 71.1 26.0 71.0 26.0 71.0Z" />
                    <path d="M473.0 71.0C473.0 71.0 461.0 78.0 454.0 81.0C447.0 84.0 431.0 89.0 431.0 89.0C431.0 89.0 431.0 100.0 431.0 100.0C431.0 100.0 430.0 101.0 430.0 101.0C430.0 101.0 430.0 108.0 430.0 108.0C430.0 108.0 431.0 109.0 431.0 109.0C431.0 109.0 430.0 123.5 430.0 127.0C430.0 128.4 431.0 130.0 431.0 130.0C431.0 130.0 430.1 130.4 430.0 131.0C429.7 133.3 430.2 139.5 429.0 144.0C427.8 148.5 424.8 154.5 423.0 158.0C421.2 161.4 420.2 162.5 418.0 165.0C415.8 167.5 412.5 170.8 410.0 173.0C407.5 175.2 406.4 176.2 403.0 178.0C399.5 179.8 393.2 182.8 389.0 184.0C384.8 185.2 380.0 184.7 378.0 185.0C377.4 185.1 377.0 186.0 377.0 186.0C377.0 186.0 370.2 186.5 366.0 186.0C361.8 185.5 356.3 184.3 352.0 183.0C347.7 181.7 344.0 180.2 340.0 178.0C336.0 175.8 332.2 173.5 328.0 170.0C323.8 166.5 318.2 160.7 315.0 157.0C311.8 153.3 309.0 148.0 309.0 148.0C309.0 148.0 293.5 169.0 290.0 174.0C288.8 175.6 288.0 178.0 288.0 178.0C288.0 178.0 288.2 179.8 289.0 181.0C290.7 183.3 294.8 188.5 298.0 192.0C301.2 195.5 305.0 199.3 308.0 202.0C311.0 204.7 312.2 205.5 316.0 208.0C319.8 210.5 325.0 214.3 331.0 217.0C337.0 219.7 346.3 222.7 352.0 224.0C357.7 225.3 362.7 224.7 365.0 225.0C365.6 225.1 366.0 226.0 366.0 226.0C366.0 226.0 383.5 225.5 389.0 225.0C393.6 224.6 394.6 224.5 399.0 223.0C404.5 221.2 415.7 217.2 422.0 214.0C428.3 210.8 432.5 207.5 437.0 204.0C441.5 200.5 445.2 197.3 449.0 193.0C452.8 188.7 457.0 182.8 460.0 178.0C463.0 173.2 465.2 168.3 467.0 164.0C468.8 159.7 470.2 155.7 471.0 152.0C471.8 148.3 471.7 143.8 472.0 142.0C472.1 141.4 473.0 141.0 473.0 141.0C473.0 141.0 473.0 71.0 473.0 71.0Z" />
                    <path fillRule="evenodd" d="M116.1 131.7a19.6 19.6 0 1 0 39.2 0a19.6 19.6 0 1 0 -39.2 0ZM119.8 123.0a4.7 4.7 0 1 0 9.4 0a4.7 4.7 0 1 0 -9.4 0Z" />
                    <path fillRule="evenodd" d="M343.8 131.6a19.6 19.6 0 1 0 39.2 0a19.6 19.6 0 1 0 -39.2 0ZM345.6 123.5a5.4 5.4 0 1 0 10.8 0a5.4 5.4 0 1 0 -10.8 0Z" />
                  </svg>
                </span>
                <button type="button" onClick={v.introOwn} className="oi-skip">
                  {"I’ll explore on my own"}
                </button>
              </header>
              {"\n    "}
              <h1 id="oi-h" className="oi-h1">
                <span className="oi-ln">
                  <span>
                    {"The edits behind"}
                  </span>
                </span>
                <span className="oi-ln">
                  <span>
                    <em>
                      {"the world’s best"}
                    </em>
                    {" videos."}
                  </span>
                </span>
              </h1>
              {"\n    "}
              <div className="oi-bar">
                {"\n      "}
                <p className="oi-tag">
                  {"A quiet home for video edits"}
                  <br />
                  {"and the techniques behind them."}
                </p>
                {"\n      "}
                <span className="oi-mid">
                  {"Four quick questions"}
                </span>
                {"\n      "}
                <button type="button" onClick={v.introGo} className="oi-go">
                  {"Get started"}
                  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                    <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                {"\n    "}
              </div>
              {"\n  "}
            </div>
            {"\n  "}
          </div>
          {"\n  "}
          </>
        ) : null}
        {"\n  "}
        {v.flashOn ? (
          <>
          <span aria-hidden="true" className="oi-flash" />
          </>
        ) : null}
        {"\n  "}
        {v.isOnb ? (
          <>
          {"\n  "}
          <div aria-hidden="true" className={`uv-odim ${S(v.dimCls)}`} style={css("position:fixed;inset:0;z-index:80;background:rgba(6,6,8,.5)")} />
          {"\n  "}
          {v.sucking ? (
            <>
            <span aria-hidden="true" className={`uv-core ${S(v.popCls)}`} />
            </>
          ) : null}
          {"\n  "}
          {v.popping ? (
            <>
            <span aria-hidden="true" className="uv-sparks">
              {L(v.sparks).map((sp, $i) => (
                <Fragment key={$i}>
                  <span className="uv-spark" style={css(`--a:${S(sp?.a)};--d:${S(sp?.d)};--z:${S(sp?.z)};--c:${S(sp?.c)};animation-delay:${S(sp?.dl)}`)} />
                </Fragment>
              ))}
            </span>
            </>
          ) : null}
          {"\n  "}
          {v.popping ? (
            <>
            <span aria-hidden="true" className="uv-ring" style={css("position:fixed;left:50%;top:50%;z-index:82;width:min(90vw,900px);aspect-ratio:1;margin:calc(min(90vw,900px) / -2) 0 0 calc(min(90vw,900px) / -2);border-radius:50%;pointer-events:none")} />
            </>
          ) : null}
          {"\n  "}
          <div role="dialog" aria-modal="true" aria-label="Welcome to uvusta" className={`uv-ocard ${S(v.popCls)}`} style={css(`position:fixed;left:50%;top:50%;z-index:81;width:${S(v.cardW)};max-width:calc(100vw - 32px);max-height:calc(100vh - 48px);overflow:hidden auto;scrollbar-width:none;border-radius:32px;background:var(--u-sf);border:1px solid rgba(var(--u-ink),.07);box-shadow:0 60px 140px -40px rgba(0,0,0,.95);transition:width .55s cubic-bezier(.3,1.25,.4,1)`)}>
            {"\n    "}
            <span aria-hidden="true" style={css(`position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:${S(v.warmOp)};transition:opacity .7s ease;background:radial-gradient(120% 75% at 12% 0%,rgba(150,38,22,.95),rgba(110,30,18,.35) 45%,transparent 72%),radial-gradient(80% 55% at 95% 5%,rgba(120,80,30,.7),transparent 62%),radial-gradient(1px 1px at 20% 30%,rgba(var(--u-ink),.5),transparent),radial-gradient(1px 1px at 70% 18%,rgba(var(--u-ink),.4),transparent),radial-gradient(1px 1px at 84% 40%,rgba(var(--u-ink),.35),transparent),radial-gradient(1px 1px at 36% 12%,rgba(var(--u-ink),.4),transparent)`)} />
            {"\n    "}
            <div style={css("position:relative;display:flex;flex-direction:column;align-items:center;gap:22px;padding:44px 44px 34px")}>
              {"\n      "}
              {v.showOwl ? (
                <>
                <span className="uv-owl">
                  <img src="/assets/uvusta-owl.png" alt="" style={css("display:block;height:36px;width:auto")} />
                </span>
                </>
              ) : null}
              {"\n\n      "}
              {v.isAuth ? (
                <div className="uv-oin" style={css("width:100%;display:flex;flex-direction:column;align-items:center;gap:16px")}>
                  <h2 style={css("margin:0;font-size:29px;font-weight:600;letter-spacing:-.025em;line-height:1.15;color:var(--u-tx);text-align:center;text-wrap:balance")}>
                    {"Welcome to uvusta"}
                  </h2>
                  <p style={css("margin:0 0 14px;font-size:16px;line-height:1.5;color:var(--u-tx2);text-align:center;text-wrap:balance")}>
                    {"Sign in to keep your name, role and picks, and to save the edits you love."}
                  </p>
                  <SignInButtons providers={v.providers} onPick={v.authPick} busy={v.authBusy} />
                  {v.authErr ? (
                    <span role="alert" style={css("font-size:13px;color:#FF6B5E;text-align:center")}>
                      {v.authErr}
                    </span>
                  ) : null}
                  <button onClick={v.finish} style={css("border:0;background:transparent;color:var(--u-tx2);font-size:16px;cursor:pointer;padding:8px")}>
                    {"I’ll explore on my own"}
                  </button>
                </div>
              ) : null}
              {v.st1 ? (
                <>
                {"\n        "}
                <form onSubmit={v.next} className="uv-oin" style={css("width:100%;display:flex;flex-direction:column;align-items:center;gap:20px")}>
                  {"\n          "}
                  <h2 style={css("margin:0;font-size:29px;font-weight:600;letter-spacing:-.025em;line-height:1.15;color:var(--u-tx);text-align:center;text-wrap:balance")}>
                    {"Welcome to uvusta"}
                  </h2>
                  {"\n          "}
                  <input ref={v.autoFocus} value={VAL(v.name)} onChange={v.onName} aria-label="Your name" placeholder="Your name" autoComplete="nickname" maxLength="40" className={v.shakeCls} style={css("width:100%;margin:40px 0 46px;border:0;background:transparent;color:var(--u-tx);caret-color:var(--u-ac);text-align:center;font-size:36px;font-weight:500;letter-spacing:-.02em;outline:none")} />
                  <HandleField {...v.handleField} />
                  {"\n          "}
                  <span style={css("font-size:15px;color:var(--u-mu)")}>
                    {"Only used to personalise uvusta"}
                  </span>
                  {"\n          "}
                  <button style={css("width:100%;height:52px;border:0;border-radius:999px;background:var(--u-tx);color:var(--u-bg);font-size:16px;font-weight:600;cursor:pointer")} className="uv-tb">
                    {"Continue"}
                  </button>
                  {"\n          "}
                  {v.nameErr ? (
                    <>
                    <span role="alert" style={css("margin-top:-8px;font-size:13px;color:#FF6B5E")}>
                      {"Enter your name"}
                    </span>
                    </>
                  ) : null}
                  {"\n        "}
                </form>
                {"\n      "}
                </>
              ) : null}
              {"\n\n      "}
              {v.st2 ? (
                <>
                {"\n        "}
                <div className="uv-oin" style={css("width:100%;display:flex;flex-direction:column;align-items:center;gap:16px")}>
                  {"\n          "}
                  <h2 style={css("margin:0;font-size:29px;font-weight:600;letter-spacing:-.025em;line-height:1.15;color:var(--u-tx);text-align:center;text-wrap:balance")}>
                    {"Hi "}{I(v.nameShow)}{". What do you do?"}
                  </h2>
                  {"\n          "}
                  <p style={css("margin:0;font-size:16px;line-height:1.5;color:var(--u-tx2);text-align:center;text-wrap:balance")}>
                    {"So the people and the edits we suggest fit yours."}
                  </p>
                  {"\n          "}
                  <div role="group" aria-label="Your role" style={css("display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin:12px 0 8px")}>
                    {"\n            "}
                    {L(v.roles).map((r, $i) => (
                      <Fragment key={$i}>
                        <button onClick={r?.pick} aria-pressed={r?.on} className="uv-tb" style={css(`height:46px;padding:0 20px;border:0;border-radius:999px;background:${S(r?.bg)};color:${S(r?.color)};font-size:17px;font-weight:600;cursor:pointer`)}>
                          {I(r?.label)}
                        </button>
                      </Fragment>
                    ))}
                    {"\n          "}
                  </div>
                  {"\n          "}
                  <button onClick={v.next} disabled={v.nextOff} style={css(`width:100%;height:52px;border:0;border-radius:999px;background:var(--u-tx);color:var(--u-bg);font-size:16px;font-weight:600;cursor:pointer;background:${S(v.nextBg)};color:${S(v.nextC)};cursor:${S(v.nextCur)}`)}>
                    {"Continue"}
                  </button>
                  {"\n        "}
                </div>
                {"\n      "}
                </>
              ) : null}
              {"\n\n      "}
              {v.st3 ? (
                <>
                {"\n        "}
                <form onSubmit={v.next} className="uv-oin" style={css("width:100%;display:flex;flex-direction:column;align-items:center;gap:16px")}>
                  {"\n          "}
                  <h2 style={css("margin:0;font-size:29px;font-weight:600;letter-spacing:-.025em;line-height:1.15;color:var(--u-tx);text-align:center;text-wrap:balance")}>
                    {"Which studio do you work with?"}
                  </h2>
                  {"\n          "}
                  <p style={css("margin:0;font-size:16px;line-height:1.5;color:var(--u-tx2);text-align:center;text-wrap:balance")}>
                    {"Optional. It goes on your profile next to your role."}
                  </p>
                  {"\n          "}
                  <input ref={v.autoFocus} value={VAL(v.studio)} onChange={v.onStudio} aria-label="Studio or company name" placeholder="Studio or company name" maxLength="60" style={css("width:100%;height:58px;margin:16px 0 12px;padding:0 20px;border:0;border-radius:999px;background:var(--u-sf2);color:var(--u-tx);text-align:center;font-size:18px;outline:none")} />
                  {"\n          "}
                  <button style={css("width:100%;height:52px;border:0;border-radius:999px;background:var(--u-tx);color:var(--u-bg);font-size:16px;font-weight:600;cursor:pointer")} className="uv-tb">
                    {I(v.nextLabel)}
                  </button>
                  {"\n        "}
                </form>
                {"\n      "}
                </>
              ) : null}
              {"\n\n      "}
              {v.st4 ? (
                <>
                {"\n        "}
                <div className="uv-oin" style={css("width:100%;display:flex;flex-direction:column;align-items:center;gap:16px")}>
                  {"\n          "}
                  <h2 style={css("margin:0;font-size:29px;font-weight:600;letter-spacing:-.025em;line-height:1.15;color:var(--u-tx);text-align:center;text-wrap:balance")}>
                    {"What do you want more of?"}
                  </h2>
                  {"\n          "}
                  <p style={css("margin:0;font-size:16px;line-height:1.5;color:var(--u-tx2);text-align:center;text-wrap:balance")}>
                    {"Pick at least 3. Your feed starts from these."}
                  </p>
                  {"\n          "}
                  <div role="group" aria-label="Topics" className="tp-grid" style={css("width:100%;display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:4px 8px;margin:8px 0")}>
                    {"\n            "}
                    {L(v.topics).map((tp, $i) => (
                      <Fragment key={$i}>
                        {"\n              "}
                        <button onClick={tp?.pick} aria-pressed={tp?.on} aria-label={tp?.label} className="uv-tile tp-btn" style={css("position:relative;height:104px;padding:0;border:0;border-radius:12px;background:transparent;cursor:pointer")}>
                          {"\n                "}
                          <span aria-hidden="true" className={`tp-word tp-${S(tp?.k)}`}>
                            {I(tp?.word)}
                          </span>
                          {"\n              "}
                        </button>
                        {"\n            "}
                      </Fragment>
                    ))}
                    {"\n          "}
                  </div>
                  {"\n          "}
                  <span aria-live="polite" style={css("font-size:15px;color:var(--u-mu)")}>
                    {I(v.pickedN)}{" of 3 picked"}
                  </span>
                  {"\n          "}
                  <button onClick={v.next} disabled={v.nextOff} style={css(`width:100%;height:52px;border:0;border-radius:999px;background:var(--u-tx);color:var(--u-bg);font-size:16px;font-weight:600;cursor:pointer;background:${S(v.nextBg)};color:${S(v.nextC)};cursor:${S(v.nextCur)}`)}>
                    {I(v.st4Btn)}
                  </button>
                  {v.saveErr ? (
                    <span role="alert" style={css("margin-top:-4px;font-size:13px;color:#FF6B5E;text-align:center")}>
                      {v.saveErr}
                    </span>
                  ) : null}
                  {"\n        "}
                </div>
                {"\n      "}
                </>
              ) : null}
              {"\n\n      "}
              {v.isHello ? (
                <>
                {"\n        "}
                <div className="uv-oin" style={css("width:100%;display:flex;flex-direction:column;align-items:center;gap:12px")}>
                  {"\n          "}
                  <h2 style={css("margin:0;font-size:29px;font-weight:600;letter-spacing:-.025em;line-height:1.15;color:var(--u-tx);text-align:center;text-wrap:balance")}>
                    {"Nice to meet you, "}{I(v.nameShow)}
                  </h2>
                  {"\n          "}
                  <p style={css("margin:0;font-size:16px;line-height:1.5;color:var(--u-tx2);text-align:center;text-wrap:balance;color:#C9C2BC")}>
                    {"Let me show you around. It only takes a moment."}
                  </p>
                  {"\n          "}
                  <div style={css("height:170px")} />
                  {"\n          "}
                  <button onClick={v.tourStart} style={css("width:100%;height:52px;border:0;border-radius:999px;background:var(--u-tx);color:var(--u-bg);font-size:16px;font-weight:600;cursor:pointer")} className="uv-tb">
                    {"Take the 10-second tour"}
                  </button>
                  {"\n          "}
                  <button onClick={v.finish} style={css("border:0;background:transparent;color:var(--u-tx2);font-size:16px;cursor:pointer;padding:8px")}>
                    {"I’ll explore on my own"}
                  </button>
                  {"\n        "}
                </div>
                {"\n      "}
                </>
              ) : null}
              {"\n\n      "}
              {v.isTour ? (
                <>
                {"\n        "}
                <div style={css("width:calc(100% + 64px);margin:-36px -32px 0;height:200px;position:relative;overflow:hidden")} aria-hidden="true">
                  {"\n          "}
                  {L(v.fan).map((fa, $i) => (
                    <Fragment key={$i}>
                      <span className="uv-fan" style={css(`position:absolute;left:50%;top:330px;width:150px;height:92px;margin:-46px 0 0 -75px;border-radius:12px;overflow:hidden;background:${S(fa?.bg)};box-shadow:0 18px 30px -12px rgba(0,0,0,.8),inset 0 0 0 1px rgba(var(--u-ink),.1);transform:rotate(${S(fa?.a)}) translateY(-270px);transition:transform .8s cubic-bezier(.3,1.2,.4,1);animation-delay:${S(fa?.dl)};display:grid;place-items:center;font-family:${S(fa?.tf)};font-size:${S(fa?.ts)};font-weight:${S(fa?.tw)};font-style:${S(fa?.ti)};color:${S(fa?.tc)};white-space:pre-line;text-align:center;line-height:.95`)}>
                        {I(fa?.txt)}
                      </span>
                    </Fragment>
                  ))}
                  {"\n        "}
                </div>
                {"\n        "}
                <div className="uv-oin" key={v.tourKey} style={css("width:100%;display:flex;flex-direction:column;align-items:center;gap:12px")}>
                  {"\n          "}
                  <span style={css("height:28px;padding:0 12px;border:1px solid rgba(255,107,74,.7);border-radius:8px;color:#FF7A57;font-size:12px;font-weight:600;letter-spacing:.06em;display:flex;align-items:center")}>
                    {I(v.tour?.tag)}
                  </span>
                  {"\n          "}
                  <h2 style={css("margin:0;font-size:29px;font-weight:600;letter-spacing:-.025em;line-height:1.15;color:var(--u-tx);text-align:center;text-wrap:balance")}>
                    {I(v.tour?.title)}
                  </h2>
                  {"\n          "}
                  <p style={css("margin:0;font-size:16px;line-height:1.5;color:var(--u-tx2);text-align:center;text-wrap:balance")}>
                    {I(v.tour?.text)}
                  </p>
                  {"\n          "}
                  <div aria-hidden="true" style={css("display:flex;gap:6px;margin:8px 0 4px")}>
                    {L(v.tourDots).map((td, $i) => (
                      <Fragment key={$i}>
                        <span style={css(`width:${S(td?.w)};height:6px;border-radius:6px;background:${S(td?.bg)};transition:width .4s ease,background .4s ease`)} />
                      </Fragment>
                    ))}
                  </div>
                  {"\n          "}
                  <button onClick={v.tourNext} style={css("width:100%;height:52px;border:0;border-radius:999px;background:var(--u-tx);color:var(--u-bg);font-size:16px;font-weight:600;cursor:pointer")} className="uv-tb">
                    {I(v.tourBtn)}
                  </button>
                  {"\n          "}
                  <button onClick={v.finish} style={css("border:0;background:transparent;color:var(--u-tx2);font-size:16px;cursor:pointer;padding:8px")}>
                    {"Skip the tour"}
                  </button>
                  {"\n        "}
                </div>
                {"\n      "}
                </>
              ) : null}
              {"\n\n      "}
              {v.showBack ? (
                <>
                <button onClick={v.prev} aria-label="Back" className="uv-ghost" style={css("position:absolute;left:16px;top:16px;width:40px;height:40px;padding:0;border:0;border-radius:50%;background:transparent;color:var(--u-mu);display:grid;place-items:center;cursor:pointer")}>
                  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                    <path d="M10 3.5 5.5 8l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                </>
              ) : null}
              {"\n    "}
            </div>
            {"\n  "}
          </div>
          {"\n  "}
          </>
        ) : null}
      </div>
    </>
  );
}
