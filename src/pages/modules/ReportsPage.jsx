import { Box, Paper, Typography, List, ListItem, ListItemText } from '@mui/material';
import PageHeader from '../../components/common/PageHeader.jsx';
import { useData } from '../../context/DataContext.jsx';

export default function ReportsPage() {
  const { projects, recalls, participants } = useData();

  const reports = [
    {
      title: 'Project enrolment summary',
      detail: `${projects.length} projects · ${participants.length} participants`,
    },
    {
      title: 'Recall completion',
      detail: `${recalls.filter((r) => r.status === 'complete').length} complete of ${recalls.length}`,
    },
    {
      title: 'Nutrient adequacy',
      detail: 'Compare recall totals against configured RDA settings',
    },
    {
      title: 'Food group contribution',
      detail: 'Grams and share by food group across recalls',
    },
  ];

  return (
    <Box>
      <PageHeader title="Reports" subtitle="Standard analysis report catalogue" />
      <Paper sx={{ p: 2 }}>
        <List>
          {reports.map((r) => (
            <ListItem key={r.title} divider>
              <ListItemText primary={r.title} secondary={r.detail} />
            </ListItem>
          ))}
        </List>
        <Typography variant="caption" color="text.secondary" sx={{ px: 2, display: 'block' }}>
          Full report builders will wire into calculation.js in a later module.
        </Typography>
      </Paper>
    </Box>
  );
}
