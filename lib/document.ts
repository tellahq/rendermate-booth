// A booth clip as a Rendermate document (https://rendermate.com/docs/documents): five seconds of
// the camera, mirrored as the preview shows it, with the chosen effect run over it as a shader
// (https://rendermate.com/docs/documents#shaders). The server writes it next to the recording.
import {createHash} from "node:crypto";
import {type Effect, HEIGHT, SECONDS, sksl, WIDTH} from "./effects";

export function boothDocument({camera, effect}: {camera: string; effect: Effect}): string {
  const time = `start: 0, duration: ${SECONDS}`;
  const media = (order: string) => `<media id="camera" common={{${time}, order: "${order}", origin: {x: ${WIDTH / 2}, y: ${HEIGHT / 2}}, transform: {scaleX: -1}}} assetId={camera} audio={{assetId: camera}} destination={{x: 0, y: 0, width: ${WIDTH}, height: ${HEIGHT}}} fit="cover" sampling={{filter: "linear", mipmap: "linear"}} />`;

  let assets = "";
  let picture = media("a1");
  if (effect !== "normal") {
    const source = sksl(effect);
    const sha256 = createHash("sha256").update(source).digest("hex");
    assets = `export const assets = {shaders: [{id: "fx", source: {type: "inline", language: "sksl", sha256: "${sha256}", source: \`${source}\`}}]};\n\n`;
    picture = `<group id="fx" common={{${time}, order: "a1", effects: [{id: "fx", effect: {type: "runtimeShader", shaderId: "fx", uniforms: {size: {type: "values", values: [${WIDTH}, ${HEIGHT}]}}, enabledWhen: true}}]}}>
      ${media("a0")}
    </group>`;
  }

  return `import camera from ${JSON.stringify(camera)};
${assets}
export default (
  <timeline schemaVersion={27} canvas={{width: ${WIDTH}, height: ${HEIGHT}, frameRate: 30, duration: ${SECONDS}, colorSpace: "srgb", alphaMode: "premultiplied"}}>
    <fill id="black" common={{${time}, order: "a0"}} paint={{style: "fill", source: {type: "solid", color: "#000000"}}} />
    ${picture}
  </timeline>
);
`;
}
