import { useData } from '../../context/DataContext.jsx';
import ResourceTablePage from '../../components/common/ResourceTablePage.jsx';

export default function FoodGroupsPage() {
  const { foodGroups } = useData();
  return (
    <ResourceTablePage
      title="Food Groups"
      subtitle="Groups used for food classification and analysis"
      rows={foodGroups}
      idKey="id"
      searchKeys={['name', 'code']}
      columns={[
        { key: 'code', label: 'Code' },
        { key: 'name', label: 'Name' },
      ]}
    />
  );
}
