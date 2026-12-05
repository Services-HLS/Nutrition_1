import { useParams } from 'react-router-dom';
import { Box, List, ListItem, ListItemText, Paper, Typography } from '@mui/material';
import { useData } from '../../context/DataContext.jsx';
import ResourceTablePage from '../../components/common/ResourceTablePage.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';

export function BasketsListPage() {
  const { baskets } = useData();
  return (
    <ResourceTablePage
      title="Food Baskets"
      subtitle="Market / household food basket definitions"
      rows={baskets}
      idKey="basketId"
      searchKeys={['name', 'basketId', 'projectId']}
      detailPath={(r) => `/baskets/${r.basketId}`}
      columns={[
        { key: 'basketId', label: 'ID' },
        { key: 'name', label: 'Name' },
        { key: 'projectId', label: 'Project' },
        {
          key: 'items',
          label: 'Items',
          render: (r) => (r.items || []).length,
        },
      ]}
    />
  );
}

export function BasketDetailPage() {
  const { id } = useParams();
  const { baskets, foods } = useData();
  const basket = baskets.find((b) => b.basketId === id);

  if (!basket) {
    return <EmptyState title="Basket not found" description={`No basket ${id}`} />;
  }

  const foodName = (fid) => foods.find((f) => f.foodId === fid)?.name || fid;

  return (
    <Box>
      <PageHeader
        title={basket.name}
        subtitle={basket.basketId}
        breadcrumbs={[
          { label: 'Home', to: '/dashboard' },
          { label: 'Food Baskets', to: '/baskets' },
          { label: basket.name },
        ]}
      />
      <Paper sx={{ p: 2 }}>
        <Typography variant="h6" sx={{ mb: 1 }}>
          Items
        </Typography>
        <List dense>
          {(basket.items || []).map((item, idx) => (
            <ListItem key={idx} divider>
              <ListItemText
                primary={foodName(item.foodId)}
                secondary={`${item.grams ?? '—'} g`}
              />
            </ListItem>
          ))}
          {(basket.items || []).length === 0 && (
            <Typography variant="body2" color="text.secondary">
              No items
            </Typography>
          )}
        </List>
      </Paper>
    </Box>
  );
}
