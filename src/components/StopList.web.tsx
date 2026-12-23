import { DndContext, MouseSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { usePalette } from '@/hooks/use-palette';
import type { Stop } from '@/lib/types';

type RowProps = { stop: Stop; label: string; index: number; count: number; onReorder: (from: number, to: number) => void };

function Row({ stop, label, index, count, onReorder }: RowProps) {
  const { t } = useTranslation();
  const { colors } = usePalette();
  const { listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: stop.id });
  // Buttons give keyboard and screen reader users the same control as dragging.
  const move = (to: number, name: string, symbol: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}: ${stop.name}`}
      disabled={to < 0 || to >= count}
      onPress={() => onReorder(index, to)}
      style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: to < 0 || to >= count ? 0.35 : 1 }}
    >
      <Text style={{ color: colors.textPrimary, fontSize: 18 }}>{symbol}</Text>
    </Pressable>
  );
  return (
    <div
      ref={setNodeRef}
      data-testid="stop-row"
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.7 : 1,
        border: `1px solid ${colors.border}`,
        background: isDragging ? colors.selectedBackground : colors.surface,
        borderRadius: 12,
        padding: '4px 4px 4px 12px',
        marginBottom: 8,
        cursor: 'grab',
        display: 'flex',
        alignItems: 'center',
      }}
      {...listeners}
    >
      <Text style={{ color: colors[stop.kind], fontWeight: '700', flex: 1 }}>
        {label} · {stop.name}
      </Text>
      {move(index - 1, t('trip.moveUp'), '↑')}
      {move(index + 1, t('trip.moveDown'), '↓')}
    </div>
  );
}

export function StopList({
  stops,
  labels,
  onReorder,
}: {
  stops: Stop[];
  labels: Record<Stop['kind'], string>;
  onReorder: (from: number, to: number) => void;
}) {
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
            <Row key={stop.id} stop={stop} label={labels[stop.kind]} index={index} count={stops.length} onReorder={onReorder} />
          ))}
        </View>
      </SortableContext>
    </DndContext>
  );
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  return arrayMove(items, from, to);
}
