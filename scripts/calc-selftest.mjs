import {
  nutrientContribution,
  calculateFoodEntryNutrients,
  calculateRecipeNutrients,
  calculateParticipantTotals,
  calculateProjectTotals,
  resolveNutrientCell,
  VALUE_STATUS,
} from '../src/services/calculation.js';
import { convertMeasureToEdibleGrams } from '../src/utils/measures.js';
import { validateGrams } from '../src/utils/validation.js';
import { getInitialSeedData } from '../src/data/seedData.js';

const s = getInitialSeedData();
let failed = 0;
function assert(cond, msg) {
  if (!cond) {
    console.error('FAIL:', msg);
    failed += 1;
  } else {
    console.log('OK:', msg);
  }
}

const rice = s.foods.find((f) => f.foodId === 'food-rice-raw');
assert(nutrientContribution(100, rice.nutrients.ENERC.value) === 356, 'rice 100g energy');
assert(nutrientContribution(50, rice.nutrients.ENERC.value) === 178, 'rice 50g energy');

assert(resolveNutrientCell({ value: 0, status: 'zero' }).status === VALUE_STATUS.ZERO, 'zero status');
assert(resolveNutrientCell({ value: null, missing: true }).status === VALUE_STATUS.MISSING, 'missing status');
assert(resolveNutrientCell({ value: null, status: 'na' }).status === VALUE_STATUS.NA, 'na status');

const chicken = s.foods.find((f) => f.foodId === 'food-chicken');
const cCalc = calculateFoodEntryNutrients(
  { foodId: chicken.foodId, grams: 100 },
  chicken,
  s.nutrients
);
assert(cCalc.naNutrientCodes.includes('CARTB'), 'chicken CARTB is NA');
assert(!cCalc.missingNutrientCodes.includes('CARTB'), 'NA not counted as missing');
assert(cCalc.contributions.ENERC === 167, 'chicken energy');
assert(cCalc.contributions.CARTB === null, 'chicken CARTB null');

const hm = s.householdMeasures.find((m) => m.measureId === 'hm-banana-piece');
const conv = convertMeasureToEdibleGrams(hm, 1);
assert(conv.ok && conv.edibleGrams === 100, 'banana piece edible grams = 100');
assert(conv.grossWeight === 118 && conv.ediblePortionPercent === 85, 'banana gross/edible %');

assert(!validateGrams(-5).ok, 'negative grams rejected');
assert(validateGrams(120).ok, 'positive grams ok');

const recipe = s.recipes.find((r) => r.recipeId === 'RCP-001');
const rCalc = calculateRecipeNutrients(recipe, s.foods, s.nutrients);
assert(rCalc.totalIngredientGrams === 100, 'dal tadka raw grams 100');
assert(rCalc.finalCookedWeightGrams === 85, 'dal tadka cooked 85');
assert(!rCalc.yieldAssumed, 'yield configured not assumed');
assert(rCalc.per100g.ENERC != null, 'per 100g cooked energy present');

const p = calculateParticipantTotals(
  'P-001',
  s.recalls,
  s.foodEntries,
  s.foods,
  s.nutrients,
  s.settings.app.defaultMealOrder
);
assert(p.validRecallDayCount === 2, 'P-001 has 2 valid recall days');
assert(p.statisticLabels.averages.includes('valid recall'), 'average label clear');

const proj = calculateProjectTotals(
  'PRJ-NUT-001',
  s.participants,
  s.recalls,
  s.foodEntries,
  s.foods,
  s.nutrients,
  s.settings.app.defaultMealOrder
);
assert(proj.statisticLabels.totals.includes('not an average'), 'project sum not labelled average');
assert(proj.participantsIncluded >= 1, 'project includes participants');

console.log(failed ? `FAILED ${failed}` : 'ALL PASSED');
process.exit(failed ? 1 : 0);
