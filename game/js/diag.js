// ねこ瓶ベンチ — 描画診断（GPU・空のrAF・描画FPS）。原因切り分け用。描画ループは止めないが、測定中は本体の仕事を休む。
export function isSoftwareRenderer(name) {
  const s = String(name || '');
  return /swiftshader|llvmpipe|softpipe|lavapipe|basic render|software adapter|software rasterizer|gdi generic|mesa offscreen|d3d11.?warp|\bwarp\b|microsoft basic|cpu rasterizer/i.test(s);
}

export function inspectGL(gl) {
  const out = {
    webgl: gl ? (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext ? 2 : 1) : 0,
    vendor: '', renderer: '', unmaskedVendor: '', unmaskedRenderer: '',
    software: false, attrs: {},
  };
  if (!gl) return out;
  try {
    out.vendor = String(gl.getParameter(gl.VENDOR) || '');
    out.renderer = String(gl.getParameter(gl.RENDERER) || '');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      out.unmaskedVendor = String(gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) || '');
      out.unmaskedRenderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    }
    const a = gl.getContextAttributes && gl.getContextAttributes();
    if (a) {
      out.attrs = {
        alpha: a.alpha, antialias: a.antialias, depth: a.depth, stencil: a.stencil,
        preserveDrawingBuffer: a.preserveDrawingBuffer,
        powerPreference: a.powerPreference || '',
        failIfMajorPerformanceCaveat: a.failIfMajorPerformanceCaveat,
        desynchronized: !!a.desynchronized,
      };
    }
  } catch (_) {}
  const blob = [out.unmaskedRenderer, out.unmaskedVendor, out.renderer, out.vendor].join(' ');
  out.software = isSoftwareRenderer(blob);
  return out;
}

export function hwAccelHelp() {
  return [
    '【Chrome】右上「︙」→ 設定 → システム（chrome://settings/system）→「ハードウェア アクセラレーションが使用可能な場合は使用する」をオン → 再起動',
    '【Edge】右上「…」→ 設定 → システムとパフォーマンス → 同じ項目をオン → 再起動',
    '確認: アドレス欄に chrome://gpu （Edge は edge://gpu）と入れて、WebGL / WebGL2 が Hardware accelerated か見る',
  ].join('\n');
}

export function shortUA(ua) {
  const s = String(ua || '');
  const m = s.match(/(Firefox|Edg|OPR|Chrome|Safari|Version)\/[\d.]+/g);
  const os = (s.match(/Windows NT [\d.]+|Android [\d.]+|Mac OS X [\d._]+|iPhone OS [\d_]+|Linux/) || [])[0] || '';
  return [os, m ? m.join(' ') : s.slice(0, 80)].filter(Boolean).join(' / ').slice(0, 140);
}

export function describeModeChoice(cur, saved, autoMobile) {
  const label = cur === 'pc' ? 'PC版' : 'モバイル版';
  const auto = autoMobile ? 'モバイル版' : 'PC版';
  const why = autoMobile
    ? (/Android|iPhone|iPad/.test(navigator.userAgent || '')
      ? 'UAがスマホ/タブレット'
      : 'タッチがあり、画面の短辺が820px未満')
    : 'タッチが少ない、または画面が広い（パソコン判定）';
  if (saved) return `選択中: ${label}（前回の選択を記憶。自動判定は${auto}：${why}）`;
  return `選択中: ${label}（自動判定：${why}）`;
}

