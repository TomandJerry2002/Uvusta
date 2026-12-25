// Runs in <head> before first paint: applies the saved theme so light-mode users never
// see a dark first frame. Keys match the prototype ('uv-theme': dark | light | system).
// `serverTheme` is the signed-in account's setting, when known; it wins over the device.
export function themeBootScript(serverTheme?: string | null) {
  const s = JSON.stringify(serverTheme ?? null);
  return `(function(){try{var s=${s};var t=s||localStorage.getItem('uv-theme');if(s)localStorage.setItem('uv-theme',s);var l=t==='light'||(t==='system'&&window.matchMedia('(prefers-color-scheme: light)').matches);document.documentElement.classList.toggle('uv-light',l)}catch(e){}})()`;
}
