import { useData } from '../../context/DataContext.jsx';
import ResourceTablePage from '../../components/common/ResourceTablePage.jsx';

export default function FoodGroupsPage() {
  const { foodGroups } = useData();
  return (
    <ResourceTablePage
      title="Food Groups"
      subtitle="Groups used for classification and diet diversity scoring"
      rows={foodGroups}
      idKey="id"
      searchKeys={['name', 'code']}
      columns={[
        { key: 'code', label: 'Code' },
        { key: 'name', label: 'Name' },
        { key: 'diversityMinGrams', label: 'Diversity min (g)' },
      ]}
    />
  );
}
