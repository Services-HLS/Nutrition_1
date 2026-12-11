const SPACING = {
  m: ['margin'],
  mt: ['marginTop'],
  mr: ['marginRight'],
  mb: ['marginBottom'],
  ml: ['marginLeft'],
  mx: ['marginLeft', 'marginRight'],
  my: ['marginTop', 'marginBottom'],
  p: ['padding'],
  pt: ['paddingTop'],
  pr: ['paddingRight'],
  pb: ['paddingBottom'],
  pl: ['paddingLeft'],
  px: ['paddingLeft', 'paddingRight'],
  py: ['paddingTop', 'paddingBottom'],
};

const DIRECT = {
  height: 'height',
  width: 'width',
  minWidth: 'minWidth',
  maxWidth: 'maxWidth',
  minHeight: 'minHeight',
  maxHeight: 'maxHeight',
  display: 'display',
  flex: 'flex',
  gap: 'gap',
  flexWrap: 'flexWrap',
  flexwrap: 'flexWrap',
  justifyContent: 'justifyContent',
  justifycontent: 'justifyContent',
  alignItems: 'alignItems',
  alignitems: 'alignItems',
  alignSelf: 'alignSelf',
  alignself: 'alignSelf',
};

function toCssSize(value, spacing) {
  if (value == null || value === '' || value === '[object Object]') return null;
  if (spacing) {
    const num = Number(value);
    if (Number.isFinite(num)) return `${num * 8}px`;
  }
  if (value === '0') return '0px';
  const num = Number(value);
  if (Number.isFinite(num) && !String(value).endsWith('px') && !String(value).includes('%')) {
    return `${num}px`;
  }
  return value;
}

export function applySystemProps(root = document) {
  const selector = [
    ...Object.keys(SPACING),
    ...Object.keys(DIRECT),
  ]
    .map((name) => `[${name}]`)
    .join(',');

  root.querySelectorAll(selector).forEach((el) => {
    if (!(el instanceof HTMLElement)) return;
    if (!String(el.className).includes('Mui')) return;

    for (const [attr, props] of Object.entries(SPACING)) {
      if (!el.hasAttribute(attr)) continue;
      const css = toCssSize(el.getAttribute(attr), true);
      if (!css) continue;
      props.forEach((prop) => {
        el.style[prop] = css;
      });
    }

    for (const [attr, prop] of Object.entries(DIRECT)) {
      if (!el.hasAttribute(attr)) continue;
      if (attr === 'width' && el.tagName === 'TD') continue;
      const raw = el.getAttribute(attr);
      if (!raw) continue;
      if (raw === '[object Object]') {
        if (prop === 'alignItems') {
          el.style.alignItems = window.innerWidth < 600 ? 'stretch' : 'center';
        }
        continue;
      }
      if (
        attr === 'flex' ||
        attr === 'display' ||
        attr === 'flexWrap' ||
        attr === 'flexwrap' ||
        prop === 'justifyContent' ||
        prop === 'alignItems' ||
        prop === 'alignSelf'
      ) {
        el.style[prop] = raw;
        continue;
      }
      const css = toCssSize(raw, attr === 'gap');
      if (css) el.style[prop] = css;
    }
  });
}

export function startSystemPropSync() {
  const run = () => applySystemProps(document);
  run();
  const observer = new MutationObserver(() => run());
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: [...Object.keys(SPACING), ...Object.keys(DIRECT)],
  });
  window.addEventListener('resize', run);
}
