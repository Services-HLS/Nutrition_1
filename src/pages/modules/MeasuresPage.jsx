import { useData } from '../../context/DataContext.jsx';
import ResourceTablePage from '../../components/common/ResourceTablePage.jsx';

export default function MeasuresPage() {
  const { measures, foods } = useData();
  const foodName = (id) => foods.find((f) => f.foodId === id)?.name || id;

  return (
    <ResourceTablePage
      title="Household Measures"
      subtitle="Portion conversion measures linked to reference foods"
      rows={measures}
      idKey="measureId"
      searchKeys={['name', 'foodId', 'measureId', 'unitType']}
      columns={[
        { key: 'measureId', label: 'ID' },
        { key: 'foodId', label: 'Food', render: (r) => foodName(r.foodId) },
        { key: 'name', label: 'Measure' },
        { key: 'unitType', label: 'Unit' },
        { key: 'edibleGrams', label: 'Edible g' },
      ]}
    />
  );
}
