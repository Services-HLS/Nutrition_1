import { Button } from '@mui/material';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import ResourceTablePage from '../../components/common/ResourceTablePage.jsx';
import { formatDate } from '../../utils/formatters.js';

export default function NotificationsPage() {
  const { currentUser } = useAuth();
  const { notifications, markNotificationRead } = useData();
  const { enqueueSnackbar } = useSnackbar();

  const visible = (notifications || []).filter(
    (n) => !n.userId || n.userId === currentUser?.id
  );

  const handleMark = async (e, id) => {
    e.stopPropagation();
    const res = await markNotificationRead(id);
    if (res.error) enqueueSnackbar(res.error.message, { variant: 'error' });
  };

  return (
    <ResourceTablePage
      title="Notifications"
      subtitle="System and workflow alerts"
      rows={visible}
      idKey="id"
      searchKeys={['title', 'message', 'type']}
      columns={[
        { key: 'title', label: 'Title' },
        { key: 'message', label: 'Message' },
        { key: 'type', label: 'Type' },
        {
          key: 'read',
          label: 'Read',
          render: (r) => (r.read ? 'Yes' : 'No'),
        },
        {
          key: 'createdAt',
          label: 'When',
          render: (r) => formatDate(r.createdAt, { dateStyle: 'medium', timeStyle: 'short' }),
        },
        {
          key: 'actions',
          label: '',
          render: (r) =>
            !r.read ? (
              <Button size="small" onClick={(e) => handleMark(e, r.id)}>
                Mark read
              </Button>
            ) : null,
        },
      ]}
    />
  );
}
