import { Button, Stack } from '@mui/material';
import { useSnackbar } from 'notistack';
import { useData } from '../../context/DataContext.jsx';
import ResourceTablePage, { StatusChip } from '../../components/common/ResourceTablePage.jsx';
import { formatDate } from '../../utils/formatters.js';

export default function ApprovalsPage() {
  const { approvals, approveFood, rejectFood } = useData();
  const { enqueueSnackbar } = useSnackbar();

  const handleApprove = async (e, id) => {
    e.stopPropagation();
    const res = await approveFood(id);
    if (res.error) enqueueSnackbar(res.error.message, { variant: 'error' });
    else enqueueSnackbar('Food approved', { variant: 'success' });
  };

  const handleReject = async (e, id) => {
    e.stopPropagation();
    const res = await rejectFood(id, 'Rejected from UI');
    if (res.error) enqueueSnackbar(res.error.message, { variant: 'error' });
    else enqueueSnackbar('Proposal rejected', { variant: 'info' });
  };

  return (
    <ResourceTablePage
      title="Pending Approvals"
      subtitle="Review proposed reference foods"
      rows={approvals}
      idKey="approvalId"
      searchKeys={['approvalId', 'type', 'status']}
      columns={[
        { key: 'approvalId', label: 'ID' },
        { key: 'type', label: 'Type' },
        {
          key: 'payload',
          label: 'Proposed',
          render: (r) => r.payload?.name || r.payload?.code || '—',
        },
        { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
        { key: 'submittedAt', label: 'Submitted', render: (r) => formatDate(r.submittedAt) },
        {
          key: 'actions',
          label: 'Actions',
          render: (r) =>
            r.status === 'pending' ? (
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1}
                flexWrap="wrap"
                useFlexGap
                onClick={(e) => e.stopPropagation()}
              >
                <Button size="small" variant="contained" color="success" onClick={(e) => handleApprove(e, r.approvalId)}>
                  Approve
                </Button>
                <Button size="small" variant="outlined" color="error" onClick={(e) => handleReject(e, r.approvalId)}>
                  Reject
                </Button>
              </Stack>
            ) : (
              '—'
            ),
        },
      ]}
    />
  );
}
