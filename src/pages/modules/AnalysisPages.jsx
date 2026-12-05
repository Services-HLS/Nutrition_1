import { useMemo } from 'react';
import { Box, Paper, Typography, Grid } from '@mui/material';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useData } from '../../context/DataContext.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import {
  calculateFoodEntryNutrients,
  aggregateNutrients,
  calculateFoodGroupGrams,
  calculateDietDiversityScore,
} from '../../services/calculation.js';

export function NutrientAnalysisPage() {
  const { foodEntries, foods, nutrients } = useData();

  const chartData = useMemo(() => {
    const contributions = foodEntries.map((entry) => {
      const food = foods.find((f) => f.foodId === entry.foodId);
      return calculateFoodEntryNutrients(entry, food, nutrients);
    });
    const { totals } = aggregateNutrients(contributions);
    return nutrients
      .filter((n) => ['ENERC', 'PROTCNT', 'FAT', 'CHOCDF', 'FIBTG', 'CA', 'FE', 'ZN'].includes(n.code))
      .map((n) => ({
        code: n.shortName || n.code,
        value: totals[n.code] == null ? 0 : Number(Number(totals[n.code]).toFixed(1)),
      }));
  }, [foodEntries, foods, nutrients]);

  return (
    <Box>
      <PageHeader
        title="Nutrient Analysis"
        subtitle="Aggregated nutrient totals across all food entries"
      />
      <Paper sx={{ p: { xs: 1.5, sm: 2.5 }, height: { xs: 300, sm: 400 }, minWidth: 0 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis dataKey="code" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} width={40} />
            <Tooltip />
            <Bar dataKey="value" fill="#0D3B66" name="Total" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Paper>
    </Box>
  );
}

export function FoodGroupAnalysisPage() {
  const { foodEntries, foods, foodGroups } = useData();

  const chartData = useMemo(() => {
    const byGroup = calculateFoodGroupGrams(foodEntries, foods, foodGroups);
    return foodGroups.map((g) => ({
      name: g.name.length > 18 ? `${g.name.slice(0, 16)}…` : g.name,
      grams: Number((byGroup[g.id]?.grams || 0).toFixed(1)),
    }));
  }, [foodEntries, foods, foodGroups]);

  return (
    <Box>
      <PageHeader
        title="Food Group Analysis"
        subtitle="Grams contributed by food group across entries"
      />
      <Paper sx={{ p: { xs: 1.5, sm: 2.5 }, height: { xs: 340, sm: 420 }, minWidth: 0 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis type="number" tick={{ fontSize: 11 }} />
            <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 10 }} />
            <Tooltip />
            <Bar dataKey="grams" fill="#1B9AAA" name="Grams" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Paper>
    </Box>
  );
}

export function DietDiversityPage() {
  const { foodEntries, foods, foodGroups, settings } = useData();

  const score = useMemo(() => {
    const groupGrams = calculateFoodGroupGrams(foodEntries, foods, foodGroups);
    return calculateDietDiversityScore(groupGrams, settings?.dietDiversity);
  }, [foodEntries, foods, foodGroups, settings]);

  const metGroups = (score?.details || []).filter((d) => d.met);

  return (
    <Box>
      <PageHeader
        title="Diet Diversity"
        subtitle="Group-count diversity scoring from configured minimum grams"
      />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="subtitle2" color="text.secondary">
              Diversity score
            </Typography>
            <Typography
              variant="h3"
              color="primary.main"
              fontWeight={700}
              sx={{ fontSize: { xs: '2rem', md: '2.5rem' }, overflowWrap: 'anywhere' }}
            >
              {score?.score ?? '—'}
              <Typography component="span" variant="h6" color="text.secondary">
                {' '}
                / {score?.maxScore ?? settings?.dietDiversity?.maxScore ?? '—'}
              </Typography>
            </Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 8 }}>
          <Paper sx={{ p: { xs: 2, sm: 2.5 } }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Groups meeting minimum grams
            </Typography>
            {metGroups.map((g) => (
              <Typography key={g.foodGroupId} variant="body2" sx={{ overflowWrap: 'anywhere' }}>
                • {g.name} ({g.grams} g ≥ {g.minGrams} g)
              </Typography>
            ))}
            {metGroups.length === 0 && (
              <Typography variant="body2" color="text.secondary">
                No groups currently meet the minimum thresholds across all entries.
              </Typography>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
