import type { Point } from "./data";

// Each row is in traditional point order, starting at 1.
const between = (from: number, to: number, fn: (n: number) => string) =>
  Array.from({ length: Math.abs(to - from) + 1 }, (_, i) =>
    fn(from + i * Math.sign(to - from)),
  );
const chest = (d: number, ...ribs: number[]) =>
  ribs.map(
    (n) =>
      "In the gap below rib " +
      n +
      ", " +
      d +
      " cun from the breastbone midline",
  );
const abdomen = (d: number, ...levels: number[]) =>
  levels.map(
    (n) =>
      d +
      " cun to the side of the midline, " +
      (n === 0
        ? "level with the navel"
        : Math.abs(n) + " cun " + (n > 0 ? "above" : "below") + " the navel"),
  );
const back = (d: number, levels: string[]) =>
  levels.map(
    (level) =>
      d +
      " cun to the side of the spine at the lower edge of the " +
      level +
      " spinous process",
  );
const locations: Record<string, string[]> = {
  LU: [
    "Upper outer chest, in the first rib space, 6 cun from center",
    "In the hollow below the outer collarbone, 6 cun from center",
    "Outer edge of the biceps, 3 cun below the front armpit fold",
    "Outer edge of the biceps, 4 cun below the front armpit fold",
    "Elbow crease just on the thumb side of the biceps tendon",
    "On the line from LU5 to LU9, 7 cun above the wrist crease",
    "Thumb edge of the forearm, in the tendon gap 1.5 cun above the wrist crease",
    "Thumb side of the palm-facing forearm, 1 cun above the wrist crease",
    "Thumb end of the inner wrist crease beside the radial artery",
    "Along the thumb mound, level with the midpoint of the first palm bone",
    "At the outer nail corner of the thumb, away from the index finger",
  ],
  LI: [
    "Thumb-side nail corner of the index finger",
    "Thumb side of the index finger, just beyond its base knuckle",
    "Thumb side of the hand just behind the index knuckle",
    "On the back of your hand, follow the index finger bone halfway toward your wrist. Find the fleshy spot on the thumb side of that bone",
    "Thumb side of the back of the wrist, in the hollow that appears when you lift the thumb",
    ...[3, 5].map(
      (n) => "On the line from LI5 to LI11, " + n + " cun above the wrist",
    ),
    ...[4, 3, 2].map(
      (n) => "On the line from LI11 to LI5, " + n + " cun below the elbow",
    ),
    "Bend your elbow and find the outer end of the crease",
    "Just above the outside of the elbow, on the ridge of the upper arm",
    "Outer upper arm, 3 cun above LI11 toward the shoulder",
    "At the bottom tip of the shoulder muscle, 7 cun above LI11",
    "Raise the arm and find the front hollow below the tip of the shoulder",
    "Hollow between the collarbone and the spine of the shoulder blade",
    "Side of the neck, behind the large neck muscle, 1 cun below LI18",
    "Side of the neck at the height of the Adam’s apple, between the two heads of the neck muscle",
    "Below the nostril, halfway to the upper lip",
    "In the smile crease beside the midpoint of the nostril",
  ],
  ST: [
    "Between the lower rim of the eye socket and the eye, below the pupil. Do not press",
    "Below the pupil at the opening in the cheekbone",
    "Below the pupil, level with the bottom of the nose",
    "Just outside the corner of the mouth, below the pupil",
    "In front of the jaw muscle along the lower jaw edge",
    "On the jaw muscle just above and forward of the jaw angle",
    "In front of the ear, below the cheek arch with the mouth closed",
    "Half a cun inside the front corner of the hairline",
    "Front edge of the large side neck muscle at Adam’s apple height. Do not press",
    "Halfway between ST9 and ST11 on the neck. Do not press",
    "Above the inner collarbone between the two heads of the neck muscle",
    "In the hollow above the collarbone, 4 cun from center",
    "Under the collarbone, 4 cun from center",
    ...chest(4, 1, 2, 3),
    "At the center of the nipple. Landmark only",
    ...chest(4, 5),
    ...abdomen(2, 6, 5, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5),
    "Front of the hip, below the front pelvic ridge at the level of the lower buttock fold",
    "Front outer thigh, 6 cun above the outer upper corner of the kneecap",
    "Front outer thigh, 3 cun above the outer upper corner of the kneecap",
    "Front outer thigh, 2 cun above the outer upper corner of the kneecap",
    "Outer hollow just below the kneecap beside the patellar tendon",
    "From the outer hollow just below the kneecap, measure four finger widths down. Move one finger width outside the shin ridge",
    ...[6, 8, 9].map(
      (n) =>
        "One finger width outside the shin ridge, " + n + " cun below ST35",
    ),
    "Halfway down the lower leg, two finger widths outside the shin ridge",
    "Front ankle crease between the tendons to the big toe and other toes",
    "Highest part of the instep near the base of the second metatarsal",
    "On top of the foot between the second and third long foot bones just behind their heads",
    "Just behind the web between toes two and three",
    "Outer nail corner of the second toe",
  ],
  SP: [
    "Inner nail corner of the big toe",
    "Inner side of the big toe, just forward of its base joint",
    "Inner edge of the foot just behind the big toe joint",
    "Inner foot, just forward and below the base of the first metatarsal",
    "Hollow in front of and below the inner ankle bone",
    ...[3, 6].map(
      (n) =>
        "Just behind the inner shin edge, " +
        n +
        " cun above the inner ankle bone",
    ),
    "Behind the inner shin edge, 3 cun below SP9",
    "Hollow below the inner flare of the shin at the knee",
    "Inner thigh muscle, 2 cun above the upper inner kneecap",
    "Inner thigh, 6 cun above SP10 toward the groin",
    "At the groin crease, 3.5 cun to the side of the pubic midline",
    ...abdomen(4, -4, -1.3, 0, 3),
    ...chest(6, 5, 4, 3, 2),
    "On the side of the chest below the armpit, in the sixth rib space",
  ],
  HT: [
    "Center of the armpit with the arm lifted",
    "Inside the upper arm, 3 cun above the inner end of the elbow crease",
    "Inside the elbow, halfway between the crease end and inner bony bump",
    ...[1.5, 1, 0.5].map(
      (n) =>
        "On the little-finger side of the inner forearm, " +
        n +
        " cun above HT7",
    ),
    "Turn your palm up. At the little-finger end of the wrist crease, find the hollow on the thumb side of the prominent tendon",
    "Palm between the fourth and fifth palm bones where the little finger rests in a loose fist",
    "Ring-finger side of the little finger nail",
  ],
  SI: [
    "Outer nail corner of the little finger",
    "Outer edge of the little finger just beyond the base joint",
    "Outer edge of the hand just behind the little finger knuckle",
    "Outer hand between the fifth palm bone base and the wrist bone",
    "Little-finger edge of the back wrist crease, below the bump of the ulna",
    "In the groove beside the head of the ulna when the palm turns toward the chest",
    "Little-finger edge of the back forearm, 5 cun above the wrist",
    "Groove between the elbow tip and inner elbow bump",
    "Back of the shoulder, 1 cun above the rear armpit fold",
    "Above the rear armpit fold, just below the shoulder blade ridge",
    "In the hollow near the center of the shoulder blade",
    "Above the shoulder blade ridge directly above SI11",
    "Above the inner end of the shoulder blade ridge",
    ...back(3, ["T1"]),
    ...back(2, ["C7"]),
    "Behind the large neck muscle at the level of the Adam’s apple",
    "Between the jaw angle and the front of the large neck muscle",
    "Under the cheekbone below the outer corner of the eye",
    "Open your mouth and find the hollow right in front of the center of the ear flap",
  ],
  BL: [
    "At the inner eye corner near the bridge of the nose. Do not press",
    "In the hollow at the inner end of the eyebrow",
    "Half a cun inside the hairline above the inner eyebrow",
    "Half a cun inside the hairline, 1.5 cun from center",
    ...[1, 2.5, 4, 5.5].map(
      (n) => n + " cun behind the front hairline, 1.5 cun from center",
    ),
    "Beside the upper edge of the bony bump on the back of the skull",
    "Below the skull at the outer edge of the trapezius, 1.3 cun from center",
    ...back(1.5, [
      "T1",
      "T2",
      "T3",
      "T4",
      "T5",
      "T6",
      "T7",
      "T9",
      "T10",
      "T11",
      "T12",
      "L1",
      "L2",
      "L3",
      "L4",
      "L5",
    ]),
    ...[1, 2, 3, 4].map(
      (n) => "On the sacrum at S" + n + ", 1.5 cun from center",
    ),
    ...[1, 2, 3, 4].map(
      (n) =>
        "Over opening " +
        n +
        " counting down one side of the back of the sacrum",
    ),
    "Half a cun beside the tip of the tailbone",
    "Middle of the fold under the buttock",
    "Back of the thigh, 6 cun below the buttock fold toward BL40",
    "Back outer thigh, 1 cun above BL39",
    "Outer end of the back knee crease inside the hamstring tendon",
    "Center of the crease behind the knee",
    ...back(3, [
      "T2",
      "T3",
      "T4",
      "T5",
      "T6",
      "T7",
      "T9",
      "T10",
      "T11",
      "T12",
      "L1",
      "L2",
    ]),
    "At the level of the second sacral opening, 3 cun from center",
    "At the level of the fourth sacral opening, 3 cun from center",
    "Back of the calf, 2 cun below the knee crease",
    "Back of the calf, 5 cun below the knee crease",
    "At the V where the calf muscle tapers into the Achilles tendon",
    "Outer calf, 7 cun above the outer ankle bone",
    "Outer edge of the Achilles tendon, 3 cun above the outer ankle bone",
    "Halfway between the outer ankle bone and Achilles tendon",
    "Outer heel below BL60 at the change of skin color",
    "Just below the outer ankle bone in a hollow",
    "Outer foot behind the bump at the base of the fifth metatarsal",
    "Outer foot just forward of the bump at the base of the fifth metatarsal",
    "Outer foot just behind the little toe joint",
    "Outer little toe just forward of its base joint",
    "Outside nail corner of the little toe",
  ],
  KI: [
    "Curl your toes to reveal a hollow on the sole. Look about one third of the way from the base of the toes toward the heel, in line with the second and third toes",
    "Inner arch just below the bump of the navicular bone",
    "Between the inner ankle bone and the Achilles tendon",
    "Just behind and below KI3 in front of the Achilles tendon",
    "Inner heel, 1 cun below KI3",
    "In the hollow 1 cun below the inner ankle bone",
    "In front of the Achilles tendon, 2 cun above the inner ankle bone",
    "Behind the shin, 2 cun above the inner ankle bone",
    "Inner calf, 5 cun above the inner ankle bone on the line to KI10",
    "Inner end of the crease behind the knee between hamstring tendons",
    ...abdomen(0.5, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6),
    ...chest(2, 5, 4, 3, 2, 1),
    "Just below the collarbone, 2 cun from the midline",
  ],
  PC: [
    "Fourth rib space, 5 cun from the chest midline",
    "Inner edge of the biceps, 2 cun below the front armpit fold",
    "Elbow crease on the little-finger side of the biceps tendon",
    ...[5, 3].map(
      (n) =>
        "Between the central tendons of the inner forearm, " +
        n +
        " cun above the wrist crease",
    ),
    "Turn your palm up. Lay three fingers across your wrist just above the crease. Find the spot between the two central tendons at the edge closest to your elbow",
    "Center of the inner wrist crease between two tendons",
    "Palm between the second and third palm bones where the middle finger rests in a fist",
    "Center of the middle fingertip",
  ],
  TE: [
    "Little-finger side of the ring finger nail",
    "Just behind the web between the ring and little fingers",
    "Back of the hand behind the knuckles of the ring and little fingers",
    "Back wrist crease in the hollow at the base of the hand",
    ...[2, 3].map(
      (n) =>
        "Between the forearm bones on the back of the arm, " +
        n +
        " cun above the wrist",
    ),
    "Beside TE6 against the inner edge of the ulna",
    "Between the bones on the back of the forearm, 4 cun above the wrist",
    "Back of the forearm, 5 cun below the elbow tip",
    "Bend the elbow and locate the hollow 1 cun above its tip",
    "Back of the upper arm, 2 cun above the elbow tip",
    "Halfway between TE11 and TE13 on the back of the arm",
    "Back of the upper arm, 3 cun below TE14",
    "Raise the arm and find the rear hollow below the shoulder tip",
    "Top of the shoulder midway between GB21 and SI13",
    "Back edge of the large neck muscle, level with the jaw angle",
    "Hollow behind the earlobe between the jaw and skull",
    "One third of the way from TE17 to TE20 around the back of the ear",
    "Two thirds of the way from TE17 to TE20 around the back of the ear",
    "In the scalp directly above the top of the ear",
    "Hollow in front of the upper edge of the ear flap",
    "At the back edge of the temple hairline, level with the top of the ear root",
    "In the hollow at the outer end of the eyebrow",
  ],
  GB: [
    "Just outside the outer corner of the eye",
    "Open the mouth and find the hollow in front of the lower edge of the ear flap",
    "Above the cheek arch, directly above ST7",
    ...["One quarter", "Half", "Three quarters"].map(
      (f) => f + " of the way along the temple hairline from ST8 to GB7",
    ),
    "Temple hairline level with the top of the ear",
    "1.5 cun above the top of the ear",
    "Half a cun behind GB8",
    "Behind the ear where its upper rim meets the skull",
    "Midway between GB10 and GB12 on the curve behind the ear",
    "Hollow behind and below the bony bump behind the ear",
    "Half a cun inside the front hairline, 3 cun from center",
    "Forehead above the pupil, 1 cun above the eyebrow",
    ...[0.5, 1.5, 2.5, 4].map(
      (n) => "Above the pupil, " + n + " cun behind the front hairline",
    ),
    "Back of the skull, level with the upper edge of the central bump, 2.25 cun from center",
    "Base of the skull between the neck and shoulder muscles",
    "Halfway from the prominent bone at the neck base to the shoulder tip",
    "Side of the chest on the armpit midline at the fourth rib space",
    "In the fourth rib space, 1 cun toward the front from GB22",
    ...chest(4, 7),
    "At the free end of the lowest rib",
    "Below the free end of rib 11 at navel height",
    "Just inside the front hip ridge, 3 cun below navel height",
    "Half a cun below and inward from GB27",
    "Halfway between the front hip ridge and the outer thigh bone bump",
    "One third of the way from the outer thigh bone bump toward the sacral hiatus",
    "Outside the thigh where the middle fingertip rests when standing",
    "Outer thigh, 2 cun below GB31",
    "Outside the knee in the hollow above the outer thigh bone prominence",
    "Just below and in front of the bump of the fibula below the outer knee",
    "Behind the fibula, 7 cun above the outer ankle bone",
    "In front of the fibula, 7 cun above the outer ankle bone",
    ...[5, 4, 3].map(
      (n) => "In front of the fibula, " + n + " cun above the outer ankle bone",
    ),
    "Hollow in front of and below the outer ankle bone",
    "On top of the foot between the bases of the fourth and fifth long foot bones, outside the little toe tendon",
    "Between the fourth and fifth long foot bones just behind their heads, inside the little toe tendon",
    "Just behind the web between the fourth and fifth toes",
    "Little-toe side of the fourth toe nail",
  ],
  LR: [
    "Second-toe side of the big toe nail",
    "Just behind the web between the big and second toes",
    "Follow the gap between the first and second long foot bones toward the ankle until they meet",
    "Front ankle crease just inside the prominent shin tendon",
    ...[5, 7].map(
      (n) =>
        "Inner surface of the shin, " + n + " cun above the inner ankle bone",
    ),
    "Inside the lower leg, 1 cun behind and below the inner shin flare",
    "Inner end of the knee crease in front of the hamstring tendons",
    "Inner thigh between the muscles, 4 cun above the inner knee bump",
    "Front inner thigh, 3 cun below the pubic level",
    "Front inner thigh, 2 cun below the pubic level",
    "At the groin, 2.5 cun from the midline at pubic level",
    "Under the free end of rib 11",
    ...chest(4, 6),
  ],
};
export function locationFor(p: Point) {
  const text = locations[p.meridian][p.index - 1];
  return (
    text +
    "." +
    (text.includes("cun")
      ? " A cun is a proportional body measure. Your thumb joint width is a rough guide."
      : "")
  );
}
