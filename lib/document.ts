// A booth clip as a Rendermate document (https://rendermate.com/docs/documents): five seconds of
// the camera, square, in one of a few looks. The server writes it as a `.rmate` file next to the
// recording and exports it.

export const LOOKS = {
  sunrise: "Sunrise",
  spotlight: "Spotlight",
  postcard: "Postcard",
} as const;

export type Look = keyof typeof LOOKS;

/** The longest caption, which fits on one line in every look. */
export const CAPTION_MAX = 28;

/** Seconds of video every clip is, whatever was recorded. */
export const SECONDS = 5;
const SIZE = 1080;
const T = `start: 0, duration: ${SECONDS}`;
const SAMPLING = `sampling={{filter: "linear", mipmap: "linear"}}`;

/** The kiwi with its speed lines, uploaded once to the workspace (lib/kiwi.ts). */
export const KIWI_PATH = "booth/kiwi.png";
const KIWI_W = 300;
const KIWI_H = Math.round((300 * 450) / 716);

export function boothDocument({camera, look, caption}: {camera: string; look: Look; caption: string}): string {
  const text = JSON.stringify(caption);
  const imports = [
    `import camera from ${JSON.stringify(camera)};`,
    `import kiwi from ${JSON.stringify(KIWI_PATH)};`,
    `import heading from "host://font/montserrat" with {family: "Montserrat", weight: "800", style: "normal"};`,
    `import serif from "host://font/playfair-display" with {family: "Playfair Display", weight: "700", style: "normal"};`,
    `import hand from "host://font/caveat" with {family: "Caveat", weight: "700", style: "normal"};`,
  ];
  return `${imports.join("\n")}

export default (
  <timeline schemaVersion={27} canvas={{width: ${SIZE}, height: ${SIZE}, frameRate: 30, duration: ${SECONDS}, colorSpace: "srgb", alphaMode: "premultiplied"}}>
    ${NODES[look](text).join("\n    ")}
  </timeline>
);
`;
}

/** Hops up and down every half second, for the whole clip. */
function bob(height: number) {
  const keys = Array.from({length: SECONDS * 4 + 1}, (_, i) => `[${i / 4}, ${i % 2 ? -height : 0}, "easeInOutSine"]`);
  return `Doc.keys(${keys.join(", ")})`;
}

function rounded(x: number, y: number, w: number, h: number, r: number) {
  const c = `{x: ${r}, y: ${r}}`;
  return `{type: "roundedRect", rect: {rect: {x: ${x}, y: ${y}, width: ${w}, height: ${h}}, topLeft: ${c}, topRight: ${c}, bottomRight: ${c}, bottomLeft: ${c}}}`;
}

function shadow(dy: number, blur: number, color: string) {
  return `{id: "shadow", effect: {type: "dropShadow", dx: 0, dy: ${dy}, radiusX: ${blur}, radiusY: ${blur}, color: "${color}", shadowOnly: true}}`;
}

