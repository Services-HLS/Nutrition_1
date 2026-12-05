/**
 * Nutrient calculation engine.
 *
 * Formula (CR-01):
 *   nutrient contribution = (edible grams / 100) × nutrient value per 100 g
 *
 * Value statuses:
 *   - measured / zero  → numeric contribution (0 is a real zero, not missing)
 *   - missing          → null contribution; totals flagged incomplete
 *   - na               → not applicable; excluded from incomplete warnings
 *   - estimated        → numeric contribution, flagged as estimated
 *
 * Missing values are NEVER silently treated as zero.
 */

export const VALUE_STATUS = {
  MEASURED: 'measured',
  ZERO: 'zero',
  MISSING: 'missing',
  NA: 'na',
  ESTIMATED: 'estimated',
};

/**
 * Normalise a nutrient cell from seed/API into a consistent shape.
 * @param {{ value?: number|null, missing?: boolean, status?: string }|number|null|undefined} cell
 */
export function resolveNutrientCell(cell) {
  if (cell === null || cell === undefined) {
    return { value: null, status: VALUE_STATUS.MISSING, missing: true, estimated: false };
  }
  if (typeof cell === 'number') {
    const status = cell === 0 ? VALUE_STATUS.ZERO : VALUE_STATUS.MEASURED;
    return { value: cell, status, missing: false, estimated: false };
  }

  const status =
    cell.status ||
    (cell.missing === true || cell.value === null || cell.value === undefined
      ? VALUE_STATUS.MISSING
      : Number(cell.value) === 0
        ? VALUE_STATUS.ZERO
        : VALUE_STATUS.MEASURED);

  const missing = status === VALUE_STATUS.MISSING;
  const na = status === VALUE_STATUS.NA;
  const estimated = status === VALUE_STATUS.ESTIMATED;
  const value =
    missing || na || cell.value === null || cell.value === undefined
      ? null
      : Number(cell.value);

  return {
    value: Number.isFinite(value) ? value : missing || na ? null : value,
    status,
    missing,
    na,
    estimated,
  };
}

/**
 * Contribution of a nutrient for a given portion size.
 * @returns {number|null}
 */
export function nutrientContribution(grams, valuePer100) {
  if (valuePer100 === null || valuePer100 === undefined || Number.isNaN(Number(valuePer100))) {
    return null;
  }
  if (grams === null || grams === undefined || Number.isNaN(Number(grams))) {
    return null;
  }
  return (Number(grams) / 100) * Number(valuePer100);
}

/**
 * Calculate nutrient contributions for a single food entry.
 */
export function calculateFoodEntryNutrients(entry, food, nutrientsList) {
  const contributions = {};
  const statuses = {};
  const missingNutrientCodes = [];
  const naNutrientCodes = [];
  const estimatedNutrientCodes = [];
  const affectedFoodsByNutrient = {};
  const grams = Number(entry?.grams);
  const foodLabel = food?.name || entry?.foodId || 'unknown food';

  if (!Number.isFinite(grams) || grams < 0) {
    for (const n of nutrientsList || []) {
      contributions[n.code] = null;
      statuses[n.code] = VALUE_STATUS.MISSING;
      missingNutrientCodes.push(n.code);
    }
    return {
      foodId: entry?.foodId ?? food?.foodId ?? null,
      foodName: food?.name ?? null,
      grams: Number.isFinite(grams) ? grams : null,
      contributions,
      statuses,
      missingNutrientCodes,
      naNutrientCodes,
      estimatedNutrientCodes,
      incomplete: true,
      recordCount: 0,
      contributingRecordCountByCode: {},
    };
  }

  if (!food || !food.nutrients) {
    for (const n of nutrientsList || []) {
      contributions[n.code] = null;
      statuses[n.code] = VALUE_STATUS.MISSING;
      missingNutrientCodes.push(n.code);
      affectedFoodsByNutrient[n.code] = [foodLabel];
    }
    return {
      foodId: entry?.foodId ?? food?.foodId ?? null,
      foodName: food?.name ?? null,
      grams,
      contributions,
      statuses,
      missingNutrientCodes,
      naNutrientCodes,
      estimatedNutrientCodes,
      incomplete: true,
      affectedFoodsByNutrient,
      recordCount: 0,
      contributingRecordCountByCode: {},
    };
  }

  const contributingRecordCountByCode = {};

  for (const n of nutrientsList || []) {
    const resolved = resolveNutrientCell(food.nutrients[n.code]);
    statuses[n.code] = resolved.status;

    if (resolved.status === VALUE_STATUS.NA) {
      contributions[n.code] = null;
      naNutrientCodes.push(n.code);
      continue;
    }

    if (resolved.missing || resolved.value === null || resolved.value === undefined) {
      contributions[n.code] = null;
      missingNutrientCodes.push(n.code);
      affectedFoodsByNutrient[n.code] = [foodLabel];
      continue;
    }

    const contrib = nutrientContribution(grams, resolved.value);
    contributions[n.code] = contrib;
    contributingRecordCountByCode[n.code] = 1;

    if (resolved.estimated) {
      estimatedNutrientCodes.push(n.code);
    }
  }

  return {
    foodId: food.foodId ?? entry?.foodId ?? null,
    foodName: food.name ?? null,
    grams,
    contributions,
    statuses,
    missingNutrientCodes,
    naNutrientCodes,
    estimatedNutrientCodes,
    incomplete: missingNutrientCodes.length > 0,
    affectedFoodsByNutrient,
    recordCount: 1,
    contributingRecordCountByCode,
  };
}

