import { useCallback, useEffect, useState } from 'react';
import type { DragEvent, HTMLAttributes, PointerEvent } from 'react';

type ItemProps = Pick<
  HTMLAttributes<HTMLElement>,
  'onDragStart' | 'onDragOver' | 'onDrop' | 'onDragEnd'
> & { draggable: boolean };

type HandleProps = Pick<HTMLAttributes<HTMLElement>, 'onPointerDown'>;

export interface DragReorder {
  getItemProps: (index: number) => ItemProps;
  getHandleProps: (index: number) => HandleProps;
  dragIndex: number | null;
  overIndex: number | null;
}

/**
 * Native HTML5 drag-and-drop reordering for a vertical list.
 * An item becomes draggable only while its handle is held with the primary button, so text inputs
 * inside the item keep normal mouse selection. Keyboard users reorder with explicit buttons.
 */
export const useDragReorder = (onMove: (from: number, to: number) => void): DragReorder => {
  const [armedIndex, setArmedIndex] = useState<number | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const reset = useCallback(() => {
    setArmedIndex(null);
    setDragIndex(null);
    setOverIndex(null);
  }, []);

  // Released anywhere, not only over the handle; a started drag ends through onDragEnd instead.
  const isArmed = armedIndex !== null;
  useEffect(() => {
    if (!isArmed) return;
    const disarm = () => setArmedIndex(null);
    window.addEventListener('pointerup', disarm);
    return () => window.removeEventListener('pointerup', disarm);
  }, [isArmed]);

  const getHandleProps = (index: number): HandleProps => ({
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button === 0) setArmedIndex(index);
    },
  });

  const getItemProps = (index: number): ItemProps => ({
    draggable: armedIndex === index,
    onDragStart: (event: DragEvent<HTMLElement>) => {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', String(index));
      setDragIndex(index);
    },
    onDragOver: (event: DragEvent<HTMLElement>) => {
      if (dragIndex === null) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      if (overIndex !== index) setOverIndex(index);
    },
    onDrop: (event: DragEvent<HTMLElement>) => {
      event.preventDefault();
      if (dragIndex !== null && dragIndex !== index) onMove(dragIndex, index);
      reset();
    },
    onDragEnd: reset,
  });

  return { getItemProps, getHandleProps, dragIndex, overIndex };
};
