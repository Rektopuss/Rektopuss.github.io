const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Small DOM adapter for testing pointer coordinates and persistence without a browser.
function page(saved = '[]', storageUnavailable = false) {
  const scene = { left: 20, top: 10, width: 1000, height: 562.5 };
  class Element {
    constructor() {
      this.children = []; this.style = {}; this.listeners = {}; this.classes = new Set();
      this.classList = { add: name => this.classes.add(name), remove: name => this.classes.delete(name) };
    }
    setAttribute() {}
    addEventListener(name, fn) { this.listeners[name] = fn; }
    append(element) { element.parent = this; this.children.push(element); }
    remove() { this.parent.children.splice(this.parent.children.indexOf(this), 1); }
    closest() { return this.className === 'candle' ? this : null; }
    focus() {}
    setPointerCapture(id) { this.capture = id; }
    hasPointerCapture(id) { return this.capture === id; }
    releasePointerCapture() { this.capture = null; }
    getBoundingClientRect() { return { width: Math.max(28, scene.width * .03), height: scene.height * .135 }; }
  }
  const elements = Object.fromEntries(['church', 'candles', 'status', 'add-candle'].map(id => [id, new Element()]));
  elements.church.getBoundingClientRect = () => scene;
  let resize;
  const context = {
    document: { getElementById: id => elements[id], createElement: () => new Element() },
    localStorage: {
      getItem() { if (storageUnavailable) throw Error('Disabled'); return saved; },
      setItem(key, value) { if (storageUnavailable) throw Error('Disabled'); saved = value; }
    },
    ResizeObserver: class { constructor(fn) { resize = fn; } observe() {} }
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../svece/svece.js'), 'utf8'), context);
  function event(type, candle, values = {}) {
    const e = { type, target: candle, isPrimary: true, button: 0, pointerId: 1, preventDefault() { this.prevented = true; }, ...values };
    elements.candles.listeners[type](e);
    return e;
  }
  return { elements, scene, event, resize: () => resize(), saved: () => JSON.parse(saved), add: () => elements['add-candle'].listeners.click() };
}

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
