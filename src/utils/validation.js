/**
 * Shared validation helpers for quantities, mappings, and form inputs.
 */

export function isPositiveNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0;
}

export function isNonNegativeNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0;
}

/**
 * Validate edible grams quantity for a food entry.
 * @returns {{ ok: boolean, error?: string, grams?: number }}
 */
export function validateGrams(value) {
  if (value === '' || value === null || value === undefined) {
    return { ok: false, error: 'Quantity in grams is required' };
  }
  const n = Number(value);
  if (!Number.isFinite(n)) {
    return { ok: false, error: 'Quantity must be a valid number' };
  }
  if (n < 0) {
    return { ok: false, error: 'Quantity cannot be negative' };
  }
  if (n === 0) {
    return { ok: false, error: 'Quantity must be greater than zero' };
  }
  if (n > 50000) {
    return { ok: false, error: 'Quantity exceeds the maximum allowed (50,000 g)' };
  }
  return { ok: true, grams: n };
}

/**
 * Validate that a food mapping exists and is usable.
 */
export function validateFoodMapping(foodId, foods) {
  if (!foodId) {
    return { ok: false, error: 'Select a reference food' };
  }
  const food = (foods || []).find((f) => f.foodId === foodId);
  if (!food) {
    return { ok: false, error: 'Mapped food was not found in the reference catalogue' };
  }
  if (food.status && !['approved', 'published'].includes(food.status) && food.status !== 'active') {
    // Allow approved; draft/rejected foods are incomplete mappings for entry.
    if (food.status === 'draft' || food.status === 'rejected' || food.status === 'pending') {
      return { ok: false, error: `Food "${food.name}" is not approved for entry (${food.status})` };
    }
  }
  return { ok: true, food };
}

/**
 * Validate household measure belongs to the selected food.
 */
export function validateMeasureForFood(measureId, foodId, measures) {
  if (!measureId) {
    return { ok: false, error: 'Select a household measure' };
  }
  const measure = (measures || []).find((m) => m.measureId === measureId);
  if (!measure) {
    return { ok: false, error: 'Household measure not found' };
  }
  if (measure.foodId !== foodId) {
    return {
      ok: false,
      error: 'Household measure does not belong to the selected food',
    };
  }
  return { ok: true, measure };
}

/**
 * Detect duplicate participant ID within a project.
 */
export function findDuplicateParticipant(participantId, projectId, participants, excludeId = null) {
  return (participants || []).find(
    (p) =>
      p.participantId === participantId &&
      p.projectId === projectId &&
      p.participantId !== excludeId
  );
}

/**
 * Basic email check for user forms.
 */
export function validateEmail(email) {
  if (!email || !String(email).trim()) {
    return { ok: false, error: 'Email is required' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
    return { ok: false, error: 'Enter a valid email address' };
  }
  return { ok: true };
}
