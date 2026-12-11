/* global renderOverlay */
'use strict';
const root = document.getElementById('root');
// always report: main shows the window only after it knows the card height
function reportSize() {
  window.d2r.resize(Math.ceil(root.getBoundingClientRect().height));
}

window.d2r.onResult((result, lang) => {
  root.innerHTML = renderOverlay(result, lang);
  // not requestAnimationFrame: Chromium pauses it while the window is hidden,
  // and the window stays hidden until this height arrives
  reportSize();
});

// the window ignores the mouse so the game keeps it; take it back only over the button
root.addEventListener('mouseover', (e) => window.d2r.captureMouse(!!e.target.closest('.search')));
root.addEventListener('mouseout', () => window.d2r.captureMouse(false));
root.addEventListener('click', (e) => {
  const b = e.target.closest('.search');
  if (b) window.d2r.openSearch(b.dataset.search || '');
});
