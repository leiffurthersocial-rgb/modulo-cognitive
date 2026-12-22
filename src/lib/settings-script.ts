export const SETTINGS_KEY = "modulo.settings";

/**
 * Runs in <head> before first paint so the chosen theme never flashes. Kept as
 * a string because it must not wait for the bundle.
 */
export const themeScript = `try{var s=JSON.parse(localStorage.getItem("${SETTINGS_KEY}")||"{}"),d=document.documentElement.dataset;if(s.theme==="light"||s.theme==="dark")d.theme=s.theme;if(s.motion==="reduce")d.motion="reduce"}catch(e){}`;
