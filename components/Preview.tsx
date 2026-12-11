"use client";

// The live preview: the camera drawn through the chosen effect's shader with WebGL, or, with
// `grid`, through all nine effects at once as Photo Booth's effects grid. The shaders are the
// clip's own (lib/effects.ts), so the preview shows what Rendermate will render.
import {useEffect, useRef, useState} from "react";
import {EFFECT_KEYS, type Effect, glsl, HEIGHT, WIDTH} from "@/lib/effects";

/** Space between the grid's cells, as a fraction of the preview's width. */
export const GAP = 0.012;

const VERTEX = "attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }";

type Program = {program: WebGLProgram; uniforms: Record<"size" | "origin" | "res" | "crop", WebGLUniformLocation | null>};

export function Preview({stream, effect, grid}: {stream: MediaStream; effect: Effect; grid: boolean}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef({effect, grid});
  view.current = {effect, grid};
  // Without WebGL, the plain camera, mirrored.
  const [plain, setPlain] = useState(false);

  useEffect(() => {
    const element = canvas.current;
    const gl = element?.getContext("webgl", {antialias: false, preserveDrawingBuffer: true});
    if (!element || !gl) return setPlain(true);
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    void video.play().catch(() => {});

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
      return shader;
    };
    const vertex = compile(gl.VERTEX_SHADER, VERTEX);
    const programs = Object.fromEntries(
      EFFECT_KEYS.map((key) => {
        const program = gl.createProgram()!;
        gl.attachShader(program, vertex);
        gl.attachShader(program, compile(gl.FRAGMENT_SHADER, glsl(key)));
        gl.bindAttribLocation(program, 0, "a");
        gl.linkProgram(program);
        const at = (name: string) => gl.getUniformLocation(program, name);
        return [key, {program, uniforms: {size: at("size"), origin: at("origin"), res: at("res"), crop: at("crop")}}];
      }),
    ) as Record<Effect, Program>;

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    let frame = 0;
    const draw = () => {
      frame = requestAnimationFrame(draw);
      if (video.readyState < 2 || !video.videoWidth) return;
      const w = Math.min(WIDTH, Math.round(element.clientWidth * Math.min(devicePixelRatio || 1, 2)));
      const h = Math.round((w * HEIGHT) / WIDTH);
      if (element.width !== w || element.height !== h) {
        element.width = w;
        element.height = h;
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
      // Crop the camera to fill 16:9, as the clip's `fit="cover"` does.
      const camera = video.videoWidth / video.videoHeight;
      const crop = camera > WIDTH / HEIGHT ? [WIDTH / HEIGHT / camera, 1] : [1, camera / (WIDTH / HEIGHT)];
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);

      const {effect, grid} = view.current;
      const gap = Math.round(w * GAP);
      const cw = (w - 4 * gap) / 3;
      const ch = (h - 4 * gap) / 3;
      const cells = grid
        ? EFFECT_KEYS.map((key, i) => ({
            key,
            x: Math.round(gap + (i % 3) * (cw + gap)),
            y: Math.round(h - gap - Math.floor(i / 3) * (ch + gap) - ch),
            w: Math.round(cw),
            h: Math.round(ch),
          }))
        : [{key: effect, x: 0, y: 0, w, h}];
      for (const cell of cells) {
        const {program, uniforms} = programs[cell.key];
        gl.useProgram(program);
        gl.viewport(cell.x, cell.y, cell.w, cell.h);
        gl.uniform2f(uniforms.size, WIDTH, HEIGHT);
        gl.uniform2f(uniforms.origin, cell.x, cell.y);
        gl.uniform2f(uniforms.res, cell.w, cell.h);
        gl.uniform2f(uniforms.crop, crop[0], crop[1]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    };
    draw();
    return () => {
      cancelAnimationFrame(frame);
      video.srcObject = null;
    };
  }, [stream]);

  if (plain) {
    return (
      <video
        ref={(video) => {
          if (video && video.srcObject !== stream) video.srcObject = stream;
        }}
        className="live plain"
        autoPlay
        muted
        playsInline
      />
    );
  }
  return <canvas ref={canvas} className="live" />;
}
