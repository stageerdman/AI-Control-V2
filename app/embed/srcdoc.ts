/* Inside the snippet's srcdoc iframe the page is about:srcdoc, but relative URLs resolve against the
   host page's address. So href="#cast" (and history.replaceState('#…')) would point at the host page
   and try to leave the frame. Here they are kept to the frame's own hash instead. */
export function keepHashInFrame(win: Window = window) {
  if (win.location.href.split('#')[0] !== 'about:srcdoc') return;

  win.document.addEventListener(
    'click',
    (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href^="#"]');
      if (!a) return;
      e.preventDefault();
      win.location.hash = a.getAttribute('href') ?? '';
    },
    true,
  );

  for (const name of ['pushState', 'replaceState'] as const) {
    const original = win.history[name].bind(win.history);
    win.history[name] = (data: unknown, unused: string, url?: string | URL | null) =>
      original(data, unused, typeof url === 'string' && url.startsWith('#') ? `about:srcdoc${url}` : url);
  }
}
