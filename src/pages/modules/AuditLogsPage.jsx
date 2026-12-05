import { useData } from '../../context/DataContext.jsx';
import ResourceTablePage from '../../components/common/ResourceTablePage.jsx';
import { formatDate } from '../../utils/formatters.js';

export default function AuditLogsPage() {
  const { auditLogs, users } = useData();
  const userName = (id) => users.find((u) => u.id === id)?.name || id || '—';

  return (
    <ResourceTablePage
      title="Audit Logs"
      subtitle="System activity trail"
      rows={auditLogs}
      idKey="logId"
      searchKeys={['action', 'entityType', 'details', 'userId']}
      columns={[
        { key: 'at', label: 'When', render: (r) => formatDate(r.at, { dateStyle: 'medium', timeStyle: 'short' }) },
        { key: 'userId', label: 'User', render: (r) => userName(r.userId) },
        { key: 'action', label: 'Action' },
        { key: 'entityType', label: 'Entity' },
        { key: 'entityId', label: 'Entity ID' },
        { key: 'details', label: 'Details' },
      ]}
    />
  );
}
