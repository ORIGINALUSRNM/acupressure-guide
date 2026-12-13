"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  Info,
  Layers,
  Search,
  X,
  ScanLine,
  Leaf,
  ArrowLeft,
} from "lucide-react";
import Viewer, { type Body } from "./viewer";
import {
  channels,
  points,
  getPoint,
  guides,
  exactGuide,
  match,
  Point,
  queryLimit,
  safetyMessage,
} from "./data";
import { locationFor } from "./locations";

function Disclaimer() {
  return (
    <p className="disclaimer">
      <strong>Prototype disclaimer</strong>
      This prototype has not been fully validated. We know of no errors in the
      recommendations, but some may have gone undetected. Use them at your own
      discretion and with guidance from a qualified medical or traditional
      Chinese medicine (TCM) practitioner.
    </p>
  );
}

function Logo() {
  return (
    <svg
      width="44"
      height="44"
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinejoin="round"
    >
      <path d="M24 39Q5 23 24 5Q43 23 24 39ZM24 39Q4 39 5 15Q13 16 16 21M24 39Q44 39 43 15Q35 16 32 21M24 39Q13 45 1 31L9 30M24 39Q35 45 47 31L39 30" />
    </svg>
  );
}
function Hand() {
  return (
    <svg
      className="hand"
      viewBox="0 0 154 166"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    >
      <g transform="rotate(20 77 85)">
        <path
          fill="#edf6f4"
          d="M66 190Q65 149 46 134L12 106C0 96 10 86 22 91L48 103Q54 105 52 91L42 34C40 20 54 17 58 30L70 78L69 14C69 0 85 1 85 14L88 77L96 21C98 9 112 13 111 26L106 82L119 47C123 36 136 41 133 52L122 105Q120 123 112 137Q106 151 120 186"
        />
        <path d="M52 101Q69 112 69 125M75 95L84 129M91 93L94 124M104 99L102 127M48 47l9-2M74 35h7M99 42l7 1M121 61l6 2M50 111l-10 5M55 129Q62 131 65 138" />
      </g>
      <circle
        cx="50"
        cy="98"
        r="14"
        fill="#198698"
        fillOpacity=".16"
        stroke="none"
      />
      <circle
        cx="50"
        cy="98"
        r="6"
        fill="#13778a"
        stroke="white"
        strokeWidth="2"
      />
    </svg>
  );
}
export default function Home() {
  const [body, setBody] = useState<Body>("Reference");
  const [active, setActive] = useState(""),
    [point, setPoint] = useState<Point>(),
    [query, setQuery] = useState(""),
    [result, setResult] = useState<ReturnType<typeof match>>(),
    [filter, setFilter] = useState("");
  const [walkthrough, setWalkthrough] = useState<(typeof guides)[number]>();
  const stepIndex =
    point && walkthrough ? walkthrough.steps.indexOf(point) : -1;
  const [available, setAvailable] = useState(false);
  const [useAI, setUseAI] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const pending = useRef<AbortController | null>(null);
  useEffect(() => {
    fetch("/api/match")
      .then((r) => r.json())
      .then((data) => setAvailable(data.enabled === true))
      .catch(() => {});
    return () => pending.current?.abort();
  }, []);
  function cancelLookup() {
    pending.current?.abort();
    pending.current = null;
    setBusy(false);
  }
  async function search() {
    const text = query.trim();
    if (!text || pending.current) return;
    setNotice("");
    if (!useAI || safetyMessage(text) || exactGuide(text)) {
      setResult(match(text));
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    let ids: string[] | undefined;
    try {
      const response = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: text, consent: true }),
        signal: controller.signal,
      });
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data.ids)) ids = data.ids;
      }
    } catch {
      /* A network interruption leaves the local library available. */
    }
    if (controller.signal.aborted) return;
    pending.current = null;
    setBusy(false);
    setNotice(
      ids
        ? "AI matched your text against the local guide library."
        : "AI unavailable. Showing local keyword results.",
    );
    setResult(match(text, ids));
  }
  const library = useRef<HTMLDialogElement>(null);
  const [term, setTerm] = useState("");
  const visibleGuides = guides.filter(
    (g) =>
      [g.label, g.category, ...g.codes]
        .join(" ")
        .toLowerCase()
        .includes(term.trim().toLowerCase()) ||
      (term.trim() && g.pattern.test(term.trim().toLowerCase())),
  );
  function chooseGuide(label: string) {
    library.current?.close();
    cancelLookup();
    setQuery(label);
    setNotice("");
    setResult(match(label));
  }
  const browseButton = (
    <button
      type="button"
      className="browse"
      onClick={() => {
        setTerm("");
        library.current?.showModal();
      }}
    >
      <BookOpen size={15} />
      Browse all {guides.length} guides
      <ArrowRight size={15} />
    </button>
  );
  const modal = useRef<HTMLDialogElement>(null);
  const select = useCallback((p: Point, guide?: (typeof guides)[number]) => {
    if (guide) setNotice("");
    setWalkthrough(guide);
    cancelLookup();
    if (window.innerWidth <= 900)
      document.querySelector(".viewer")?.scrollIntoView();
    setActive(p.meridian);
    setPoint(p);
  }, []);
  function moveStep(index: number) {
    if (walkthrough) select(walkthrough.steps[index], walkthrough);
  }
  function returnToGuide(finished = false) {
    if (finished && walkthrough)
      setNotice(`Completed ${walkthrough.label} · both sides`);
    setPoint(undefined);
    setActive("");
    setWalkthrough(undefined);
    requestAnimationFrame(() =>
      document.querySelector<HTMLButtonElement>(".results .back")?.focus(),
    );
  }
  function channel(id: string) {
    setWalkthrough(undefined);
    cancelLookup();
    setNotice("");
    if (id && window.innerWidth <= 900)
      document.querySelector(".viewer")?.scrollIntoView();
    setActive(id);
    setPoint(undefined);
    setResult(undefined);
    setFilter("");
  }
  const current = channels.find(([id]) => id === active);
  const list = points.filter(
    (p) =>
      p.side === "L" &&
      p.meridian === active &&
      (p.code + p.name_pinyin)
        .toLowerCase()
        .includes(filter.toLowerCase().replace(/[ -]/g, "")),
  );
  function row(p: Point, step?: number) {
    return (
      <button className="row" key={p.code} onClick={() => select(p)}>
        {step && <span className="step">{step}</span>}
        <b>{p.code}</b>
        {p.name_pinyin}
        <Info size={17} />
      </button>
    );
  }
  return (
    <main>
      <header>
        <div className="brand">
          <Logo />
          Meridian
        </div>
        <div className="models" role="group" aria-label="Body model">
          {(["Reference", "Male", "Female"] as const).map((option) => (
            <button
              key={option}
              aria-pressed={body === option}
              onClick={() => setBody(option)}
            >
              {option}
            </button>
          ))}
        </div>
        <button className="help" onClick={() => modal.current?.showModal()}>
          <BookOpen size={17} />
          How to use
        </button>
      </header>
      <div className="workspace">
        <aside className="panel menu">
          <h2>Meridians</h2>
          <button
            className="all"
            aria-pressed={!active}
            onClick={() => channel("")}
          >
            <Layers size={17} />
            All meridians{!active && <Check size={17} />}
          </button>
          {channels.map(([id, name, color]) => (
            <button
              aria-pressed={id === active}
              key={id}
              onClick={() => channel(id === active ? "" : id)}
            >
              <i style={{ background: color }} />
              {name}
              <small>{id}</small>
            </button>
          ))}
        </aside>
        <Viewer
          key={body}
          body={body}
          active={active}
          point={point}
          onSelect={select}
        />
        <div className="right">
          {point ? (
            <section
              className={walkthrough ? "panel detail guided" : "panel detail"}
            >
              <button
                className="back"
                onClick={() => (result ? returnToGuide() : setPoint(undefined))}
              >
                <ArrowLeft size={16} />
                {walkthrough
                  ? "Back to recipe"
                  : result
                    ? "Results"
                    : current?.[1] + " points"}
              </button>
              {walkthrough && (
                <div className="progress" role="status" aria-atomic="true">
                  <div>
                    <strong>{walkthrough.label}</strong>
                    <span>
                      Step {stepIndex + 1} of {walkthrough.steps.length}
                    </span>
                  </div>
                  <div className="track" aria-hidden="true">
                    {walkthrough.steps.map((step, i) => (
                      <span
                        key={step.id}
                        className={i <= stepIndex ? "done" : ""}
                      />
                    ))}
                  </div>
                  <span className="spoken">
                    {point.name_pinyin} {point.code},{" "}
                    {point.side === "L" ? "left" : "right"} side
                  </span>
                </div>
              )}
              <h2>
                {point.name_pinyin} <em>{point.code}</em>
              </h2>
              <p>
                {current?.[1]} meridian ·{" "}
                {point.side === "L" ? "Left" : "Right"} side
              </p>
              <h3>How to locate</h3>
              <p>{locationFor(point)}</p>
              {!walkthrough && (
                <button
                  className="primary"
                  onClick={() =>
                    select(getPoint(point.code, point.side === "L" ? "R" : "L"))
                  }
                >
                  Show opposite side <ScanLine size={18} />
                </button>
              )}
              {walkthrough && (
                <>
                  <p className="technique">
                    Use light fingertip pressure for 15–30 seconds on intact,
                    healthy skin. Stop if it hurts.
                  </p>
                  <div className="navigation">
                    <button
                      disabled={stepIndex === 0}
                      onClick={() => moveStep(stepIndex - 1)}
                    >
                      <ArrowLeft size={16} />
                      Previous
                    </button>
                    {stepIndex === walkthrough.steps.length - 1 ? (
                      <button
                        className="primary"
                        onClick={() => returnToGuide(true)}
                      >
                        Finish <Check size={16} />
                      </button>
                    ) : (
                      <button
                        className="primary"
                        onClick={() => moveStep(stepIndex + 1)}
                      >
                        {stepIndex + 1 === walkthrough.codes.length
                          ? "Start right side"
                          : "Next"}{" "}
                        <ArrowRight size={16} />
                      </button>
                    )}
                  </div>
                  <p className="note">{walkthrough.caution}</p>
                </>
              )}
              {!walkthrough && (
                <p className="note">
                  {point.code === "LI4" ? "Avoid LI4 during pregnancy. " : ""}
                  For anatomy study. Only massage points covered in a relief
                  guide.
                </p>
              )}
            </section>
          ) : result ? (
            <section className="panel results">
              <button className="back" onClick={() => channel("")}>
                <ArrowLeft size={16} />
                New search
              </button>
              <h2>{result.codes.length ? "Point guide" : "Find relief"}</h2>
              <p role="status">
                {result.message ||
                  result.sources.map((g) => g.label).join(" · ")}
              </p>
              {notice && <p className="note">{notice}</p>}
              {result.sources.length > 0 && (
                <div className="recipe">
                  <Disclaimer />
                  <p className="caution">
                    If pregnant or at risk of bleeding, consult your clinician
                    first.
                    {result.codes.includes("LI4") &&
                      " Avoid LI4 during pregnancy."}
                  </p>
                  <p>
                    The walkthrough suggests following the points on your left
                    side, then repeating on your right. Follow any specific side
                    instructions from your clinician.
                  </p>
                  {result.sources.map((g) => (
                    <article key={g.id}>
                      {result.sources.length > 1 && <h3>{g.label}</h3>}
                      {g.evidence && <p className="evidence">{g.evidence}</p>}
                      <p>{g.tip}</p>
                      {result.sources.length > 1 && (
                        <p className="sequence">
                          Order · {g.codes.join(" → ")}
                        </p>
                      )}
                      <p className="caution">{g.caution}</p>
                      <a href={g.url} target="_blank" rel="noreferrer">
                        {g.label} source
                      </a>
                      {g.careUrl && (
                        <a href={g.careUrl} target="_blank" rel="noreferrer">
                          NHS guidance
                        </a>
                      )}

                      <button
                        className="primary"
                        onClick={() => select(g.steps[0], g)}
                      >
                        Start guide · {g.steps.length} steps{" "}
                        <ArrowRight size={16} />
                      </button>
                    </article>
                  ))}
                  <h3>
                    {result.sources.length === 1
                      ? "Point order"
                      : "Points across guides"}
                  </h3>
                  <p>
                    Start with light fingertip pressure for 15–30 seconds per
                    point. Stop if it hurts. Skip bruised, broken or swollen
                    skin.
                  </p>
                  {result.codes.map((code, i) =>
                    row(
                      getPoint(code),
                      result.sources.length === 1 ? i + 1 : undefined,
                    ),
                  )}
                  <p className="note">
                    For comfort only. Evidence varies. The order is a suggested
                    way to explore the points. Seek care for persistent
                    symptoms.
                  </p>
                  <a
                    href="https://www.takingcharge.csh.umn.edu/acupressure-therapy-cancer-rare-disease-survivors"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Technique and safety
                  </a>
                </div>
              )}
              {!safetyMessage(query) && browseButton}
            </section>
          ) : current ? (
            <section className="panel directory">
              <button className="back" onClick={() => channel("")}>
                <ArrowLeft size={16} />
                All meridians
              </button>
              <h2>{current[1]}</h2>
              <input
                aria-label="Filter points"
                placeholder="Point code or name"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
              <div className="list">
                {list.length ? (
                  list.map((p) => row(p))
                ) : (
                  <p>No matching points</p>
                )}
              </div>
            </section>
          ) : (
            <>
              <form
                className="panel"
                onSubmit={(e) => {
                  e.preventDefault();
                  void search();
                }}
              >
                <h2>Find relief</h2>
                <p>
                  Describe how you’re feeling to find acupressure points to try.
                </p>
                <textarea
                  aria-label="Describe symptoms"
                  maxLength={queryLimit}
                  disabled={busy}
                  placeholder="I have a tension headache…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      e.currentTarget.form?.requestSubmit();
                    }
                  }}
                />
                {available && (
                  <label className="ai-option">
                    <input
                      type="checkbox"
                      checked={useAI}
                      disabled={busy}
                      onChange={(e) => setUseAI(e.target.checked)}
                    />
                    <span>
                      Use AI matching
                      <br />
                      <small>
                        Sends your description to OpenAI. Omit personal details.
                      </small>
                    </span>
                  </label>
                )}
                <button className="primary" disabled={!query.trim() || busy}>
                  <Search size={17} />
                  {busy ? "Matching…" : "Find points"}
                </button>
                <h3>Common concerns</h3>
                <div className="chips">
                  {guides.slice(0, 4).map((g) => (
                    <button
                      type="button"
                      key={g.label}
                      onClick={() => chooseGuide(g.label)}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
                {browseButton}
                <Disclaimer />
              </form>
              <button
                className="panel spotlight"
                onClick={() => select(getPoint("LI4"))}
              >
                <Hand />
                <strong>
                  <Leaf size={15} />
                  Point spotlight
                </strong>
                <span>
                  Hegu <em>LI4</em>
                </span>
                <b>
                  Explore point <ArrowRight size={16} />
                </b>
              </button>
            </>
          )}
          {(point || current || result) && (
            <button className="help close" onClick={() => channel("")}>
              <X size={16} />
              Close and reset
            </button>
          )}
        </div>
      </div>
      <dialog className="library" ref={library} aria-label="Guide library">
        <button
          className="dismiss"
          aria-label="Close library"
          onClick={() => library.current?.close()}
        >
          <X />
        </button>
        <h2>Guide library</h2>
        <input
          aria-label="Filter guides"
          placeholder="Search concerns or point codes"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
        <div className="guide-list" key={term}>
          {Array.from(new Set(visibleGuides.map((g) => g.category)))
            .sort()
            .map((category) => (
              <section key={category}>
                <h3>{category}</h3>
                {visibleGuides
                  .filter((g) => g.category === category)
                  .map((g) => (
                    <button key={g.id} onClick={() => chooseGuide(g.label)}>
                      {g.label}
                      <small>
                        {g.codes.length}{" "}
                        {g.codes.length === 1 ? "point" : "points"}
                      </small>
                      <ArrowRight size={15} />
                    </button>
                  ))}
              </section>
            ))}
          {!visibleGuides.length && <p>No matching guides</p>}
        </div>
      </dialog>
      <dialog ref={modal}>
        <button
          className="dismiss"
          aria-label="Close"
          onClick={() => modal.current?.close()}
        >
          <X />
        </button>
        <h2>How to use</h2>
        <h3>Explore the atlas</h3>
        <p>
          Drag to rotate. Scroll or pinch to zoom. Pan with two fingers or the
          right mouse button. Choose a meridian to isolate its path, then tap a
          dot or a point name for its location.
        </p>
        <h3>Guided recipes</h3>
        <p>
          Choose Start guide to visit each point on your left side. Select Start
          right side to repeat the same points on your right. Previous goes back
          one step.
        </p>
        <h3>Body models</h3>
        <p>
          Reference shows the original Acu361 positions. Male and Female use
          MakeHuman body contours fitted to that mesh. Their points are
          geometric estimates and have not been clinically verified.
        </p>
        <h3>Find relief</h3>
        <p>
          Browse all {guides.length} guides or describe your symptoms. Matching
          uses local keywords unless you opt into AI. Browsing always stays on
          this device. These guides are for comfort and education only. They
          cannot diagnose symptoms or replace medical care. Avoid injured or
          irritated skin and consult a clinician before use during pregnancy.
        </p>
        <h3>Sources</h3>
        <p>
          Locations follow the WHO-based{" "}
          <a href="https://github.com/Elwyn921/Acu361">Acu361</a> atlas by
          Zhang, Reese, He and Zhu. The 12 primary channels are shown on
          Z-Anatomy, based on BodyParts3D. No point-by-point check against
          Deadman’s manual has been completed.
        </p>
        <a href="/ATTRIBUTIONS.md">Credits</a>{" "}
        <a href="https://creativecommons.org/licenses/by-sa/4.0/">
          CC BY-SA 4.0
        </a>
      </dialog>
    </main>
  );
}
