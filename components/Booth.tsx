"use client";

// The booth: preview the camera, pick a look, record five seconds with @rendermate/recorder, and
// wait while Rendermate turns the recording into a clip.
import {createRecorder, type Recorder} from "@rendermate/recorder";
import {useEffect, useRef, useState} from "react";
import {CAPTION_MAX, LOOKS, type Look, SECONDS} from "@/lib/document";

type Stage =
  | {name: "off"}
  | {name: "ready"}
  | {name: "countdown"; n: number}
  | {name: "recording"}
  | {name: "making"}
  | {name: "done"; url: string}
  | {name: "out-of-film"}
  | {name: "error"; message: string};

const getUploadToken = () =>
  fetch("/api/upload-token", {method: "POST"}).then((response) => {
    if (!response.ok) throw new Error("The booth couldn't get an upload token.");
    return response.json();
  });

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function Booth() {
  const [stage, setStage] = useState<Stage>({name: "off"});
  const [look, setLook] = useState<Look>("sunrise");
  const [caption, setCaption] = useState("Greetings from Kiwi Booth");
  const [stream, setStream] = useState<MediaStream>();
  const video = useRef<HTMLVideoElement>(null);
  const recorder = useRef<Recorder>(undefined);

  useEffect(() => {
    if (video.current) video.current.srcObject = stream ?? null;
  }, [stream, stage.name]);

  async function turnOn() {
    try {
      setStream(await navigator.mediaDevices.getUserMedia({video: {width: 1280, height: 720}, audio: true}));
      setStage({name: "ready"});
    } catch {
      setStage({name: "error", message: "The booth needs your camera and microphone. Allow them in the address bar, then try again."});
    }
  }

  async function shoot() {
    for (const n of [3, 2, 1]) {
      setStage({name: "countdown", n});
      await sleep(800);
    }
    // The recorder opens the camera itself; hand it over so phones don't fight over it.
    stream?.getTracks().forEach((track) => track.stop());
    const next = createRecorder({getUploadToken, sources: {camera: true, microphone: true}});
    recorder.current = next;
    try {
      await next.start();
      setStream(next.streams.camera);
      setStage({name: "recording"});
      await sleep(SECONDS * 1000 + 300);
      const files = await next.stop();
      setStage({name: "making"});
      const camera = files.find((file) => file.track === "camera")?.file.path;
      const response = await fetch("/api/clips", {
        method: "POST",
        headers: {"content-type": "application/json"},
        body: JSON.stringify({camera, look, caption}),
      });
      const started = await response.json();
      if (started.error === "out_of_film") return setStage({name: "out-of-film"});
      if (!response.ok) throw new Error(started.error ?? "The booth jammed.");
      for (;;) {
        await sleep(1500);
        const clip = await (await fetch(`/api/clips/${started.id}`)).json();
        if (clip.status === "succeeded" && clip.url) return setStage({name: "done", url: clip.url});
        if (clip.outOfFilm) return setStage({name: "out-of-film"});
        if (clip.status === "failed" || clip.status === "cancelled") throw new Error("The clip didn't come out. Try again?");
      }
    } catch (error) {
      setStage({name: "error", message: error instanceof Error ? error.message : String(error)});
    }
  }

  async function again() {
    setStream(undefined);
    await turnOn();
  }

  const busy = stage.name === "countdown" || stage.name === "recording" || stage.name === "making";

  return (
    <main className="booth">
      <header>
        <img src="/kiwi.png" alt="" className="mark" />
        <h1>Kiwi Booth</h1>
      </header>

      <section className={`stage look-${look}`}>
        {stage.name === "done" ? (
          <video key={stage.url} src={stage.url} className="result" autoPlay loop playsInline controls />
        ) : stream ? (
          <video ref={video} className="preview" autoPlay muted playsInline />
        ) : (
          <button className="turn-on" onClick={turnOn}>
            <span className="lens" />
            Turn on camera
          </button>
        )}
        {stage.name === "countdown" && <div className="countdown" key={stage.n}>{stage.n}</div>}
        {stage.name === "recording" && <div className="rec"><span /> REC</div>}
        {stage.name === "recording" && <div className="progress" style={{animationDuration: `${SECONDS}s`}} />}
        {stage.name === "making" && (
          <div className="making">
            <img src="/kiwi.png" alt="" />
            Developing…
          </div>
        )}
      </section>

      {stage.name === "done" ? (
        <div className="controls">
          <a className="shutter-wide" href={stage.url} download="kiwi-booth.mp4">Download</a>
          <button className="ghost" onClick={again}>Take another</button>
        </div>
      ) : stage.name === "out-of-film" ? (
        <p className="note">The booth is out of film for today. Come back tomorrow, or fork it and use your own key.</p>
      ) : (
        <div className="controls">
          <div className="looks" role="radiogroup" aria-label="Look">
            {(Object.keys(LOOKS) as Look[]).map((key) => (
              <button key={key} role="radio" aria-checked={look === key} className={`chip chip-${key}`} disabled={busy} onClick={() => setLook(key)}>
                {LOOKS[key]}
              </button>
            ))}
          </div>
          <input
            className="caption"
            value={caption}
            maxLength={CAPTION_MAX}
            disabled={busy}
            onChange={(event) => setCaption(event.target.value)}
            aria-label="Caption"
          />
          <button className="shutter" disabled={stage.name !== "ready"} onClick={shoot} aria-label="Record five seconds" />
          {stage.name === "error" && <p className="note error">{stage.message}</p>}
        </div>
      )}

      <footer>
        Five seconds, one look, one MP4. Made with the{" "}
        <a href="https://rendermate.com/docs/recorder">Rendermate recorder</a> and API. Clips are deleted from
        Rendermate after an hour.{" "}
        <a href="https://github.com/tellahq/rendermate-booth">Fork it</a>
      </footer>
    </main>
  );
}
