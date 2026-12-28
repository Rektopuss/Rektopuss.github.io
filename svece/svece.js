(() => {
  'use strict';
  const church = document.getElementById('church');
  const layer = document.getElementById('candles');
  const clearButton = document.getElementById('clear-candles');
  const status = document.getElementById('status');
  const portraitQuery = matchMedia('(max-width: 700px) and (max-aspect-ratio: 1/1)');
  let portrait = portraitQuery.matches;
  const storageKey = () => portrait ? 'rektopuss-svece-portrait-v1' : 'rektopuss-svece-v1';
  const candles = new Map();
  let drag = null, selected = null;

  function save() {
    try { localStorage.setItem(storageKey(), JSON.stringify([...candles.values()].map(({ x, y }) => ({ x, y })))); } catch { /* Candles still work when storage is unavailable. */ }
  }

  function select(candle) {
    selected?.element.classList.remove('is-selected');
    selected = candle;
    selected?.element.classList.add('is-selected');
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
    element.addEventListener('blur', () => element.classList.remove('is-pointer-focused'));
    element.setAttribute('aria-label', 'Iedegta svece. Pārvelc vai pārvieto ar bulttaustiņiem. Delete — noņemt.');
    element.innerHTML = '<img src="../assets/images/svece/candle.png" alt="" draggable="false">';
    const candle = { element, x, y };
    candles.set(element, candle);
    clearButton.disabled = false;
    layer.append(element);
    position(candle);
    if (announce) {
      element.classList.add('is-new');
      element.addEventListener('animationend', event => {
        if (event.animationName === 'candle-spawn-ring' || event.animationName === 'candle-spawn-fade') element.classList.remove('is-new');
      });
      select(candle);
      move(candle, x, y);
      element.focus({ preventScroll: true });
      status.textContent = `Svece iedegta. Pārvelc to uz vēlamo vietu. Iedegtas sveces: ${candles.size}.`;
      save();
    }
  }

  document.getElementById('add-candle').addEventListener('click', () => {
    add(.45 + Math.random() * .1, portrait ? .36 + Math.random() * .04 : .72 + Math.random() * .08, true);
  });

  function clearScene() {
    drag = null;
    select(null);
    layer.replaceChildren();
    candles.clear();
    clearButton.disabled = true;
  }

  clearButton.addEventListener('click', () => {
    clearScene();
    save();
    status.textContent = 'Visas sveces šajā skatā noņemtas.';
    document.getElementById('add-candle').focus({ preventScroll: true });
  });

  church.addEventListener('click', event => {
    if (!portrait || !selected || event.target.closest('button')) return;
    selected.element.classList.remove('is-new');
    selected.element.classList.add('is-pointer-focused');
    const scene = church.getBoundingClientRect();
    move(selected, (event.clientX - scene.left) / scene.width, (event.clientY - scene.top) / scene.height);
    save();
    globalThis.trackCandle?.('candle_place');
    status.textContent = 'Svece novietota.';
  });

  layer.addEventListener('pointerdown', event => {
    const candle = candles.get(event.target.closest('.candle'));
    if (!candle || !event.isPrimary || event.button !== 0 || drag) return;
    candle.element.classList.remove('is-new');
    candle.element.classList.add('is-pointer-focused');
    select(candle);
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
    if (x !== candle.x || y !== candle.y) globalThis.trackCandle?.('candle_move');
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
    candle.element.classList.remove('is-new');
    candle.element.classList.remove('is-pointer-focused');
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      globalThis.trackCandle?.('candle_remove');
      candles.delete(candle.element);
      clearButton.disabled = candles.size === 0;
      if (selected === candle) select(null);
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
    if (!event.repeat) globalThis.trackCandle?.('candle_move');
    const step = event.shiftKey ? 10 : 2;
    move(candle, candle.x + direction[0] * step / scene.width, candle.y + direction[1] * step / scene.height);
    save();
  });

  function restore() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey()) || '[]');
      if (Array.isArray(saved)) saved.slice(0, 1000).forEach(item => {
        if (item && Number.isFinite(item.x) && Number.isFinite(item.y) && item.x >= 0 && item.x <= 1 && item.y >= 0 && item.y <= 1) add(item.x, item.y);
      });
    } catch { /* Ignore damaged or unavailable browser storage. */ }
  }
  portraitQuery.addEventListener('change', () => {
    if (drag) finish({ pointerId: drag.id, type: 'pointercancel' });
    save();
    clearScene();
    portrait = portraitQuery.matches;
    restore();
  });
  restore();
  new ResizeObserver(() => candles.forEach(candle => move(candle, candle.x, candle.y))).observe(church);
})();
