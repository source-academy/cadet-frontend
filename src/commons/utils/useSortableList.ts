import { type DragEndEvent } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { useCallback, useState } from 'react';

export const useSortableList = (initialItems: string[] = []) => {
  const [items, setItems] = useState(initialItems);

  const onSortEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setItems(prevState => {
        const oldIndex = prevState.indexOf(active.id as string);
        const newIndex = prevState.indexOf(over.id as string);

        return arrayMove(prevState, oldIndex, newIndex);
      });
    }
  }, []);

  return {
    items,
    setItems,
    onSortEnd,
  };
};
