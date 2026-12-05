/**
 * Display and download formatting helpers.
 */

/**
 * @param {number|null|undefined} value
 * @param {number} [decimals=1]
 * @returns {string}
 */
export function formatNumber(value, decimals = 1) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—';
  }
  const n = Number(value);
  return n.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * @param {string|Date|null|undefined} date
 * @param {{ dateStyle?: string, timeStyle?: string }} [options]
 */
export function formatDate(date, options = {}) {
  if (!date) return '—';
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '—';

  const { dateStyle = 'medium', timeStyle } = options;
  const opts = { dateStyle };
  if (timeStyle) opts.timeStyle = timeStyle;

  try {
    return new Intl.DateTimeFormat('en-IN', opts).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

/**
 * Format a nutrient contribution.
 * Missing / N/A show as em dash — never as 0.
 * Actual zero shows as 0.
 *
 * @param {number|null|undefined} value
 * @param {{
 *   unitShort?: string,
 *   decimals?: number,
 *   missing?: boolean,
 *   status?: string,
 *   estimated?: boolean,
 * }} [opts]
 */
export function formatNutrientValue(value, opts = {}) {
  const {
    unitShort = '',
    decimals = 1,
    missing = false,
    status,
    estimated = false,
  } = opts;

  if (status === 'na') return 'n/a';
  if (status === 'missing' || missing || value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—';
  }

  const formatted = formatNumber(value, decimals);
  const withUnit = unitShort ? `${formatted} ${unitShort}` : formatted;
  if (estimated || status === 'estimated') {
    return `${withUnit} (est.)`;
  }
  return withUnit;
}

/**
 * Short label for nutrient value status badges.
 */
export function formatValueStatus(status) {
  switch (status) {
    case 'zero':
      return 'Zero (measured)';
    case 'missing':
      return 'Missing';
    case 'na':
      return 'Not applicable';
    case 'estimated':
      return 'Estimated';
    case 'measured':
      return 'Measured';
    default:
      return status || '—';
  }
}

/**
 * Trigger a browser download for a Blob.
 * @param {Blob} blob
 * @param {string} filename
 */
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Build a text Blob and download it.
 * @param {string} content
 * @param {string} filename
 * @param {string} [mime='text/plain;charset=utf-8']
 */
export function downloadText(content, filename, mime = 'text/plain;charset=utf-8') {
  downloadBlob(new Blob([content], { type: mime }), filename);
}
