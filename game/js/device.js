// 端末名の自動判定: Android Chrome は UA-CH の model、iPhone は画面サイズから機種系統、PC/Mac は OS + GPU。
function gpuName() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return '';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    let r = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return cleanGpu(String(r || ''));
  } catch (_) { return ''; }
}
export function cleanGpu(r) {
  let s = r;
  const m = s.match(/^ANGLE \((.*)\)$/);
  if (m) {
    const parts = m[1].split(',').map((x) => x.trim());
    s = parts[1] || parts[0];
    s = s.replace(/^ANGLE Metal Renderer:\s*/i, '');
    const vk = s.match(/^(?:Vulkan|OpenGL ES|OpenGL)\s*[\d.]*\s*\((.*)\)$/i); if (vk) s = vk[1];
  }
  s = s.replace(/\(0x[0-9a-f]+\)/ig, '').replace(/Direct3D.*$/i, '').replace(/vs_\d_\d.*$/i, '').replace(/\s(OpenGL|Vulkan)\b.*$/i, '')
    .replace(/\(TM\)|\(R\)|®|™/g, '').replace(/^(Google )?SwiftShader.*$/i, 'SwiftShader').replace(/\s+/g, ' ').trim();
  if (/^Apple GPU$/i.test(s)) s = 'Apple GPU';
  return s.slice(0, 32);
}
const IPHONES = [
  [440, 956, 'iPhone 16 Pro Max'], [402, 874, 'iPhone 16 Pro'], [430, 932, 'iPhone 15/16 Plus・Pro Max系'], [393, 852, 'iPhone 14 Pro/15/16系'],
  [390, 844, 'iPhone 12/13/14系'], [428, 926, 'iPhone 12/13 Pro Max・14 Plus系'], [375, 812, 'iPhone X/11 Pro/mini系'],
  [414, 896, 'iPhone XR/11系'], [375, 667, 'iPhone SE/8系'], [414, 736, 'iPhone 8 Plus系'], [420, 912, 'iPhone 17 Air系'],
];
function iphoneModel() {
  const w = Math.min(screen.width, screen.height), h = Math.max(screen.width, screen.height);
  const hit = IPHONES.find(([a, b]) => a === w && b === h);
  return hit ? hit[2] : 'iPhone';
}
export async function detectDevice() {
  const ua = navigator.userAgent || '';
  const gpu = gpuName();
  let model = '', os = '', pv = '';
  try {
    const d = navigator.userAgentData;
    if (d && d.getHighEntropyValues) {
      const v = await d.getHighEntropyValues(['model', 'platform', 'platformVersion']);
      model = (v.model || '').trim(); os = v.platform || ''; pv = v.platformVersion || '';
    }
  } catch (_) {}
  let name = '';
  if (/iPhone/.test(ua)) {
    const iv = (ua.match(/OS (\d+)[_.](\d+)/) || []);
    name = `${iphoneModel()} / iOS ${iv[1] ? iv[1] + '.' + iv[2] : ''}`.trim();
  } else if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) {
    const iv = (ua.match(/Version\/(\d+(?:\.\d+)?)/) || []);
    name = `iPad${iv[1] ? ' / iPadOS ' + iv[1] : ''}`;
  } else if (/Android/.test(ua) || os === 'Android') {
    if (!model) { const m = ua.match(/Android [\d.]+;\s*([^;)]+?)(?:\sBuild|[;)])/); if (m && m[1] !== 'K') model = m[1].trim(); }
    const av = pv ? pv.split('.')[0] : ((ua.match(/Android (\d+)/) || [])[1] || '');
    name = `${model || 'Android端末'} / Android ${av}`.trim();
    if (gpu && !model) name += ' / ' + gpu;
  } else {
    let o = 'PC';
    if (os === 'Windows' || /Windows/.test(ua)) o = pv && parseInt(pv, 10) >= 13 ? 'Windows 11' : 'Windows';
    else if (os === 'macOS' || /Mac OS X/.test(ua)) o = 'Mac';
    else if (os === 'Chrome OS' || /CrOS/.test(ua)) o = 'ChromeOS';
    else if (/Linux/.test(ua)) o = 'Linux';
    name = gpu ? `${o} / ${gpu}` : o;
  }
  return name.replace(/\s+/g, ' ').slice(0, 60);
}
export const RANK_LOCK_MSG = 'この端末ではランキング登録されません（PCはPC版、スマホはモバイル版で登録できます）';

function isIpadLike() {
  const ua = navigator.userAgent || '';
  if (/iPad/.test(ua)) return true;
  // iPadOS 13+ often sends a desktop Macintosh UA; touch points reveal the tablet.
  if (/Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1) return true;
  return false;
}

/** 'mobile' (phone/tablet) or 'pc' (desktop). Used for ranking eligibility. */
export function deviceClass() {
  try {
    const uad = navigator.userAgentData;
    if (uad && typeof uad.mobile === 'boolean') {
      if (uad.mobile) return 'mobile';
      if (isIpadLike()) return 'mobile';
      return 'pc';
    }
  } catch (_) {}
  const ua = navigator.userAgent || '';
  if (/Android|iPhone|iPod/.test(ua)) return 'mobile';
  if (isIpadLike()) return 'mobile';
  try {
    if (window.matchMedia && matchMedia('(pointer: coarse)').matches && matchMedia('(hover: none)').matches) return 'mobile';
  } catch (_) {}
  return 'pc';
}

export function isMobileLike() { return deviceClass() === 'mobile'; }
export function canRankMode(mode) { return mode === deviceClass(); }
