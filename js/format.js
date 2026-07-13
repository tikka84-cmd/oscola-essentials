// Rendering helpers. Content strings are plain text with *italics* markup;
// everything is escaped before the markup is applied, so content files can
// never inject HTML.

export function escapeHTML(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// **key term** -> <strong>key term</strong> (bold before italics, so ** wins)
// *Administrative Law* -> <i>Administrative Law</i>
// ^{1} -> <sup>1</sup> (footnote markers in example sentences)
// [Cardiff Index](https://...) -> a link opening in a new tab (http/https only)
// \n -> line break (for showing footnote/bibliography pairs on two lines)
export function renderRich(text) {
  return escapeHTML(text)
    .replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener">$1</a>'
    )
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<i>$1</i>')
    .replace(/\^\{([^}]+)\}/g, '<sup class="marker">$1</sup>')
    .replace(/\n/g, '<br>');
}

export function el(tag, className, html) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html !== undefined) node.innerHTML = html;
  return node;
}

// Move keyboard/screen-reader focus to the main content of a freshly
// rendered view, so navigating the single-page app announces the new
// screen and keyboard users are not stranded on a removed element.
// Prefers an explicit [data-focus] target, else the first heading.
export function focusView(container) {
  const target = container.querySelector('[data-focus]') || container.querySelector('h1, h2, h3');
  if (!target) return;
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
}

export function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
