import SegmentedControl from './SegmentedControl';

const OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'all', label: 'All' },
];

// Active / Inactive / All filter used on master-data lists.
export default function ActiveFilter({ value, onChange }) {
  return <SegmentedControl options={OPTIONS} value={value} onChange={onChange} />;
}

export function matchesActiveFilter(record, filter) {
  const active = record.active !== false;
  if (filter === 'all') return true;
  return filter === 'active' ? active : !active;
}
