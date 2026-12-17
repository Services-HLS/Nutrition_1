import { Tab, Tabs } from '@mui/material';
import { Link as RouterLink, useLocation } from 'react-router-dom';

/**
 * Shared Analysis ↔ Exports tab strip (suggestions: hand-in-hand).
 * 4-layer filtering lives on Analysis; export follows those filters.
 */
export default function AnalysisTabs({ filterParams }) {
  const location = useLocation();
  const qs = filterParams ? `?${filterParams}` : '';

  let value = 'nutrients';
  if (location.pathname.startsWith('/analysis/food-groups')) value = 'groups';
  else if (location.pathname.startsWith('/reports')) value = 'reports';
  else if (location.pathname.startsWith('/exports')) value = 'exports';

  return (
    <Tabs
      value={value}
      variant="scrollable"
      allowScrollButtonsMobile
      sx={{
        mb: 2,
        maxWidth: '100%',
        minHeight: 48,
        borderBottom: 1,
        borderColor: 'divider',
        '& .MuiTab-root': { minHeight: 48, textTransform: 'none', fontWeight: 650 },
      }}
    >
      <Tab
        label="Analysis · Nutrients"
        value="nutrients"
        component={RouterLink}
        to={`/analysis/nutrients${qs}`}
      />
      <Tab
        label="Analysis · Food groups"
        value="groups"
        component={RouterLink}
        to={`/analysis/food-groups${qs}`}
      />
      <Tab
        label="Custom reports"
        value="reports"
        component={RouterLink}
        to={`/reports${qs}`}
      />
      <Tab
        label="Exports"
        value="exports"
        component={RouterLink}
        to={`/exports${qs}`}
      />
    </Tabs>
  );
}

/** Build shared query string from Analysis 4-layer filters. */
export function buildAnalysisQuery({ projectId, participantId, recallId, meal } = {}) {
  const params = new URLSearchParams();
  if (projectId && projectId !== 'individual' && projectId !== 'all') {
    params.set('projectId', projectId);
  }
  if (participantId && participantId !== 'all') params.set('participantId', participantId);
  if (recallId && recallId !== 'all') params.set('recallId', recallId);
  if (meal && meal !== 'all') params.set('meal', meal);
  return params.toString();
}
