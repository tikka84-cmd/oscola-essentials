// A small confirmation dialog. Returns a Promise that resolves true if the
// student confirms, false if they cancel (button, backdrop, or Escape).

import { el, renderRich } from './format.js';

export function confirmModal({
  title,
  body,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
}) {
  return new Promise((resolve) => {
    const overlay = el('div', 'modal-overlay');
    const panel = el('div', 'modal-panel');
    panel.setAttribute('role', 'alertdialog');
    panel.setAttribute('aria-modal', 'true');

    if (title) panel.append(el('h2', 'modal-title', renderRich(title)));
    if (body) panel.append(el('p', 'modal-body', renderRich(body)));

    const actions = el('div', 'modal-actions');
    const cancel = el('button', 'btn', cancelLabel);
    cancel.type = 'button';
    const ok = el('button', `btn ${danger ? 'btn-danger' : 'btn-primary'}`, confirmLabel);
    ok.type = 'button';
    actions.append(cancel, ok);
    panel.append(actions);

    overlay.append(panel);
    document.body.append(overlay);

    function close(result) {
      overlay.remove();
      document.removeEventListener('keydown', onKey);
      resolve(result);
    }
    function onKey(e) {
      if (e.key === 'Escape') close(false);
    }
    cancel.addEventListener('click', () => close(false));
    ok.addEventListener('click', () => close(true));
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close(false);
    });
    document.addEventListener('keydown', onKey);
    cancel.focus();
  });
}
