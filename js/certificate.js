// The certificate view. The student types their name, sees it rendered live
// on an ornate certificate, and downloads it as a PNG. The name is used only
// to draw the certificate - it is never stored and never leaves the browser.

import { el, escapeHTML } from './format.js';

export function renderCertificate({ registry, record, mount, onBack }) {
  mount.replaceChildren();
  const view = el('section', 'cert-view');

  const back = el('button', 'btn-quiet', 'â€¹ Home');
  back.type = 'button';
  back.addEventListener('click', onBack);
  view.append(back);

  view.append(
    el('h2', 'cert-heading', 'Your certificate'),
    el(
      'p',
      'cert-privacy',
      'Type your name to place it on the certificate. It is only drawn onto the image - never stored, never sent anywhere.'
    )
  );

  const input = el('input', 'cert-name-input');
  input.type = 'text';
  input.maxLength = 40;
  input.placeholder = 'Your full name';
  input.setAttribute('aria-label', 'Your name for the certificate');
  view.append(input);

  const stage = el('div', 'cert-stage');
  view.append(stage);

  const download = el('button', 'btn btn-primary', 'Download as image');
  download.type = 'button';
  const hint = el('p', 'cert-hint', 'Saves a PNG you can keep or email to your tutor.');
  view.append(download, hint);

  function draw() {
    stage.innerHTML = certificateSVG({
      name: input.value.trim(),
      appTitle: registry.appTitle,
      subtitle: registry.capstone.certificateSubtitle,
      score: record.best,
      total: record.total,
      date: record.date,
    });
  }
  input.addEventListener('input', draw);
  draw();

  download.addEventListener('click', () => {
    const svg = stage.querySelector('svg');
    const xml = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const scale = 2; // crisp export
      const canvas = document.createElement('canvas');
      canvas.width = 1100 * scale;
      canvas.height = 800 * scale;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      const link = document.createElement('a');
      link.download = 'oscola-certificate.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    img.src = url;
  });

  mount.append(view);
}

function certificateSVG({ name, appTitle, subtitle, score, total, date }) {
  const safeName = escapeHTML(name) || 'Â ';
  const nameSize = name.length > 24 ? 42 : 54;

  return `
<svg viewBox="0 0 1100 800" width="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Certificate of completion">
  <defs>
    <!-- circle starting at the left and travelling over the top, so text at
         25% offset sits centred above the seal -->
    <path id="seal-arc" d="M 484 672 a 66 66 0 1 1 132 0 a 66 66 0 1 1 -132 0" fill="none"/>
  </defs>

  <!-- paper -->
  <rect width="1100" height="800" fill="#fdfcf7"/>

  <!-- double frame -->
  <rect x="30" y="30" width="1040" height="740" fill="none" stroke="#202b58" stroke-width="6"/>
  <rect x="46" y="46" width="1008" height="708" fill="none" stroke="#b08900" stroke-width="1.6"/>

  <!-- corner ornaments -->
  ${[
    [64, 64],
    [1036, 64],
    [64, 736],
    [1036, 736],
  ]
    .map(
      ([x, y]) => `
  <g transform="translate(${x} ${y}) rotate(45)">
    <rect x="-11" y="-11" width="22" height="22" fill="none" stroke="#202b58" stroke-width="2.5"/>
    <rect x="-4.5" y="-4.5" width="9" height="9" fill="#b08900"/>
  </g>`
    )
    .join('')}

  <!-- heading -->
  <text x="550" y="152" text-anchor="middle" font-family="Georgia, serif" font-size="46" letter-spacing="9" fill="#202b58">CERTIFICATE</text>
  <text x="550" y="196" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="26" fill="#b08900">of Completion</text>
  <text x="550" y="232" text-anchor="middle" font-family="Georgia, serif" font-size="18" fill="#b08900">&#10022; &#10022; &#10022;</text>

  <!-- certification -->
  <text x="550" y="288" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="22" fill="#5a6072">This is to certify that</text>
  <text x="550" y="352" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="${nameSize}" fill="#202b58">${safeName}</text>
  <path d="M 310 376 Q 550 396 790 376" fill="none" stroke="#b08900" stroke-width="1.6"/>

  <text x="550" y="428" text-anchor="middle" font-family="Georgia, serif" font-size="22" fill="#23283a">has successfully completed</text>
  <text x="550" y="472" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="34" fill="#202b58">${escapeHTML(appTitle)}</text>
  <text x="550" y="506" text-anchor="middle" font-family="Georgia, serif" font-size="19" fill="#5a6072">${escapeHTML(subtitle)}</text>

  <text x="550" y="556" text-anchor="middle" font-family="Georgia, serif" font-size="19" fill="#23283a">Final quiz: ${score} of ${total} &#183; Awarded ${escapeHTML(date ?? '')}</text>

  <!-- seal -->
  <circle cx="550" cy="672" r="52" fill="none" stroke="#b08900" stroke-width="3"/>
  <circle cx="550" cy="672" r="44" fill="none" stroke="#202b58" stroke-width="1.4"/>
  <text x="550" y="691" text-anchor="middle" font-family="Georgia, serif" font-size="52" fill="#202b58">&#167;</text>
  <text font-family="Georgia, serif" font-size="11.5" letter-spacing="2.4" fill="#b08900">
    <textPath href="#seal-arc" startOffset="25%" text-anchor="middle">OSCOLA &#183; 5TH EDITION</textPath>
  </text>

  <!-- footer -->
  <text x="550" y="756" text-anchor="middle" font-family="Georgia, serif" font-size="11" fill="#5a6072">Generated locally in the browser &#8212; no personal data is stored or transmitted.</text>
</svg>`;
}
