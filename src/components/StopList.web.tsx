import { DndContext, MouseSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { View } from 'react-native';

import { usePalette } from '@/hooks/use-palette';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import type { Stop } from '@/lib/types';

export type StopListProps = { stops: Stop[]; renderStop: (stop: Stop, index: number) => React.ReactNode; canEdit: boolean; onReorder: (from: number, to: number) => void };

function Row({ id, canEdit, children }: { id: string; canEdit: boolean; children: React.ReactNode }) {
  const { colors } = usePalette();
  const still = useReducedMotion();
  const { listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, disabled: !canEdit, transition: still ? null : { duration: 220, easing: 'ease-out' } });
  return (
    <div
      ref={setNodeRef}
      data-testid="stop-row"
      style={{ transform: CSS.Translate.toString(transform), transition, position: 'relative', zIndex: isDragging ? 1 : 0, background: isDragging ? colors.soft : undefined, borderRadius: 12, cursor: canEdit ? 'grab' : undefined }}
      {...listeners}
    >
      {children}
    </div>
  );
}

export function StopList({ stops, renderStop, canEdit, onReorder }: StopListProps) {
  // Touch needs a short hold so a normal swipe still scrolls the page.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
  );
  function onDragEnd(event: DragEndEvent) {
    const from = stops.findIndex((stop) => stop.id === event.active.id);
    const to = stops.findIndex((stop) => stop.id === event.over?.id);
    if (from >= 0 && to >= 0 && from !== to) onReorder(from, to);
  }
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={stops.map((stop) => stop.id)} strategy={verticalListSortingStrategy}>
        <View>
          {stops.map((stop, index) => (
            <Row key={stop.id} id={stop.id} canEdit={canEdit}>
              {renderStop(stop, index)}
            </Row>
          ))}
        </View>
      </SortableContext>
    </DndContext>
  );
}
