(() => {
  'use strict';
  const church = document.getElementById('church');
  const layer = document.getElementById('candles');
  const status = document.getElementById('status');
  const storageKey = 'rektopuss-svece-v1';
  const candles = new Map();
  let drag = null;

  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify([...candles.values()].map(({ x, y }) => ({ x, y })))); } catch { /* Candles still work when storage is unavailable. */ }
  }

  function position(candle) {
    candle.element.style.left = `${candle.x * 100}%`;
    candle.element.style.top = `${candle.y * 100}%`;
    candle.element.style.zIndex = String(Math.round(candle.y * 1000));
  }

  function move(candle, x, y) {
    const scene = church.getBoundingClientRect();
    const prop = candle.element.getBoundingClientRect();
    if (!scene.width || !scene.height) return;
    const halfWidth = Math.min(.5, prop.width / scene.width / 2);
    candle.x = Math.min(1 - halfWidth, Math.max(halfWidth, x));
    candle.y = Math.min(1, Math.max(prop.height / scene.height, y));
    position(candle);
  }

  function add(x, y, announce = false) {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = 'candle';
    element.setAttribute('aria-label', 'Iedegta svece. Pārvelc vai pārvieto ar bulttaustiņiem. Delete — noņemt.');
    element.innerHTML = '<img src="../assets/images/svece/candle.png" alt="" draggable="false">';
    const candle = { element, x, y };
    candles.set(element, candle);
    layer.append(element);
    position(candle);
    if (announce) {
      move(candle, x, y);
      element.focus({ preventScroll: true });
      status.textContent = `Svece iedegta. Pārvelc to uz vēlamo vietu. Iedegtas sveces: ${candles.size}.`;
      save();
    }
  }

  document.getElementById('add-candle').addEventListener('click', () => {
    add(.45 + Math.random() * .1, .72 + Math.random() * .08, true);
  });

  layer.addEventListener('pointerdown', event => {
    const candle = candles.get(event.target.closest('.candle'));
    if (!candle || !event.isPrimary || event.button !== 0 || drag) return;
    const scene = church.getBoundingClientRect();
    drag = { candle, id: event.pointerId, offsetX: event.clientX - scene.left - candle.x * scene.width, offsetY: event.clientY - scene.top - candle.y * scene.height, x: candle.x, y: candle.y };
    candle.element.classList.add('is-dragging');
    candle.element.style.zIndex = '1500';
    candle.element.setPointerCapture(event.pointerId);
    candle.element.focus({ preventScroll: true });
    event.preventDefault();
  });

  layer.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const scene = church.getBoundingClientRect();
    move(drag.candle, (event.clientX - scene.left - drag.offsetX) / scene.width, (event.clientY - scene.top - drag.offsetY) / scene.height);
    drag.candle.element.style.zIndex = '1500';
  });

  function finish(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const { candle, x, y } = drag;
    drag = null;
    if (event.type === 'pointercancel') { candle.x = x; candle.y = y; }
    candle.element.classList.remove('is-dragging');
    position(candle);
    if (candle.element.hasPointerCapture(event.pointerId)) candle.element.releasePointerCapture(event.pointerId);
    save();
  }
  layer.addEventListener('pointerup', finish);
  layer.addEventListener('pointercancel', finish);
  layer.addEventListener('lostpointercapture', finish);

  layer.addEventListener('keydown', event => {
    const candle = candles.get(event.target);
    if (!candle || drag) return;
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      candles.delete(candle.element);
      candle.element.remove();
      document.getElementById('add-candle').focus({ preventScroll: true });
      status.textContent = 'Svece noņemta.';
      save();
      return;
    }
    const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const direction = directions[event.key];
    if (!direction) return;
    event.preventDefault();
    const scene = church.getBoundingClientRect();
    const step = event.shiftKey ? 10 : 2;
    move(candle, candle.x + direction[0] * step / scene.width, candle.y + direction[1] * step / scene.height);
    save();
  });

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (Array.isArray(saved)) saved.slice(0, 1000).forEach(item => {
      if (item && Number.isFinite(item.x) && Number.isFinite(item.y) && item.x >= 0 && item.x <= 1 && item.y >= 0 && item.y <= 1) add(item.x, item.y);
    });
  } catch { /* Ignore damaged or unavailable browser storage. */ }
  new ResizeObserver(() => candles.forEach(candle => move(candle, candle.x, candle.y))).observe(church);
})();