const NODES: Record<Look, (caption: string) => string[]> = {
  // A warm gradient, the camera popping in on a rounded card, and the kiwi dashing past the caption.
  sunrise: (caption) => {
    const [x, y, w] = [150, 70, 780];
    const card = rounded(x, y, w, w, 56);
    const pop = `origin: {x: ${x + w / 2}, y: ${y + w / 2}}, transform: {scaleX: Doc.keys([0, 0.9, "easeOutBack"], [0.6, 1]), scaleY: Doc.keys([0, 0.9, "easeOutBack"], [0.6, 1])}`;
    return [
      `<fill id="bg" common={{${T}, order: "a0"}} paint={{style: "fill", source: {type: "gradient", gradient: {type: "linear", start: {x: 0, y: 0}, end: {x: ${SIZE}, y: ${SIZE}}, stops: [{offset: 0, color: "#ffd3a5"}, {offset: 1, color: "#fd6585"}], tileMode: "clamp"}}}} />`,
      `<shape id="card-shadow" common={{${T}, order: "a1", ${pop}, effects: [${shadow(28, 40, "#7a1f3d66")}]}} geometry={${card}} paint={{style: "fill", source: {type: "solid", color: "#000000"}}} />`,
      `<media id="camera" common={{${T}, order: "a2", ${pop}, clip: ${card}}} assetId={camera} audio={{assetId: camera}} destination={{x: ${x}, y: ${y}, width: ${w}, height: ${w}}} fit="cover" ${SAMPLING} />`,
      `<text id="caption" common={{${T}, order: "a3", opacity: Doc.keys([0.4, 0], [0.9, 1])}} content={{type: "paragraph", text: ${caption}, position: {x: 60, y: 862}, width: 960, height: 96, verticalAlign: "center", align: "center", style: {fontId: heading, fontSize: 54, color: "#ffffff"}}} />`,
      `<media id="kiwi" common={{${T}, order: "a4", transform: {translateX: Doc.keys([0.8, -${KIWI_W / 2}, "easeInOutSine"], [3.6, ${SIZE}])}}} assetId={kiwi} destination={{x: 0, y: 962, width: ${KIWI_W / 2}, height: ${Math.round(KIWI_H / 2)}}} fit="contain" ${SAMPLING} />`,
    ];
  },
  // A dark stage, the camera in a glowing circle, an elegant caption and a small bobbing kiwi.
  spotlight: (caption) => {
    const [cx, cy, r] = [540, 470, 380];
    const circle = `{type: "circle", center: {x: ${cx}, y: ${cy}}, radius: ${r}}`;
    return [
      `<fill id="bg" common={{${T}, order: "a0"}} paint={{style: "fill", source: {type: "gradient", gradient: {type: "radial", center: {x: ${cx}, y: ${cy}}, radius: 760, stops: [{offset: 0, color: "#3a3550"}, {offset: 1, color: "#0b0a12"}], tileMode: "clamp"}}}} />`,
      `<shape id="ring" common={{${T}, order: "a1", effects: [{id: "glow", effect: {type: "glow", threshold: 0, softness: 0.8, radius: 36, intensity: 1}}]}} geometry={{type: "circle", center: {x: ${cx}, y: ${cy}}, radius: ${r + 10}}} paint={{style: "stroke", strokeWidth: 6, source: {type: "solid", color: "#ffd36b"}}} />`,
      `<media id="camera" common={{${T}, order: "a2", clip: ${circle}}} assetId={camera} audio={{assetId: camera}} destination={{x: ${cx - r}, y: ${cy - r}, width: ${2 * r}, height: ${2 * r}}} fit="cover" ${SAMPLING} />`,
      `<text id="caption" common={{${T}, order: "a4", opacity: Doc.keys([0.3, 0], [1.1, 1])}} content={{type: "paragraph", text: ${caption}, position: {x: 60, y: 880}, width: 960, height: 150, verticalAlign: "center", align: "center", style: {fontId: serif, fontSize: 60, color: "#ffe9b0"}}} />`,
      `<media id="kiwi" common={{${T}, order: "a5", transform: {translateY: ${bob(10)}}}} assetId={kiwi} destination={{x: 890, y: 40, width: ${Math.round(KIWI_W / 2)}, height: ${Math.round(KIWI_H / 2)}}} fit="contain" ${SAMPLING} />`,
    ];
  },
  // A tilted instant photo on a cream table, with the caption handwritten under the picture.
  postcard: (caption) => {
    const [x, y, w, h] = [150, 90, 780, 900];
    const photo = rounded(x + 40, y + 40, w - 80, w - 80, 6);
    const tilt = `origin: {x: 540, y: 540}, transform: {rotate: Doc.deg(Doc.keys([0, -7, "easeOutBack"], [0.8, -3]))}`;
    return [
      `<fill id="bg" common={{${T}, order: "a0"}} paint={{style: "fill", source: {type: "solid", color: "#efe6d6"}}} />`,
      `<group id="print" common={{${T}, order: "a1", ${tilt}}}>
      <shape id="paper" common={{${T}, order: "a0", effects: [${shadow(18, 30, "#5a3d1f55")}]}} geometry={${rounded(x, y, w, h, 10)}} paint={{style: "fill", source: {type: "solid", color: "#ffffff"}}} />
      <shape id="paper-face" common={{${T}, order: "a1"}} geometry={${rounded(x, y, w, h, 10)}} paint={{style: "fill", source: {type: "solid", color: "#fffdf8"}}} />
      <media id="camera" common={{${T}, order: "a2", clip: ${photo}}} assetId={camera} audio={{assetId: camera}} destination={{x: ${x + 40}, y: ${y + 40}, width: ${w - 80}, height: ${w - 80}}} fit="cover" ${SAMPLING} />
      <text id="caption" common={{${T}, order: "a3"}} content={{type: "paragraph", text: ${caption}, position: {x: ${x + 30}, y: ${y + w - 20}}, width: ${w - 60}, height: ${h - w + 10}, verticalAlign: "center", align: "center", style: {fontId: hand, fontSize: 64, color: "#2b2b33"}}} />
    </group>`,
    ];
  },
};
