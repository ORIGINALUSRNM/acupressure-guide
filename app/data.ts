import recipes from "./recipes.json";
import data from "../public/points.json";
export const channels = [
  ["LU", "Lung", "#168eb6"],
  ["LI", "Large Intestine", "#e78b39"],
  ["ST", "Stomach", "#daac26"],
  ["SP", "Spleen", "#88ac45"],
  ["HT", "Heart", "#df5361"],
  ["SI", "Small Intestine", "#f07969"],
  ["BL", "Bladder", "#416bc8"],
  ["KI", "Kidney", "#7159b5"],
  ["PC", "Pericardium", "#c75596"],
  ["TE", "Triple Burner", "#9975cf"],
  ["GB", "Gallbladder", "#259769"],
  ["LR", "Liver", "#09a8a2"],
];
export const points = data.points.filter((p) =>
  channels.some(([id]) => id === p.meridian),
);
export type Point = (typeof points)[number];
export const getPoint = (code: string, side = "L") =>
  points.find((p) => p.code === code && p.side === side)!;
export const guides = recipes.map((g) => ({
  ...g,
  steps: ["L", "R"].flatMap((side) =>
    g.codes.map((code) => getPoint(code, side)),
  ),
  pattern: new RegExp(g.pattern),
}));
export const queryLimit = 400;
function normalize(input: string) {
  return input
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
export function safetyMessage(input: string) {
  const s = normalize(input);
  if (
    /priapism|(?:painful|prolonged|persistent|long lasting|pain with) (?:an? )?erection|erection pain|erection (?:that )?(?:will not|wont) subside|(?:\berection\b|\berect\b|hard for|hard since).{0,45}(?:hours?|hrs?|wont go (?:down|away)|will not go (?:down|away)|painful|hurts|wont stop)/.test(
      s,
    )
  )
    return "A prolonged or painful erection may be an emergency. Seek urgent medical attention now. Do not delay care to try acupressure.";
  if (/suicid|self harm|kill myself|hurt myself|end my life/.test(s))
    return "Please seek immediate support from a healthcare professional or someone you trust. If you may act on these thoughts, contact local emergency services now.";
  if (
    /chest|breath|cant breathe|sudden|worst|severe|faint|numb|weakness|confusion|slurred|stroke|bleeding|bloody|blood in|vomiting blood|unconscious|vision loss|loss of vision|loss of (?:bowel|bladder) control|(?:cant|cannot|unable to) (?:urinate|pee)|swollen calf|calf (?:is )?swollen|hearing loss|stiff neck.*fever|fever.*stiff neck/.test(
      s,
    )
  )
    return "These symptoms may need urgent care. Seek medical help immediately. For a possible emergency, call local emergency services.";
  if (/pregnan|expecting|labor|labour/.test(s))
    return "Ask your maternity care team before trying acupressure. Avoid LI4 during pregnancy.";
  return "";
}
export function exactGuide(input: string) {
  const s = normalize(input);
  return guides.find((g) => normalize(g.label) === s || normalize(g.id) === s);
}
export function match(input: string, ids?: string[]) {
  const warning = safetyMessage(input);
  if (warning) return { message: warning, codes: [], sources: [] };
  const s = normalize(input);
  const exact = exactGuide(input);
  const description = s.replace(
    /\b(?:no|without|dont have|do not have) (?:ed|erectile dysfunction|low libido|low sex drive)\b/g,
    "",
  );
  let sources = guides.filter((g) =>
    ids
      ? ids.includes(g.id)
      : exact
        ? g === exact
        : g.pattern.test(description),
  );
  if (sources.some((g) => g.id.endsWith("-headache")))
    sources = sources.filter((g) => g.id !== "headache");

  return {
    message: sources.length
      ? ""
      : "No matching guide yet. Browse the library or try a different description. Ask a clinician about unfamiliar or persistent symptoms.",
    codes: [...new Set(sources.flatMap((g) => g.codes))],
    sources,
  };
}
