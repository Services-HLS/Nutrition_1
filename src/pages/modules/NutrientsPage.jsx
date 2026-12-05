import { useData } from '../../context/DataContext.jsx';
import ResourceTablePage from '../../components/common/ResourceTablePage.jsx';

export default function NutrientsPage() {
  const { nutrients } = useData();
  return (
    <ResourceTablePage
      title="Nutrient Data Bank"
      subtitle="Nutrient codes and units used across the calculator"
      rows={nutrients}
      idKey="code"
      searchKeys={['code', 'name', 'category']}
      columns={[
        { key: 'code', label: 'Code' },
        { key: 'name', label: 'Name' },
        { key: 'shortName', label: 'Short' },
        { key: 'unitShort', label: 'Unit' },
        { key: 'category', label: 'Category' },
        { key: 'sortOrder', label: 'Order' },
      ]}
    />
  );
}
