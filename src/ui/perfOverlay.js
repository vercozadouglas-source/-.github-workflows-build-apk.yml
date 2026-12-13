// Painel de desempenho: FPS, tempo de frame, draw calls, memória e dados do aparelho.
// Serve para registrar medições reais (dispositivo + condições), como pede a especificação.
const WINDOW = 600; // ~10 s a 60 fps

export function createPerfOverlay({ panel, text, copyBtn, renderer, getQuality, getExtra }) {
  const times = new Float32Array(WINDOW);
  let n = 0, head = 0, lastShow = 0, startedAt = performance.now();
  const gl = renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);

  function stats() {
    const arr = Array.from(times.subarray(0, n)).sort((a, b) => a - b);
    const sum = arr.reduce((s, v) => s + v, 0);
    const avg = n ? sum / n : 0;
    return {
      fps: avg ? 1000 / avg : 0,
      avgMs: avg,
      p95: arr[Math.floor(n * 0.95)] || 0,
      worst: arr[n - 1] || 0,
    };
  }

  function report() {
    const s = stats();
    const info = renderer.info;
    const mem = performance.memory ? (performance.memory.usedJSHeapSize / 1048576).toFixed(0) + ' MB' : 'n/d';
    return [
      `FPS ${s.fps.toFixed(1)}  (média ${(n / 60).toFixed(0)}s)`,
      `frame ${s.avgMs.toFixed(1)} ms · p95 ${s.p95.toFixed(1)} · pior ${s.worst.toFixed(1)}`,
      `draw calls ${info.render.calls} · triângulos ${info.render.triangles}`,
      `geometrias ${info.memory.geometries} · texturas ${info.memory.textures} · heap JS ${mem}`,
      getExtra ? getExtra() : '',
      `qualidade ${getQuality()} · pixelRatio ${renderer.getPixelRatio()} · buffer ${gl.drawingBufferWidth}x${gl.drawingBufferHeight}`,
      `tela ${screen.width}x${screen.height} · dpr ${window.devicePixelRatio} · janela ${innerWidth}x${innerHeight}`,
      `GPU ${gpu}`,
      `CPU ${navigator.hardwareConcurrency || '?'} núcleos · RAM ${navigator.deviceMemory ? navigator.deviceMemory + ' GB' : 'n/d'}`,
      `UA ${navigator.userAgent}`,
      `sessão ${((performance.now() - startedAt) / 1000).toFixed(0)} s · ${new Date().toLocaleString('pt-BR')}`,
    ].join('\n');
  }

  copyBtn.addEventListener('click', async () => {
    const txt = 'Só Mais Um — etapa 3 (região Lapa) — medição\nAparelho/condições: (preencher)\n' + report();
    try {
      await navigator.clipboard.writeText(txt);
      copyBtn.textContent = 'Copiado';
    } catch (_) {
      // Sem área de transferência: seleciona o texto para copiar à mão.
      const r = document.createRange(); r.selectNodeContents(text);
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
      copyBtn.textContent = 'Selecionado: copie manualmente';
    }
    setTimeout(() => { copyBtn.textContent = 'Copiar relatório'; }, 2000);
  });

  return {
    stats,
    report,
    get visible() { return !panel.hidden; },
    set visible(v) { panel.hidden = !v; },
    reset() { n = 0; head = 0; startedAt = performance.now(); },
    frame(dtMs, now) {
      times[head] = dtMs; head = (head + 1) % WINDOW; if (n < WINDOW) n++;
      if (!panel.hidden && now - lastShow > 500) { lastShow = now; text.textContent = report(); }
    },
  };
}