/**
 * Aggregate contribution maps.
 * Known numeric values are summed. Missing codes flag incompleteness.
 * Actual zeros remain zeros. N/A codes do not force incompleteness.
 */
export function aggregateNutrients(list) {
  const totals = {};
  const missingSet = new Set();
  const estimatedSet = new Set();
  const incompleteByCode = {};
  const contributingRecordCountByCode = {};
  const affectedFoodsByNutrient = {};
  let recordCount = 0;

  for (const item of list || []) {
    recordCount += item?.recordCount ?? 1;
    const map = item?.contributions ?? item ?? {};
    const itemMissing = item?.missingNutrientCodes ?? [];
    const itemEstimated = item?.estimatedNutrientCodes ?? [];
    const itemAffected = item?.affectedFoodsByNutrient || {};

    for (const code of itemMissing) {
      missingSet.add(code);
      incompleteByCode[code] = true;
      if (!affectedFoodsByNutrient[code]) affectedFoodsByNutrient[code] = [];
      const names =
        itemAffected[code]?.length
          ? itemAffected[code]
          : item?.foodName
            ? [item.foodName]
            : [];
      for (const name of names) {
        if (name && !affectedFoodsByNutrient[code].includes(name)) {
          affectedFoodsByNutrient[code].push(name);
        }
      }
    }

    for (const code of itemEstimated) {
      estimatedSet.add(code);
    }

    for (const [code, value] of Object.entries(map)) {
      if (value === null || value === undefined) {
        if (!(code in totals)) totals[code] = totals[code] ?? 0;
        continue;
      }
      totals[code] = (totals[code] ?? 0) + Number(value);
      contributingRecordCountByCode[code] =
        (contributingRecordCountByCode[code] || 0) +
        (item?.contributingRecordCountByCode?.[code] ?? 1);
    }
  }

  for (const code of missingSet) {
    if (!(code in totals)) totals[code] = 0;
  }

  return {
    totals,
    missingNutrientCodes: Array.from(missingSet).sort(),
    estimatedNutrientCodes: Array.from(estimatedSet).sort(),
    incompleteByCode,
    incomplete: missingSet.size > 0,
    affectedFoodsByNutrient,
    recordCount,
    contributingRecordCountByCode,
  };
}

function median(values) {
  const nums = values.filter((v) => v !== null && v !== undefined && Number.isFinite(Number(v))).map(Number);
  if (!nums.length) return null;
  nums.sort((a, b) => a - b);
  const mid = Math.floor(nums.length / 2);
  return nums.length % 2 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
}

