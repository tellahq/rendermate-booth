"use client";

// The booth, laid out as Photo Booth: a live preview through the chosen effect, the effects grid,
// a shutter that records five seconds with @rendermate/recorder, and a filmstrip of the clips
// Rendermate made from them.
import {createRecorder} from "@rendermate/recorder";
import {useState} from "react";
import {Preview} from "@/components/Preview";
import {EFFECT_KEYS, EFFECTS, type Effect, SECONDS} from "@/lib/effects";

type Stage =
  | {name: "off"}
  | {name: "ready"}
  | {name: "countdown"; n: number}
  | {name: "recording"}
  | {name: "making"; still?: string}
  | {name: "done"; url: string}
  | {name: "out-of-film"}
  | {name: "error"; message: string};

type Take = {url: string; effect: Effect};

/** Why the server refused. The firewall's own 429 isn't JSON. */
const refusal = (response: Response, body: {error?: string} | null) =>
  body?.error ?? (response.status === 429 ? "That's a lot of clips. Try again in a few minutes." : undefined);

const getUploadToken = () =>
  fetch("/api/upload-token", {method: "POST"}).then(async (response) => {
    const body = await response.json().catch(() => null);
    if (body?.error === "out_of_film") throw new Error("out_of_film");
    if (!response.ok) throw new Error(refusal(response, body) ?? "The booth couldn't get an upload token.");
    return body;
  });

