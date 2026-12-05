import { Button } from '@mui/material';
import { useSnackbar } from 'notistack';
import { useData } from '../../context/DataContext.jsx';
import ResourceTablePage from '../../components/common/ResourceTablePage.jsx';
import { formatDate } from '../../utils/formatters.js';

export default function VersionsPage() {
  const { versions, simulateMonthlyRefresh, meta } = useData();
  const { enqueueSnackbar } = useSnackbar();

  const handleRefresh = async () => {
    const res = await simulateMonthlyRefresh();
    if (res.error) enqueueSnackbar(res.error.message, { variant: 'error' });
    else enqueueSnackbar(`Reference advanced to ${res.data.referenceVersion}`, { variant: 'success' });
  };

  return (
    <ResourceTablePage
      title="Version Management"
      subtitle={`Current reference: ${meta?.referenceVersion || '—'}`}
      rows={versions}
      idKey="versionId"
      searchKeys={['version', 'changelog']}
      actions={
        <Button variant="contained" onClick={handleRefresh}>
          Simulate monthly refresh
        </Button>
      }
      columns={[
        { key: 'version', label: 'Version' },
        { key: 'releasedAt', label: 'Released', render: (r) => formatDate(r.releasedAt) },
        { key: 'changelog', label: 'Changelog' },
      ]}
    />
  );
}