export function calculateMealSummary(entries, foods, nutrientsList, meal) {
  const mealEntries = (entries || []).filter((e) => e.meal === meal);
  const foodById = Object.fromEntries((foods || []).map((f) => [f.foodId, f]));

  const contributions = mealEntries.map((entry) =>
    calculateFoodEntryNutrients(entry, foodById[entry.foodId], nutrientsList)
  );

  const aggregated = aggregateNutrients(contributions);

  return {
    meal,
    entryCount: mealEntries.length,
    entries: contributions,
    statistic: 'sum',
    ...aggregated,
  };
}

export function calculateRecallSummary(recall, entries, foods, nutrientsList, mealOrder) {
  const recallEntries = (entries || []).filter((e) => e.recallId === recall.recallId);
  const meals = mealOrder || ['Breakfast', 'Lunch', 'Snack', 'Dinner'];
  const byMeal = {};

  for (const meal of meals) {
    byMeal[meal] = calculateMealSummary(recallEntries, foods, nutrientsList, meal);
  }

  const allContributions = Object.values(byMeal).flatMap((m) => m.entries);
  const aggregated = aggregateNutrients(allContributions);

  return {
    recallId: recall.recallId,
    participantId: recall.participantId,
    projectId: recall.projectId,
    date: recall.date,
    status: recall.status,
    meals: byMeal,
    entryCount: recallEntries.length,
    statistic: 'sum',
    ...aggregated,
  };
}

/**
 * Participant totals + average daily intake.
 * Averages divide by valid recall-day count (complete/reviewed by default),
 * not by inventing days. Sum and average are both returned and labelled.
 */
export function calculateParticipantTotals(
  participantId,
  recalls,
  entries,
  foods,
  nutrientsList,
  mealOrder,
  options = {}
) {
  const includeStatuses = options.includeStatuses || ['complete', 'reviewed', 'draft', 'archived'];
  const averageStatuses = options.averageStatuses || ['complete', 'reviewed'];

  const participantRecalls = (recalls || []).filter(
    (r) => r.participantId === participantId && includeStatuses.includes(r.status)
  );
  const recallSummaries = participantRecalls.map((recall) =>
    calculateRecallSummary(recall, entries, foods, nutrientsList, mealOrder)
  );

  const aggregated = aggregateNutrients(
    recallSummaries.map((s) => ({
      contributions: s.totals,
      missingNutrientCodes: s.missingNutrientCodes,
      estimatedNutrientCodes: s.estimatedNutrientCodes,
      affectedFoodsByNutrient: s.affectedFoodsByNutrient,
      contributingRecordCountByCode: s.contributingRecordCountByCode,
      recordCount: s.recordCount,
    }))
  );

  const validDaySummaries = recallSummaries.filter((s) =>
    averageStatuses.includes(s.status || 'complete')
  );
  const validDayCount = validDaySummaries.length;
  const averages = {};
  const medians = {};

  for (const code of Object.keys(aggregated.totals)) {
    if (validDayCount > 0) {
      const dayValues = validDaySummaries.map((s) => s.totals?.[code]).filter((v) => v !== null && v !== undefined);
      const daySum = dayValues.reduce((a, b) => a + Number(b), 0);
      averages[code] = daySum / validDayCount;
      medians[code] = median(dayValues);
    } else {
      averages[code] = null;
      medians[code] = null;
    }
  }

  return {
    participantId,
    recallCount: participantRecalls.length,
    validRecallDayCount: validDayCount,
    recalls: recallSummaries,
    totals: aggregated.totals,
    averages,
    medians,
    statisticLabels: {
      totals: 'Sum across included recall days',
      averages: 'Average daily intake (sum of valid recall days ÷ valid day count)',
      medians: 'Median daily intake across valid recall days',
    },
    missingNutrientCodes: aggregated.missingNutrientCodes,
    estimatedNutrientCodes: aggregated.estimatedNutrientCodes,
    incompleteByCode: aggregated.incompleteByCode,
    incomplete: aggregated.incomplete,
    affectedFoodsByNutrient: aggregated.affectedFoodsByNutrient,
    recordCount: aggregated.recordCount,
    contributingRecordCountByCode: aggregated.contributingRecordCountByCode,
  };
}

/**
 * Project-level summaries.
 * Does NOT label the sum of all participants as "average intake".
 * Provides sum of participant totals, mean of participant averages, and counts.
 */
