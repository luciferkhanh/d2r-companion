// Keyboard event → Electron accelerator string, and a validity check. UMD: Node tests + renderer.
(function (root) {
  'use strict';
  const MODS = ['Control', 'Shift', 'Alt', 'Meta', 'AltGraph', 'CapsLock'];
  const BANNED = ['Process', 'Dead', 'Unidentified', 'Escape', 'Tab', 'Enter', 'Backspace'];
  const ARROWS = { ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right' };
  const NAMED = ['Space', 'Up', 'Down', 'Left', 'Right', 'Insert', 'Delete', 'Home', 'End', 'PageUp', 'PageDown', 'PrintScreen', 'Pause', 'ScrollLock', 'NumLock'];
  const KEY = /^(F([1-9]|1[0-9]|2[0-4])|[A-Z0-9]|num[0-9]|[`\-=[\]\;',./])$/;

  function isValidAccelerator(acc) {
    if (typeof acc !== 'string' || !acc) return false;
    const parts = acc.split('+');
    const key = parts.pop();
    if (!parts.every((m) => ['Ctrl', 'Alt', 'Shift'].includes(m))) return false;
    return KEY.test(key) || NAMED.includes(key);
  }

  function acceleratorFrom(e) {
    const k = e.key;
    if (!k || MODS.includes(k) || BANNED.includes(k)) return null;
    const mods = [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift'].filter(Boolean);
    const key = ARROWS[k] || (k === ' ' ? 'Space' : k.length === 1 ? k.toUpperCase() : k);
    const acc = [...mods, key].join('+');
    return isValidAccelerator(acc) ? acc : null;
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { acceleratorFrom, isValidAccelerator };
  else { root.acceleratorFrom = acceleratorFrom; root.isValidAccelerator = isValidAccelerator; }
}(typeof window !== 'undefined' ? window : globalThis));
