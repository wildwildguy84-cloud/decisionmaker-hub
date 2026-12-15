/* ─────────────────────────────────────────────────────────────────────────
   If You Were Born in Korea — data pools
   Every pool is deliberately non-plain: no "office worker", no "student".
   Nothing here is stored or sent anywhere; it is only used to compose a card.
   ───────────────────────────────────────────────────────────────────────── */
window.KLIFE_DATA = (function () {
  "use strict";

  /* ── surnames ───────────────────────────────────────────────────────── */
  const SURNAMES = [
    { ko: "김", hanja: "金", roman: "Kim" },
    { ko: "이", hanja: "李", roman: "Lee" },
    { ko: "박", hanja: "朴", roman: "Park" },
    { ko: "최", hanja: "崔", roman: "Choi" },
    { ko: "정", hanja: "鄭", roman: "Jung" },
    { ko: "강", hanja: "姜", roman: "Kang" },
    { ko: "조", hanja: "趙", roman: "Cho" },
    { ko: "윤", hanja: "尹", roman: "Yoon" },
    { ko: "장", hanja: "張", roman: "Jang" },
    { ko: "임", hanja: "林", roman: "Lim" },
    { ko: "한", hanja: "韓", roman: "Han" },
    { ko: "오", hanja: "吳", roman: "Oh" },
    { ko: "서", hanja: "徐", roman: "Seo" },
    { ko: "신", hanja: "申", roman: "Shin" },
    { ko: "권", hanja: "權", roman: "Kwon" },
    { ko: "황", hanja: "黃", roman: "Hwang" },
    { ko: "안", hanja: "安", roman: "Ahn" },
    { ko: "송", hanja: "宋", roman: "Song" },
    { ko: "류", hanja: "柳", roman: "Ryu" },
    { ko: "전", hanja: "全", roman: "Jeon" },
    { ko: "홍", hanja: "洪", roman: "Hong" },
    { ko: "고", hanja: "高", roman: "Ko" },
    { ko: "문", hanja: "文", roman: "Moon" },
    { ko: "손", hanja: "孫", roman: "Son" },
    { ko: "배", hanja: "裵", roman: "Bae" },
    { ko: "백", hanja: "白", roman: "Baek" },
    { ko: "허", hanja: "許", roman: "Heo" },
    { ko: "남", hanja: "南", roman: "Nam" },
    { ko: "심", hanja: "沈", roman: "Sim" },
    { ko: "노", hanja: "盧", roman: "Noh" },
    { ko: "하", hanja: "河", roman: "Ha" },
    { ko: "곽", hanja: "郭", roman: "Kwak" },
    { ko: "성", hanja: "成", roman: "Sung" },
    { ko: "차", hanja: "車", roman: "Cha" },
    { ko: "주", hanja: "朱", roman: "Joo" },
    { ko: "우", hanja: "禹", roman: "Woo" },
    { ko: "구", hanja: "具", roman: "Koo" },
    { ko: "민", hanja: "閔", roman: "Min" }
  ];

  /* ── given-name syllables ───────────────────────────────────────────────
     g: m = reads male, f = reads female, n = either
     Every syllable carries one or two 漢字 so the seal can be carved out of it.
     ─────────────────────────────────────────────────────────────────────── */
  const SYL = [
    { ko: "선", roman: "Seon", g: "n", hj: [["宣", "to proclaim"], ["善", "goodness"]] },
    { ko: "율", roman: "Yul", g: "n", hj: [["律", "in tune"], ["栗", "chestnut"]] },
    { ko: "재", roman: "Jae", g: "m", hj: [["才", "talent"], ["宰", "to govern"]] },
    { ko: "윤", roman: "Yun", g: "n", hj: [["潤", "to enrich"], ["允", "to consent"]] },
    { ko: "서", roman: "Seo", g: "n", hj: [["瑞", "auspicious"], ["序", "in order"]] },
    { ko: "준", roman: "Jun", g: "m", hj: [["俊", "outstanding"], ["準", "standard"]] },
    { ko: "현", roman: "Hyun", g: "m", hj: [["賢", "wise"], ["玄", "deep"]] },
    { ko: "도", roman: "Do", g: "n", hj: [["道", "the way"], ["都", "capital"]] },
    { ko: "민", roman: "Min", g: "n", hj: [["敏", "quick-witted"], ["旻", "autumn sky"]] },
    { ko: "호", roman: "Ho", g: "m", hj: [["浩", "vast"], ["昊", "wide sky"]] },
    { ko: "지", roman: "Ji", g: "n", hj: [["智", "wisdom"], ["志", "resolve"]] },
    { ko: "훈", roman: "Hun", g: "m", hj: [["勳", "merit"], ["熏", "to warm"]] },
    { ko: "태", roman: "Tae", g: "m", hj: [["泰", "peaceful"], ["太", "great"]] },
    { ko: "양", roman: "Yang", g: "m", hj: [["陽", "sunlight"], ["洋", "ocean"]] },
    { ko: "승", roman: "Seung", g: "m", hj: [["承", "to inherit"], ["勝", "to win"]] },
    { ko: "우", roman: "Woo", g: "m", hj: [["宇", "the cosmos"], ["祐", "blessing"], ["淵", "deep pool"], ["延", "to stretch"]] },
    { ko: "건", roman: "Geon", g: "m", hj: [["健", "vigorous"], ["建", "to build"]] },
    { ko: "동", roman: "Dong", g: "m", hj: [["東", "east"], ["桐", "paulownia"]] },
    { ko: "하", roman: "Ha", g: "n", hj: [["河", "river"], ["夏", "summer"]] },
    { ko: "규", roman: "Gyu", g: "m", hj: [["圭", "jade tablet"], ["奎", "star of letters"]] },
    { ko: "상", roman: "Sang", g: "m", hj: [["相", "to look"], ["尙", "to esteem"]] },
    { ko: "혁", roman: "Hyeok", g: "m", hj: [["赫", "radiant"], ["爀", "blazing"]] },
    { ko: "영", roman: "Yeong", g: "m", hj: [["永", "eternal"], ["榮", "glory"]] },
    { ko: "정", roman: "Jeong", g: "n", hj: [["正", "upright"], ["貞", "steadfast"]] },
    { ko: "진", roman: "Jin", g: "n", hj: [["珍", "precious"], ["眞", "true"]] },
    { ko: "시", roman: "Si", g: "n", hj: [["詩", "poetry"], ["始", "beginning"]] },
    { ko: "후", roman: "Hu", g: "m", hj: [["厚", "generous"], ["煦", "warmth"]] },
    { ko: "학", roman: "Hak", g: "m", hj: [["鶴", "crane"], ["學", "learning"]] },
    { ko: "명", roman: "Myeong", g: "m", hj: [["明", "bright"], ["命", "fate"]] },
    { ko: "빈", roman: "Bin", g: "n", hj: [["彬", "cultured"], ["賓", "guest"]] },
    { ko: "연", roman: "Yeon", g: "f", hj: [["蓮", "lotus"], ["姸", "lovely"]] },
    { ko: "아", roman: "A", g: "f", hj: [["雅", "elegant"], ["娥", "moon maiden"]] },
    { ko: "수", roman: "Su", g: "f", hj: [["秀", "excellent"], ["守", "to keep"]] },
    { ko: "예", roman: "Ye", g: "f", hj: [["藝", "art"], ["睿", "clear-sighted"]] },
    { ko: "린", roman: "Rin", g: "f", hj: [["潾", "clear water"], ["麟", "unicorn"]] },
    { ko: "다", roman: "Da", g: "f", hj: [["多", "plenty"], ["茶", "tea"]] },
    { ko: "인", roman: "In", g: "f", hj: [["仁", "benevolence"], ["寅", "tiger hour"]] },
    { ko: "채", roman: "Chae", g: "f", hj: [["彩", "colour"], ["菜", "greens"]] },
    { ko: "원", roman: "Won", g: "f", hj: [["媛", "beautiful lady"], ["源", "source"]] },
    { ko: "유", roman: "Yu", g: "f", hj: [["柔", "gentle"], ["裕", "abundant"]] },
    { ko: "나", roman: "Na", g: "f", hj: [["娜", "graceful"], ["那", "that one"]] },
    { ko: "은", roman: "Eun", g: "f", hj: [["恩", "grace"], ["銀", "silver"]] },
    { ko: "소", roman: "So", g: "f", hj: [["昭", "bright"], ["素", "plain silk"]] },
    { ko: "희", roman: "Hui", g: "f", hj: [["熙", "prosperous"], ["喜", "joy"]] },
    { ko: "안", roman: "An", g: "n", hj: [["安", "at peace"], ["岸", "shore"]] },
    { ko: "경", roman: "Gyeong", g: "n", hj: [["景", "scenery"], ["敬", "respect"]] },
    { ko: "람", roman: "Ram", g: "n", hj: [["嵐", "mountain mist"]] },
    { ko: "결", roman: "Gyeol", g: "n", hj: [["潔", "clean"], ["結", "to tie"]] },
    { ko: "성", roman: "Seong", g: "m", hj: [["成", "to accomplish"], ["星", "star"]] }
  ];


  /* ── given names that read like real Korean names ───────────────────────
     Two syllables each, with the hanja a family would actually pick.
     Built from the syllable table above, so romanisation and the hanja gloss
     come from the same place.
     ─────────────────────────────────────────────────────────────────────── */
  const NAMES = [
    { ko: "도현", hanja: "道賢", g: "m" },
    { ko: "재윤", hanja: "才潤", g: "m" },
    { ko: "서준", hanja: "瑞俊", g: "m" },
    { ko: "민호", hanja: "敏浩", g: "m" },
    { ko: "지훈", hanja: "智勳", g: "m" },
    { ko: "태양", hanja: "泰陽", g: "m" },
    { ko: "승우", hanja: "承祐", g: "m" },
    { ko: "현우", hanja: "賢祐", g: "m" },
    { ko: "건우", hanja: "健祐", g: "m" },
    { ko: "동하", hanja: "東河", g: "m" },
    { ko: "규민", hanja: "圭敏", g: "m" },
    { ko: "상혁", hanja: "相赫", g: "m" },
    { ko: "영재", hanja: "永才", g: "m" },
    { ko: "정우", hanja: "正祐", g: "m" },
    { ko: "우진", hanja: "宇珍", g: "m" },
    { ko: "시우", hanja: "詩宇", g: "m" },
    { ko: "준서", hanja: "俊瑞", g: "m" },
    { ko: "태호", hanja: "泰浩", g: "m" },
    { ko: "민재", hanja: "敏才", g: "m" },
    { ko: "지후", hanja: "智厚", g: "m" },
    { ko: "은호", hanja: "恩浩", g: "m" },
    { ko: "태윤", hanja: "泰潤", g: "m" },
    { ko: "민준", hanja: "敏俊", g: "m" },
    { ko: "서진", hanja: "瑞眞", g: "m" },
    { ko: "재현", hanja: "才賢", g: "m" },
    { ko: "도윤", hanja: "道潤", g: "m" },
    { ko: "승현", hanja: "承賢", g: "m" },
    { ko: "준혁", hanja: "俊赫", g: "m" },
    { ko: "경민", hanja: "景敏", g: "m" },
    { ko: "학수", hanja: "鶴秀", g: "m" },
    { ko: "상우", hanja: "相祐", g: "m" },
    { ko: "영호", hanja: "永浩", g: "m" },
    { ko: "혁준", hanja: "赫俊", g: "m" },
    { ko: "태건", hanja: "泰健", g: "m" },
    { ko: "규현", hanja: "圭賢", g: "m" },
    { ko: "정훈", hanja: "正勳", g: "m" },
    { ko: "진우", hanja: "珍祐", g: "m" },
    { ko: "하준", hanja: "河俊", g: "m" },
    { ko: "시후", hanja: "詩厚", g: "m" },
    { ko: "은우", hanja: "恩祐", g: "m" },
    { ko: "도훈", hanja: "道勳", g: "m" },
    { ko: "재훈", hanja: "才勳", g: "m" },
    { ko: "승민", hanja: "承敏", g: "m" },
    { ko: "영민", hanja: "永敏", g: "m" },
    { ko: "태민", hanja: "泰敏", g: "m" },
    { ko: "명호", hanja: "明昊", g: "m" },
    { ko: "상현", hanja: "相賢", g: "m" },
    { ko: "동현", hanja: "東賢", g: "m" },
    { ko: "태성", hanja: "泰成", g: "m" },

    { ko: "하윤", hanja: "河潤", g: "f" },
    { ko: "서연", hanja: "瑞蓮", g: "f" },
    { ko: "수아", hanja: "秀雅", g: "f" },
    { ko: "예린", hanja: "藝潾", g: "f" },
    { ko: "다인", hanja: "多仁", g: "f" },
    { ko: "채원", hanja: "彩媛", g: "f" },
    { ko: "유나", hanja: "柔娜", g: "f" },
    { ko: "은서", hanja: "恩瑞", g: "f" },
    { ko: "지안", hanja: "智安", g: "f" },
    { ko: "민서", hanja: "敏瑞", g: "f" },
    { ko: "소율", hanja: "昭律", g: "f" },
    { ko: "하린", hanja: "河潾", g: "f" },
    { ko: "서아", hanja: "瑞雅", g: "f" },
    { ko: "나윤", hanja: "娜潤", g: "f" },
    { ko: "예서", hanja: "藝瑞", g: "f" },
    { ko: "시은", hanja: "詩恩", g: "f" },
    { ko: "아린", hanja: "雅潾", g: "f" },
    { ko: "도연", hanja: "道蓮", g: "f" },
    { ko: "유진", hanja: "柔珍", g: "f" },
    { ko: "수빈", hanja: "秀彬", g: "f" },
    { ko: "채린", hanja: "彩潾", g: "f" },
    { ko: "지수", hanja: "智秀", g: "f" },
    { ko: "은지", hanja: "恩智", g: "f" },
    { ko: "다은", hanja: "多恩", g: "f" },
    { ko: "소연", hanja: "昭蓮", g: "f" },
    { ko: "아영", hanja: "雅榮", g: "f" },
    { ko: "서영", hanja: "瑞榮", g: "f" },
    { ko: "인아", hanja: "仁雅", g: "f" },
    { ko: "연서", hanja: "蓮瑞", g: "f" },
    { ko: "채은", hanja: "彩恩", g: "f" },
    { ko: "수연", hanja: "秀蓮", g: "f" },
    { ko: "하은", hanja: "河恩", g: "f" },
    { ko: "지원", hanja: "智媛", g: "f" },
    { ko: "정은", hanja: "貞恩", g: "f" },
    { ko: "지연", hanja: "智蓮", g: "f" },
    { ko: "수진", hanja: "秀珍", g: "f" },
    { ko: "예진", hanja: "藝珍", g: "f" },
    { ko: "채영", hanja: "彩榮", g: "f" },
    { ko: "서하", hanja: "瑞夏", g: "f" },
    { ko: "다현", hanja: "多賢", g: "f" },
    { ko: "소현", hanja: "昭賢", g: "f" },
    { ko: "유하", hanja: "柔夏", g: "f" },
    { ko: "아현", hanja: "雅賢", g: "f" },
    { ko: "시연", hanja: "詩蓮", g: "f" },
    { ko: "연수", hanja: "蓮秀", g: "f" },
    { ko: "하연", hanja: "河蓮", g: "f" },
    { ko: "수영", hanja: "秀榮", g: "f" },
    { ko: "소영", hanja: "昭榮", g: "f" },
    { ko: "희원", hanja: "熙媛", g: "f" },
    { ko: "안나", hanja: "安娜", g: "f" },

    { ko: "선율", hanja: "宣律", g: "n" },
    { ko: "연우", hanja: "淵祐", g: "n" },
    { ko: "지우", hanja: "智宇", g: "n" },
    { ko: "하람", hanja: "河嵐", g: "n" },
    { ko: "시안", hanja: "詩安", g: "n" },
    { ko: "진서", hanja: "眞瑞", g: "n" },
    { ko: "유안", hanja: "柔安", g: "f" },
    { ko: "서율", hanja: "瑞律", g: "n" },
    { ko: "도하", hanja: "道夏", g: "n" },
    { ko: "하율", hanja: "河律", g: "n" },
    { ko: "예준", hanja: "睿俊", g: "m" },
    { ko: "시원", hanja: "詩源", g: "n" }
  ];

  /* syllable → roman, hanja → meaning, both derived from SYL above */
  const SYL_ROMAN = {};
  const HANJA_GLOSS = {};
  SYL.forEach((s) => {
    SYL_ROMAN[s.ko] = s.roman;
    s.hj.forEach(([ch, meaning]) => { HANJA_GLOSS[ch] = meaning; });
  });

  /* ── 12 zodiac animals ───────────────────────────────────────────────── */
  const ANIMALS = [
    { key: "rat",     en: "RAT",     ko: "쥐",   hanja: "子", branchKo: "자" },
    { key: "ox",      en: "OX",      ko: "소",   hanja: "丑", branchKo: "축" },
    { key: "tiger",   en: "TIGER",   ko: "호랑이", hanja: "寅", branchKo: "인" },
    { key: "rabbit",  en: "RABBIT",  ko: "토끼", hanja: "卯", branchKo: "묘" },
    { key: "dragon",  en: "DRAGON",  ko: "용",   hanja: "辰", branchKo: "진" },
    { key: "snake",   en: "SNAKE",   ko: "뱀",   hanja: "巳", branchKo: "사" },
    { key: "horse",   en: "HORSE",   ko: "말",   hanja: "午", branchKo: "오" },
    { key: "sheep",   en: "SHEEP",   ko: "양",   hanja: "未", branchKo: "미" },
    { key: "monkey",  en: "MONKEY",  ko: "원숭이", hanja: "申", branchKo: "신" },
    { key: "rooster", en: "ROOSTER", ko: "닭",   hanja: "酉", branchKo: "유" },
    { key: "dog",     en: "DOG",     ko: "개",   hanja: "戌", branchKo: "술" },
    { key: "pig",     en: "PIG",     ko: "돼지", hanja: "亥", branchKo: "해" }
  ];

  /* 오행 — the heavenly stem of the birth year decides the element.
     key: the file suffix of the element's painting set
          (assets/{animal}-{key}.webp); the plain {animal}.webp stays as fallback.
     color: the traditional colour of that element (청 적 황 백 흑). */
  const ELEMENTS = [
    { key: "wood",  en: "WOOD",  ko: "목", hanja: "木", colour: "Blue-Green", colourKo: "청" },  // 4,5
    { key: "fire",  en: "FIRE",  ko: "화", hanja: "火", colour: "Red",        colourKo: "적" },  // 6,7
    { key: "earth", en: "EARTH", ko: "토", hanja: "土", colour: "Yellow",     colourKo: "황" },  // 8,9
    { key: "metal", en: "METAL", ko: "금", hanja: "金", colour: "White",      colourKo: "백" },  // 0,1
    { key: "water", en: "WATER", ko: "수", hanja: "水", colour: "Black",      colourKo: "흑" }   // 2,3
  ];

  /* ── 5 questions (~30 seconds) ───────────────────────────────────────── */
  const QUIZ = [
    {
      q: "It's 2 a.m. The convenience store is three minutes away.",
      opts: [
        { l: "Cup ramyeon, eaten standing outside in the cold", t: ["night"] },
        { l: "Rice + one egg at home, with a documentary nobody asked for", t: ["home"] },
        { l: "Text the one friend who is definitely still awake", t: ["social"] },
        { l: "Sleep. You have a 9 a.m. and a reputation.", t: ["discipline"] }
      ]
    },
    {
      q: "Two-hour wait at the restaurant everyone is posting. You—",
      opts: [
        { l: "Wait. You brought a book and a folding chair.", t: ["discipline"] },
        { l: "Order everything takeaway and eat it on the subway", t: ["chaos"] },
        { l: "Photograph the sign, post it, leave", t: ["social"] },
        { l: "Find the 40-year-old place next door with no Instagram and 30 seats", t: ["taste"] }
      ]
    },
    {
      q: "The last empty seat on the subway opens up.",
      opts: [
        { l: "You are in it before the doors finish opening", t: ["practical"] },
        { l: "Offer it to the oldest person in the car, then regret it", t: ["social"] },
        { l: "Stand. Seats are for people with better knees.", t: ["discipline"] },
        { l: "Sit, then give it up to an auntie who appears from nowhere", t: ["chaos"] }
      ]
    },
    {
      q: "It's raining in Seoul. Your playlist:",
      opts: [
        { l: "1990s ballads at a volume that worries the neighbours", t: ["taste"] },
        { l: "Rain sounds, one sad piano, no lyrics", t: ["home"] },
        { l: "Trot. Only trot. This is not a debate.", t: ["taste"] },
        { l: "The same podcast episode from three weeks ago", t: ["chaos"] }
      ]
    },
    {
      q: "A friend asks if you're up for a blind date (소개팅).",
      opts: [
        { l: "\"Send me a photo of their food order first.\"", t: ["taste"] },
        { l: "\"Sure — I'm bringing backup for the first 20 minutes.\"", t: ["social"] },
        { l: "\"Not yet. I'm learning to bake.\"", t: ["home"] },
        { l: "\"Already there. Wait, is this the one from last time?\"", t: ["chaos"] }
      ]
    }
  ];

  /* ── BIRTHPLACE ──────────────────────────────────────────────────────── */
  const BIRTHPLACE = [
    "Mapo-gu, Seoul — third floor of a building with no elevator and the best jjajangmyeon in the city",
    "Haeundae, Busan — 400 m from the beach, 40 m from the raw-fish restaurant",
    { v: "Seongsu-dong, Seoul — inside a former shoe factory that still smells faintly of leather", minYear: 1985 },
    "Jeonju, Jeollabuk-do — the smell of doenjang followed you all the way to school",
    "Gangneung, Gangwon-do — you learned to swim before you learned to read",
    "Daegu — your grandmother's yard had a persimmon tree and a stricter curfew than the army",
    "Jeju Island — the sea was your backyard and every tourist was your part-time job",
    "Suwon, Gyeonggi-do — the fortress wall was your after-school playground",
    "Mokpo, Jeollanam-do — the ferry horn was your 6 a.m. alarm clock",
    "Chuncheon, Gangwon-do — you have opinions about dakgalbi that have ended friendships",
    "Gwangju — raised on 5 a.m. market noise and 10 p.m. street food",
    "Daejeon — a city so sensible it made you slightly suspicious",
    "Ulsan — your father's shipyard shift decided what time dinner was",
    "Andong, Gyeongsangbuk-do — you can perform a full jesa before you can drive",
    { v: "Incheon — the airport was the closest thing you had to a theme park", minYear: 1991 },
    { v: "Ilsan, Goyang — you grew up between a lake and a highway, mostly the highway", minYear: 1985 },
    { v: "Yeosu, Jeollanam-do — the night sea view was ruined forever by one bridge", minYear: 1975 },
    "Pohang — you have watched a sunrise and pretended it was a big deal",
    "Sokcho — your family ran a guesthouse and you did the laundry for 12 summers",
    { v: "Bundang, Seongnam — planned city, unplanned child, extremely planned schedule", minYear: 1982 },
    { v: "Gunsan — you knew every delivery driver by name by the age of seven", minYear: 1985 },
    "Wonju — nothing ever happened there and that suited you fine",
    "Tongyeong — you grew up eating seafood so fresh it felt rude",
    "Jecheon — your childhood smelled of herbs and, faintly, of regret",
    "Cheongju — you have told people you're from Seoul and hoped they wouldn't ask",
    "Changwon — your mother's flower shop and your father's factory, side by side",
    "Hanam — twenty minutes from a river, ninety from anything fun",
    { v: "Sejong — your hometown is mostly a construction site with a name", minYear: 1998 },
    "Guri — your window faced a mountain on one side and a warehouse on the other",
    "Naju — your family still measures land in \"about two fields\"",
    { v: "Jinju — you can recite the lantern festival schedule from memory, unwillingly", minYear: 1985 },
    "Geoje — your dad worked for a shipyard and your mum worked around your dad"
  ];

  /* ── UNIVERSITY & MAJOR ──────────────────────────────────────────────── */
  const SCHOOL = [
    "Yonsei University — Vocal & Composition, minor in arguing politely",
    "Korea University — Food Science; thesis: \"The Viscosity of Tteokbokki as a Moral System\"",
    "Hongik University — Visual Design, dropped out in week 3 to paint a mural in Itaewon",
    "Seoul National University — Agricultural Economics, then left the degree for a makgeolli brewery",
    { v: "Sungkyunkwan University — Confucian Classics, which you explain using K-drama plots", minYear: 1975 },
    "Ewha Womans University — Pharmacy, though you kept dosing your friends with soju",
    { v: "Hanyang University — Civil Engineering, then built a food truck with a lab's precision", minYear: 1975 },
    "Konkuk University — Animal Science; you have delivered a calf and attended a wedding in the same week",
    "Kyung Hee University — Postmodern Music; graduation piece was a four-hour drone",
    "Sogang University — Economics, but the real major was knowing every cheap restaurant near campus",
    "Chung-Ang University — Film; wrote eleven scripts, finished zero",
    "Sookmyung University — Food & Nutrition; added extra sugar to every thesis recipe",
    { v: "KAIST — Computer Science, dropped out to run a PC bang with better chairs than the lab", minYear: 1978 },
    "Inha University — Naval Architecture; you can guess a ship's weight by looking at it",
    "Dankook University — Traditional Korean Music; three years of gayageum and one bad shoulder",
    "Pusan National University — Oceanography; you can name the sea temperature from a photo",
    "Jeonbuk National University — Veterinary Medicine; you have sat on a cow and enjoyed it",
    "Gyeongsang National University — Ceramic Art; broke 400 pots to make one good cup",
    { v: "Kookmin University — Fashion Design; you made a padded jacket for a dog and it sold out", minYear: 1975 },
    "Sejong University — Hotel Management; you can fold a towel into fourteen animals",
    "Korea National University of Arts — Dance; you have cried in a corridor in a leotard",
    "Seoul Institute of the Arts — Practical Music; four years of band, one real gig, three losses",
    "Hankuk University of Foreign Studies — Arabic & Turkish; you can swear politely in five languages",
    "Chonnam National University — History; you know the exact year every grain dish was invented",
    "Ajou University — Industrial Engineering; you timed everything, including your family's phone calls",
    "Kangwon National University — Forestry; you have chased a squirrel out of a lecture hall",
    "Semyung University — Korean Traditional Cuisine; you put jang in things that did not ask for jang",
    "No university — night classes at a trade institute and a very good uncle's restaurant"
  ];

  /* ── MILITARY SERVICE (male-leaning) ─────────────────────────────────── */
  const MILITARY = [
    { v: "Republic of Korea Air Force Band — saxophone, third chair, first in morale (공군 군악대)", t: ["social", "discipline"] },
    { v: "KATUSA, USFK Liaison — taught 40 Americans to say \"jal meokgetseumnida\" before eating (카투사)", t: ["social", "practical"] },
    { v: "ROK Marine Corps — 18 months of mud and one friendship that will outlive you (해병대)", t: ["discipline", "practical"] },
    { v: "Korea Army Honour Guard — you were the one who frowned impressively (의장대)", t: ["discipline"] },
    { v: "ROK Air Force — air traffic control; once sent a plane home for a sandwich", t: ["practical", "discipline"] },
    { v: "Korea Coast Guard — coastal patrol, four rescues and one dolphin video you never showed anyone", t: ["practical", "night"], minYear: 1984 },
    { v: "ROK Navy — supply ship cook; you fed 300 sailors and learned to sleep standing up", t: ["practical", "home"] },
    { v: "707th Special Mission Group — you can't say more, and you enjoy saying that", t: ["discipline", "chaos"], minYear: 1961 },
    { v: "Korea Army Signal Corps — you could fix the base internet before any officer could", t: ["practical"], minYear: 1975 },
    { v: "ROK Army Drum & Bugle Corps — the only one on base who had to keep quiet well", t: ["taste", "discipline"] },
    { v: "Seoul Recruiting Office — you told a thousand recruits \"it's not that bad\" and meant it twice", t: ["social", "chaos"] },
    { v: "8th Division Military Band — national anthem 400 times, mostly in the rain", t: ["discipline", "social"] },
    { v: "Tongyeong Naval Base — two years of alphabetising ammunition and reading 200 novels", t: ["discipline", "home"] },
    { v: "ROK Air Force Honour Guard — you fainted once, but beautifully", t: ["chaos", "social"] },
    { v: "KATUSA, 8th Army Band — the only Korean in a mariachi arrangement (카투사)", t: ["social", "taste"] },
    { v: "ROK Army Field Kitchen — you have fed a battalion out of one pot and a grudge", t: ["home", "practical"] }
  ];

  /* ── SPECIAL MILESTONE (female-leaning, and the "surprise me" coin flip) ─ */
  const MILESTONE = [
    { v: "Ran a Daechi-dong hagwon seven days a week for four years without missing a class", t: ["discipline"], maxYear: 1998 },
    { v: "Poured latte art at a mountain temple café for a winter and won a barista championship from it", t: ["taste", "home"] },
    { v: "Completed an 18-month temple residency and came back with strong opinions about rice (사찰)", t: ["home", "discipline"] },
    { v: "Won a national tteokbokki contest at 19, then broke up with your first love the same week", t: ["chaos", "taste"] },
    { v: "Trained eight months to swim the Han River in January; finished, and would do it again", t: ["discipline", "practical"] },
    { v: "Learned Korean sign language in six months to interpret at your grandmother's hospital visits", t: ["social", "home"] },
    { v: "Walked the whole Jeju Olle Trail alone and now gives free lectures about it", t: ["practical", "night"], minYear: 1985 },
    { v: "Three years as a haenyeo apprentice, then quit for a job with fewer octopuses (해녀)", t: ["practical", "discipline"] },
    { v: "Passed the ROK Army soprano auditions and sang at 34 official ceremonies (육군)", t: ["taste", "discipline"] },
    { v: "Sold 900 hand-bound notebooks at a Hongdae night market in one summer", t: ["taste", "social"], minYear: 1982 },
    { v: "Held the same karaoke high score on the same song for eleven years", t: ["night", "chaos"] },
    { v: "Trained a rescue dog that later found a missing child, and has never stopped mentioning it", t: ["home", "social"] },
    { v: "Worked a full year on a squid boat out of Sokcho and can gut one in nine seconds", t: ["practical", "night"] },
    { v: "Climbed every one of Seoul's 21 inner mountains, most of them before work", t: ["discipline", "practical"] },
    { v: "Kept a rooftop garden alive through two typhoons and one divorce", t: ["home", "chaos"], maxYear: 1995 }
  ];

  /* ── CAREER ──────────────────────────────────────────────────────────── */
  const CAREER = [
    { v: "Sergeant Major of the ROK Air Force Band (saxophone section, unofficially) (원사)", t: ["discipline", "social"], maxYear: 1985 },
    { v: "2 a.m. Hongdae basement jazz vocalist — capacity 30, always 31", t: ["night", "taste"] },
    { v: "Seongsu-dong's two-hour-window bungeoppang master", t: ["taste", "discipline"] },
    { v: "Jeju's youngest honorary haenyeo (해녀)", t: ["practical", "discipline"], minYear: 1985 },
    { v: "Daechi-dong's legendary study-note broker — never sold at face value", t: ["practical", "chaos"] },
    { v: "Busan Gwangalli busking legend (\"the one with the loop pedal\")", t: ["social", "night"], minYear: 1975 },
    { v: "Gangnam three-time startup survivor — coffee truck, app, apology video", t: ["chaos", "practical"], minYear: 1975 },
    { v: "Noryangjin wholesale market's fastest fish auctioneer", t: ["practical", "discipline"] },
    { v: "Hanbok tailor to idol groups — twelve stitches per breath", t: ["taste", "discipline"], minYear: 1975 },
    { v: "Gyeongdong market herb doctor's apprentice (no licence, excellent instincts)", t: ["home", "taste"] },
    { v: "Seoul Line 2 announcer — the voice, not the face", t: ["home", "social"] },
    { v: "Dongdaemun fabric market's fastest bundler", t: ["practical", "discipline"] },
    { v: "Hangang chicken delivery legend — six minutes, nine days a week", t: ["practical", "night"] },
    { v: "Retired ssireum wrestler, now a physiotherapist for other wrestlers (씨름)", t: ["discipline", "practical"], maxYear: 1990 },
    { v: "Namdaemun flower auction's only night-shift poet", t: ["night", "taste"] },
    { v: "Ganghwado oyster shucker — 4,000 an hour and one wrist brace", t: ["practical", "discipline"] },
    { v: "Maekju sommelier at a 50-seat izakaya in Ikseon-dong", t: ["taste", "social"], minYear: 1975 },
    { v: "Jeju Olle Trail's unofficial walking guide — no fee, no map, no filter", t: ["social", "practical"], minYear: 1975 },
    { v: "K-drama extra with 47 roles, all of them \"Passerby 3\"", t: ["chaos", "social"] },
    { v: "Insadong's last hand-hewn seal carver — by appointment, in Korean only (도장)", t: ["taste", "discipline"] },
    { v: "PC-bang night manager and unofficial speedrun coach", t: ["night", "chaos"], minYear: 1978 },
    { v: "Cheongdam-dong's only dog-stroller repair technician", t: ["home", "chaos"], minYear: 1985 },
    { v: "Sokcho squid boat captain, second generation", t: ["night", "practical"] },
    { v: "Mokpo salt field's youngest foreman", t: ["discipline", "practical"], minYear: 1990 },
    { v: "Gyeongju hanok restoration carpenter with strong historical opinions (한옥)", t: ["taste", "home"] },
    { v: "Seoul's number-one kimchi-fridge repair tech — customers cry when you arrive", t: ["home", "practical"] },
    { v: "Norebang room 7 owner and, unavoidably, confessor (노래방)", t: ["night", "social"] },
    { v: "Icheon ceramic master's fourth apprentice — the only one who kept the kiln lit (도자기)", t: ["taste", "discipline"] },
    { v: "Daegu jjimjilbang sauna master; towels folded to origami standard (찜질방)", t: ["home", "discipline"] },
    { v: "Yongsan electronics market's grey-market whisperer", t: ["practical", "chaos"] },
    { v: "Han River rubber-duck race champion, four years running", t: ["chaos", "social"] },
    { v: "Mangwon-dong market's snail-roll vendor — technically a monopoly", t: ["home", "taste"] },
    { v: "Gangneung coffee street's slowest barista (worth it)", t: ["taste", "home"], minYear: 1975 },
    { v: "Cheonan KTX platform poet — photocopied verses, 1,000 won each", t: ["night", "taste"], minYear: 1975 }
  ];

  /* ── RECENT (what you're actually up to — the screenshot bait) ────────── */
  const RECENT = [
    { v: "Broke up three days ago — healing with 2 a.m. spicy tteokbokki and exactly one bottle of soju", t: ["night", "chaos"] },
    { v: "Still sharing a Netflix password with your ex in Gangnam; neither of you will blink first", t: ["chaos", "social"], minYear: 1976 },
    { v: "Ghosted a date because they called iced Americano \"just cold coffee\"", t: ["taste", "chaos"], minYear: 1978 },
    { v: "Happily married to a Seoul pastry chef; officially banned from touching the oven", t: ["home", "taste"], maxYear: 1998 },
    { v: "Got dumped right before Chuseok — saved 300,000 won on family gifts, though", t: ["chaos", "practical"] },
    { v: "Waiting for a KakaoTalk reply from your Hongdae crush since last summer", t: ["social", "night"], minYear: 1978 },
    { v: "Dating someone who says \"we should eat less\" and then orders three servings of naengmyeon", t: ["taste", "chaos"] },
    { v: "Your mother has arranged four blind dates this month; you have attended 1.5 of them", t: ["social", "home"], minYear: 1978 },
    { v: "Six years together with someone who still checks your phone for mukbang accounts", t: ["social", "home"] },
    { v: "Married twelve years and still arguing about the correct way to eat ramyeon", t: ["home", "taste"], maxYear: 1990 },
    { v: "Single by choice; your flat has four air purifiers and no chairs for guests", t: ["home", "practical"] },
    { v: "Just moved in together: two rice cookers, no closet space, one very smug cat", t: ["home", "chaos"] },
    { v: "Your ex is now a famous YouTuber; you are the \"before\" in the glow-up video", t: ["chaos", "social"], minYear: 1978 },
    { v: "Crushing hard on your tennis coach; you have taken 30 lessons in two months", t: ["social", "discipline"] },
    { v: "Your relationship has survived the pandemic, two job changes and one Jeju family trip — just barely", t: ["social", "practical"], maxYear: 1998 },
    { v: "Married to a Busan native — family dinners are 70% seafood and 30% shouting", t: ["home", "chaos"], maxYear: 1998 },
    { v: "Set up your best friend with your ex; they're getting married and you're giving a speech", t: ["social", "chaos"] },
    { v: "Dating someone who insists on paying for everything, doing the grocery run and quoting your mother", t: ["home", "social"] },
    { v: "Five years into an unlabelled \"some\" (썸) — with someone who also happens to be your landlord", t: ["chaos", "home"], minYear: 1976 },
    { v: "Your blind date asked your blood type before your name; you're still thinking about it", t: ["chaos", "social"] },
    { v: "First love is married with two kids; you have two cats and a better haircut", t: ["home", "social"], maxYear: 2000 },
    { v: "Splitting the evenings with your spouse — you cook, they pretend to do the dishes", t: ["home", "taste"], maxYear: 1998 },
    { v: "Recently divorced and currently thriving — but occasionally in tears outside a convenience store at 3 a.m.", t: ["night", "chaos"], maxYear: 1992 },
    { v: "Your flat is officially a cat household; you are listed as a resident", t: ["home", "practical"] },
    { v: "Just ended a four-year relationship over who should have paid for the last tteokbokki", t: ["chaos", "taste"] }
  ];

  /* ── LIFE NOTE ───────────────────────────────────────────────────────── */
  const LIFE_NOTE = [
    { v: "Arrive late, apologise early, eat first.", t: ["chaos"] },
    { v: "If the line is long, the food is good. If it's very long, bring a chair.", t: ["taste"] },
    { v: "Never trust anyone who doesn't like doenjang.", t: ["taste"] },
    { v: "\"We should meet soon\" is a complete sentence.", t: ["social"] },
    { v: "The best revenge is a good meal you didn't pay for.", t: ["social"] },
    { v: "Two people can share one umbrella if one of them is willing to get wet.", t: ["home"] },
    { v: "Never fight a Korean grandmother over a restaurant bill.", t: ["social"] },
    { v: "The right answer to \"have you eaten?\" is always \"not yet.\"", t: ["home"] },
    { v: "If it can be solved with rice, it will be solved with rice.", t: ["home"] },
    { v: "Wait for the second batch of fried chicken. Always the second.", t: ["taste"] },
    { v: "Snow cancels nothing; traffic cancels everything.", t: ["practical"] },
    { v: "A well-timed silence has ended more arguments than any apology.", t: ["discipline"] },
    { v: "Anyone who rushes a meal doesn't deserve the recipe.", t: ["taste"] },
    { v: "The 2 a.m. convenience store is a chapel; the ramyeon is the prayer.", t: ["night"] },
    { v: "You can tell a lot about a person by how they treat a delivery driver.", t: ["social"] },
    { v: "Hot soup solves 60% of problems; the rest need soju and a bus ride.", t: ["night"] },
    { v: "If you can't say it in one sentence, cook it instead.", t: ["home"] },
    { v: "The mountain doesn't care if you reach the top, but your mother will.", t: ["discipline"] },
    { v: "Spend on experiences, save on umbrellas. There will be another rain.", t: ["practical"] },
    { v: "Everyone is someone's difficult customer.", t: ["social"] },
    { v: "Learn the old songs; the new ones are temporary.", t: ["taste"] },
    { v: "The floor is for sleeping, the table is for talking, the street is for everything else.", t: ["home"] },
    { v: "When someone offers you a tangerine, take two. They will insist anyway.", t: ["social"] },
    { v: "A good jacket and a bad plan will take you further than you'd think.", t: ["chaos"] },
    { v: "Keep one friend who tells you the truth and one who tells you the good news first.", t: ["social"] },
    { v: "Rice first, feelings second.", t: ["practical"] },
    { v: "There is no bad weather, only a wrong side dish.", t: ["home"] },
    { v: "Never be the first to leave a party or the last to leave a meal.", t: ["social"] },
    { v: "Kimchi is not a side dish; it is a promise.", t: ["home"] },
    { v: "Sleep is a luxury, breakfast is a duty, the 5 a.m. market is a religion.", t: ["discipline"] },
    { v: "Silence is also an answer, and cheaper than a lawyer.", t: ["discipline"] },
    { v: "Always keep 10,000 won in your sock. You'll need it once a year, exactly when.", t: ["practical"] },
    { v: "The quickest route is the one your mother already told you about.", t: ["practical"] },
    { v: "A person who orders for the table is a person you can trust with anything.", t: ["taste"] }
  ];

  /* ── loading lines ───────────────────────────────────────────────────── */
  const LOADING = [
    "Reading your birthday in the old calendar",
    "Checking which temple bell rang the morning you arrived",
    "Asking a market auntie about your mother",
    "Folding your name into brush strokes",
    "Borrowing a seal from a very old man",
    "Making sure nobody else has this exact life"
  ];

  return { SURNAMES, SYL, NAMES, SYL_ROMAN, HANJA_GLOSS, ANIMALS, ELEMENTS, QUIZ, BIRTHPLACE, SCHOOL, MILITARY, MILESTONE, CAREER, RECENT, LIFE_NOTE, LOADING };
})();
