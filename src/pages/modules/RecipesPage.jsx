import { useParams } from 'react-router-dom';
import { Box, Paper, Typography, List, ListItem, ListItemText } from '@mui/material';
import { useData } from '../../context/DataContext.jsx';
import ResourceTablePage, { StatusChip } from '../../components/common/ResourceTablePage.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import { formatDate } from '../../utils/formatters.js';

export function RecipesListPage() {
  const { recipes } = useData();
  return (
    <ResourceTablePage
      title="Recipes"
      subtitle="Composite dishes and ingredient lists"
      rows={recipes}
      idKey="recipeId"
      searchKeys={['name', 'recipeId', 'status']}
      detailPath={(r) => `/recipes/${r.recipeId}`}
      columns={[
        { key: 'recipeId', label: 'ID' },
        { key: 'name', label: 'Name' },
        { key: 'projectId', label: 'Project' },
        { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
        {
          key: 'ingredients',
          label: 'Ingredients',
          render: (r) => (r.ingredients || []).length,
        },
        { key: 'createdAt', label: 'Created', render: (r) => formatDate(r.createdAt) },
      ]}
    />
  );
}

export function RecipeDetailPage() {
  const { id } = useParams();
  const { recipes, foods } = useData();
  const recipe = recipes.find((r) => r.recipeId === id);

  if (!recipe) {
    return <EmptyState title="Recipe not found" description={`No recipe with id ${id}`} />;
  }

  const foodName = (fid) => foods.find((f) => f.foodId === fid)?.name || fid;

  return (
    <Box>
      <PageHeader
        title={recipe.name}
        subtitle={`${recipe.recipeId} · ${recipe.status}`}
        breadcrumbs={[
          { label: 'Home', to: '/dashboard' },
          { label: 'Recipes', to: '/recipes' },
          { label: recipe.name },
        ]}
      />
      <Paper sx={{ p: 2 }}>
        <Typography variant="h6" sx={{ mb: 1 }}>
          Ingredients
        </Typography>
        <List dense>
          {(recipe.ingredients || []).map((ing, idx) => (
            <ListItem key={idx} divider>
              <ListItemText
                primary={foodName(ing.foodId)}
                secondary={`${ing.grams ?? '—'} g`}
              />
            </ListItem>
          ))}
          {(recipe.ingredients || []).length === 0 && (
            <Typography variant="body2" color="text.secondary">
              No ingredients
            </Typography>
          )}
        </List>
      </Paper>
    </Box>
  );
}
