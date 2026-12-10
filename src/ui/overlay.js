/* global renderOverlay */
'use strict';
const root = document.getElementById('root');
let lastSize = '';

function reportSize() {
  const r = root.getBoundingClientRect();
  const size = `${Math.ceil(r.width)}x${Math.ceil(r.height)}`;
  if (size !== lastSize) { lastSize = size; window.d2r.resize(Math.ceil(r.height)); }
}

window.d2r.onResult((result) => {
  root.innerHTML = renderOverlay(result);
  reportSize();
});

// the window ignores the mouse so the game keeps it; take it back only over the button
root.addEventListener('mouseover', (e) => window.d2r.captureMouse(!!e.target.closest('.search')));
root.addEventListener('mouseout', () => window.d2r.captureMouse(false));
root.addEventListener('click', (e) => {
  const b = e.target.closest('.search');
  if (b) window.d2r.openSearch(b.dataset.search || '');
});
