/**
 * Food-specific household measure → edible grams conversion.
 *
 * One cup/piece/teaspoon is NEVER assumed equal across foods.
 */

/**
 * Resolve edible grams from a household measure definition.
 *
 * Preferred path when grossWeight + ediblePortionPercent are present:
 *   net = quantity × multiplier × grossWeight × (ediblePortionPercent / 100)
 * Fallback:
 *   net = quantity × multiplier × edibleGrams
 *
 * @param {object} measure
 * @param {number} [quantity=1]
 * @returns {{
 *   ok: boolean,
 *   edibleGrams: number|null,
 *   quantity: number,
 *   multiplier: number,
 *   grossWeight: number|null,
 *   ediblePortionPercent: number|null,
 *   formula: string,
 *   error?: string,
 * }}
 */
export function convertMeasureToEdibleGrams(measure, quantity = 1) {
  if (!measure) {
    return {
      ok: false,
      edibleGrams: null,
      quantity: Number(quantity) || 0,
      multiplier: 1,
      grossWeight: null,
      ediblePortionPercent: null,
      formula: '',
      error: 'No household measure selected',
    };
  }

  const qty = Number(quantity);
  if (!Number.isFinite(qty) || qty <= 0) {
    return {
      ok: false,
      edibleGrams: null,
      quantity: qty,
      multiplier: Number(measure.multiplier) || 1,
      grossWeight: measure.grossWeight ?? null,
      ediblePortionPercent: measure.ediblePortionPercent ?? null,
      formula: '',
      error: 'Quantity must be greater than zero',
    };
  }

  const multiplier = Number(measure.multiplier) || 1;
  const hasGross =
    measure.grossWeight !== null &&
    measure.grossWeight !== undefined &&
    Number.isFinite(Number(measure.grossWeight));
  const hasPct =
    measure.ediblePortionPercent !== null &&
    measure.ediblePortionPercent !== undefined &&
    Number.isFinite(Number(measure.ediblePortionPercent));

  let edibleGrams;
  let formula;

  if (hasGross && hasPct) {
    const gross = Number(measure.grossWeight);
    const pct = Number(measure.ediblePortionPercent);
    edibleGrams = qty * multiplier * gross * (pct / 100);
    formula = `${qty} × ${multiplier} × ${gross} g gross × ${pct}% edible`;
  } else {
    const base = Number(measure.edibleGrams);
    if (!Number.isFinite(base) || base < 0) {
      return {
        ok: false,
        edibleGrams: null,
        quantity: qty,
        multiplier,
        grossWeight: measure.grossWeight ?? null,
        ediblePortionPercent: measure.ediblePortionPercent ?? null,
        formula: '',
        error: 'Measure has no valid edible gram conversion',
      };
    }
    edibleGrams = qty * multiplier * base;
    formula = `${qty} × ${multiplier} × ${base} g edible`;
  }

  const rounded = Math.round(edibleGrams * 100) / 100;

  return {
    ok: true,
    edibleGrams: rounded,
    quantity: qty,
    multiplier,
    grossWeight: hasGross ? Number(measure.grossWeight) : null,
    ediblePortionPercent: hasPct ? Number(measure.ediblePortionPercent) : null,
    formula: `${formula} = ${rounded} g net edible`,
    conversionSource: measure.conversionSource || null,
    notes: measure.notes || null,
    measureName: measure.name,
    unitType: measure.unitType,
    foodId: measure.foodId,
  };
}

/**
 * Human-readable conversion summary for Food Entry UI.
 */
export function describeConversion(result) {
  if (!result?.ok) return result?.error || 'Conversion unavailable';
  const parts = [result.formula];
  if (result.conversionSource) parts.push(`Source: ${result.conversionSource}`);
  if (result.notes) parts.push(result.notes);
  return parts.join(' · ');
}
