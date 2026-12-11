// The booth's effects, each written once as the body of `float4 effect(float2 p)`: `p` is a pixel
// of the 1280×720 clip, `px(q)` reads the (mirrored) camera at `q`, and `size` is the clip's size.
// The same body runs as SkSL in the Rendermate document (lib/document.ts) and as GLSL in the live
// preview (components/Preview.tsx), so what you see is what you get.

export const WIDTH = 1280;
export const HEIGHT = 720;
/** Seconds of video every clip is. */
export const SECONDS = 5;

export const EFFECTS = {
  sepia: {
    name: "Sepia",
    body: `float l = lum(px(p).rgb);
return float4(clamp(float3(l) * float3(1.07, 0.88, 0.66) + float3(0.04, 0.02, 0.0), 0.0, 1.0), 1.0);`,
  },
  thermal: {
    name: "Thermal",
    body: `float t = lum(px(p).rgb);
float3 c = mix(float3(0.04, 0.0, 0.3), float3(0.75, 0.0, 0.7), clamp(t * 3.0, 0.0, 1.0));
c = mix(c, float3(1.0, 0.3, 0.0), clamp(t * 3.0 - 1.0, 0.0, 1.0));
c = mix(c, float3(1.0, 0.95, 0.35), clamp(t * 3.0 - 2.0, 0.0, 1.0));
return float4(c, 1.0);`,
  },
  xray: {
    name: "X-Ray",
    body: `float l = smoothstep(0.15, 0.95, 1.0 - lum(px(p).rgb));
return float4(l * 0.78, l * 0.9, l, 1.0);`,
  },
  comic: {
    name: "Comic",
    body: `float3 c = px(p).rgb;
float e = abs(lum(px(p + float2(2.0, 0.0)).rgb) - lum(px(p - float2(2.0, 0.0)).rgb))
  + abs(lum(px(p + float2(0.0, 2.0)).rgb) - lum(px(p - float2(0.0, 2.0)).rgb));
float3 poster = clamp(floor(c * 4.0 + 0.5) / 4.0 * 1.1, 0.0, 1.0);
return float4(mix(poster, float3(0.05), smoothstep(0.12, 0.3, e)), 1.0);`,
  },
  normal: {name: "Normal", body: `return px(p);`},
  popart: {
    name: "Pop Art",
    body: `float2 cell = floor(p * 2.0 / size);
float l = lum(px((p - cell * size * 0.5) * 2.0).rgb);
float k = cell.x + cell.y * 2.0;
float3 a = float3(0.95, 0.15, 0.45);
float3 b = float3(1.0, 0.85, 0.1);
if (k > 0.5 && k < 1.5) { a = float3(0.1, 0.35, 0.9); b = float3(0.45, 1.0, 0.75); }
else if (k > 1.5 && k < 2.5) { a = float3(0.2, 0.75, 0.25); b = float3(1.0, 0.5, 0.85); }
else if (k > 2.5) { a = float3(1.0, 0.45, 0.0); b = float3(0.55, 0.85, 1.0); }
float3 c = mix(float3(0.06), a, step(0.3, l));
return float4(mix(c, b, step(0.6, l)), 1.0);`,
  },
  twirl: {
    name: "Twirl",
    body: `float2 c = size * 0.5;
float2 d = p - c;
float r = length(d);
float R = size.y * 0.48;
if (r < R) {
  float a = (1.0 - r / R) * (1.0 - r / R) * 3.0;
  d = float2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a));
}
return px(c + d);`,
  },
  bulge: {
    name: "Bulge",
    body: `float2 c = size * float2(0.5, 0.45);
float2 d = p - c;
float r = length(d);
float R = size.y * 0.5;
if (r < R) { d = d * pow(r / R, 0.6); }
return px(c + d);`,
  },
  mirror: {
    name: "Mirror",
    body: `float2 q = p;
if (q.x > size.x * 0.5) { q.x = size.x - q.x; }
return px(q);`,
  },
} as const;

export type Effect = keyof typeof EFFECTS;

/** In the effects grid's order, Normal in the middle. */
export const EFFECT_KEYS = Object.keys(EFFECTS) as Effect[];

const LUM = `float lum(float3 c) { return dot(c, float3(0.299, 0.587, 0.114)); }\n`;

/** The effect as a Rendermate shader: it reads the camera node it runs over as `image`. */
export function sksl(effect: Effect) {
  return `uniform shader image;
uniform float2 size;
float4 px(float2 q) { return float4(image.eval(q)); }
${LUM}float4 effect(float2 p) {
${EFFECTS[effect].body}
}
half4 main(float2 p) { return half4(effect(p)); }
`;
}

/** The effect as a WebGL fragment shader over the camera's video in `tex`, drawn into the
 * viewport at `origin` of `res` pixels, the video cropped by `crop` to fill it. */
export function glsl(effect: Effect) {
  return `precision highp float;
#define float2 vec2
#define float3 vec3
#define float4 vec4
uniform sampler2D tex;
uniform vec2 size;
uniform vec2 origin;
uniform vec2 res;
uniform vec2 crop;
float4 px(float2 q) {
  vec2 uv = q / size;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0, 0.0, 0.0, 1.0);
  uv = (uv - 0.5) * crop + 0.5;
  return texture2D(tex, vec2(1.0 - uv.x, uv.y));
}
${LUM}float4 effect(float2 p) {
${EFFECTS[effect].body}
}
void main() {
  vec2 uv = (gl_FragCoord.xy - origin) / res;
  gl_FragColor = effect(vec2(uv.x, 1.0 - uv.y) * size);
}
`;
}