/** The preview's current frame, effect and all, to hold on screen while the clip develops. */
function still() {
  const live = document.querySelector(".screen .live");
  if (live instanceof HTMLCanvasElement) return live.toDataURL("image/jpeg", 0.85);
  if (!(live instanceof HTMLVideoElement) || !live.videoWidth) return undefined;
  const canvas = document.createElement("canvas");
  canvas.width = live.videoWidth;
  canvas.height = live.videoHeight;
  const g = canvas.getContext("2d")!;
  g.scale(-1, 1);
  g.drawImage(live, -canvas.width, 0);
  return canvas.toDataURL("image/jpeg", 0.85);
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function Booth() {
  const [stage, setStage] = useState<Stage>({name: "off"});
  const [effect, setEffect] = useState<Effect>("normal");
  const [stream, setStream] = useState<MediaStream>();
  const [picking, setPicking] = useState(false);
  const [takes, setTakes] = useState<Take[]>([]);

  async function turnOn() {
    try {
      setStream(await navigator.mediaDevices.getUserMedia({video: {width: 1280, height: 720}, audio: true}));
      setStage({name: "ready"});
    } catch {
      setStage({name: "error", message: "Kiwi Booth needs your camera and microphone. Allow them in the address bar."});
    }
  }

  async function shoot() {
    setPicking(false);
    for (const n of [3, 2, 1]) {
      setStage({name: "countdown", n});
      await sleep(900);
    }
    // The recorder opens the camera itself. The preview keeps showing the old stream until the
    // recorder's is live, then the old one is closed.
    const preview = stream;
    const recorder = createRecorder({getUploadToken, sources: {camera: true, microphone: true}});
    try {
      await recorder.start();
      setStream(recorder.streams.camera);
      preview?.getTracks().forEach((track) => track.stop());
      setStage({name: "recording"});
      await sleep(SECONDS * 1000 + 300);
      setStage({name: "making", still: still()});
      const files = await recorder.stop();
      const camera = files.find((file) => file.track === "camera")?.file.path;
      const response = await fetch("/api/clips", {
        method: "POST",
        headers: {"content-type": "application/json"},
        body: JSON.stringify({camera, effect}),
      });
      const started = await response.json().catch(() => null);
      if (started?.error === "out_of_film") return setStage({name: "out-of-film"});
      if (!response.ok) throw new Error(refusal(response, started) ?? "The booth jammed. Try again?");
      for (;;) {
        await sleep(1500);
        const clip = await (await fetch(`/api/clips/${started.id}`)).json();
        if (clip.status === "succeeded" && clip.url) {
          setTakes((all) => [{url: clip.url, effect}, ...all]);
          return setStage({name: "done", url: clip.url});
        }
        if (clip.outOfFilm) return setStage({name: "out-of-film"});
        if (clip.status === "failed" || clip.status === "cancelled") throw new Error("The clip didn't come out. Try again?");
      }
    } catch (error) {
      if (error instanceof Error && error.message === "out_of_film") return setStage({name: "out-of-film"});
      setStage({name: "error", message: error instanceof Error ? error.message : String(error)});
    }
  }

  async function back() {
    stream?.getTracks().forEach((track) => track.stop());
    setStream(undefined);
    await turnOn();
  }

  const busy = stage.name === "countdown" || stage.name === "recording" || stage.name === "making";
  const live = stream?.active && stage.name !== "done";

  return (
    <main className="desk">
      <div className="window">
        <div className="titlebar">
          <span className="lights" aria-hidden>
            <i />
            <i />
            <i />
          </span>
          Kiwi Booth
        </div>

        <section className="screen">
          {stage.name === "done" ? (
            <video key={stage.url} src={stage.url} className="result" autoPlay loop playsInline controls />
          ) : live && stage.name !== "making" ? (
            <Preview key={stream.id} stream={stream} effect={effect} grid={picking} />
          ) : (
            !busy && (
              <div className="off">
                <img src="/kiwi.png" alt="" />
                <button className="tool primary" onClick={() => turnOn().then(() => setPicking(true))}>
                  Turn on camera
                </button>
              </div>
            )
          )}
          {picking && live && (
            <div className="grid">
              {EFFECT_KEYS.map((key) => (
                <button
                  key={key}
                  className={key === effect ? "cell chosen" : "cell"}
                  onClick={() => {
                    setEffect(key);
                    setPicking(false);
                  }}
                >
                  <span>{EFFECTS[key].name}</span>
                </button>
              ))}
            </div>
          )}
          {stage.name === "recording" && <div className="progress" style={{animationDuration: `${SECONDS}s`}} />}
          {stage.name === "making" && (
            <>
              {stage.still && <img src={stage.still} alt="" className="live still" />}
              <p className="developing">Developing…</p>
            </>
          )}
          {stage.name === "error" && <p className="toast">{stage.message}</p>}
          {stage.name === "out-of-film" && (
            <p className="toast">Out of film for today. Fork the booth and use your own key.</p>
          )}
        </section>

        <div className="toolbar">
          <div className="side">
            {stage.name === "done" ? (
              <button className="tool" onClick={back}>
                ‹ Back
              </button>
            ) : (
              <span className="label">{EFFECTS[effect].name}</span>
            )}
          </div>
          <div>
            {stage.name === "countdown" ? (
              <div className="count" aria-live="polite">
                {[3, 2, 1].map((n) => (
                  <span key={n} className={n >= stage.n ? "on" : ""}>
                    {n}
                  </span>
                ))}
              </div>
            ) : stage.name === "done" ? (
              <a className="tool primary" href={stage.url} download="kiwi-booth.mp4">
                Download
              </a>
            ) : (
              <button
                className={stage.name === "recording" ? "shutter rec" : "shutter"}
                disabled={!live || busy}
                onClick={shoot}
                aria-label="Record five seconds"
              >
                <VideoIcon />
              </button>
            )}
          </div>
          <div className="side right">
            <button
              className={picking ? "tool pressed" : "tool"}
              disabled={!live || busy}
              onClick={() => setPicking(!picking)}
            >
              Effects
            </button>
          </div>
        </div>

        <div className="strip">
          {takes.length === 0 && <span className="empty">Your clips show up here</span>}
          {takes.map((take) => (
            <button
              key={take.url}
              className={stage.name === "done" && stage.url === take.url ? "thumb current" : "thumb"}
              disabled={busy}
              onClick={() => setStage({name: "done", url: take.url})}
              aria-label={`${EFFECTS[take.effect].name} clip`}
            >
              <video src={`${take.url}#t=1`} muted playsInline preload="metadata" />
            </button>
          ))}
        </div>
      </div>

      <p className="credit">
        Made with the <a href="https://rendermate.com/docs/recorder">Rendermate recorder</a> and API · Clips are
        deleted after an hour · <a href="https://github.com/tellahq/rendermate-booth">Fork it</a>
      </p>
    </main>
  );
}

function VideoIcon() {
  return (
    <svg width="28" height="18" viewBox="0 0 28 18" aria-hidden>
      <rect x="1" y="2" width="18" height="14" rx="3" fill="#fff" />
      <path d="M20 7.2 26 3.5v11L20 10.8Z" fill="#fff" />
    </svg>
  );
}
