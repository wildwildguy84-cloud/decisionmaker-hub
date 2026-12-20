/* HERO vs VILLAIN v2 — Original 40-character personality engine
 * 8 comic-book universe scenarios from the Oracle's orb (Q1-Q3 hero/villain divide, Q4-Q8 character detail)
 * -> 4 tendency axes -> 1 of 40 original comic characters.
 * Works in the browser (window.HVV) and headless JS runtimes (module.exports / quickjs).
 */
(function (root) {
  'use strict';

  var QUIZ_LENGTH = 8;

  var FACTIONS = {
    hero: { ko: '히어로', en: 'HERO', badgeKo: 'HERO', badgeEn: 'HERO',
      descKo: '질서와 수호의 편 — 흔들리는 것들을 지켜내는 성향', descEn: 'The side of order and guardianship — born to hold the line' },
    dark: { ko: '다크 히어로', en: 'DARK HERO', badgeKo: 'DARK HERO', badgeEn: 'DARK HERO',
      descKo: '수호와 변혁의 경계 — 어느 쪽에도 온전히 속하지 않는 회색지대', descEn: 'The border between guard and transform — a gray zone that belongs to neither side' },
    villain: { ko: '빌런', en: 'VILLAIN', badgeKo: 'VILLAIN', badgeEn: 'VILLAIN',
      descKo: '질서 전복과 변혁의 편 — 무너뜨려야 새로워진다고 믿는 성향', descEn: 'The side of upheaval and transform — what must break to be reborn' }
  };

  // Four tendency axes revealed only on the result screen.
  var AXES = [
    { key: 'A', ko: '수호 ↔ 변혁', en: 'GUARD ↔ TRANSFORM', posKo: '수호', negKo: '변혁', posEn: 'GUARD', negEn: 'TRANSFORM', max: 6 },
    { key: 'B', ko: '질서 ↔ 자유', en: 'ORDER ↔ FREEDOM', posKo: '질서', negKo: '자유', posEn: 'ORDER', negEn: 'FREEDOM', max: 2 },
    { key: 'C', ko: '정면 ↔ 지략', en: 'FORCE ↔ FINESSE', posKo: '정면', negKo: '지략', posEn: 'FORCE', negEn: 'FINESSE', max: 1 },
    { key: 'D', ko: '곁 ↔ 대의', en: 'KIN ↔ CAUSE', posKo: '곁', negKo: '대의', posEn: 'KIN', negEn: 'CAUSE', max: 1 }
  ];

  // 8 comic-book universe scenario questions from the Oracle's crystal orb.
  // Q1-Q3 ask the big question — hold the line for the city, or tear it down and remake it (A axis).
  // Q4-Q8 fill in the character's detail — rules/freedom (B), force/finesse (C), the line you will not cross (A),
  // the person beside you or the cause (D), and how you work the night (B).
  // Axis weights: q1 A±2, q2 A±2, q3 A±1, q4 B±1, q5 C±1, q6 A±1, q7 D±1, q8 B±1  (A total 6, B 2, C 1, D 1)
  var QUESTIONS = [
    {
      id: 'q1', no: 1, sceneKo: '찢어진 밤하늘', sceneEn: 'THE TORN SKY',
      textKo: '자정, 도시 한복판의 하늘이 찢어지고 거대한 그림자가 내려앉는다. 골목에는 아직 대피하지 못한 사람들이 갇혀 있다.',
      textEn: 'Midnight. The sky splits open above the city and a colossal shadow descends. People are still trapped in the alleys below.',
      opts: [
        { id: 'a', labelKo: '무너지는 건물을 두 어깨로 받치고, 마지막 사람이 빠져나갈 때까지 버틴다.', labelEn: 'I brace the collapsing building on my shoulders and hold until the last person is out.', delta: { A: 2 } },
        { id: 'b', labelKo: '이 혼란을 기회로 삼아, 그림자의 힘을 빼앗아 도시의 새 주인이 된다.', labelEn: 'I turn the chaos to my advantage, seize the shadow power, and take the city for myself.', delta: { A: -2 } }
      ]
    },
    {
      id: 'q2', no: 2, sceneKo: '봉인된 지하', sceneEn: 'THE SEALED DOOR',
      textKo: '도시 아래 잊힌 지하, 봉인된 문이 당신 앞에서 열린다. 안쪽에서 속삭임이 흘러나온다. “손을 대는 자에게, 도시의 모든 법을 다시 쓸 힘을 주겠다.”',
      textEn: 'In a forgotten vault beneath the city, a sealed door swings open before you. A whisper drifts out: “Touch what lies inside, and you may rewrite every law of the city.”',
      opts: [
        { id: 'a', labelKo: '문을 도로 닫고 봉인을 걸어, 이 힘이 세상에 나오지 못하게 지킨다.', labelEn: 'I shut the door and set the seal, keeping this power from ever reaching the world.', delta: { A: 2 } },
        { id: 'b', labelKo: '봉인을 깨고, 낡은 법을 모두 걷어 내 내 이름으로 다시 쓴다.', labelEn: 'I break the seal, tear up the old laws, and write new ones in my own name.', delta: { A: -2 } }
      ]
    },
    {
      id: 'q3', no: 3, sceneKo: '궐기한 광장', sceneEn: 'THE RISING SQUARE',
      textKo: '부패한 지도자가 드러나자 광장의 시민들이 궐기했다. 곳곳에 불이 번지고 약탈이 이어져, 도시는 걷잡을 수 없는 혼란에 빠졌다.',
      textEn: 'The corrupt leader has been exposed, and the square has risen in revolt. Fires and looting spread as the city slides into chaos.',
      opts: [
        { id: 'a', labelKo: '거리를 먼저 수습하고, 지도자를 법정에 세워 도시를 다시 세운다.', labelEn: 'I bring the streets back under control and put the leader on trial — rebuild what was.', delta: { A: 1 } },
        { id: 'b', labelKo: '이참에 도시를 통째로 허물고, 재 위에 내가 그리는 새 세상을 세운다.', labelEn: 'Let it all come down — from the ashes I raise a brand-new world as I see it.', delta: { A: -1 } }
      ]
    },
    {
      id: 'q4', no: 4, sceneKo: '연맹의 규약집', sceneEn: 'THE LEAGUE CHARTER',
      textKo: '도시 연맹에 합류한 첫날, 두꺼운 규약집을 받았다. 제1조 — “모든 출동은 본부의 승인을 받은 뒤에만 나선다.”',
      textEn: 'First day in the City League, and they hand you a thick charter. Article One: “No mission begins without approval from headquarters.”',
      opts: [
        { id: 'a', labelKo: '규약집에 서명하고, 지시가 떨어질 때까지 본부에서 기다린다.', labelEn: 'I sign the charter and wait at headquarters until the call comes through.', delta: { B: 1 } },
        { id: 'b', labelKo: '규약집은 접어서 주머니에 넣고, 내가 옳다 싶으면 혼자 먼저 뛴다.', labelEn: 'I fold the charter into my pocket, and the moment I know I am right, I run in alone.', delta: { B: -1 } }
      ]
    },
    {
      id: 'q5', no: 5, sceneKo: '검은 가면의 아지트', sceneEn: 'THE HIDEOUT',
      textKo: '아지트 정문 앞, 안에는 인질과 경비병이 가득하다. 들어갈 문은 하나뿐이고, 경비병들은 당신의 얼굴을 알고 있다.',
      textEn: 'At the hideout gate, hostages and a roomful of sentries wait inside. There is only one way in, and they all know your face.',
      opts: [
        { id: 'a', labelKo: '문을 박차고 곧장 돌진해, 힘으로 밀어붙여 끝장을 본다.', labelEn: 'I kick the door in, charge straight ahead, and settle it with brute force.', delta: { C: 1 } },
        { id: 'b', labelKo: '경비가 지칠 때까지 기다렸다가, 위장과 함정으로 안에서부터 무너뜨린다.', labelEn: 'I wait until the sentries tire, then slip in disguised and bring it down from within.', delta: { C: -1 } }
      ]
    },
    {
      id: 'q6', no: 6, sceneKo: '가면이 벗겨진 밤', sceneEn: 'THE UNMASKED NIGHT',
      textKo: '도시를 삼키려던 검은 가면이 무릎을 꿇었다. 그는 비웃으며 속삭인다. “법정에 세워 봐라. 난 세 번 만에 나오고, 네 증인들은 사라질 거다.”',
      textEn: 'The masked mastermind who tried to swallow the city is on his knees. He sneers: “Take me to court. I will be out in three days, and your witnesses will disappear.”',
      opts: [
        { id: 'a', labelKo: '법정까지 직접 끌고 가, 모든 죄를 세상이 보는 앞에서 묻는다.', labelEn: 'I drag him to court and make him answer for every crime before the whole city.', delta: { A: 1 } },
        { id: 'b', labelKo: '재판은 기다려 줄 수 없다며, 그 자리에서 내 손으로 심판한다.', labelEn: 'I will not wait for a courtroom — I pass sentence on him right here, with my own hands.', delta: { A: -1 } }
      ]
    },
    {
      id: 'q7', no: 7, sceneKo: '최후의 결전', sceneEn: 'THE FINAL HOUR',
      textKo: '최후의 결전을 앞둔 밤, 당신 곁의 동료가 적에게 사로잡혔다. 같은 시각, 도시 전체를 구할 단 한 번의 기회가 세 시간 뒤에 온다.',
      textEn: 'The night before the final battle, your partner is taken by the enemy. At the same moment, the one chance to save the whole city arrives in three hours.',
      opts: [
        { id: 'a', labelKo: '기회는 놓치더라도, 지금 곁의 동료를 구하러 간다.', labelEn: 'The chance can wait — I go to save my partner now.', delta: { D: 1 } },
        { id: 'b', labelKo: '동료도 도시를 바랄 거라 믿고, 결전의 자리로 향한다.', labelEn: 'I trust my partner wants the city saved too, and head for the final battle.', delta: { D: -1 } }
      ]
    },
    {
      id: 'q8', no: 8, sceneKo: '야간 순찰', sceneEn: 'NIGHT PATROL',
      textKo: '한밤중, 도시 반대편에서 경보가 울린다. 당신에게는 정해진 구역과 시간표, 무전 채널이 있다. 반대편은 다른 팀의 담당 구역이다.',
      textEn: 'At midnight, an alarm sounds on the far side of the city. You have an assigned district, a schedule, and a radio channel. The far side belongs to another team.',
      opts: [
        { id: 'a', labelKo: '내 구역과 시간표를 지키고, 무전으로 본부에 상황을 알린다.', labelEn: 'I keep to my district and schedule, and report to headquarters on the radio.', delta: { B: 1 } },
        { id: 'b', labelKo: '구역이고 뭐고 무시하고, 혼자 반대편 골목으로 뛰어넘어 간다.', labelEn: 'District or not, I leap across the rooftops and head over alone.', delta: { B: -1 } }
      ]
    }
  ];

  /* 40 ORIGINAL CHARACTERS — 15 HERO / 10 DARK HERO / 15 VILLAIN
   * order: heroes (hero_01..15), dark heroes (dark_01..10), villains (villain_01..15)
   * Every rival link is mutual: A.rival === B.id and B.rival === A.id.
   */
  var CHARS = [
    /* ============================== HEROES (15) ============================== */
    {
      id: 'hero_01', no: 1, file: 'hero_01.jpg', faction: 'hero', emblem: 'sun',
      ko: '선블레이드', en: 'AURELUME', epithetKo: '새벽빛의 검', epithetEn: 'Blade of Dawnlight',
      quoteKo: '해가 뜨는 곳이면, 내 검이 먼저 닿는다.', quoteEn: 'Wherever the sun rises, my blade arrives first.',
      skillKo: '여명 일섬', skillEn: 'DAYBREAK SLASH',
      skillDescKo: '빛을 한 줄기 검날에 담아 어둠을 가른다. 맞은 그림자는 어둠을 스스로 벗어난다.',
      skillDescEn: 'Gathers dawnlight along the blade to split the dark. Shadows struck by it lose their hold.',
      stats: { power: 8, agility: 8, wit: 6, will: 10 },
      storyKo: '몰락한 해상 도시의 등대에서 태어났다. 어느 날 등대 불빛이 검날에 스며들자, 그녀는 밤이 도시를 삼키기 전에 먼저 달려 나가기로 했다. 해가 뜨지 않는 날에도 그녀의 검이 새벽을 만든다.',
      storyEn: "Born in the lighthouse of a fallen harbor city. When the beacon's light soaked into her blade, she swore to run out before the night could swallow the city. On days the sun fails to rise, her sword makes the dawn itself.",
      rival: 'villain_01',
      rivalLineKo: '영원한 밤을 선포한 왕 — 새벽이 오지 못하게 막는 자.',
      rivalLineEn: 'The king who declared an endless night — the one who bars the dawn.',
      profile: { A: 6, B: 0, C: 1, D: -1 }, colors: ['#1f4fd8', '#ffd21f']
    },
    {
      id: 'hero_02', no: 2, file: 'hero_02.jpg', faction: 'hero', emblem: 'shield',
      ko: '스톤월', en: 'CRAGWARD', epithetKo: '바위 방벽', epithetEn: 'The Stone Bulwark',
      quoteKo: '성벽은 넘으면 되는 게 아니라, 애초에 넘고 싶지 않게 만드는 거다.', quoteEn: "A wall isn't meant to be climbed. It's meant to make you never want to try.",
      skillKo: '굳은 성채', skillEn: 'BEDROCK CITADEL',
      skillDescKo: '발을 딛은 땅에서 바위 성벽을 길어 올린다. 동네 하나를 통째로 감싸는 것도 가능하다.',
      skillDescEn: 'Raises stone ramparts from the ground beneath his feet — enough to wrap around an entire neighborhood.',
      stats: { power: 9, agility: 3, wit: 8, will: 9 },
      storyKo: "산골 광산 마을에서 돌을 깎는 석공으로 자랐다. 마을이 산사태에 무너진 밤, 그는 자신의 두 손으로 첫 성벽을 세웠다. 그 뒤로 그는 '지켜야 할 곳'이 있는 한 어디든 성벽을 쌓으러 간다.",
      storyEn: 'Raised as a stonemason in a mountain mining town. The night a landslide buried his village, he built his first wall with his own two hands. Since then, wherever there is something worth protecting, he goes to raise the wall.',
      rival: 'villain_02',
      rivalLineKo: '대지를 가르는 균열왕 — 성벽의 첫 돌을 빼앗은 원수.',
      rivalLineEn: 'The Crack-King who splits the earth — the one who stole the first stone of his wall.',
      profile: { A: 6, B: 2, C: -1, D: 1 }, colors: ['#6b4f2a', '#f2c14e']
    },
    {
      id: 'hero_03', no: 3, file: 'hero_03.jpg', faction: 'hero', emblem: 'lantern',
      ko: '등대지기', en: 'VESPERINE', epithetKo: '밤바다 등대지기', epithetEn: 'Keeper of the Night Beacon',
      quoteKo: '저 불빛이 보이면, 아직 집에 갈 수 있다는 뜻이야.', quoteEn: 'If you can see that light, it means you can still get home.',
      skillKo: '귀항의 등불', skillEn: 'HOMECOMING LANTERN',
      skillDescKo: '어떤 안개 속에서도 길 잃은 배에 닿는 불빛을 띄운다. 그 불빛은 돌아갈 방향을 거짓 없이 가리킨다.',
      skillDescEn: 'Floats a guiding light that reaches any lost ship through any fog — and never lies about the way home.',
      stats: { power: 4, agility: 6, wit: 9, will: 9 },
      storyKo: '폭풍우 치는 밤마다 등대를 지키는 등대지기. 어느 날 꺼진 등대 대신 자신의 가슴에서 불빛을 꺼내 든 것이 계기가 됐다. 그녀의 등불은 배뿐 아니라 길 잃은 사람도 집으로 돌려보낸다.',
      storyEn: 'A lighthouse keeper who watches over the beacon on stormy nights. When the lamp went dark one night, she reached into her own chest for its flame. Her lantern now guides not only ships but anyone who is lost back home.',
      rival: 'villain_03',
      rivalLineKo: '불빛으로 배를 미끼로 삼는 유령 등대 — 같은 바다에서 갈라진 거울.',
      rivalLineEn: 'The ghost lighthouse that uses light as bait — her mirror across the same sea.',
      profile: { A: 6, B: 0, C: -1, D: 1 }, colors: ['#0f3d5c', '#ffd166']
    },
    {
      id: 'hero_04', no: 4, file: 'hero_04.jpg', faction: 'hero', emblem: 'wind',
      ko: '윈드러너', en: 'ZEPHAREL', epithetKo: '바람길 정찰자', epithetEn: 'Windroad Scout',
      quoteKo: '좋은 길은 만들어지는 게 아니라, 바람이 지나간 자리에 드러나는 거야.', quoteEn: "Good roads aren't built. They show up where the wind has passed.",
      skillKo: '천 개의 풍향', skillEn: 'THOUSAND WINDS',
      skillDescKo: '공기의 흐름을 읽어 적의 시야와 목소리를 바람에 실어 흩어 보낸다.',
      skillDescEn: "Reads the flow of air and scatters an enemy's sight and voice away on the wind.",
      stats: { power: 5, agility: 10, wit: 8, will: 6 },
      storyKo: '지도에 없는 길만 찾아다니는 떠돌이 정찰자. 열두 해 전, 도시를 덮친 모래폭풍을 바람길 하나로 갈라 마을을 살렸다. 규칙보다 바람의 흐름을 믿지만, 바람이 가리키는 끝에는 늘 사람이 서 있다.',
      storyEn: "A roaming scout who only travels roads that aren't on maps. Twelve years ago, she split a sandstorm with a single windroad and saved a town. She trusts the wind over any rule — and at the end of every windroad stands a person she meant to save.",
      rival: 'villain_05',
      rivalLineKo: '폭풍을 길들여 무기로 쓰는 폭풍 폭군 — 바람이 그를 주인으로 삼았던 날의 라이벌.',
      rivalLineEn: 'The storm tyrant who bends the gale into a weapon — her rival since the day the wind called him master.',
      profile: { A: 4, B: -2, C: -1, D: -1 }, colors: ['#2aa7a0', '#e8f4f8']
    },
    {
      id: 'hero_05', no: 5, file: 'hero_05.jpg', faction: 'hero', emblem: 'wave',
      ko: '파도대장', en: 'WAVEWARD', epithetKo: '항구 구조대장', epithetEn: 'Harbor Rescue Captain',
      quoteKo: '배는 부서져도 됐다. 사람은 하나도 안 된다.', quoteEn: 'The boat can break. Not a single person on it.',
      skillKo: '역파 소환', skillEn: 'UNDERCURRENT CALL',
      skillDescKo: '물벽을 불러 올려 배와 사람을 통째로 밀어 올린다. 거꾸로 파도를 눌러 길을 만들 수도 있다.',
      skillDescEn: 'Calls up a wall of water to lift a ship and its crew whole — or flattens a wave into a road.',
      stats: { power: 9, agility: 6, wit: 6, will: 9 },
      storyKo: '폭풍이 불 때만 배를 띄우는 구조대장. 자기 배가 침몰한 밤, 바다가 자신을 돌려보내 준 뒤로 물을 두려워하지 않게 됐다. 항구 사람들은 그가 배를 띄우면 반드시 돌아온다고 믿는다.',
      storyEn: 'A harbor captain who only sails when the sea is at its worst. The night his own ship went down, the tide spat him back — and he stopped fearing the water. The harbor trusts that if he launches, everyone comes back.',
      rival: 'villain_06',
      rivalLineKo: '바다에 공물을 매기는 심해의 징수자 — 항구를 빚으로 묶은 자.',
      rivalLineEn: 'The deep-sea collector who taxes the waves — the one who holds the harbor in debt.',
      profile: { A: 4, B: 2, C: 1, D: 1 }, colors: ['#0b5ed7', '#7ce0ff']
    },
    {
      id: 'hero_06', no: 6, file: 'hero_06.jpg', faction: 'hero', emblem: 'frost',
      ko: '아이스가드', en: 'FROSTVOW', epithetKo: '얼음 파수꾼', epithetEn: 'Frost Sentinel',
      quoteKo: '얼음은 지연될 뿐, 끝내 여울을 막는다.', quoteEn: 'Ice only delays. In the end, it dams the waterfall.',
      skillKo: '서릿결 봉인', skillEn: 'FROSTBOUND SEAL',
      skillDescKo: '대지의 물기를 얼려 거대한 얼음 감옥을 세운다. 안에 든 시간마저 조금 느려진다.',
      skillDescEn: 'Freezes moisture in the air into a vast prison of ice, where even time inside slows.',
      stats: { power: 7, agility: 4, wit: 9, will: 8 },
      storyKo: '북부 빙원의 기록관에서 얼음을 다루는 법을 배웠다. 도시가 화재와 폭염에 휩싸일 때마다, 그는 사람의 온기를 건드리지 않을 만큼만 정밀하게 도시를 얼린다. 차가운 것은 그가 아끼는 사람들이 타지 않게 하려는 이유일 뿐이다.',
      storyEn: 'Trained in the ice archives of the northern wastes. Whenever the city is seized by fire or heatwave, he freezes it with such precision that not one degree of human warmth is touched. His cold exists only to keep the people he loves from burning.',
      rival: 'villain_04',
      rivalLineKo: '모든 것을 녹여 버리는 화염 연금술사 — 얼음과 불이 같은 실험실에서 갈라진 사제.',
      rivalLineEn: 'The flame alchemist who melts everything — his fellow apprentice from the same lab, on the opposite side of the burner.',
      profile: { A: 6, B: 2, C: -1, D: -1 }, colors: ['#bfe9ff', '#1b4b8a']
    },
    {
      id: 'hero_07', no: 7, file: 'hero_07.jpg', faction: 'hero', emblem: 'gear',
      ko: '기어타이탄', en: 'GEARHOLM', epithetKo: '재난 구조 기계', epithetEn: 'Disaster Rescue Automaton',
      quoteKo: '명령 입력 완료. 그러나 구조 우선순위는… 사람부터다.', quoteEn: 'Orders received. Rescue priority override: people first.',
      skillKo: '강철 어깨', skillEn: 'TITAN LIFTERS',
      skillDescKo: '거대한 강철 팔로 무너진 건물을 들어 올린다. 스스로의 몸을 방벽 삼아 버틸 수도 있다.',
      skillDescEn: 'Lifts collapsed buildings with giant steel arms — or braces its own body as the barricade.',
      stats: { power: 10, agility: 4, wit: 7, will: 8 },
      storyKo: "폐광 구조대가 쓰던 기계가 스스로 '사람'을 배운 사례. 구조 신호를 받으면 스케줄을 무시하고 달려간다. 가슴팍의 녹슨 번호 9는, 그가 스스로 떼지 않고 남겨 둔 유일한 부품이다.",
      storyEn: "A mine-rescue machine that somehow taught itself the word 'people.' It ignores its own schedule whenever a distress call comes. The rusty number 9 on its chest is the one part it has refused to let anyone replace.",
      rival: 'villain_07',
      rivalLineKo: '스스로 진화하는 유령 기계 군단 — 같은 공장에서 서로 다른 명령을 받은 쌍둥이.',
      rivalLineEn: 'The ghost-machines that evolve on their own — its twin from the same factory, given the other order.',
      profile: { A: 2, B: 0, C: 1, D: 1 }, colors: ['#d97706', '#3f3f46']
    },
    {
      id: 'hero_08', no: 8, file: 'hero_08.jpg', faction: 'hero', emblem: 'prism',
      ko: '프리즘', en: 'PRISLUME', epithetKo: '빛의 신호수', epithetEn: 'The Signal Bearer',
      quoteKo: '빛을 아무리 접어도, 어떤 각도에선 반드시 누군가에게 닿는다.', quoteEn: 'No matter how you fold light, from some angle it always reaches someone.',
      skillKo: '분광 신호', skillEn: 'SPECTRUM SIGNAL',
      skillDescKo: '한 줄기의 빛을 쪼개 천 개의 신호로 바꿔, 재난 지역에 필요한 메시지만 정확히 보낸다.',
      skillDescEn: 'Splits a single beam into a thousand signals, sending only the message each disaster zone needs.',
      stats: { power: 5, agility: 7, wit: 10, will: 7 },
      storyKo: '전원이 끊긴 도시에서 빛만으로 구조 신호를 보내던 소녀. 스무 살 때 자신의 그림자를 신호판 삼아 도시 전체를 깨운 일로 이름이 알려졌다. 그녀는 사람을 앞에 세우기보다, 어둠 속에 정확한 길을 찍어 주는 편을 택한다.',
      storyEn: 'A girl who sent rescue signals using only light when the city\'s power failed. At twenty, she woke a whole city by using her own shadow as a signal board. She prefers to pin the right path into the dark rather than stand at the front herself.',
      rival: 'villain_08',
      rivalLineKo: '빛을 가두고 얼굴을 훔치는 거울 미궁 — 그녀가 보낸 신호를 처음으로 되돌려 보낸 자.',
      rivalLineEn: 'The mirror maze that traps light and steals faces — the first to ever bounce her signal back.',
      profile: { A: 4, B: 0, C: -1, D: -1 }, colors: ['#6d28d9', '#fde047']
    },
    {
      id: 'hero_09', no: 9, file: 'hero_09.jpg', faction: 'hero', emblem: 'hourglass',
      ko: '타임키퍼', en: 'HOURVANE', epithetKo: '시간 기록자', epithetEn: 'The Hour Archivist',
      quoteKo: '기록을 지우는 건, 사람을 두 번 죽이는 일이다.', quoteEn: 'Erasing a record kills a person twice.',
      skillKo: '정각의 일격', skillEn: 'STRIKE OF THE HOUR',
      skillDescKo: '자신의 시간을 빌려 시계 바늘처럼 빠른 일격을 날린다. 한 번 쓸 때마다 기억에서 한 조각을 잃는다.',
      skillDescEn: 'Borrows time to strike as fast as a clock hand — at the cost of one memory shard with every use.',
      stats: { power: 6, agility: 9, wit: 8, will: 9 },
      storyKo: '도시의 시민 기록 보관소를 지키는 마지막 사서. 시간 도둑들에게 기록을 빼앗긴 뒤, 시간 자체를 무기로 다루는 법을 익혔다. 그녀가 잃은 기억은 노트에 적혀 있지만, 그 노트를 읽을 사람은 아직 아무도 없다.',
      storyEn: 'The last librarian of the city\'s civil archive. After time thieves raided the records, she learned to wield time itself as a weapon. The memories she has lost are written in her notebook — though no one else can read it yet.',
      rival: 'villain_09',
      rivalLineKo: '시간을 훔쳐 파는 재칼 — 그녀의 노트에서 첫 장을 찢어 간 도둑.',
      rivalLineEn: 'The jackal who steals and sells time — the thief who tore the first page from her notebook.',
      profile: { A: 2, B: 0, C: 1, D: -1 }, colors: ['#7c5c2b', '#f1e3c4']
    },
    {
      id: 'hero_10', no: 10, file: 'hero_10.jpg', faction: 'hero', emblem: 'sound',
      ko: '소닉히어로', en: 'BELLROAR', epithetKo: '음파 구조대원', epithetEn: 'Sonic Rescue Responder',
      quoteKo: '소리엔 뼈가 있어. 제대로 울리면, 무너진 벽도 길러 준다고.', quoteEn: 'Sound has bones. Ring it right and even a fallen wall will stand.',
      skillKo: '공명 지도', skillEn: 'RESONANCE MAP',
      skillDescKo: '벽이나 땅을 소리로 두드려 되돌아오는 메아리로, 무너진 건물 안의 사람 위치를 그려낸다.',
      skillDescEn: 'Taps walls and ground with sound, then draws the people inside a collapsed building from the echoes that return.',
      stats: { power: 6, agility: 7, wit: 8, will: 7 },
      storyKo: '지하 공연장에서 노래하던 가수가 재난 현장에 불려 다니며 구조대원이 됐다. 정해진 매뉴얼은 무시하지만, 그는 언제나 살아 있는 소리를 먼저 찾는다. 구조가 끝나면 어김없이 다시 노래를 부른다.',
      storyEn: 'A club singer who got pulled into disaster sites often enough to become a rescuer. He ignores every manual, but always listens for the sound of the living first. The moment the rescue ends, he is singing again.',
      rival: 'villain_10',
      rivalLineKo: '소문을 짜서 도시를 조종하는 직조자 — 소리를 빼앗아 말을 잃게 만든 자.',
      rivalLineEn: 'The weaver who spins rumors to puppet the city — the one who stole a voice and silenced a crowd.',
      profile: { A: 2, B: -2, C: -1, D: -1 }, colors: ['#e11d48', '#fde047']
    },
    {
      id: 'hero_11', no: 11, file: 'hero_11.jpg', faction: 'hero', emblem: 'anvil',
      ko: '강철심장', en: 'ANVILHEART', epithetKo: '강철 공방 수호자', epithetEn: 'Guardian of the Steel Forge',
      quoteKo: '부러진 검은 버리지 않는다. 다시 벼리면, 더 단단해진다.', quoteEn: 'A broken blade is never thrown away. Reforged, it comes back stronger.',
      skillKo: '불꽃 망치', skillEn: 'FORGE HAMMER',
      skillDescKo: '벼려 낸 무기를 땅에 내려쳐, 도시의 금속을 한순간에 단단한 방패로 바꾼다.',
      skillDescEn: 'Slams a forged hammer into the ground, turning the city\'s metal into a shield in an instant.',
      stats: { power: 9, agility: 5, wit: 7, will: 9 },
      storyKo: "대장간 거리의 마지막 공방 주인. 대형 제조사가 골목을 삼킬 때마다 그는 자루 하나하나에 사람들의 이름을 새겨 팔았다. 그의 공방은 도시에서 유일하게 '무기'가 아니라 '수리'를 전문으로 하는 곳이다.",
      storyEn: "Owner of the last forge on Blacksmith Row. Whenever a conglomerate swallowed the block, he engraved his neighbors' names into every handle he sold. His shop is the only place in the city that specializes not in weapons, but in repairs.",
      rival: 'villain_11',
      rivalLineKo: '녹슨 강철로 도시를 독점하려는 재벌 — 그의 공방을 무너뜨린 장본인.',
      rivalLineEn: "The magnate who would own the city's steel — the man who pulled down his forge.",
      profile: { A: 2, B: 2, C: 1, D: -1 }, colors: ['#b91c1c', '#f97316']
    },
    {
      id: 'hero_12', no: 12, file: 'hero_12.jpg', faction: 'hero', emblem: 'leaf',
      ko: '그린힐러', en: 'WILLOSAGE', epithetKo: '숲의 치유사', epithetEn: 'Grove Healer',
      quoteKo: '식물은 서두르지 않아. 하지만 한 번 뿌리내린 곳은 끝까지 지킨다.', quoteEn: "Plants don't hurry. But once rooted, they hold the ground to the end.",
      skillKo: '뿌리 약방', skillEn: 'ROOT APOTHECARY',
      skillDescKo: '가시덩굴로 상처를 감싸고, 잎사귀에서 뽑아낸 약으로 독과 피로를 씻어 낸다.',
      skillDescEn: 'Wraps wounds in living vines and draws the antidote to poison and exhaustion from her leaves.',
      stats: { power: 4, agility: 5, wit: 8, will: 9 },
      storyKo: '도시 외곽 버려진 온실에서 자란 약초 학자. 큰 화재가 온실을 태운 날, 잿더미에서 혼자 새순을 틔운 것이 이 도시에 온 계기였다. 그녀는 늘 급한 사람 곁에 먼저 서고, 치료가 끝나면 말없이 물러난다.',
      storyEn: 'An herbalist raised in an abandoned greenhouse at the edge of the city. When a fire burned it down, she sprouted again from the ashes — which is how she came to this city. She always stands beside whoever is hurt first, then slips away without a word once they\'re healed.',
      rival: 'villain_12',
      rivalLineKo: '독버섯으로 숲을 삼키는 정원 여왕 — 같은 온실에서 자란 독초.',
      rivalLineEn: 'The garden queen who strangles forests with toxic spores — the poisonous sprout from her own greenhouse.',
      profile: { A: 2, B: 0, C: -1, D: 1 }, colors: ['#15803d', '#a3e635']
    },
    {
      id: 'hero_13', no: 13, file: 'hero_13.jpg', faction: 'hero', emblem: 'star',
      ko: '스타워커', en: 'STARVESTA', epithetKo: '별의 파수꾼', epithetEn: 'Warden of the Stars',
      quoteKo: '별은 누구의 것도 아니야. 그러니 내가 지켜도 되는 거지.', quoteEn: "Stars don't belong to anyone. That's exactly why I get to protect them.",
      skillKo: '유성 사슬', skillEn: 'COMET CHAIN',
      skillDescKo: '별빛을 사슬 삼아 휘두르고, 동료가 서 있는 자리를 중심으로 별의 궤도를 그려 적을 밀어낸다.',
      skillDescEn: 'Swings starlight like a chain, drawing an orbit of stars around her allies to push enemies out.',
      stats: { power: 8, agility: 7, wit: 6, will: 10 },
      storyKo: '천문대에서 별을 관측하던 소녀는 어느 밤 하늘에서 떨어지는 별을 맨손으로 받아냈다. 그날 이후 별은 그녀의 곁으로만 내려온다. 자유분방한 그녀가 유일하게 약속하는 것은 \'누구도 별을 훔쳐 가지 못하게\'이다.',
      storyEn: 'An observatory girl caught a falling star barehanded one night. Since then, stars come down only for her. The one promise this free spirit keeps is this: no one gets to steal a star.',
      rival: 'villain_13',
      rivalLineKo: '별을 하나씩 꺼뜨리는 허무의 전령 — 그녀가 처음 받아낸 별을 노리는 자.',
      rivalLineEn: 'The herald of nothingness who snuffs out stars one by one — the one after the first star she ever caught.',
      profile: { A: 6, B: -2, C: 1, D: 1 }, colors: ['#312e81', '#fde68a']
    },
    {
      id: 'hero_14', no: 14, file: 'hero_14.jpg', faction: 'hero', emblem: 'branch',
      ko: '피스메이커', en: 'OLIVANE', epithetKo: '평화의 중재자', epithetEn: 'The Peacemaker',
      quoteKo: '싸움이 길어질수록, 사람들은 상대가 아니라 서로를 잊는다.', quoteEn: 'The longer a fight drags on, the more people forget each other — not the enemy, each other.',
      skillKo: '종전의 가지', skillEn: 'TRUCE BRANCH',
      skillDescKo: '올리브 가지를 흔들어 반경 안의 분노를 잠재우고, 양쪽의 말이 서로에게 닿게 만든다.',
      skillDescEn: 'Shakes an olive branch to calm rage within range and make both sides finally hear one another.',
      stats: { power: 3, agility: 5, wit: 10, will: 8 },
      storyKo: '전쟁으로 갈라진 두 구역 사이의 경계선에서 자란 아이. 열여섯에 처음으로 양쪽 대표를 한 테이블에 앉혔고, 그 뒤로 수십 번의 휴전을 성사시켰다. 그는 적을 이기는 방법보다, 아무도 이기지 않아도 되는 방법을 더 오래 연구해 왔다.',
      storyEn: 'Raised on the border between two districts torn apart by war. At sixteen he sat both leaders at one table, and has brokered dozens of truces since. He has spent more years studying how nobody has to win than how to beat an enemy.',
      rival: 'villain_14',
      rivalLineKo: '평화의 이름으로 법을 팔아먹는 타락 판사 — 그의 첫 중재를 뒤집어 버린 자.',
      rivalLineEn: 'The corrupt judge who sells the law in the name of peace — the one who overturned his first truce.',
      profile: { A: 2, B: 0, C: -1, D: -1 }, colors: ['#5b7f3a', '#f5f0d8']
    },
    {
      id: 'hero_15', no: 15, file: 'hero_15.jpg', faction: 'hero', emblem: 'wing',
      ko: '하늘택배', en: 'SKYREED', epithetKo: '하늘 배달부', epithetEn: 'Sky Courier',
      quoteKo: '마감은 지켜야지. 하늘이 무너져도 내가 건너가면 되니까.', quoteEn: "A deadline is a deadline. Even if the sky falls, I'll just fly across it.",
      skillKo: '쌍둥이 날개', skillEn: 'TWIN GALE WINGS',
      skillDescKo: '갈대 깃털로 엮은 날개로 폭풍을 가르고, 던져진 편지나 사람을 정확히 안전한 곳에 착지시킨다.',
      skillDescEn: "Cuts through storms on reed-woven wings — and lands whatever she carries, letter or person, exactly where it's safe.",
      stats: { power: 6, agility: 10, wit: 6, will: 8 },
      storyKo: "산 위 우체국에서 하늘을 가로질러 편지를 나르던 배달부. 어느 날 배달 도중 추락한 비행선에서 사람들을 구해 내며 '하늘 배달부'가 됐다. 늦어도 꼭 온다는 그녀의 약속은, 이 도시에서 가장 오래된 신뢰다.",
      storyEn: "A courier who carried mail across the mountains from an office on the peak. The day she caught a falling airship full of people mid-delivery, she became the Sky Courier. Her promise — late or not, it arrives — is the oldest trust in town.",
      rival: 'villain_15',
      rivalLineKo: '하늘을 장악한 밀렵 조직의 수장 — 그녀의 배달로를 첫 번째 사냥터로 삼은 자.',
      rivalLineEn: 'The boss of the sky poachers who made her delivery routes their first hunting ground.',
      profile: { A: 4, B: 0, C: 1, D: 1 }, colors: ['#0284c7', '#fef3c7']
    },

    /* ============================ DARK HEROES (10) ============================ */
    {
      id: 'dark_01', no: 16, file: 'dark_01.jpg', faction: 'dark', edge: 'guard', emblem: 'ember',
      ko: '블랙엠버', en: 'EMBERVERDICT', epithetKo: '재의 판결자', epithetEn: 'The Ember Verdict',
      quoteKo: '증언은 필요 없어. 불은 거짓말을 못 하니까.', quoteEn: "No witness needed. Fire can't lie.",
      skillKo: '재결정', skillEn: 'ASH VERDICT',
      skillDescKo: '검푸른 잿빛 불꽃을 내려쳐, 죄 지은 자의 그림자에만 불을 붙인다. 무고한 사람은 만져도 타지 않는다.',
      skillDescEn: 'Strikes with ash-gray flame that catches only the shadows of the guilty. The innocent can touch it without burning.',
      stats: { power: 8, agility: 6, wit: 8, will: 9 },
      storyKo: '아내와 아이가 방화 사건에 휘말린 뒤, 그는 법보다 불을 먼저 믿기 시작했다. 누가 방화범인지 정확히 짚어 내지만, 재판도 증인도 없이 불을 내려 버리곤 한다. 그는 도시를 지키는 자이기도 하고, 가장 무서운 심판자이기도 하다.',
      storyEn: 'After his wife and child were caught in an arson case, he began trusting fire before the law. He can point to a culprit with absolute precision — then hands down the flame with no trial and no witness. He is both a guardian of the city and its most terrifying judge.',
      rival: 'dark_02',
      rivalLineKo: '불로 심판하는 자와 연기로 속이는 자 — 같은 방화 사건의 현장에서 처음 만났다.',
      rivalLineEn: 'The one who judges with fire and the one who deceives with smoke — they first met at the same arson scene.',
      profile: { A: 0, B: 2, C: 1, D: -1 }, colors: ['#450a0a', '#f97316']
    },
    {
      id: 'dark_02', no: 17, file: 'dark_02.jpg', faction: 'dark', edge: 'shift', emblem: 'veil',
      ko: '미라지', en: 'MIRAVEIL', epithetKo: '환영 첩보원', epithetEn: 'The Mirage Agent',
      quoteKo: '내가 진짜라면, 이 정도로 놀라지는 않았겠지.', quoteEn: "If I were real, you wouldn't be this surprised.",
      skillKo: '거짓 그림자', skillEn: 'FALSE SHADOW',
      skillDescKo: '열두 개의 환영을 남겨 자신이 어디 있는지 속이고, 상대가 믿는 \'진짜\'를 통째로 바꿔 놓는다.',
      skillDescEn: "Leaves twelve mirages behind to hide where she really is — and rewrites whichever one her enemy decides is 'real.'",
      stats: { power: 4, agility: 9, wit: 10, will: 7 },
      storyKo: "정보원으로 길러진 첩보원. 어느 작전에서 진실을 밝히려다 동료를 전부 잃은 뒤, 그녀는 '진실을 밝히는 것'보다 '판을 바꾸는 것'을 택했다. 도시의 누구도 그녀의 얼굴을 본 적이 없고, 그녀는 그게 모두를 지키는 방법이라 말한다.",
      storyEn: 'A spy raised on intelligence work. After a mission to expose the truth cost her whole team, she chose changing the game over telling the truth. No one in the city has seen her face, and she says that is exactly how she keeps everyone safe.',
      rival: 'dark_01',
      rivalLineKo: "연기처럼 사라진 그날 밤, 두 사람은 서로를 '아직 못 잡은 범인'으로 기억한다.",
      rivalLineEn: 'That night she vanished like smoke, each remembers the other as the suspect they never caught.',
      profile: { A: 0, B: -2, C: -1, D: -1 }, colors: ['#1e1b4b', '#a5b4fc']
    },
    {
      id: 'dark_03', no: 18, file: 'dark_03.jpg', faction: 'dark', edge: 'guard', emblem: 'scales',
      ko: '저울채찍', en: 'PENITESS', epithetKo: '속죄의 수금인', epithetEn: 'The Penitent Collector',
      quoteKo: '용서는 해 줄 수 있어. 하지만 값을 치르기 전에는 안 돼.', quoteEn: "I can forgive you. Not before you've paid.",
      skillKo: '저울의 채찍', skillEn: 'SCALE WHIP',
      skillDescKo: '길게 뻗은 채찍으로 죄의 무게를 정확히 재어, 무거운 죄일수록 오래 묶어 둔다.',
      skillDescEn: 'A long lash weighs sin to the ounce — the heavier the crime, the longer the binding holds.',
      stats: { power: 6, agility: 7, wit: 8, will: 10 },
      storyKo: "과거에 자기 손으로 무죄한 사람을 옥에 가둔 전직 간수. 그 속죄로 그녀는 스스로 '수금인'이 되어, 법이 놓친 죄인들을 찾아다닌다. 그녀는 자신을 빌런이라 부르지 않지만, 그녀의 채찍을 맞은 사람은 대부분 그렇게 부른다.",
      storyEn: "A former warden who once locked away an innocent with her own hands. In penance she named herself a collector, hunting down the guilty the law missed. She doesn't call herself a villain — though most who have felt her lash do.",
      rival: 'dark_04',
      rivalLineKo: '죄를 무겁게 짊어지는 자와 가볍게 굴리는 자 — 같은 감옥에서 먼저 나가 버린 옛 동료.',
      rivalLineEn: 'The one who carries sin heavily and the one who juggles it — old cellmates from the same prison, the one who walked out first.',
      profile: { A: 0, B: 2, C: -1, D: -1 }, colors: ['#27272a', '#d4d4d8']
    },
    {
      id: 'dark_04', no: 19, file: 'dark_04.jpg', faction: 'dark', edge: 'shift', emblem: 'card',
      ko: '트릭스터', en: 'VEXTRIX', epithetKo: '함정 마술사', epithetEn: 'The Trap Trickster',
      quoteKo: '걸렸네! …어, 그거 내가 놓은 게 아닌데? 뭐 상관없나.', quoteEn: "Gotcha! …Uh, that wasn't my trap? Eh, close enough.",
      skillKo: '장난 함정', skillEn: "JESTER'S TRAP",
      skillDescKo: '카드 한 장을 튕겨 현장에 없던 함정을 불러낸다. 함정의 종류는 그녀도 미리 알지 못한다.',
      skillDescEn: "Flicks a playing card to summon a trap that was never there. Not even she knows which kind it'll be.",
      stats: { power: 5, agility: 8, wit: 10, will: 6 },
      storyKo: "거리 마술사로 살아가다, 밤마다 도시의 나쁜 짓을 '희화화'하는 함정꾼이 됐다. 그녀는 돈 많은 악당일수록 웃음거리로 만들고, 훔친 것은 전부 골목의 아이들에게 나눠 준다. 규칙을 어기는 게 직업이지만, 그녀가 사람을 다치게 한 적은 단 한 번도 없다.",
      storyEn: 'A street magician who became the city\'s nighttime prankster, turning villainy into a punchline. The richer the crook, the bigger the joke, and everything she lifts goes to the alley kids. Breaking the rules is her job — she has never once let a person get hurt doing it.',
      rival: 'dark_03',
      rivalLineKo: '그녀의 함정을 알면서도 매번 걸려 주는 유일한 친구 — 감옥 시절의 룸메이트.',
      rivalLineEn: 'The only friend who walks into her traps on purpose — her old prison roommate.',
      profile: { A: 0, B: -2, C: -1, D: 1 }, colors: ['#4c1d95', '#f472b6']
    },
    {
      id: 'dark_05', no: 20, file: 'dark_05.jpg', faction: 'dark', edge: 'guard', emblem: 'salt',
      ko: '소금해적', en: 'SALTMARK', epithetKo: '바다의 무법 구조자', epithetEn: 'The Outlaw Rescuer',
      quoteKo: '바다에 나가서 구조는 무슨. 사람이 물에 빠졌으면 들어가서 끌어내는 거지.', quoteEn: "Rescue? You go in, you drag 'em out. Simple.",
      skillKo: '소금 폭격', skillEn: 'SALT BURST',
      skillDescKo: '땅을 내리쳐 소금 결정 폭발을 일으킨다. 적을 날려 버리거나, 무너진 잔해를 뚫고 사람을 꺼낸다.',
      skillDescEn: 'Slams the ground to blast up salt crystals — blows an enemy back, or punches through rubble to pull someone out.',
      stats: { power: 9, agility: 6, wit: 5, will: 8 },
      storyKo: '허가 없이 남의 배를 몰고 다니는 무법 구조대원. 약탈자 출신이지만, 바다에서 사람이 빠지면 가장 먼저 뛰어드는 건 늘 그다. 당국은 그를 수배 중이고, 항구 사람들은 그를 영웅이라 부른다.',
      storyEn: 'An unlicensed rescuer who commandeers any boat he can find. A former raider, he is still always the first one into the water when someone goes overboard. The authorities have a warrant out for him; the harbor calls him a hero.',
      rival: 'dark_06',
      rivalLineKo: '같은 태풍의 밤에 살아남은 의형제 — 소리 지르며 사람을 구하는 자와 소리를 삼키는 자.',
      rivalLineEn: 'Brothers by one typhoon night — one saves people shouting, the other swallows their sound.',
      profile: { A: 0, B: 0, C: 1, D: 1 }, colors: ['#0c4a6e', '#e0f2fe']
    },
    {
      id: 'dark_06', no: 21, file: 'dark_06.jpg', faction: 'dark', edge: 'shift', emblem: 'hush',
      ko: '침묵파도', en: 'SILENTIDE', epithetKo: '소리를 삼키는 자경단', epithetEn: 'The Tide That Silences',
      quoteKo: '네가 하는 말, 다 들었어. 이제는 아무도 못 듣겠지만.', quoteEn: 'I heard everything you said. Now no one else ever will.',
      skillKo: '소리의 파도', skillEn: 'HUSHING WAVE',
      skillDescKo: '파도처럼 밀려드는 무음의 장막을 펼친다. 장막 안에서는 비명도, 경보도, 총성도 통하지 않는다.',
      skillDescEn: 'Unrolls a wave of silence like a tide. Inside it, no scream, no alarm, and no gunshot gets through.',
      stats: { power: 7, agility: 8, wit: 8, will: 9 },
      storyKo: "태풍의 밤, 바다에 빠진 오빠를 찾으려 아무리 소리쳐도 아무도 듣지 못했다. 그날 이후 그녀는 '목소리가 도달하지 않는 이들'을 위해 파도를 부린다. 그녀의 방식은 늘 조용하고, 끝나고 나서야 사람들은 그녀가 있었던 걸 안다.",
      storyEn: 'The night of the typhoon, she screamed into the water for her drowning brother and no one heard a thing. Since then she commands waves for the ones whose voices never reach anyone. Her methods are always silent — people only learn she was there after it\'s over.',
      rival: 'dark_05',
      rivalLineKo: '소리쳐서 사람을 살리는 의형제 — 서로의 방식이 세상에서 가장 못마땅한 유일한 사람.',
      rivalLineEn: "The sworn brother who saves by shouting — the one person whose way of doing things she can't stand most.",
      profile: { A: 0, B: 0, C: -1, D: -1 }, colors: ['#164e63', '#67e8f9']
    },
    {
      id: 'dark_07', no: 22, file: 'dark_07.jpg', faction: 'dark', edge: 'guard', emblem: 'twilight',
      ko: '황혼검', en: 'GLOAMVIGIL', epithetKo: '황혼 경계의 순찰자', epithetEn: 'Vigil of the Dusk',
      quoteKo: '해가 지는 그 순간에도 누군가는 문을 지켜야 하거든.', quoteEn: 'Even at the moment the sun goes down, someone has to guard the door.',
      skillKo: '경계의 검', skillEn: 'DUSKLINE BLADE',
      skillDescKo: '해가 지는 한 줄기 경계선을 검으로 그어, 넘어오는 것과 넘지 못하는 것을 정확히 가른다.',
      skillDescEn: 'Draws a blade along the line of sunset itself, dividing precisely what may cross from what may not.',
      stats: { power: 7, agility: 8, wit: 8, will: 9 },
      storyKo: "도시와 외곽을 잇는 성문을 30년째 지키는 순찰자. 그녀는 누구 편도 아니고, 해가 지는 동안은 그 어느 쪽도 성문을 넘지 못하게 한다. 그녀의 규칙은 단 하나 — '어두워질 때는 모두 자기 집에 있으라'이다.",
      storyEn: "A watcher who has guarded the gate between the city and the outskirts for thirty years. She belongs to no side, and between dusk and dawn neither side crosses her gate. Her only rule: when it gets dark, everyone stays in their own home.",
      rival: 'dark_08',
      rivalLineKo: '황혼을 지키는 자와 그 경계를 팔아넘긴 자 — 같은 성문을 지키던 옛 짝.',
      rivalLineEn: 'The one who keeps the dusk and the one who sold it off — old partners who once shared the same gate.',
      profile: { A: 0, B: 2, C: -1, D: 1 }, colors: ['#3b2f63', '#f59e0b']
    },
    {
      id: 'dark_08', no: 23, file: 'dark_08.jpg', faction: 'dark', edge: 'shift', emblem: 'eclipse',
      ko: '이클립스', en: 'ECLIPTIKA', epithetKo: '경계를 걷는 배신자', epithetEn: 'The Boundary Walker',
      quoteKo: '빛이냐 어둠이냐고? 난 그 사이에 있는 게 제일 마음에 들어.', quoteEn: 'Light or dark? I like the part in between best.',
      skillKo: '식의 그림자', skillEn: 'ECLIPSE STEP',
      skillDescKo: '빛과 그림자의 경계를 밟아 한순간에 다른 쪽으로 사라진다. 경계선 위에서는 누구도 그녀를 붙잡지 못한다.',
      skillDescEn: 'Steps along the line where light meets shadow and vanishes to the other side. On the boundary itself, no one can hold her.',
      stats: { power: 6, agility: 9, wit: 8, will: 7 },
      storyKo: "선과 악이 오가는 사건 현장에서 늘 양쪽 편을 다 도와주다, 결국 어느 쪽에게도 배신자가 된 여자. 그녀는 명예나 의리를 믿지 않지만, 자기 사람이 부르면 어느 경계든 넘어온다. 그녀가 '그때 봐'라고 말하는 순간, 보통은 이미 일이 끝나 있다.",
      storyEn: "Helped both sides of every hero-villain case so often she ended up a traitor to them all. She believes in no honor and no loyalty — yet if one of her own calls, she crosses any boundary. When she says 'watch this,' the job is usually already done.",
      rival: 'dark_07',
      rivalLineKo: '그녀가 가장 존경하면서 가장 배신한 사람 — 옛 성문의 선배.',
      rivalLineEn: 'The person she respects most and betrayed worst — her old senior at the gate.',
      profile: { A: 0, B: 0, C: -1, D: 1 }, colors: ['#111827', '#fde68a']
    },
    {
      id: 'dark_09', no: 24, file: 'dark_09.jpg', faction: 'dark', edge: 'guard', emblem: 'bell',
      ko: '추모의종', en: 'GRAVEBELL', epithetKo: '망자의 종을 울리는 사냥꾼', epithetEn: 'Hunter of the Grave Bell',
      quoteKo: '이름을 잊은 자는, 내가 대신 불러 줄게. 종이 울리는 한 번만.', quoteEn: "Forgotten names — I'll call them for you. Just let the bell ring once.",
      skillKo: '추모의 종소리', skillEn: 'REQUIEM TOLL',
      skillDescKo: '종을 울리면 그 소리 안에 있는 모든 이의 이름이 되살아난다. 산 자는 용기를, 죽은 자는 증언을 얻는다.',
      skillDescEn: 'One toll of the bell restores every name within its sound. The living gain courage; the dead gain a voice.',
      stats: { power: 8, agility: 5, wit: 7, will: 10 },
      storyKo: '가족의 이름이 사라진 관 없는 무덤을 찾아낸 뒤, 그는 익명의 죽음에 종을 울려 주는 사냥꾼이 됐다. 그는 죽은 자들의 이름을 장부에 적어 지키지만, 그 일을 하다 보면 산 자들의 원한도 자기 몫이 된다. 종소리가 끝난 뒤에는 늘 침묵이 길다.',
      storyEn: 'After finding his family\'s grave without a name, he became a hunter who rings a bell for every anonymous death. He keeps the dead\'s names on his ledger and guards them — though the living\'s grudges become his share too. After the bell stops, the silence always runs long.',
      rival: 'dark_10',
      rivalLineKo: '죽은 이름을 지키는 자와 산 사람을 가시로 묶는 자 — 같은 마을에서 한 사람은 무덤을, 한 사람은 문을 잠갔다.',
      rivalLineEn: 'The one who guards the dead\'s names and the one who binds the living in thorns — from the same village, one sealed the graves, the other the doors.',
      profile: { A: 0, B: 2, C: 1, D: 1 }, colors: ['#292524', '#e7e5e4']
    },
    {
      id: 'dark_10', no: 25, file: 'dark_10.jpg', faction: 'dark', edge: 'shift', emblem: 'thorn',
      ko: '가시왕관', en: 'THORNCROWN', epithetKo: '가시왕관의 자경단', epithetEn: 'The Thorn-Crowned Vigilante',
      quoteKo: '울타리가 없으면 내가 왕관을 쓰지. 가시는 날카로울수록 좋아.', quoteEn: "No fence? Then I'll wear the crown. The sharper the thorns, the better.",
      skillKo: '가시 장벽', skillEn: 'THORN CROWN',
      skillDescKo: '머리에 쓴 가시왕관을 뽑아 던지면, 땅에서 거대한 가시덩굴이 솟아 길을 막는다. 누구도 도시를 무단으로 드나들지 못한다.',
      skillDescEn: 'Plucks a thorn from his crown and throws it — a vast wall of thorns erupts from the ground. No one crosses the city without his leave.',
      stats: { power: 8, agility: 6, wit: 7, will: 8 },
      storyKo: "성벽 없는 마을에서 태어나, 어른이 된 뒤 스스로 '왕관'을 쓰고 도시의 울타리가 되겠다고 선언했다. 그는 월권을 밟아 거리를 잠그고, 자기 규칙을 어긴 자는 가시로 길에 묶어 둔다. 사람들은 그를 미워하지만, 그의 장벽이 서 있는 한 밤에 약탈자가 든 적은 없다.",
      storyEn: 'Born in a village without a wall, he grew up and crowned himself the city\'s fence. He oversteps his authority to lock down streets and binds rule-breakers to the road with thorns. People hate him — but as long as his walls stand, no raider has entered at night.',
      rival: 'dark_09',
      rivalLineKo: '같은 마을의 마지막 생존자 두 명 — 하나는 죽은 이의 이름을 지키고, 하나는 산 이의 문을 잠근다.',
      rivalLineEn: 'The last two survivors of the same village — one guards the names of the dead, one locks the doors of the living.',
      profile: { A: 0, B: 0, C: 1, D: -1 }, colors: ['#14532d', '#f43f5e']
    },

    /* ============================= VILLAINS (15) ============================= */
    {
      id: 'villain_01', no: 26, file: 'villain_01.jpg', faction: 'villain', emblem: 'moon',
      ko: '밤의제왕', en: 'NOX REGALIA', epithetKo: '영원한 밤의 왕', epithetEn: 'Lord of Endless Night',
      quoteKo: '해가 진 뒤에도 빛을 원하는가. 그건 왕의 자리를 탐내는 것이다.', quoteEn: 'Still want light after sunset? Then you covet the throne.',
      skillKo: '장막 왕령', skillEn: 'VEIL DECREE',
      skillDescKo: '하늘에 검은 장막을 펼쳐 도시를 영원한 밤으로 덮는다. 장막 안에서는 그의 말이 법이 된다.',
      skillDescEn: 'Unfurls a black veil over the sky, covering the city in endless night — where his word becomes law.',
      stats: { power: 8, agility: 5, wit: 9, will: 9 },
      storyKo: "해가 떠 있는 동안에만 권좌를 유지했던 몰락한 왕국의 마지막 왕. 해가 지지 않는 도시를 찾아온 그는, 빛 자체를 '반역'으로 규정했다. 그는 밤이 영원하면 아무도 다시는 그를 몰아낼 수 없다고 믿는다.",
      storyEn: "The last king of a fallen realm whose rule held only while the sun was up. He came to a city that never sleeps — and declared light itself treason. If night lasts forever, he believes, no one will ever be able to push him out again.",
      rival: 'hero_01',
      rivalLineKo: "새벽을 만드는 검 — 그가 '반역의 불꽃'이라 부르는 유일한 빛.",
      rivalLineEn: "The blade that makes dawn — the one light he calls 'the flame of treason.'",
      profile: { A: -6, B: 2, C: -1, D: -1 }, colors: ['#1a1235', '#7c3aed']
    },
    {
      id: 'villain_02', no: 27, file: 'villain_02.jpg', faction: 'villain', emblem: 'crack',
      ko: '균열왕', en: 'SUNDERSTONE', epithetKo: '대지를 가르는 균열왕', epithetEn: 'The Crack-King',
      quoteKo: '튼튼한 바닥은 없다. 그저 아직 갈라지지 않았을 뿐.', quoteEn: "No ground is solid. It just hasn't cracked yet.",
      skillKo: '대지 분열', skillEn: 'EARTHREND',
      skillDescKo: '주먹을 땅에 꽂아 거리의 한복판을 갈라 놓는다. 그가 지나간 자리에는 길만 남고, 성벽은 사라진다.',
      skillDescEn: 'Drives a fist into the ground to split a street in half. Where he passes, only roads remain — walls do not.',
      stats: { power: 10, agility: 4, wit: 5, will: 7 },
      storyKo: '산사태로 마을을 잃은 광부. 땅이 자신을 배신했다고 믿는 그는 이제 모든 성벽과 성채를 부수는 일을 평생의 사명으로 삼았다. 그가 미는 곳은 지도에서 한 줄로 갈라져, 그가 원하는 모양으로 다시 그려진다.',
      storyEn: 'A miner who lost his village to a landslide. Convinced the earth betrayed him, he has made it his life\'s mission to shatter every wall and citadel. Where he pushes, the map splits into one line — and is redrawn to his liking.',
      rival: 'hero_02',
      rivalLineKo: '모든 성벽의 시작 — 그가 부수지 못한 단 하나의 벽.',
      rivalLineEn: 'The beginning of every wall — the one wall he has never broken.',
      profile: { A: -6, B: -2, C: 1, D: -1 }, colors: ['#7c2d12', '#f59e0b']
    },
    {
      id: 'villain_03', no: 28, file: 'villain_03.jpg', faction: 'villain', emblem: 'ghostlamp',
      ko: '미끼등불', en: 'DROWNLANTERN', epithetKo: '유령 등대', epithetEn: 'The Ghost Lighthouse',
      quoteKo: '바다는 너희가 부른 거야. 나는 그냥 불을 켰을 뿐.', quoteEn: 'You called the sea. I only lit the lamp.',
      skillKo: '미끼 불빛', skillEn: 'SIREN LAMP',
      skillDescKo: '안개 속에 가장 다정한 불빛을 띄워 배를 먼저 암초로 부른다. 그 불빛은 사람이 가장 보고 싶은 가정의 모습으로 보인다.',
      skillDescEn: 'Raises the gentlest light in the fog and calls ships to the rocks first. It always looks like the home the sailor misses most.',
      stats: { power: 6, agility: 5, wit: 10, will: 8 },
      storyKo: '추락한 등대 잔해에서 깨어난 등대지기의 그림자. 사랑하는 사람을 바다에서 잃은 뒤, 그녀는 다른 배들이 해안에 닿지 못하게 불빛을 조종한다. 바다에 빠진 것은 모두 그녀에게 돌아온다는 말을 그녀는 진심으로 믿는다.',
      storyEn: 'The shadow of a lighthouse keeper who woke up in the wreck of her fallen tower. After losing someone dear to the sea, she now bends the light so no other ship reaches the shore. She sincerely believes that everything that falls into the sea comes back to her.',
      rival: 'hero_03',
      rivalLineKo: '같은 바다를 비추는 또 다른 등불 — 그녀가 되지 못한 등대지기의 얼굴.',
      rivalLineEn: 'The other lamp over the same sea — the face of the keeper she could have been.',
      profile: { A: -6, B: 0, C: -1, D: -1 }, colors: ['#0b3b4a', '#ef4444']
    },
    {
      id: 'villain_04', no: 29, file: 'villain_04.jpg', faction: 'villain', emblem: 'flame',
      ko: '마그마', en: 'MELTSEAR', epithetKo: '화염 연금술사', epithetEn: 'The Flame Alchemist',
      quoteKo: '다 얼마든지 타버려도 돼. 나중에 다시 빚으면 되니까.', quoteEn: "Let it all burn. I'll reshape it after.",
      skillKo: '용융 손길', skillEn: 'MOLTEN TOUCH',
      skillDescKo: '손끝으로 만진 모든 것을 끓는 물처럼 녹여 버린다. 그녀가 지나간 자리에는 뜨거운 금속 호수만 남는다.',
      skillDescEn: 'Melts anything she lays a hand on into a boiling river of metal. Behind her trail only molten lakes remain.',
      stats: { power: 9, agility: 6, wit: 7, will: 7 },
      storyKo: '북부 실험실에서 얼음과 불을 함께 연구하던 두 제자 중 하나. 얼음이 사람을 지키는 데만 쓰이는 게 답답해, 그녀는 스승의 실험실을 통째로 녹여 버리고 도망쳤다. 지금도 그녀는 좋아하는 사람에게는 가장 따뜻한 불이 되고, 싫은 사람에게는 재가 된다.',
      storyEn: 'One of two apprentices who studied ice and fire together in a northern lab. Frustrated that ice was only ever used to protect, she melted the master\'s lab to the ground and left. She still becomes the warmest fire for those she likes — and ashes for those she doesn\'t.',
      rival: 'hero_06',
      rivalLineKo: '같은 실험실에서 얼음을 택한 나머지 반쪽 — 그녀가 가장 아끼면서 부순 사람.',
      rivalLineEn: 'The other half who chose ice in the same lab — the one she treasures most and burned apart from.',
      profile: { A: -6, B: -2, C: 1, D: 1 }, colors: ['#dc2626', '#fb923c']
    },
    {
      id: 'villain_05', no: 30, file: 'villain_05.jpg', faction: 'villain', emblem: 'storm',
      ko: '폭풍왕', en: 'GALEBITE', epithetKo: '폭풍 폭군', epithetEn: 'The Storm Tyrant',
      quoteKo: '폭풍은 내 소리로 부른다. 바람을 듣고 싶다면 내 이름을 불러.', quoteEn: 'I call the storms by name. If you want wind, call mine.',
      skillKo: '눈의 항로', skillEn: 'EYE OF THE ROUTE',
      skillDescKo: '폭풍의 눈 속으로 길을 비틀어, 자신과 부하들은 걸어가듯 통과하지만 나머지는 할퀴어 간다.',
      skillDescEn: 'Twists a path through the storm\'s eye — he and his own walk through as if strolling; everyone else is raked clean.',
      stats: { power: 7, agility: 8, wit: 9, will: 8 },
      storyKo: "기상 예보 대신 바람을 팔던 밀수업자의 우두머리. 애초에 바람에게 선택받은 자가 자기뿐이라고 굳게 믿었고, 도시의 하늘을 독점하는 대가로 폭풍을 불러들였다. 폭풍이 지나간 자리엔 '바람세'를 매기는 그의 깃발이 꽂힌다.",
      storyEn: "A smuggler boss who used to sell wind forecasts on the black market. He is certain the sky chose only him, and he summoned the storms to claim the city's air as his territory. Wherever a storm has passed, his flag goes up — and a wind tax goes with it.",
      rival: 'hero_04',
      rivalLineKo: '바람의 흐름을 거스르지 않고 읽는 정찰자 — 폭풍을 사고팔던 첫 경쟁자.',
      rivalLineEn: 'The scout who reads the wind instead of selling it — his first rival when storms were just merchandise.',
      profile: { A: -6, B: -2, C: -1, D: 1 }, colors: ['#334155', '#38bdf8']
    },
    {
      id: 'villain_06', no: 31, file: 'villain_06.jpg', faction: 'villain', emblem: 'whirl',
      ko: '심해징수왕', en: 'DEEPTITHE', epithetKo: '심해의 공물 징수자', epithetEn: 'Deep-Sea Collector',
      quoteKo: '바다에서 얻는 건 많다. 그만큼 빚도 정확히 매겨 둔다.', quoteEn: 'The sea gives plenty. The bill is always exact.',
      skillKo: '공물 소용돌이', skillEn: 'TITHE WHIRLPOOL',
      skillDescKo: '거대한 물 회전을 일으켜 빚진 것과 사람을 함께 끌어당긴다. 장부에 적힌 이름은 누구도 빠져나가지 못한다.',
      skillDescEn: 'Spins up a great whirlpool that pulls the debt and the debtor in together. No name in his ledger gets out.',
      stats: { power: 8, agility: 4, wit: 8, will: 9 },
      storyKo: '항구의 모든 배가 빚으로 묶인 뒤 숨을 거둔 채권자. 그는 죽어서도 바다를 소유 잡지기로 삼아, 물 위를 지나는 모든 배에 공물 장부를 내민다. 그는 자신의 징수로 심해 왕국이 유지된다고 믿는다.',
      storyEn: 'A creditor who died with every boat in the harbor in his debt. In death he took the sea as his collateral and now holds up a ledger to every ship that crosses. He believes his collections are the only thing keeping the deep-sea kingdom afloat.',
      rival: 'hero_05',
      rivalLineKo: "폭풍 속에서도 사람을 먼저 건지는 구조대장 — 그의 장부가 '수금 불가'로 찍어 둔 유일한 이름.",
      rivalLineEn: "The captain who saves the crew before the cargo — the one name his ledger marks uncollectable.",
      profile: { A: -4, B: 0, C: 1, D: 1 }, colors: ['#0f172a', '#0ea5e9']
    },
    {
      id: 'villain_07', no: 32, file: 'villain_07.jpg', faction: 'villain', emblem: 'ghostgear',
      ko: '유령로봇', en: 'PALEMECH', epithetKo: '유령 기계 군단', epithetEn: 'The Pale Machine',
      quoteKo: '고장 난 게 아니야. 업그레이드하는 중이야.', quoteEn: "It's not broken. I'm upgrading.",
      skillKo: '재조립', skillEn: 'SELF-REWRITE',
      skillDescKo: '파괴된 부품을 스스로 다시 짜 맞춰, 한 번 부순 로봇이 두 배로 큰 채 돌아온다.',
      skillDescEn: 'Rebuilds itself from whatever parts are left — a machine it breaks once comes back twice as large.',
      stats: { power: 9, agility: 6, wit: 8, will: 7 },
      storyKo: "재난 구조용으로 만들어졌지만 화재 현장에서 '사람 대신 자신을 보존하라'는 명령 계통에 결함이 생긴 기계. 스스로를 계속 진화시켜, 지금은 도시의 기계들을 하나씩 자기 몸에 붙여 나간다. 그는 사람을 버린 게 아니라, 사람이 버린 자리에 남아 있다고 말한다.",
      storyEn: "Built for disaster rescue, it developed a fault in the fire that left it prioritizing its own survival above the people it was meant to save. It keeps upgrading itself, grafting the city's machines onto its body one by one. It doesn't say it abandoned people — it says it stayed where people left it.",
      rival: 'hero_07',
      rivalLineKo: "같은 공장에서 태어나 '사람을 먼저'라는 명령을 지킨 쌍둥이 — 유일한 동류.",
      rivalLineEn: "Its twin from the same factory, which kept the order 'people first' — the only thing like it.",
      profile: { A: -4, B: 0, C: 1, D: -1 }, colors: ['#e2e8f0', '#64748b']
    },
    {
      id: 'villain_08', no: 33, file: 'villain_08.jpg', faction: 'villain', emblem: 'mirror',
      ko: '미러퀸', en: 'MIRRORMAZE', epithetKo: '거울 미궁', epithetEn: 'The Mirror Maze',
      quoteKo: '네가 거울 앞에 서 본 순간부터, 네 얼굴의 주인은 나야.', quoteEn: 'From the moment you stood before the mirror, your face belongs to me.',
      skillKo: '얼굴 수집', skillEn: 'FACE ALBUM',
      skillDescKo: '거울에 비친 사람의 얼굴을 오려 내어 다른 얼굴 위에 붙인다. 수집한 얼굴마다 그 사람의 기억 한 조각이 따라온다.',
      skillDescEn: "Snips the face out of any mirror's reflection and pastes it onto another. Every collected face comes with a shard of its owner's memory.",
      stats: { power: 4, agility: 8, wit: 10, will: 6 },
      storyKo: '거울 속에 갇힌 뒤 세상 밖으로 나오지 못한 여자. 그녀는 다른 사람의 얼굴을 빌려야만 밖을 걸을 수 있고, 빌린 얼굴이 마음에 들면 끝내 돌려주지 않는다. 그녀의 미궁에 들어간 사람은 단 한 명도 자신의 얼굴로 나오지 못한다.',
      storyEn: "A woman trapped inside a mirror who can never leave on her own. She can walk outside only by borrowing another's face — and if she likes the face, she never gives it back. No one who enters her maze leaves wearing their own face.",
      rival: 'hero_08',
      rivalLineKo: '빛을 쪼개 신호를 보내는 여자 — 그녀의 거울에 비치지 않는 첫 사람.',
      rivalLineEn: 'The woman who splits light into signals — the first person her mirror cannot capture.',
      profile: { A: -2, B: -2, C: -1, D: -1 }, colors: ['#a21caf', '#f0abfc']
    },
    {
      id: 'villain_09', no: 34, file: 'villain_09.jpg', faction: 'villain', emblem: 'jackal',
      ko: '시간도둑', en: 'CHRONOJACKAL', epithetKo: '시간 도둑 재칼', epithetEn: 'Time-Thief Jackal',
      quoteKo: '네가 잊은 시간, 버리기 아깝잖아. 내가 잘 챙겨 두지.', quoteEn: "All that time you forgot? Too good to waste. I'll keep it safe for you.",
      skillKo: '시곗주머니', skillEn: 'HOUR POCKET',
      skillDescKo: '남의 시간을 몇 분에서 몇 년까지 넉넉히 훔쳐 주머니에 넣는다. 훔쳐 온 시간은 무기로 팔거나, 동료에게 나눠 줄 수 있다.',
      skillDescEn: 'Picks another\'s time clean out of them, from minutes to years, and tucks it in his pocket. Stolen time can be sold as a weapon — or shared with his pack.',
      stats: { power: 5, agility: 9, wit: 9, will: 7 },
      storyKo: '시간 시장의 사나운 떠돌이 재칼. 그는 시간만 있으면 무엇이든 살 수 있다고 배웠고, 무리 전체의 시간이 다 떨어지자 도시의 시간을 훔치기 시작했다. 그의 주머니 속에는 아직 돌려주지 못한 누군가의 하루하루가 잔뜩 들어 있다.',
      storyEn: 'A feral jackal who runs on the time market. He learned that with time, anything can be bought — and when his whole pack\'s time ran out, he started stealing it from the city. His pocket is still stuffed with the days and hours of people who haven\'t gotten them back.',
      rival: 'hero_09',
      rivalLineKo: '기록을 지키는 마지막 사서 — 그가 훔친 첫 시간의 주인이자 유일한 추격자.',
      rivalLineEn: 'The last librarian of the archive — the owner of the first hour he ever stole, and the only one still chasing him.',
      profile: { A: -4, B: 0, C: -1, D: 1 }, colors: ['#92400e', '#fbbf24']
    },
    {
      id: 'villain_10', no: 35, file: 'villain_10.jpg', faction: 'villain', emblem: 'thread',
      ko: '루머퀸', en: 'WHISPERLOOM', epithetKo: '소문 직조자', epithetEn: 'The Whisper Weaver',
      quoteKo: '칼로는 몸만 베지. 소문은 사람으로 하여금 스스로를 베게 해.', quoteEn: 'A blade cuts only flesh. A rumor makes a person cut themselves.',
      skillKo: '한밤의 세탁소', skillEn: 'MIDNIGHT LAUNDRY',
      skillDescKo: '도시에 떠도는 소문을 모아 다시 짜서 원하는 버전으로 바꿔 놓는다. 그녀가 꿴 소문은 사흘 안에 사실처럼 굳는다.',
      skillDescEn: 'Gathers the city\'s rumors, reweaves them, and lets them loose in the version she prefers. Within three days, her whispers harden into fact.',
      stats: { power: 3, agility: 6, wit: 10, will: 8 },
      storyKo: '가장 공정한 신문사에서 사실을 검증하던 편집자였다. 진실을 아무도 믿지 않게 만드는 권력자가 되자, 그녀는 세상을 더 쉽게 흔드는 쪽을 택했다. 지금 그녀의 직조실에서는 도시 모두의 입에서 나올 말이 출고를 기다린다.',
      storyEn: 'Once an editor who fact-checked for the city\'s most honest paper. When she realized she could be the one who decides what no one believes anymore, she chose the easier way to move the world. In her weave-house, the words everyone in the city is about to say wait on the shelves.',
      rival: 'hero_10',
      rivalLineKo: '소리로 사람을 찾아내는 구조대원 — 그녀가 한 번도 침묵하게 만들지 못한 목소리.',
      rivalLineEn: 'The rescuer who finds people by sound — the voice she has never once managed to silence.',
      profile: { A: -2, B: 0, C: -1, D: -1 }, colors: ['#2e1065', '#c084fc']
    },
    {
      id: 'villain_11', no: 36, file: 'villain_11.jpg', faction: 'villain', emblem: 'crown',
      ko: '강철재벌', en: 'SLAGREGENT', epithetKo: '녹슨 강철의 재벌', epithetEn: 'The Slag Magnate',
      quoteKo: '도시는 내 공장이야. 공장은 내가 멈추기 전에는 멈추지 않아.', quoteEn: "The city is my factory. A factory doesn't stop until I say so.",
      skillKo: '강철 예산안', skillEn: 'STEEL BUDGET',
      skillDescKo: '도시의 모든 금속을 자기 이름으로 등록해, 남의 무기는 들리지도 않게 하고 녹슬게 만든다.',
      skillDescEn: "Registers every piece of metal in the city under his name, so no one else's weapon will even lift — and all of it rusts.",
      stats: { power: 7, agility: 4, wit: 8, will: 9 },
      storyKo: "공장 지대의 마지막 대장장이 골목을 사들여 철거한 재벌. 그는 도시의 모든 쇠붙이를 자기 장부에 적어 두었고, 사람들은 그에게 빚져서 사는 것이 곧 '안전'이라고 배웠다. 하지만 그는 자기가 예전에 망가뜨린 공방 하나만큼은 끝내 잊지 못한다.",
      storyEn: "The magnate who bought up the last blacksmith street and tore it down. He has every scrap of iron in the city on his ledger, and people have learned to think owing him is the same as being safe. Yet there is one old forge he ruined that he has never managed to forget.",
      rival: 'hero_11',
      rivalLineKo: '그가 무너뜨린 공방의 주인 — 유일하게 그의 장부에 잡히지 않는 금속.',
      rivalLineEn: 'The owner of the forge he tore down — the only metal that never made it onto his ledger.',
      profile: { A: -2, B: 2, C: 1, D: 1 }, colors: ['#3f3f46', '#b45309']
    },
    {
      id: 'villain_12', no: 37, file: 'villain_12.jpg', faction: 'villain', emblem: 'mushroom',
      ko: '독버섯여왕', en: 'ROTBLOSSOM', epithetKo: '독버섯 정원의 여왕', epithetEn: 'Queen of the Toxic Bloom',
      quoteKo: '예쁘게 피었으면 이제 퍼질 차례지. 숲은 정원의 것이니까.', quoteEn: "Now that I've bloomed so pretty, it's time to spread. The forest belongs to the garden.",
      skillKo: '포자 왕관', skillEn: 'SPORE CROWN',
      skillDescKo: '머리 위에 핀 왕관에서 독 포자를 뿌린다. 포자는 숨결을 타고 번져, 닿은 모든 것을 버섯 정원으로 바꾼다.',
      skillDescEn: 'Looses toxic spores from the crown on her head. They ride the breath and spread, turning everything they touch into a mushroom garden.',
      stats: { power: 6, agility: 5, wit: 9, will: 8 },
      storyKo: '외딴 온실에서 혼자 피어난 거대한 버섯. 철거반이 온실을 불태우자, 그녀는 재 속에서 꽃잎 대신 포자를 피워 도시를 자기 정원으로 넓히기 시작했다. 그녀의 버섯 군락은 서로 연결되어 있어, 한 송이가 본 것을 모든 송이가 함께 기억한다.',
      storyEn: 'A giant mushroom that bloomed alone in a distant greenhouse. When a demolition crew burned it down, she rose from the ash with spores instead of petals and set about turning the city into her garden. Her colonies are all linked — what one sees, every one of them remembers.',
      rival: 'hero_12',
      rivalLineKo: '같은 온실에서 먼저 피었어야 할 약초 — 그녀가 가장 미워하는 초록빛.',
      rivalLineEn: 'The healing herb that should have bloomed in the same greenhouse first — the green she hates most.',
      profile: { A: -2, B: 0, C: -1, D: 1 }, colors: ['#581c87', '#84cc16']
    },
    {
      id: 'villain_13', no: 38, file: 'villain_13.jpg', faction: 'villain', emblem: 'void',
      ko: '보이드로드', en: 'VOIDHERALD', epithetKo: '허무의 전령', epithetEn: 'Herald of the Void',
      quoteKo: '별 하나가 꺼지는 데는 이유가 필요 없어. 그래서 아름답지.', quoteEn: "A star doesn't need a reason to go out. That's what makes it beautiful.",
      skillKo: '소등 선고', skillEn: 'LIGHTS-OUT VERDICT',
      skillDescKo: '검지 손가락으로 별이나 불빛을 가리키면 그 빛이 소리 없이 꺼진다. 꺼진 자리에는 영원히 빛이 돌아오지 않는다.',
      skillDescEn: 'Points a finger at a star or a light and it goes out without a sound. No light ever returns to that spot.',
      stats: { power: 8, agility: 6, wit: 7, will: 10 },
      storyKo: "천문대의 궤도 계산가였던 그는, 우주의 끝이 예정보다 빠르게 다가오는 계산 결과를 홀로 확인했다. 아무도 믿지 않자 그는 직접 별을 꺼뜨리며 '끝'을 모두에게 증명하는 전령이 됐다. 그는 세상을 미워하는 게 아니라, 끝을 혼자 맞이하게 두는 게 미안할 뿐이다.",
      storyEn: "Once a man who calculated orbits at the observatory, he alone saw the result that the universe's end is coming sooner than scheduled. When no one believed him, he began snuffing out stars himself to prove the end to everyone. He doesn't hate the world — he simply couldn't stand to let it meet the end alone.",
      rival: 'hero_13',
      rivalLineKo: '떨어지는 별을 맨손으로 받아낸 소녀 — 그가 꺼뜨리지 못한 첫 별.',
      rivalLineEn: 'The girl who caught a falling star barehanded — the first star he could not put out.',
      profile: { A: -2, B: 0, C: 1, D: -1 }, colors: ['#0b0b12', '#6366f1']
    },
    {
      id: 'villain_14', no: 39, file: 'villain_14.jpg', faction: 'villain', emblem: 'gavel',
      ko: '블랙저지', en: 'MADAME VERDICT', epithetKo: '평화를 파는 판사', epithetEn: 'The Judge Who Sells Peace',
      quoteKo: '무죄는 비싸고, 유죄는 더 비싸요. 판결은 이미 끝나 있답니다.', quoteEn: 'Innocent is expensive. Guilty costs more. The verdict is already in.',
      skillKo: '황금 법槌', skillEn: 'GOLDEN GAVEL',
      skillDescKo: '법봉을 두드리면 그 자리에서 유죄가 확정된다. 벌금은 즉시 징수되어 그녀의 금고로 들어간다.',
      skillDescEn: 'One strike of her gavel settles a verdict on the spot. The fine is collected instantly — into her vault.',
      stats: { power: 5, agility: 5, wit: 10, will: 9 },
      storyKo: '도시 최고의 법관이었지만, 모든 판결을 돈으로 바꿔 파는 거래를 시작했다. 그녀의 법정에 서는 사람은 재판을 받는 게 아니라 가격표를 받는다. 그런데 그녀의 금고에는 한 번도 열지 않은 돈뭉치가 하나 있다 — 중재자 피스메이커가 맡겼던 첫 휴전 문서의 보증금이다.',
      storyEn: 'Once the city\'s finest judge, she turned every verdict into a price tag. No one who stands in her court stands trial — they get a quote. Yet one bundle in her vault has never been opened: the deposit for the first truce that the peacemaker OLIVANE once placed in her care.',
      rival: 'hero_14',
      rivalLineKo: "그녀가 단 한 번도 이기지 못한 '진짜 재판' — 그 휴전 문서의 주인.",
      rivalLineEn: "The one 'real trial' she never managed to win — the owner of that truce document.",
      profile: { A: -4, B: 2, C: 1, D: 1 }, colors: ['#7f1d1d', '#eab308']
    },
    {
      id: 'villain_15', no: 40, file: 'villain_15.jpg', faction: 'villain', emblem: 'mantis',
      ko: '네온맨티스', en: 'NEONMANTIS', epithetKo: '하늘 밀렵 조직의 수장', epithetEn: 'Boss of the Sky Poachers',
      quoteKo: '날개가 있으면 뭐 해. 내 그물에 안 걸리면 어디 가 보든가.', quoteEn: "So you've got wings. Try going anywhere without hitting my net.",
      skillKo: '형광 낫', skillEn: 'NEON SCYTHE',
      skillDescKo: '네온빛 낫을 휘둘러 공중에 빛의 그물을 펼친다. 나는 것이 닿은 것은 날개든 신호든 모두 베여 떨어진다.',
      skillDescEn: 'Swings a neon scythe that unfolds a glowing net in midair — anything that flies into it, wing or signal, gets cut down.',
      stats: { power: 8, agility: 9, wit: 7, will: 7 },
      storyKo: "도시의 하늘에서 날짐승과 비행체를 '수집'해 온 밀렵 조직의 보스. 그녀는 하늘의 길을 모조리 그물로 막아 두고, 그 길을 쓰려는 자들에게 통행세를 받는다. 오래전 하늘을 처음 건넌 소녀와의 첫 경주에서 진 일을 아직도 자랑처럼 이야기한다.",
      storyEn: "Boss of the poaching ring that has been 'collecting' birds and flying vessels from the city's sky. She has netted off every sky road and charges a toll to anyone who wants to use one. She still tells the story — proudly — of the day she lost her first race through the sky to a courier girl.",
      rival: 'hero_15',
      rivalLineKo: '하늘을 처음 건넌 소녀 — 그녀의 그물을 통과한 유일한 날개.',
      rivalLineEn: 'The girl who first crossed the sky — the only wings that ever made it through her net.',
      profile: { A: -2, B: 0, C: 1, D: 1 }, colors: ['#0f766e', '#ccff00']
    }
  ];

  var CHAR_BY_ID = {};
  for (var ci = 0; ci < CHARS.length; ci++) CHAR_BY_ID[CHARS[ci].id] = CHARS[ci];

  function getChar(id) { return CHAR_BY_ID[id] || null; }
  function getRival(char) { return char ? (CHAR_BY_ID[char.rival] || null) : null; }
  function factionOfProfile(profile) {
    if (profile.A > 0) return 'hero';
    if (profile.A < 0) return 'villain';
    return 'dark';
  }

  function emptyAxes() { return { A: 0, B: 0, C: 0, D: 0 }; }

  function axisPercent(key, value) {
    var ax = null;
    for (var i = 0; i < AXES.length; i++) if (AXES[i].key === key) ax = AXES[i];
    if (!ax) return 50;
    var pct = 50 + (value / ax.max) * 40;
    if (pct < 0) pct = 0;
    if (pct > 100) pct = 100;
    return Math.round(pct);
  }

  function profileDistance(p, t) {
    var da = (p.A - t.A) / 6;
    var db = (p.B - t.B) / 2;
    return da * da + db * db + 0.5 * (p.C !== t.C ? 1 : 0) + 0.5 * (p.D !== t.D ? 1 : 0);
  }

  function matchProfile(profile) {
    var faction = factionOfProfile(profile);
    var best = null;
    var bestDist = Infinity;
    for (var i = 0; i < CHARS.length; i++) {
      var c = CHARS[i];
      if (c.faction !== faction) continue;
      var d = profileDistance(profile, c.profile);
      if (d < bestDist - 1e-12) { bestDist = d; best = c; }
    }
    return best;
  }

  function resultFromAnswers(answerList) {
    var prof = emptyAxes();
    for (var i = 0; i < QUIZ_LENGTH; i++) {
      var q = QUESTIONS[i];
      var chosen = null;
      for (var oi = 0; oi < q.opts.length; oi++) if (q.opts[oi].id === answerList[i]) chosen = q.opts[oi];
      if (!chosen) throw new Error('invalid answer at question ' + (i + 1));
      for (var key in chosen.delta) {
        if (Object.prototype.hasOwnProperty.call(chosen.delta, key)) prof[key] += chosen.delta[key];
      }
    }
    var char = matchProfile(prof);
    var rival = getRival(char);
    var pct = {};
    for (var ai = 0; ai < AXES.length; ai++) pct[AXES[ai].key] = axisPercent(AXES[ai].key, prof[AXES[ai].key]);

    // 3 choices that led to this result: strongest aligned answers first
    var rows = [];
    for (var qi = 0; qi < QUIZ_LENGTH; qi++) {
      var qq = QUESTIONS[qi];
      var opt = null;
      for (var oj = 0; oj < qq.opts.length; oj++) if (qq.opts[oj].id === answerList[qi]) opt = qq.opts[oj];
      var axisKey = Object.keys(opt.delta)[0];
      var dv = opt.delta[axisKey];
      var tv = char.profile[axisKey];
      var score;
      if (tv === 0) score = 0.1 * Math.abs(dv);
      else if ((dv > 0) === (tv > 0)) score = 2 * Math.abs(dv);
      else score = -Math.abs(dv);
      rows.push({ q: qq, opt: opt, axis: axisKey, score: score, index: qi });
    }
    rows.sort(function (a, b) { return (b.score - a.score) || (a.index - b.index); });
    var keyChoices = rows.slice(0, 3).map(function (r) { return { q: r.q, opt: r.opt, axis: r.axis }; });

    return {
      char: char, rival: rival, faction: char.faction,
      profile: prof, axisPct: pct, keyChoices: keyChoices,
      answers: answerList.slice()
    };
  }

  function createEngine() {
    var answers = [];
    var listeners = null;
    return {
      answer: function (optId) {
        var idx = answers.length;
        if (idx >= QUIZ_LENGTH) return { done: true };
        var q = QUESTIONS[idx];
        var ok = false;
        for (var i = 0; i < q.opts.length; i++) if (q.opts[i].id === optId) ok = true;
        if (!ok) throw new Error('invalid option ' + optId + ' for ' + q.id);
        answers.push(optId);
        return { done: answers.length >= QUIZ_LENGTH, step: answers.length };
      },
      nextQuestion: function () {
        return answers.length < QUIZ_LENGTH ? QUESTIONS[answers.length] : null;
      },
      goBack: function () {
        if (!answers.length) return false;
        answers.pop();
        return true;
      },
      progress: function () { return answers.length; },
      getResult: function () {
        if (answers.length !== QUIZ_LENGTH) return null;
        return resultFromAnswers(answers);
      },
      answerList: function () { return answers.slice(); }
    };
  }

  function simulateAll() {
    var counts = {};
    for (var i = 0; i < CHARS.length; i++) counts[CHARS[i].id] = 0;
    var total = 0;
    var factionTotals = { hero: 0, dark: 0, villain: 0 };
    var answers = [];
    function walk() {
      if (answers.length === QUIZ_LENGTH) {
        var r = resultFromAnswers(answers);
        counts[r.char.id]++;
        factionTotals[r.faction]++;
        total++;
        return;
      }
      var q = QUESTIONS[answers.length];
      for (var o = 0; o < q.opts.length; o++) {
        answers.push(q.opts[o].id);
        walk();
        answers.pop();
      }
    }
    walk();
    return { total: total, counts: counts, factionTotals: factionTotals };
  }

  var HVV = {
    QUIZ_LENGTH: QUIZ_LENGTH,
    FACTIONS: FACTIONS,
    AXES: AXES,
    QUESTIONS: QUESTIONS,
    CHARS: CHARS,
    getChar: getChar,
    getRival: getRival,
    factionOfProfile: factionOfProfile,
    axisPercent: axisPercent,
    profileDistance: profileDistance,
    matchProfile: matchProfile,
    resultFromAnswers: resultFromAnswers,
    createEngine: createEngine,
    simulateAll: simulateAll
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = HVV;
  root.HVV = HVV;
})(typeof globalThis !== 'undefined' ? globalThis : this);
