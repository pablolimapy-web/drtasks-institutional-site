"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { HERO_ARTWORK as A } from "./heroArtworkLayers";
import { HeroSvgHighlights } from "./HeroSvgHighlights";

/**
 * Animated hero artwork, from public/hero/drtasks-background-fiel.svg (see
 * scripts/build-hero-artwork.mjs). One WebGL pass moves the artwork's own
 * pixels, so the motion is locked to the drawing and nothing can misalign:
 *  - the ribbons undulate (travelling wave, vertical, WAVE_PX max) inside the
 *    motion mask; building, crane and sky stay perfectly still;
 *  - light bands travel along the ribbons, lighting only the image's own
 *    bright strokes.
 * The <img> underneath is the still frame and the fallback (no WebGL,
 * reduced motion). The loop runs on GSAP's ticker and stops offscreen,
 * with the menu open and in background tabs.
 */

// Continuous shader time: no restarting keyframes at the end of a scan.
// Waves only deform the masked ribbons; construction outlines remain sharp.
const WAVE_PX = 19;
const WAVE_SECONDS = 10.4;
const SCAN_SPEED = 0.115;
const PIXEL_SIZE = 7;

const VERT = `attribute vec2 a_pos; varying vec2 v_uv;
void main() { v_uv = vec2(a_pos.x * .5 + .5, .5 - a_pos.y * .5); gl_Position = vec4(a_pos, 0., 1.); }`;

const FRAG = `precision highp float;
uniform sampler2D u_art; uniform sampler2D u_mask;
uniform vec2 u_scale; uniform vec2 u_offset; uniform float u_t;
varying vec2 v_uv;
const vec2 SIZE = vec2(1672., 941.);
float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * .1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
void main() {
  vec2 uv = clamp(v_uv * u_scale + u_offset, vec2(0.001), vec2(.999));
  float mask = texture2D(u_mask, uv).r;
  // Two travelling phases make the ribbons flex instead of shifting as one sheet.
  float phase = uv.x * 8.1 - uv.y * 3.4;
  float wave = .64 * sin(phase - u_t * ${(6.2831853 / WAVE_SECONDS).toFixed(6)})
             + .36 * sin(uv.x * 14.2 + uv.y * 2.9 - u_t * .89 + 1.3);
  vec2 displaced = clamp(uv + mask * vec2(
    (4.8 * sin(uv.y * 5.3 + u_t * .38)) / SIZE.x,
    (${WAVE_PX.toFixed(1)} * wave) / SIZE.y
  ), vec2(0.001), vec2(.999));
  vec3 c = texture2D(u_art, displaced).rgb;
  // Scan crosses the image continuously, including when the wheel is idle.
  float q = uv.x * .73 + (1. - uv.y) * .27;
  float sweep = mod(u_t * ${SCAN_SPEED.toFixed(3)}, 1.40) - .20;
  float distance = abs(q - sweep);
  float core = 1. - smoothstep(.004, .031, distance);
  float halo = 1. - smoothstep(.012, .125, distance);
  float luminous = smoothstep(.35, .74, max(dot(c, vec3(.2126,.7152,.0722)), c.b * .76));
  // 7px cells light up selectively when the scanning light crosses a ribbon.
  // Smooth phase modulation prevents harsh on/off pixel flicker.
  float seed = hash21(floor(uv * SIZE / ${PIXEL_SIZE.toFixed(1)}));
  float glint = step(.941, seed) * (.58 + .42 * sin(u_t * 2.6 + seed * 12.0));
  float sparkle = glint * core * luminous * mask;
  vec3 scanColor = vec3(.41, .82, 1.);
  c = min(vec3(1.), c + scanColor * luminous * mask * (.19 * core + .10 * halo)
                   + vec3(.43, .84, 1.) * sparkle * .53);
  // The underlying high-res still stays crisp outside the moving waves.
  gl_FragColor = vec4(c, clamp(mask * .92, 0., 1.));
}`;

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export function OperationalFlowOverlay({ className }: { className: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: false, powerPreference: "low-power" });
    if (!gl) return;

    let disposed = false, ready = false, visible = true, time = 0;
    let uScale: WebGLUniformLocation | null = null, uOffset: WebGLUniformLocation | null = null, uT: WebGLUniformLocation | null = null;

    const shader = (type: number, source: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      return s;
    };
    const program = gl.createProgram()!;
    gl.attachShader(program, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      if (process.env.NODE_ENV !== "production") console.warn("[hero] WebGL program failed:", gl.getProgramInfoLog(program));
      return;
    }
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    uScale = gl.getUniformLocation(program, "u_scale");
    uOffset = gl.getUniformLocation(program, "u_offset");
    uT = gl.getUniformLocation(program, "u_t");

    const texture = (unit: number, img: HTMLImageElement, name: string) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      gl.uniform1i(gl.getUniformLocation(program, name), unit);
    };

    // Same framing as the <img> underneath: object-fit: cover, centered.
    const resize = () => {
      // The still image underneath is full-resolution. Only the translucent
      // moving ribbon pixels need a framebuffer; bound its GPU fill-rate.
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      const maxPixels = window.innerWidth <= 720 ? 560_000 : 1_180_000;
      const scale = Math.min(1, Math.sqrt(maxPixels / (w * h)));
      const nextWidth = Math.max(1, Math.round(w * scale));
      const nextHeight = Math.max(1, Math.round(h * scale));
      if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
        canvas.width = nextWidth;
        canvas.height = nextHeight;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      const s = Math.max(w / 1672, h / 941);
      const dw = 1672 * s, dh = 941 * s;
      gl.uniform2f(uScale, w / dw, h / dh);
      gl.uniform2f(uOffset, (dw - w) / 2 / dw, (dh - h) / 2 / dh);
      draw();
    };
    const draw = () => {
      if (!ready) return;
      gl.uniform1f(uT, time);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const tick = (_: number, deltaMs: number) => {
      if (!visible || document.hidden || document.body.dataset.drtasksMenuOpen === "true") return;
      // GSAP owns the only animation clock; no second requestAnimationFrame.
      // Bound large tab-resume gaps without freezing the scan's phase.
      time += Math.min(Math.max(deltaMs, 0), 42) / 1000;
      draw();
    };

    const ro = new ResizeObserver(resize);
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { threshold: 0.01 });

    Promise.all([loadImage(A.image), loadImage(A.mask)]).then(([art, mask]) => {
      if (disposed) return;
      texture(0, art, "u_art");
      texture(1, mask, "u_mask");
      ready = true;
      ro.observe(canvas);
      io.observe(canvas);
      resize();
      canvas.dataset.ready = "true";
      gsap.ticker.add(tick);
    }).catch(() => { /* keep the still <img> */ });

    const onLost = (e: Event) => { e.preventDefault(); ready = false; delete canvas.dataset.ready; };
    canvas.addEventListener("webglcontextlost", onLost);

    return () => {
      disposed = true;
      gsap.ticker.remove(tick);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className={className} data-codrops-flow-waves aria-hidden="true" />
      <HeroSvgHighlights className={className} />
      {A.vectors ? (
        <svg className={className} viewBox="0 0 1672 941" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
          <defs dangerouslySetInnerHTML={{ __html: A.defs }} />
          <g dangerouslySetInnerHTML={{ __html: A.vectors }} />
        </svg>
      ) : null}
    </>
  );
}