export function calculateProjectTotals(
  projectId,
  participants,
  recalls,
  entries,
  foods,
  nutrientsList,
  mealOrder,
  options = {}
) {
  const projectParticipants = (participants || []).filter((p) => p.projectId === projectId);
  const participantTotals = projectParticipants.map((p) =>
    calculateParticipantTotals(
      p.participantId,
      recalls,
      entries,
      foods,
      nutrientsList,
      mealOrder,
      options
    )
  );

  const withDays = participantTotals.filter((p) => p.validRecallDayCount > 0);

  const sumOfParticipantTotals = aggregateNutrients(
    withDays.map((s) => ({
      contributions: s.totals,
      missingNutrientCodes: s.missingNutrientCodes,
      estimatedNutrientCodes: s.estimatedNutrientCodes,
      affectedFoodsByNutrient: s.affectedFoodsByNutrient,
      contributingRecordCountByCode: s.contributingRecordCountByCode,
      recordCount: s.recordCount,
    }))
  );

  const meanOfParticipantAverages = {};
  const medianOfParticipantAverages = {};
  const codes = new Set(withDays.flatMap((p) => Object.keys(p.averages || {})));

  for (const code of codes) {
    const vals = withDays
      .map((p) => p.averages?.[code])
      .filter((v) => v !== null && v !== undefined && Number.isFinite(Number(v)));
    meanOfParticipantAverages[code] =
      vals.length > 0 ? vals.reduce((a, b) => a + Number(b), 0) / vals.length : null;
    medianOfParticipantAverages[code] = median(vals);
  }

  const validRecallDayCount = withDays.reduce((sum, p) => sum + p.validRecallDayCount, 0);

  return {
    projectId,
    participantCount: projectParticipants.length,
    participantsIncluded: withDays.length,
    validRecallDayCount,
    participants: participantTotals,
    totals: sumOfParticipantTotals.totals,
    meanOfParticipantAverages,
    medianOfParticipantAverages,
    statisticLabels: {
      totals: 'Sum of participant nutrient totals (not an average)',
      meanOfParticipantAverages: 'Mean of per-participant average daily intakes',
      medianOfParticipantAverages: 'Median of per-participant average daily intakes',
    },
    missingNutrientCodes: sumOfParticipantTotals.missingNutrientCodes,
    estimatedNutrientCodes: sumOfParticipantTotals.estimatedNutrientCodes,
    incompleteByCode: sumOfParticipantTotals.incompleteByCode,
    incomplete: sumOfParticipantTotals.incomplete,
    affectedFoodsByNutrient: sumOfParticipantTotals.affectedFoodsByNutrient,
    recordCount: sumOfParticipantTotals.recordCount,
    contributingRecordCountByCode: sumOfParticipantTotals.contributingRecordCountByCode,
  };
}

export function calculateFoodGroupGrams(entries, foods, foodGroups) {
  const foodById = Object.fromEntries((foods || []).map((f) => [f.foodId, f]));
  const result = {};

  for (const group of foodGroups || []) {
    result[group.id] = {
      foodGroupId: group.id,
      code: group.code,
      name: group.name,
      description: group.description || '',
      grams: 0,
      diversityMinGrams: group.diversityMinGrams ?? 0,
      entryCount: 0,
    };
  }

  for (const entry of entries || []) {
    const food = foodById[entry.foodId];
    if (!food) continue;
    const groupId = food.foodGroupId;
    if (!result[groupId]) {
      result[groupId] = {
        foodGroupId: groupId,
        code: groupId,
        name: groupId,
        description: '',
        grams: 0,
        diversityMinGrams: 0,
        entryCount: 0,
      };
    }
    result[groupId].grams += Number(entry.grams) || 0;
    result[groupId].entryCount += 1;
  }

  return result;
}

