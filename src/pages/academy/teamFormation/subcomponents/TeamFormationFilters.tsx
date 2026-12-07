import type { ColumnFilter, ColumnFiltersState } from '@tanstack/react-table';

import Flex from '../../../../commons/ui/Flex';
import { FilterBadge } from './TeamFormationBadges';

type TeamFormationFiltersProps = {
  filters: ColumnFiltersState;
  onFilterRemove: (filter: ColumnFilter) => void;
};

function TeamFormationFilters({ filters, onFilterRemove }: TeamFormationFiltersProps) {
  return (
    <Flex justifyContent="flex-start" style={{ columnGap: '0.25rem' }}>
      {filters.map(filter => (
        <FilterBadge filter={filter} onRemove={onFilterRemove} key={filter.id} />
      ))}
    </Flex>
  );
}

export default TeamFormationFilters;
