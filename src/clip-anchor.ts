export function clipAnchor(rect: DOMRect, root: HTMLElement, win: Window): DOMRectReadOnly | undefined {
  const viewport = root.ownerDocument.documentElement;
  if (!root.isConnected || !rect.height) {
    return undefined;
  }

  let top = Math.max(rect.top, 0);
  let bottom = Math.min(rect.bottom, viewport.clientHeight);
  let left = Math.max(rect.left, 0);
  let right = Math.min(rect.left + (rect.width || 1), viewport.clientWidth);
  for (let parent: HTMLElement | null = root; parent && parent !== viewport;
       parent = parent.parentElement) {
    const {overflowX, overflowY} = win.getComputedStyle(parent);
    if (overflowX === 'visible' && overflowY === 'visible') {
      continue;
    }
    const bounds = parent.getBoundingClientRect();
    if (overflowX !== 'visible') {
      const innerLeft = bounds.left + parent.clientLeft;
      left = Math.max(left, innerLeft);
      right = Math.min(right, innerLeft + parent.clientWidth);
    }
    if (overflowY !== 'visible') {
      const innerTop = bounds.top + parent.clientTop;
      top = Math.max(top, innerTop);
      bottom = Math.min(bottom, innerTop + parent.clientHeight);
    }
  }

  return bottom > top && right > left ? new DOMRectReadOnly(left, top, right - left, bottom - top) : undefined;
}
