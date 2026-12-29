// Fills {{name}} placeholders in a template from renderVals(), and updates only what changed.
class DCLogic {
  setState(o) {
    this.state = Object.assign(this.state || {}, o);
    if (this.queued || !this.draw) return;
    this.queued = true;
    queueMicrotask(() => { this.queued = false; this.draw(); });
  }
}
function mount(app, template, root) {
  const HOLE = /\{\{\s*(\w+)\s*\}\}/g, binds = [];
  let vals = {};
  const view = template.content.cloneNode(true), walk = document.createTreeWalker(view, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const n = walk.currentNode;
    if (n.nodeType === 3) { if (n.data.includes('{{')) binds.push({ n, t: n.data }); continue; }
    for (const a of [...n.attributes]) {
      if (!a.value.includes('{{')) continue;
      if (a.name.startsWith('on')) {
        const key = a.value.replace(/[{}\s]/g, '');
        n.removeAttribute(a.name);
        n.addEventListener(a.name === 'onchange' ? 'input' : a.name.slice(2), e => vals[key] && vals[key](e));
      } else binds.push({ n, a: a.name, t: a.value });
    }
  }
  app.draw = () => {
    vals = app.renderVals();
    for (const b of binds) {
      const x = b.t.replace(HOLE, (_, k) => vals[k] ?? '');
      if (x === b.last) continue;
      b.last = x;
      if (!b.a) b.n.data = x;
      else { b.n.setAttribute(b.a, x); if (b.a === 'value' && b.n.value !== x) b.n.value = x; }
    }
    if (app.after) app.after();
  };
  app.draw();
  root.append(view);
}
