/** Classic instant-frame ratio — width / height. Viewfinder, capture, and
 *  Polaroid display all lock to this so every phone crops the same. */
export const POLAROID_RATIO = 3 / 4;

/** Max long edge for saved jpegs (portrait height). */
export const POLAROID_MAX_EDGE = 1280;

function fmtDigicamStamp(d: Date) {
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${mm}/${dd}/${yyyy}`;
}

/** Early-2000s digicam — faded pastels, milky lift, soft light leaks. */
export function applyDigicamGrade(
  canvas: HTMLCanvasElement,
  stampAt?: Date,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width, height } = canvas;

  const graded = document.createElement("canvas");
  graded.width = width;
  graded.height = height;
  const g = graded.getContext("2d")!;
  g.filter =
    "saturate(0.94) contrast(0.97) brightness(1.05) hue-rotate(12deg) sepia(0.1)";
  g.drawImage(canvas, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(graded, 0, 0);

  const img = ctx.getImageData(0, 0, width, height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const gCh = d[i + 1];
    const b = d[i + 2];
    const lum = (r + gCh + b) / 765;
    d[i] = Math.min(255, r * 0.95 + 12 + (lum < 0.35 ? 6 : 0));
    d[i + 1] = Math.min(255, gCh * 0.95 + 11 + (lum < 0.35 ? 7 : 0));
    d[i + 2] = Math.min(255, b * 0.96 + 15 + (lum < 0.35 ? 10 : 0));
    const n = (Math.random() - 0.5) * 10;
    d[i] = Math.min(255, Math.max(0, d[i] + n));
    d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + n * 0.95));
    d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + n * 1.05));
  }
  ctx.putImageData(img, 0, 0);

  ctx.globalCompositeOperation = "screen";
  ctx.fillStyle = "rgba(255, 248, 236, 0.07)";
  ctx.fillRect(0, 0, width, height);

  const pastel = ctx.createLinearGradient(0, 0, width, height);
  pastel.addColorStop(0, "rgba(186, 220, 255, 0.16)");
  pastel.addColorStop(0.45, "rgba(255, 236, 248, 0.08)");
  pastel.addColorStop(1, "rgba(255, 220, 180, 0.14)");
  ctx.fillStyle = pastel;
  ctx.globalCompositeOperation = "soft-light";
  ctx.fillRect(0, 0, width, height);

  const leak = ctx.createRadialGradient(0, 0, 0, 0, 0, width * 0.75);
  leak.addColorStop(0, "rgba(255, 170, 210, 0.22)");
  leak.addColorStop(0.55, "rgba(255, 230, 160, 0.08)");
  leak.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = leak;
  ctx.globalCompositeOperation = "screen";
  ctx.fillRect(0, 0, width, height);

  const flash = ctx.createRadialGradient(
    width * 0.5,
    height * 0.3,
    width * 0.05,
    width * 0.5,
    height * 0.35,
    width * 0.88,
  );
  flash.addColorStop(0, "rgba(255,255,255,0.18)");
  flash.addColorStop(0.5, "rgba(255,255,255,0.04)");
  flash.addColorStop(1, "rgba(120, 140, 180, 0.12)");
  ctx.fillStyle = flash;
  ctx.globalCompositeOperation = "soft-light";
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = "source-over";

  if (stampAt) {
    const pad = Math.max(10, width * 0.028);
    const fontSize = Math.max(12, Math.round(width * 0.042));
    const text = fmtDigicamStamp(stampAt);
    ctx.font = `700 ${fontSize}px "Courier New", Courier, monospace`;
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    ctx.shadowColor = "rgba(0,0,0,0.75)";
    ctx.shadowBlur = 3;
    ctx.shadowOffsetX = 1;
    ctx.shadowOffsetY = 1;
    ctx.fillStyle = "#ff6b2c";
    ctx.fillText(text, width - pad, height - pad);
    ctx.shadowColor = "transparent";
  }
}

/** Center-crop a video frame into a fixed polaroid canvas (object-cover). */
export function grabPolaroidFrame(
  video: HTMLVideoElement,
  mirror = false,
  stamp = true,
): HTMLCanvasElement {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) {
    const empty = document.createElement("canvas");
    empty.width = Math.round(POLAROID_MAX_EDGE * POLAROID_RATIO);
    empty.height = POLAROID_MAX_EDGE;
    return empty;
  }

  let sx: number;
  let sy: number;
  let sw: number;
  let sh: number;
  if (vw / vh > POLAROID_RATIO) {
    sh = vh;
    sw = vh * POLAROID_RATIO;
    sx = (vw - sw) / 2;
    sy = 0;
  } else {
    sw = vw;
    sh = vw / POLAROID_RATIO;
    sx = 0;
    sy = (vh - sh) / 2;
  }

  const scale = Math.min(1, POLAROID_MAX_EDGE / sh);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(sw * scale);
  canvas.height = Math.round(sh * scale);
  const ctx = canvas.getContext("2d")!;
  if (mirror) {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  applyDigicamGrade(canvas, stamp ? new Date() : undefined);
  return canvas;
}

export { fmtDigicamStamp };