export function calculateDietDiversityScore(foodGroupGrams, diversityConfig) {
  const config = diversityConfig || {
    scoringMethod: 'count_groups_meeting_min_grams',
    maxScore: 12,
    useGroupMinGrams: true,
    methodologyName: 'Food-group count',
    methodologyVersion: '1.0',
    populationCategory: 'general',
    groups: [],
  };

  const groupsConfig = config.groups?.length
    ? config.groups
    : Object.values(foodGroupGrams || {}).map((g) => ({
        foodGroupId: g.foodGroupId,
        minGrams: g.diversityMinGrams ?? 25,
      }));

  const details = [];
  let score = 0;

  for (const g of groupsConfig) {
    const observed = foodGroupGrams?.[g.foodGroupId];
    const grams = observed?.grams ?? 0;
    const minGrams = g.minGrams ?? observed?.diversityMinGrams ?? 25;
    const met = grams >= minGrams;
    if (met) score += 1;
    details.push({
      foodGroupId: g.foodGroupId,
      name: observed?.name ?? g.foodGroupId,
      grams,
      minGrams,
      met,
    });
  }

  const maxScore = config.maxScore ?? groupsConfig.length;

  return {
    score,
    maxScore,
    percent: maxScore > 0 ? Math.round((score / maxScore) * 1000) / 10 : 0,
    scoringMethod: config.scoringMethod || 'count_groups_meeting_min_grams',
    methodologyName: config.methodologyName || 'Food-group count',
    methodologyVersion: config.methodologyVersion || '1.0',
    populationCategory: config.populationCategory || 'general',
    explanation: `Score = number of food groups with intake ≥ configured minimum grams (${score} of ${maxScore}).`,
    disclaimer:
      config.disclaimer ||
      'Diet diversity score counts food groups meeting configured minimum grams.',
    details,
  };
}

/**
 * Recipe nutrients with optional cooked yield / serving configuration.
 * Raw ingredient weight is NOT assumed equal to final cooked weight.
 */
export function calculateRecipeNutrients(recipe, foods, nutrients) {
  const foodById = Object.fromEntries((foods || []).map((f) => [f.foodId, f]));
  const nutrientsList = nutrients || [];

  const contributions = (recipe?.ingredients || []).map((ing) => {
    const food = foodById[ing.foodId];
    return {
      ...calculateFoodEntryNutrients({ foodId: ing.foodId, grams: ing.grams }, food, nutrientsList),
      ingredientGrams: Number(ing.grams) || 0,
    };
  });

  const aggregated = aggregateNutrients(contributions);
  const totalIngredientGrams = (recipe?.ingredients || []).reduce(
    (sum, ing) => sum + (Number(ing.grams) || 0),
    0
  );

  const cookedWeightConfigured =
    recipe?.finalCookedWeightGrams !== null &&
    recipe?.finalCookedWeightGrams !== undefined &&
    Number.isFinite(Number(recipe.finalCookedWeightGrams)) &&
    Number(recipe.finalCookedWeightGrams) > 0;

  const finalCookedWeightGrams = cookedWeightConfigured
    ? Number(recipe.finalCookedWeightGrams)
    : totalIngredientGrams;

  const yieldPercent = cookedWeightConfigured
    ? totalIngredientGrams > 0
      ? Math.round((finalCookedWeightGrams / totalIngredientGrams) * 1000) / 10
      : null
    : 100;

  const yieldAssumed = !cookedWeightConfigured;
  const retentionFactor =
    recipe?.nutrientRetentionFactor !== null &&
    recipe?.nutrientRetentionFactor !== undefined &&
    Number.isFinite(Number(recipe.nutrientRetentionFactor))
      ? Number(recipe.nutrientRetentionFactor)
      : 1;
  const retentionAssumed = recipe?.nutrientRetentionFactor == null;

  const retainedTotals = {};
  for (const [code, total] of Object.entries(aggregated.totals)) {
    retainedTotals[code] =
      total === null || total === undefined ? null : Number(total) * retentionFactor;
  }

  const per100gCooked = {};
  for (const [code, total] of Object.entries(retainedTotals)) {
    if (total === null || total === undefined) {
      per100gCooked[code] = null;
      continue;
    }
    per100gCooked[code] =
      finalCookedWeightGrams > 0 ? (Number(total) / finalCookedWeightGrams) * 100 : null;
  }

  // Also keep raw-ingredient per 100 g for traceability
  const per100gRaw = {};
  for (const [code, total] of Object.entries(aggregated.totals)) {
    per100gRaw[code] =
      totalIngredientGrams > 0 && total !== null && total !== undefined
        ? (Number(total) / totalIngredientGrams) * 100
        : total === null
          ? null
          : 0;
  }

  const servingSizeGrams =
    recipe?.servingSizeGrams !== null &&
    recipe?.servingSizeGrams !== undefined &&
    Number.isFinite(Number(recipe.servingSizeGrams)) &&
    Number(recipe.servingSizeGrams) > 0
      ? Number(recipe.servingSizeGrams)
      : null;

  const perServing = {};
  if (servingSizeGrams) {
    for (const [code, per100] of Object.entries(per100gCooked)) {
      perServing[code] =
        per100 === null || per100 === undefined ? null : (Number(per100) / 100) * servingSizeGrams;
    }
  }

  return {
    recipeId: recipe?.recipeId ?? null,
    name: recipe?.name ?? null,
    totalIngredientGrams,
    finalCookedWeightGrams,
    yieldPercent,
    yieldAssumed,
    yieldDisclaimer: yieldAssumed
      ? 'Assumption: final cooked weight equals total raw ingredient weight until a cooked weight is configured.'
      : 'Using configured final cooked weight (demo / research-configurable).',
    retentionFactor,
    retentionAssumed,
    retentionDisclaimer: retentionAssumed
      ? 'Assumption: nutrient retention factor = 1.0 (no cooking loss applied).'
      : 'Using configured nutrient retention factor (illustrative until validated).',
    servingSizeGrams,
    ingredients: contributions,
    totalsRaw: aggregated.totals,
    totals: retainedTotals,
    per100gRaw,
    per100g: per100gCooked,
    perServing: servingSizeGrams ? perServing : null,
    missingNutrientCodes: aggregated.missingNutrientCodes,
    estimatedNutrientCodes: aggregated.estimatedNutrientCodes,
    incompleteByCode: aggregated.incompleteByCode,
    incomplete: aggregated.incomplete,
    affectedFoodsByNutrient: aggregated.affectedFoodsByNutrient,
    recordCount: aggregated.recordCount,
    contributingRecordCountByCode: aggregated.contributingRecordCountByCode,
  };
}

