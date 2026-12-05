import { useParams } from 'react-router-dom';
import { Box, Chip, Paper, Stack, Typography } from '@mui/material';
import { useData } from '../../context/DataContext.jsx';
import ResourceTablePage, { StatusChip } from '../../components/common/ResourceTablePage.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import { formatNutrientValue } from '../../utils/formatters.js';

export function FoodsListPage() {
  const { foods, foodGroups } = useData();
  const groupName = (id) => foodGroups.find((g) => g.id === id)?.name || id;

  return (
    <ResourceTablePage
      title="Reference Foods"
      subtitle="Food composition reference catalogue"
      rows={foods}
      idKey="foodId"
      searchKeys={['name', 'code', 'source']}
      detailPath={(r) => `/foods/${r.foodId}`}
      columns={[
        { key: 'code', label: 'Code' },
        { key: 'name', label: 'Name' },
        { key: 'foodGroupId', label: 'Group', render: (r) => groupName(r.foodGroupId) },
        { key: 'source', label: 'Source' },
        { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
      ]}
    />
  );
}

export function FoodDetailPage() {
  const { id } = useParams();
  const { foods, foodGroups, nutrients } = useData();
  const food = foods.find((f) => f.foodId === id);

  if (!food) {
    return <EmptyState title="Food not found" description={`No food with id ${id}`} />;
  }

  const group = foodGroups.find((g) => g.id === food.foodGroupId);

  return (
    <Box>
      <PageHeader
        title={food.name}
        subtitle={`${food.code} · ${group?.name || '—'} · ${food.source}`}
        breadcrumbs={[
          { label: 'Home', to: '/dashboard' },
          { label: 'Reference Foods', to: '/foods' },
          { label: food.name },
        ]}
      />
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
        <StatusChip value={food.status} />
        <Chip size="small" label={food.sourceVersion || '—'} variant="outlined" />
      </Stack>
      <Paper sx={{ p: 2 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>
          Nutrients per 100 g
        </Typography>
        <Stack spacing={0.75}>
          {nutrients.map((n) => {
            const cell = food.nutrients?.[n.code];
            return (
              <Stack
                key={n.code}
                direction="row"
                justifyContent="space-between"
                sx={{ borderBottom: '1px solid', borderColor: 'divider', py: 0.75 }}
              >
                <Typography variant="body2">
                  {n.name} <Typography component="span" variant="caption">({n.code})</Typography>
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {formatNutrientValue(cell?.value, {
                    unitShort: n.unitShort,
                    missing: cell?.missing,
                  })}
                </Typography>
              </Stack>
            );
          })}
        </Stack>
      </Paper>
    </Box>
  );
}