export function interpret(d) {
  const lines = [];
  if (d.software) {
    lines.push('ソフトウェア描画です。ブラウザのハードウェアアクセラレーションがオフか、GPUが使えていません。オンにして再起動すると改善することが多いです。');
  }
  const empty = d.emptyRafHz, title = d.titleFps, play = d.playFps;
  if (d.inIframe) {
    lines.push('ページがiframeの中で動いています。親ページに埋め込まれていると、ブラウザがフレームレートを落とすことがあります。');
  }
  if (empty > 0 && empty < 36) {
    lines.push('描画なしの rAF がすでに約30Hzです。ディスプレイまたはブラウザ側の制限（ハードウェア加速オフ、省エネ、外部ディスプレイ、垂直同期の間引き）の可能性が高く、ゲームの処理速度だけが原因ではありません。');
  } else if (empty >= 50 && title > 0 && title < 36) {
    lines.push('空の rAF は約' + Math.round(empty) + 'Hzなのに、タイトルの描画が約30fpsです。描画（GPU同期や解像度）に原因がある可能性があります。');
  } else if (empty >= 50 && title >= 50) {
    lines.push('タイトルでは画面のリフレッシュどおりに描画できています。プレイ中だけ約30になるなら、ねこが増えた負荷で60Hz画面の垂直同期が半分（16.7msをわずかに超えると30fps）になっている可能性があります。');
  }
  if (play > 0 && play < 36 && empty >= 50) {
    lines.push('プレイ中の描画が約30fpsです。注ぎの調整は「出す速さ」だけを変え、描画ループ自体は制限しません。');
  }
  if (empty >= 50 && title >= 50 && !(play > 0 && play < 36) && !d.software) {
    lines.push('この診断時点では、ブラウザは画面のリフレッシュで描画できています。');
  }
  if (!lines.length) lines.push('数値がそろい次第、ここに読み取りを出します。');
  return lines;
}

export function formatReport(d) {
  const glName = d.unmaskedRenderer || d.renderer || '(不明)';
  const glVend = d.unmaskedVendor || d.vendor || '(不明)';
  const warn = d.software ? 'はい —— ブラウザのハードウェアアクセラレーションがオフです（またはGPUが使えていません）\n' + hwAccelHelp() : 'いいえ';
  const interp = interpret(d);
  const lines = [
    'ねこ瓶ベンチ 診断  ' + (d.version || ''),
    '画面リフレッシュ推定（描画なし rAF 約1秒）: ' + (d.emptyRafHz ? d.emptyRafHz.toFixed(1) + ' Hz' : '未測定'),
    'タイトルの描画FPS: ' + (d.titleFps != null ? d.titleFps.toFixed(1) : '—'),
    'プレイ中の描画FPS: ' + (d.playFps != null ? d.playFps.toFixed(1) : '—'),
    'WebGL: ' + (d.webgl ? d.webgl : 'なし'),
    'GPU vendor: ' + glVend,
    'GPU renderer: ' + glName,
    'ソフトウェア描画: ' + warn,
    'コンテキスト: powerPreference=' + (d.attrs && d.attrs.powerPreference) + ' antialias=' + (d.attrs && d.attrs.antialias) + ' preserveDrawingBuffer=' + (d.attrs && d.attrs.preserveDrawingBuffer) + ' failIfMajorPerformanceCaveat=' + (d.attrs && d.attrs.failIfMajorPerformanceCaveat),
    'モード: ' + (d.modeText || ''),
    'canvas内部: ' + d.canvasW + ' x ' + d.canvasH + ' / CSS ' + d.cssW + ' x ' + d.cssH + ' / 内部dpr ' + d.internalDpr + ' / devicePixelRatio ' + d.dpr,
    '画面: ' + d.screenW + ' x ' + d.screenH + ' / ウィンドウ ' + d.innerW + ' x ' + d.innerH,
    'JS ms/フレーム: ' + (d.jsMs != null ? d.jsMs.toFixed(2) : '—') + ' / 描画 ms: ' + (d.renderMs != null ? d.renderMs.toFixed(2) : '—'),
    'iframe: ' + (d.inIframe ? 'はい' : 'いいえ'),
    'UA: ' + (d.ua || ''),
    '読み取り:',
    ...interp.map((s) => '・' + s),
  ];
  return lines.join('\n');
}

/** 描画も本体ループの仕事も止めた状態で、空の rAF だけを約1秒数える。 */
export function measureEmptyRaf(ms = 1000) {
  return new Promise((resolve) => {
    let n = 0, t0 = 0, last = 0;
    const tick = (ts) => {
      if (!t0) t0 = ts;
      n++;
      last = ts;
      if (ts - t0 < ms) requestAnimationFrame(tick);
      else resolve(n > 1 ? (n - 1) * 1000 / (last - t0) : 0);
    };
    requestAnimationFrame(tick);
  });
}