/**
 * Compare intake against an illustrative recommendation profile.
 */
export function compareToRecommendations(intakeMap, profile, nutrientsList) {
  const recommendations = profile?.values || profile || {};
  const rows = [];

  for (const n of nutrientsList || []) {
    const recommended = recommendations[n.code];
    if (recommended === null || recommended === undefined) continue;
    const actual = intakeMap?.[n.code];
    const incomplete = actual === null || actual === undefined;
    const percent =
      !incomplete && Number(recommended) > 0
        ? Math.round((Number(actual) / Number(recommended)) * 1000) / 10
        : null;
    rows.push({
      code: n.code,
      name: n.name,
      unitShort: n.unitShort,
      recommended: Number(recommended),
      actual: incomplete ? null : Number(actual),
      percentOfRecommendation: percent,
      incomplete,
    });
  }

  return {
    source: profile?.source || 'Application RDA samples',
    version: profile?.version || '1.0',
    category: profile?.category || profile?.key || 'unspecified',
    ageGroup: profile?.ageGroup || null,
    sex: profile?.sex || null,
    lifeStage: profile?.lifeStage || null,
    disclaimer:
      profile?.disclaimer ||
      'Sample RDA values for comparison within this application.',
    rows,
  };
}

/**
 * Stamp calculation metadata / create a versioned calculation snapshot.
 */
export function stampCalculation(result, referenceVersion, extra = {}) {
  return {
    ...result,
    calculatedAt: new Date().toISOString(),
    referenceVersion: referenceVersion || null,
    ...extra,
  };
}

/**
 * Build a historical calculation record (never mutate prior snapshots in place).
 */
export function createCalculationSnapshot({
  scopeType,
  scopeId,
  result,
  referenceVersion,
  triggeredBy,
  note,
}) {
  return {
    calculationId: `CALC-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    scopeType,
    scopeId,
    referenceVersion: referenceVersion || null,
    calculatedAt: new Date().toISOString(),
    triggeredBy: triggeredBy || null,
    note: note || null,
    result,
  };
}
