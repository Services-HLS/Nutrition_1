import { useMemo } from 'react';
import { Box, Paper } from '@mui/material';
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
