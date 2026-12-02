/* A first-time visitor lands in Lemonade Stand's office with Pixel's chat ready, not on the project
   list. Only when there is no hash yet: a link to another screen still opens that screen. Runs after
   keepHashInFrame, so inside the snippet's srcdoc frame the hash stays the frame's own. */
export const START_HASH = '#office/lemonade';

export function startInOffice(win: Window = window, hash: string = START_HASH) {
  if (win.location.hash && win.location.hash !== '#') return;
  win.history.replaceState(win.history.state, '', hash);
}
