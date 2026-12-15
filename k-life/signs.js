/* ────────────────────────────────────────────────────────────────────────
   If You Were Born in Korea — the reading behind the card
   What the two characters of your birth year actually mean, and what the
   animal of your year has stood for in Korea.

   Used by app.js to explain 乙亥 (eul-hae) rather than only label it.
   Nothing here is stored or sent anywhere.
   ──────────────────────────────────────────────────────────────────────── */
window.KLIFE_SIGNS = (function () {
  "use strict";

  /* Ten stems (天干). Each is a picture before it is a name. */
  const STEMS = [
    { hanja: "甲", ko: "갑", en: "GAP", el: "wood",
      image: "a great tree breaking through soil",
      note: "Straight, tall beginnings. The one who starts things and refuses to be moved." },
    { hanja: "乙", ko: "을", en: "EUL", el: "wood",
      image: "a young sprout bending up toward the light",
      note: "Soft on the outside, stubborn underneath. It does not break, it leans and keeps growing." },
    { hanja: "丙", ko: "병", en: "BYEONG", el: "fire",
      image: "the sun at noon",
      note: "Nothing hidden. Warm, visible, impossible to ignore in a room." },
    { hanja: "丁", ko: "정", en: "JEONG", el: "fire",
      image: "a single candle flame",
      note: "A small fire kept alive on purpose. Focus, patience, and a light that lasts the night." },
    { hanja: "戊", ko: "무", en: "MU", el: "earth",
      image: "a mountain",
      note: "Weight. The friend everyone stands behind without being asked." },
    { hanja: "己", ko: "기", en: "GI", el: "earth",
      image: "a field someone has worked for years",
      note: "Care that shows up as a harvest, not a speech. Patient, practical, quietly generous." },
    { hanja: "庚", ko: "경", en: "GYEONG", el: "metal",
      image: "a blade coming off the whetstone",
      note: "The nerve to cut a thing in half and call it decided." },
    { hanja: "辛", ko: "신", en: "SIN", el: "metal",
      image: "a jewel, and the sharp edge it hides",
      note: "Precision and a thin skin. Notices what everyone else walked past." },
    { hanja: "壬", ko: "임", en: "IM", el: "water",
      image: "a wide sea",
      note: "Depth and movement. Calm on the surface, a current underneath." },
    { hanja: "癸", ko: "계", en: "GYE", el: "water",
      image: "a slow drizzle",
      note: "Quiet nourishment. Nothing dramatic, and everything grows anyway." }
  ];

  /* Twelve branches (地支) and the animal each one carries.
     ro = the romanised reading (자 → JA), so a year can be spelled EUL-HAE. */
  const BRANCHES = [
    { hanja: "子", ko: "자", ro: "JA", animal: "Rat", hours: "23:00–01:00", el: "water",
      meaning: "The first of the twelve. In the old race the rat rode the ox and stepped off at the finish line — cleverness over strength. Households once left a corner of the granary for it, so the rat became a sign of stored wealth and quick wits.",
      line: "First, and always one move ahead." },
    { hanja: "丑", ko: "축", ro: "CHUK", animal: "Ox", hours: "01:00–03:00", el: "earth",
      meaning: "The honest worker. It ploughs through the rain and asks for nothing in return — patience, endurance, the kind of reliability a village is built on. The hour after midnight belongs to it.",
      line: "Slow, and never wrong." },
    { hanja: "寅", ko: "인", ro: "IN", animal: "Tiger", hours: "03:00–05:00", el: "wood",
      meaning: "The guardian of the mountain. In Korean folk painting a magpie perches on the tiger's back — the fierce protector and the small voice chattering at it. Courage, dignity, and a temper that should not be tested twice.",
      line: "The mountain's own temper." },
    { hanja: "卯", ko: "묘", ro: "MYO", animal: "Rabbit", hours: "05:00–07:00", el: "wood",
      meaning: "The moon rabbit pounds rice cake in a mortar under the full moon. Gentleness, grace and long life — the one in the room who ends the argument without raising a voice.",
      line: "Grace, and the last word." },
    { hanja: "辰", ko: "진", ro: "JIN", animal: "Dragon", hours: "07:00–09:00", el: "earth",
      meaning: "Ruler of water and weather — a rain-bringer rather than a monster. Kings claimed the dragon for themselves for a reason: presence, ambition, and luck that arrives at the last possible moment.",
      line: "Rain comes when it says it will." },
    { hanja: "巳", ko: "사", ro: "SA", animal: "Snake", hours: "09:00–11:00", el: "fire",
      meaning: "It sheds its skin and returns. Wisdom, renewal, patience — the one who watches the whole room before speaking, and is usually right when they finally do.",
      line: "Waits, then says the true thing." },
    { hanja: "午", ko: "오", ro: "O", animal: "Horse", hours: "11:00–13:00", el: "fire",
      meaning: "Freedom and motion. The animal that carried the king's message across the country in a night. Energy, independence, and a real dislike of fences.",
      line: "Built to be somewhere else by evening." },
    { hanja: "未", ko: "미", ro: "MI", animal: "Sheep", hours: "13:00–15:00", el: "earth",
      meaning: "The gentle one. Peace, art and a soft heart; a flock that survives winter by staying together. People come to them for the quiet after the noise.",
      line: "Soft, and harder to move than you think." },
    { hanja: "申", ko: "신", ro: "SIN", animal: "Monkey", hours: "15:00–17:00", el: "metal",
      meaning: "Trickster and problem-solver. Quick hands, quicker jokes, and an unerring nose for the shortcut nobody else saw.",
      line: "Finds the other door." },
    { hanja: "酉", ko: "유", ro: "YU", animal: "Rooster", hours: "17:00–19:00", el: "metal",
      meaning: "The clock before there were clocks. It announces dawn at the exact hour, and will fight a bird ten times its size — punctuality, pride and a courage that looks like fussing.",
      line: "Says the hour out loud." },
    { hanja: "戌", ko: "술", ro: "SUL", animal: "Dog", hours: "19:00–21:00", el: "earth",
      meaning: "Loyalty, before anything else. The dog guarded the gate and knew whose footsteps those were. Honesty, faithfulness, and a very clear sense of who belongs.",
      line: "Knows your footsteps." },
    { hanja: "亥", ko: "해", ro: "HAE", animal: "Pig", hours: "21:00–23:00", el: "water",
      meaning: "The last of the twelve, and the luckiest. A fat pig at the gate meant a good year ahead — wealth, generosity, a table with plenty on it. In dreams it is the best omen there is.",
      line: "The luckiest seat in the zodiac." }
  ];

  const ELEMENT_NOTE = {
    wood:  "Wood — growth, spring, the colour blue-green.",
    fire:  "Fire — heat, summer, the colour red.",
    earth: "Earth — steadiness, late summer, the colour yellow.",
    metal: "Metal — precision, autumn, the colour white.",
    water: "Water — depth, winter, the colour black."
  };

  return { STEMS: STEMS, BRANCHES: BRANCHES, ELEMENT_NOTE: ELEMENT_NOTE };
})();
