(() => {
  const panel = document.querySelector('#hull-dialog');
  const title = panel.querySelector('h2');
  const art = panel.querySelector('img');
  const stats = panel.querySelector('tbody');
  const dots = panel.querySelector('.hull-dots');
  const prev = panel.querySelector('[data-prev]');
  const next = panel.querySelector('[data-next]');
  let current, series, slots;
  function show(index) {
    const image = slots[index]?.querySelector('img');
    if (!image) return;
    current = index;
    const level = index + 1;
    title.textContent = series.dataset.label + ' · ' + level + ' 级';
    art.src = image.src;
    art.alt = image.alt;
    prev.disabled = index === 0;
    next.disabled = !slots[index + 1]?.querySelector('img');
    Array.from(dots.children).forEach((dot, i) => dot.setAttribute('aria-pressed', String(i === index)));
    // The static comparison table also supplies the one-level detail panel.
    const rows = series.querySelectorAll('.hull-compare tbody tr');
    stats.replaceChildren(...Array.from(rows, source => {
      const row = document.createElement('tr');
      row.append(source.children[0].cloneNode(true), source.children[level].cloneNode(true));
      return row;
    }));
  }
  document.querySelectorAll('.hull-series').forEach(group => {
    group.addEventListener('click', event => {
      const tile = event.target.closest('[data-level]');
      if (!tile) return;
      series = group;
      panel.querySelector('.detail-speed').replaceChildren(group.querySelector('.hull-speed').cloneNode(true));
      slots = Array.from(group.querySelectorAll('.hull-slot'));
      dots.replaceChildren(...slots.map((slot, index) => {
        const button = document.createElement('button');
        button.textContent = index + 1;
        button.setAttribute('aria-label', (index + 1) + ' 级');
        button.onclick = () => show(index);
        return button;
      }));
      show(Number(tile.dataset.level) - 1);
      openDialog(panel);
    });
  });
  prev.onclick = () => show(current - 1);
  next.onclick = () => show(current + 1);
  panel.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') show(current - 1);
    if (event.key === 'ArrowRight') show(current + 1);
  });
})();
