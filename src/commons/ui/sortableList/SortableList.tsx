import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';

import SortableItem from './SortableItem';

type Props = {
  items: string[];
  renderItem?: (id: string) => React.ReactNode;
  onSortEnd: (event: DragEndEvent) => void;
};

function SortableList({ items, onSortEnd, renderItem }: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onSortEnd}>
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        <div>
          {items &&
            items.map((value: string) => (
              <SortableItem key={`item-${value}`} id={value}>
                {renderItem?.(value)}
              </SortableItem>
            ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}

export default SortableList;
