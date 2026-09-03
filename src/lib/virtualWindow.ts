export interface VirtualWindow {
  startIndex: number;
  endIndex: number;
  offsetTop: number;
  totalHeight: number;
}

export function calculateVirtualWindow(
  itemCount: number,
  itemHeight: number,
  viewportHeight: number,
  scrollTop: number,
  overscan = 8,
): VirtualWindow {
  if (!Number.isFinite(itemCount) || itemCount <= 0 || itemHeight <= 0 || viewportHeight <= 0) {
    return { startIndex: 0, endIndex: -1, offsetTop: 0, totalHeight: 0 };
  }

  const safeCount = Math.floor(itemCount);
  const safeScrollTop = Math.max(0, scrollTop);
  const firstVisible = Math.floor(safeScrollTop / itemHeight);
  const visibleCount = Math.ceil(viewportHeight / itemHeight);

  const startIndex = Math.max(0, firstVisible - Math.max(0, Math.floor(overscan)));
  const endIndex = Math.min(
    safeCount - 1,
    firstVisible + visibleCount + Math.max(0, Math.floor(overscan)) - 1,
  );

  return {
    startIndex,
    endIndex,
    offsetTop: startIndex * itemHeight,
    totalHeight: safeCount * itemHeight,
  };
}
