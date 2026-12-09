// One focus owner for nested menus. No game state or storage access.
const dialogs = [...document.querySelectorAll('.modal-backdrop')];
let current = null;
let returnTo = null;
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
  if (next) {
    if (!current) returnTo = document.activeElement;
    current = next;
    controls(next)[0]?.focus({preventScroll:true});
  } else {
    current = null;
    if (returnTo?.isConnected) returnTo.focus({preventScroll:true});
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
window.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
sync();
