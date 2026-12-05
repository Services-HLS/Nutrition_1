import { useData } from '../../context/DataContext.jsx';
import ResourceTablePage, { StatusChip } from '../../components/common/ResourceTablePage.jsx';
import { formatDate } from '../../utils/formatters.js';

export default function UsersPage() {
  const { users } = useData();
  return (
    <ResourceTablePage
      title="Users"
      subtitle="Manage system users and roles"
      rows={users}
      idKey="id"
      searchKeys={['name', 'email', 'role']}
      columns={[
        { key: 'name', label: 'Name' },
        { key: 'email', label: 'Email' },
        { key: 'role', label: 'Role' },
        { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
        { key: 'createdAt', label: 'Created', render: (r) => formatDate(r.createdAt) },
      ]}
    />
  );
}
