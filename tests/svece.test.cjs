const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Small DOM adapter for testing pointer coordinates and persistence without a browser.
function page(saved = '[]', storageUnavailable = false, portrait = false) {
  const scene = { left: 20, top: 10, width: 1000, height: 562.5 };
  let onLayoutChange;
  const media = { matches: portrait, addEventListener(type, fn) { onLayoutChange = fn; } };
  const storage = new Map([[portrait ? 'rektopuss-svece-portrait-v1' : 'rektopuss-svece-v1', saved]]);
  class Element {
    constructor() {
      this.children = []; this.style = {}; this.listeners = {}; this.classes = new Set();
      this.classList = { add: name => this.classes.add(name), remove: name => this.classes.delete(name) };
    }
    setAttribute() {}
    addEventListener(name, fn) { this.listeners[name] = fn; }
    append(element) { element.parent = this; this.children.push(element); }
    replaceChildren() { this.children = []; }
    remove() { this.parent.children.splice(this.parent.children.indexOf(this), 1); }
    closest() { return this.className === 'candle' ? this : null; }
    focus() {}
    setPointerCapture(id) { this.capture = id; }
    hasPointerCapture(id) { return this.capture === id; }
    releasePointerCapture() { this.capture = null; }
    getBoundingClientRect() { return { width: Math.max(media.matches ? 44 : 28, scene.width * (media.matches ? .09 : .03)), height: Math.max(media.matches ? 44 : 0, scene.height * .135) }; }
  }
  const elements = Object.fromEntries(['church', 'candles', 'status', 'add-candle', 'clear-candles'].map(id => [id, new Element()]));
  elements.church.getBoundingClientRect = () => scene;
  let resize;
  const context = {
    matchMedia: () => media,
    document: { getElementById: id => elements[id], createElement: () => new Element() },
    localStorage: {
      getItem(key) { if (storageUnavailable) throw Error('Disabled'); return storage.get(key); },
      setItem(key, value) { if (storageUnavailable) throw Error('Disabled'); storage.set(key, value); }
    },
    ResizeObserver: class { constructor(fn) { resize = fn; } observe() {} }
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../svece/svece.js'), 'utf8'), context);
  function event(type, candle, values = {}) {
    const e = { type, target: candle, isPrimary: true, button: 0, pointerId: 1, preventDefault() { this.prevented = true; }, ...values };
    elements.candles.listeners[type](e);
    return e;
  }
  return {
    elements, scene, event, resize: () => resize(),
    saved: () => JSON.parse(storage.get(media.matches ? 'rektopuss-svece-portrait-v1' : 'rektopuss-svece-v1') || '[]'),
    add: () => elements['add-candle'].listeners.click(),
    setPortrait(value) { media.matches = value; onLayoutChange(); },
    tap(x, y, target = elements.church) { elements.church.listeners.click({ target, clientX: scene.left + x * scene.width, clientY: scene.top + y * scene.height }); }
  };
}

test('clearing resets the current layout across reloads and allows fresh candles', () => {
  const p = page();
  p.add();
  p.setPortrait(true);
  p.add(); p.add();
  const clear = p.elements['clear-candles'];
  assert.equal(clear.disabled, false);
  clear.listeners.click();
  assert.equal(clear.disabled, true);
  assert.equal(p.elements.candles.children.length, 0);
  assert.equal(page(JSON.stringify(p.saved()), false, true).elements.candles.children.length, 0);
  p.add();
  assert.equal(p.saved().length, 1);
  assert.equal(clear.disabled, false);
  p.setPortrait(false);
  assert.equal(p.elements.candles.children.length, 1);
});

test('adding candles persists them and keyboard movement and removal work', () => {
  const p = page();
  p.add(); p.add();
  assert.equal(p.elements.candles.children.length, 2);
  assert.equal(p.saved().length, 2);
  const candle = p.elements.candles.children[0];
  const before = parseFloat(candle.style.left);
  p.event('keydown', candle, { key: 'ArrowRight', shiftKey: true });
  assert.ok(Math.abs(parseFloat(candle.style.left) - before - 1) < .00001);
  const restored = page(JSON.stringify(p.saved()));
  assert.equal(restored.elements.candles.children[0].style.left, candle.style.left);
  p.event('keydown', candle, { key: 'Delete' });
  assert.equal(p.elements.candles.children.length, 1);
  assert.equal(p.saved().length, 1);
});

test('touch dragging preserves the grab offset, stays in the scene, and saves on release', () => {
  const p = page(); p.add();
  const candle = p.elements.candles.children[0];
  const start = p.saved()[0];
  const clientX = p.scene.left + start.x * p.scene.width;
  const clientY = p.scene.top + start.y * p.scene.height - 30;
  p.event('pointerdown', candle, { clientX, clientY, pointerType: 'touch' });
  p.event('pointermove', candle, { clientX: clientX + 100, clientY: clientY - 50 });
  assert.ok(Math.abs(parseFloat(candle.style.left) / 100 - start.x - .1) < .00001);
  assert.ok(Math.abs(parseFloat(candle.style.top) / 100 - start.y + 50 / p.scene.height) < .00001);
  p.event('pointermove', candle, { clientX: -500, clientY: -500 });
  assert.equal(candle.style.left, '1.5%');
  assert.equal(candle.style.top, '13.5%');
  p.event('pointerup', candle);
  assert.equal(candle.capture, null);
  assert.equal(p.saved()[0].y, .135);
  p.scene.width = 375; p.scene.height = 211;
  p.resize();
  assert.ok(parseFloat(candle.style.left) > 3);
});

test('cancelled drags restore placement; malformed or disabled storage does not break the page', () => {
  const p = page(); p.add();
  const candle = p.elements.candles.children[0];
  const original = p.saved()[0];
  p.event('pointerdown', candle, { clientX: 500, clientY: 400 });
  assert.equal(candle.classes.has('is-new'), false);
  assert.equal(candle.classes.has('is-pointer-focused'), true);
  p.event('pointermove', candle, { clientX: 700, clientY: 200 });
  p.event('pointercancel', candle);
  assert.deepEqual(p.saved()[0], original);
  const damaged = page('{bad json'); damaged.add();
  assert.equal(damaged.elements.candles.children.length, 1);
  const unavailable = page('[]', true); unavailable.add();
  assert.equal(unavailable.elements.candles.children.length, 1);
  const invalid = page('[{"x":null,"y":0.6},{"x":2,"y":0.5}]');
  assert.equal(invalid.elements.candles.children.length, 0);
});

test('portrait candles can be placed by tapping and retain separate saved placements', () => {
  const p = page(); p.add();
  const desktop = p.saved();
  p.setPortrait(true);
  assert.equal(p.elements.candles.children.length, 0);
  p.add();
  assert.ok(p.saved()[0].y < .5);
  p.tap(.3, .6);
  assert.deepEqual(p.saved()[0], { x: .3, y: .6 });
  const candle = p.elements.candles.children[0];
  p.tap(.8, .8, candle);
  assert.deepEqual(p.saved()[0], { x: .3, y: .6 });
  p.setPortrait(false);
  assert.deepEqual(p.saved(), desktop);
  assert.equal(p.elements.candles.children.length, 1);
  p.setPortrait(true);
  assert.equal(p.elements.candles.children.length, 1);
  assert.equal(p.elements.candles.children[0].style.left, '30%');
  assert.equal(p.elements.candles.children[0].style.top, '60%');
});

test('a layout change safely cancels an active drag and preserves its original placement', () => {
  const p = page(); p.add();
  const original = p.saved();
  const candle = p.elements.candles.children[0];
  p.event('pointerdown', candle, { clientX: 500, clientY: 400 });
  p.event('pointermove', candle, { clientX: 700, clientY: 200 });
  p.setPortrait(true);
  assert.equal(candle.capture, null);
  p.setPortrait(false);
  assert.deepEqual(p.saved(), original);
});
