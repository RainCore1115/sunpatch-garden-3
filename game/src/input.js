// Sunpatch Garden — pointer + keyboard input, converted to logical coordinates.
// attachInput(canvas, handlers) where handlers = {
//   getLayout(), pointer, onBed(i), onTool(tool), onSeed(cropId), onBuy(cropId),
//   onNextDay(), onSellAll(), onAnyClick()
// }
export function attachInput(canvas, handlers) {
  const pointer = handlers.pointer;

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 800,
    };
  }

  function hit(p, r) {
    return r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = true;
  });

  canvas.addEventListener('pointerleave', () => {
    pointer.inside = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = true;
    const L = handlers.getLayout();
    // A phase-changing click (title -> play, summary -> play) is consumed here
    // so it cannot also plant/water on the same click.
    if (handlers.onAnyClick && handlers.onAnyClick(p) === true) return;
    // buy buttons first (they sit on top of the seed packets)
    for (const id of Object.keys(L.buy || {})) {
      if (hit(p, L.buy[id])) {
        if (handlers.onBuy) handlers.onBuy(id);
        return;
      }
    }
    for (const id of Object.keys(L.seeds)) {
      if (hit(p, L.seeds[id])) {
        if (handlers.onSeed) handlers.onSeed(id);
        return;
      }
    }
    for (const tool of Object.keys(L.tools)) {
      if (hit(p, L.tools[tool])) {
        if (tool === 'sell' && handlers.onSellAll) handlers.onSellAll();
        else if (handlers.onTool) handlers.onTool(tool);
        return;
      }
    }
    if (hit(p, L.nextDay)) {
      if (handlers.onNextDay) handlers.onNextDay();
      return;
    }
    for (let i = 0; i < L.beds.length; i++) {
      if (hit(p, L.beds[i])) {
        if (handlers.onBed) handlers.onBed(i);
        return;
      }
    }
  });

  window.addEventListener('keydown', (event) => {
    const k = event.key.toLowerCase();
    const seedIds = ['sunmelon', 'moonberry', 'starcarrot'];
    if (k === '1' || k === '2' || k === '3') {
      if (handlers.onSeed) handlers.onSeed(seedIds[Number(k) - 1]);
    } else if (k === 'c') {
      if (handlers.onTool) handlers.onTool('can');
    } else if (k === 'v') {
      if (handlers.onTool) handlers.onTool('seed');
    } else if (k === 'h') {
      if (handlers.onTool) handlers.onTool('harvest');
    } else if (k === 's') {
      if (handlers.onSellAll) handlers.onSellAll();
      else if (handlers.onTool) handlers.onTool('sell');
    } else if (k === 'n' || k === 'enter') {
      if (handlers.onNextDay) handlers.onNextDay();
    }
  });
}
