// One focus owner for nested menus. No game state or storage access.
const dialogs = [...document.querySelectorAll('.modal-backdrop')];
let current = null;
const openers = new Map();
const controls = node => [...node.querySelectorAll('button,input,select,summary,[tabindex="0"]')].filter(el => !el.disabled && el.getClientRects().length);
function sync() {
  const visible = dialogs.filter(el => getComputedStyle(el).display !== 'none');
  const next = visible.at(-1) || null;
  if (next === current) return;
  for (const dialog of dialogs) {
    const active = dialog === next;
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', String(active));
    dialog.setAttribute('aria-label', dialog.querySelector('h1,h2,.sp-title')?.textContent || 'Oyun menüsü');
    dialog.inert = !active;
  }
  const previous = current;
  const closing = previous && !visible.includes(previous);
  if (next && !closing) openers.set(next, document.activeElement);
  current = next;
  const opener = closing ? openers.get(previous) : null;
  if (opener?.isConnected && opener !== document.body && opener.getClientRects().length) {
    opener.focus({preventScroll:true});
  } else if (next) {
    controls(next)[0]?.focus({preventScroll:true});
  } else {
    const canvas = document.getElementById('game-canvas');
    if (canvas) { canvas.tabIndex = 0; canvas.focus({preventScroll:true}); }
  }
  document.body.style.overflow = next ? 'hidden' : '';
}
const observer = new MutationObserver(sync);
for (const dialog of dialogs) observer.observe(dialog, {attributes:true,attributeFilter:['style']});
document.addEventListener('keydown', event => {
  if (!current) return;
  if (event.key === 'Escape') {
    const close = current.querySelector('#close-settings,#btn-close-info,#btn-return-battle');
    if (close?.getClientRects().length) {event.preventDefault();close.click();}
  }
  if (event.key === 'Tab') {
    const items = controls(current);const first=items[0],last=items.at(-1);
    if (!first) {event.preventDefault();return;}
    if (event.shiftKey && (document.activeElement===first || !current.contains(document.activeElement))) {event.preventDefault();last.focus();}
    else if (!event.shiftKey && (document.activeElement===last || !current.contains(document.activeElement))) {event.preventDefault();first.focus();}
  }
},true);
// Keep observing through back/forward cache restoration; document teardown owns cleanup.
sync();
