import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useData } from '../../context/DataContext.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import { StatusChip } from '../../components/common/ResourceTablePage.jsx';

export default function FoodEntryPage() {
  const { recallId } = useParams();
  const navigate = useNavigate();
  const { recalls, foodEntries, foods } = useData();

  const selectedRecall = recallId
    ? recalls.find((r) => r.recallId === recallId)
    : null;

  const entries = useMemo(() => {
    if (recallId) return foodEntries.filter((e) => e.recallId === recallId);
    return foodEntries;
  }, [foodEntries, recallId]);

  const foodName = (id) => foods.find((f) => f.foodId === id)?.name || id;

  return (
    <Box>
      <PageHeader
        title="Food Entry"
        subtitle={
          selectedRecall
            ? `Editing recall ${selectedRecall.recallId}`
            : 'Select a recall to enter foods, or browse all entries'
        }
      />

      <Paper sx={{ p: 2, mb: 2 }}>
        <FormControl fullWidth sx={{ maxWidth: 420 }}>
          <InputLabel id="recall-select-label">Recall</InputLabel>
          <Select
            labelId="recall-select-label"
            label="Recall"
            value={recallId || ''}
            onChange={(e) => {
              const val = e.target.value;
              navigate(val ? `/food-entry/${val}` : '/food-entry');
            }}
          >
            <MenuItem value="">
              <em>All entries</em>
            </MenuItem>
            {recalls.map((r) => (
              <MenuItem key={r.recallId} value={r.recallId}>
                {r.recallId} · {r.participantId} · {r.date}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Paper>

      {entries.length === 0 ? (
        <EmptyState
          title="No food entries"
          description="Choose a recall or add entries from a dietary recall record."
        />
      ) : (
        <Paper sx={{ p: 2 }}>
          <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
            {entries.length} entries
          </Typography>
          <TableContainer className="table-scroll">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Entry</TableCell>
                  <TableCell>Recall</TableCell>
                  <TableCell>Meal</TableCell>
                  <TableCell>Food</TableCell>
                  <TableCell>Grams</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {entries.map((e) => (
                  <TableRow key={e.entryId}>
                    <TableCell>{e.entryId}</TableCell>
                    <TableCell>{e.recallId}</TableCell>
                    <TableCell>{e.meal}</TableCell>
                    <TableCell>{foodName(e.foodId)}</TableCell>
                    <TableCell>{e.grams}</TableCell>
                    <TableCell>
                      <StatusChip value={e.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {selectedRecall && (
        <Stack sx={{ mt: 2 }}>
          <Typography variant="caption" color="text.secondary">
            Recall status: {selectedRecall.status}
          </Typography>
        </Stack>
      )}
    </Box>
  );
}
