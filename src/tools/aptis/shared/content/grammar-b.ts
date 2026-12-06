import { choices, fills, pairs, type Lesson } from './types'

export const GRAMMAR_B: Lesson[] = [
  {
    id: 'sentences', stage: 'b1', cat: 'grammar', title: 'Cấu trúc câu: đơn, ghép, phức', minutes: 25,
    notes: [
      '**Câu đơn**: 1 mệnh đề (S + V). **Câu ghép**: nối bằng FANBOYS (for, and, nor, but, or, yet, so).',
      '**Câu phức**: mệnh đề chính + phụ (because, although, when, if, while, since).',
      '**although + mệnh đề** ≠ **despite / in spite of + danh từ/V-ing**.',
      '**because + mệnh đề** ≠ **because of + danh từ**.',
      '**so + tính từ + that**; **such (a) + danh từ + that**.'
    ],
    examples: [['Although it was late, we kept working.', 'Dù muộn, chúng tôi vẫn làm tiếp.'], ['It was such a good film that I saw it twice.', 'Phim hay đến mức tôi xem hai lần.']],
    mistakes: [['Although it rained, but we went.', 'Although it rained, we went.'], ['Despite he was tired…', 'Despite being tired… / Although he was tired…']],
    choices: choices(`
      ___ the rain, we went for a walk.|Despite|Although|However
      ___ he studied hard, he failed.|Although|Despite|Because of
      The flight was cancelled ___ the storm.|because of|because|so
      The bag was ___ heavy that I couldn’t lift it.|so|such|too
      I wanted to go, ___ I had no money.|but|so|because
      It was ___ a hot day that we stayed inside.|such|so|very
    `),
    fills: fills(`
      I stayed home ___ I was ill.=because|as|since
      She is poor, ___ she is happy. (nhưng)=but|yet
    `),
    orders: ['Although she was tired, she finished the report.', 'I missed the bus, so I took a taxi.']
  },
  {
    id: 'perfect', stage: 'b1', cat: 'grammar', title: 'Hoàn thành vs quá khứ đơn; since/for', minutes: 25,
    notes: [
      '**Hiện tại hoàn thành**: bắt đầu trong quá khứ, còn tới nay; không nói rõ lúc nào.',
      '**Quá khứ đơn**: đã kết thúc, có mốc (ago, yesterday, last…).',
      '**since** + mốc (since 2020); **for** + khoảng (for 3 years).',
      '**Hoàn thành tiếp diễn** (have been V-ing): nhấn vào độ dài: I’ve been waiting for an hour.'
    ],
    timeline: [{ label: 'Quá khứ đơn: đóng lại', points: [18] }, { label: 'Hoàn thành tiếp diễn: kéo tới nay', span: [20, 50], wave: true }],
    choices: choices(`
      I ___ here since 2019.|have worked|work|am working
      She ___ the company two years ago.|joined|has joined|joins
      We’ve known each other ___ ten years.|for|since|during
      You look dirty. What ___?|have you been doing|did you do yesterday|do you do
      He ___ three emails so far today.|has written|wrote|is writing
      When ___ you buy this car?|did|have|has
    `),
    fills: fills(`
      It has been raining ___ this morning.=since
      I ___ (wait) for you for two hours!=have been waiting|'ve been waiting
      They ___ (move) to Hanoi in 2022.=moved
    `),
    orders: ['How long have you been learning English?']
  },
  {
    id: 'past-perfect', stage: 'b1', cat: 'grammar', title: 'Quá khứ hoàn thành & used to', minutes: 20,
    notes: [
      '**had + V3**: việc xảy ra **trước** một việc khác trong quá khứ.',
      'Thường đi với before, after, by the time, already.',
      '**used to + V**: thói quen/trạng thái đã hết. **be/get used to + V-ing**: quen với.'
    ],
    timeline: [{ label: '1) had left (trước)', points: [14] }, { label: '2) arrived (sau)', points: [32] }],
    choices: choices(`
      When we arrived, the train ___.|had left|has left|leaves
      I ___ smoke, but I stopped last year.|used to|am used to|use to
      She’s used to ___ early.|getting up|get up|got up
      By the time he came, we ___ dinner.|had finished|have finished|finish
      Did you ___ play marbles as a child?|use to|used to|using to
    `),
    fills: fills(`
      I had never ___ (fly) before that trip.=flown
      He is used to ___ (live) alone.=living
    `),
    orders: ['The film had already started when we arrived.']
  },
  {
    id: 'conditional-12', stage: 'b1', cat: 'grammar', title: 'Câu điều kiện loại 0, 1, 2', minutes: 30,
    notes: [
      '**0**: If + hiện tại, hiện tại → sự thật.',
      '**1**: If + hiện tại, **will** + V → có thể xảy ra.',
      '**2**: If + quá khứ, **would** + V → giả định không thật ở hiện tại. (If I **were** you…)',
      '**unless** = if … not.'
    ],
    examples: [['If you heat ice, it melts.', 'Đun đá thì đá tan.'], ['If I won the lottery, I would travel.', 'Nếu trúng số, tôi sẽ đi du lịch.']],
    mistakes: [['If I will see him…', 'If I see him…']],
    choices: choices(`
      If it rains, we ___ the picnic.|will cancel|would cancel|cancelled
      If I ___ rich, I would buy a house.|were|am|will be
      ___ you hurry, you’ll be late.|Unless|If|When
      If you ___ water to 0°C, it freezes.|cool|will cool|cooled
      What would you do if you ___ your job?|lost|lose|will lose
      If I were you, I ___ apologise.|would|will|am
    `),
    fills: fills(`
      If she ___ (study), she will pass.=studies
      If I ___ (have) more time, I would learn piano.=had
      I ___ (call) you if I hear anything.=will call|'ll call
    `),
    orders: ['If I were you, I would take the job.']
  },
  {
    id: 'passive', stage: 'b1', cat: 'grammar', title: 'Câu bị động', minutes: 25,
    notes: [
      '**be + V3**; thì nằm ở **be**.',
      'is done · is being done · was done · has been done · will be done · must be done.',
      'Dùng khi người làm không quan trọng. Nêu người làm bằng **by**.'
    ],
    examples: [['🍚 Rice is grown in Vietnam.', 'Lúa được trồng ở Việt Nam.'], ['The bridge was built in 1902.', 'Cây cầu được xây năm 1902.']],
    choices: choices(`
      English ___ all over the world.|is spoken|speaks|is speaking
      This house ___ in 1990.|was built|built|has built
      My phone ___. I can’t find it.|has been stolen|has stolen|stole
      The road ___ at the moment.|is being repaired|is repaired now by|repairs
      The report must ___ today.|be finished|finished|to be finished
      Hamlet was written ___ Shakespeare.|by|from|of
    `),
    fills: fills(`
      The windows ___ (clean) every week. (bị động)=are cleaned
      The meeting will ___ (hold) on Monday.=be held
      Chuyển bị động: They sell cars. → Cars ___.=are sold
    `),
    orders: ['The email was sent yesterday.']
  },
  {
    id: 'relative', stage: 'b1', cat: 'grammar', title: 'Mệnh đề quan hệ', minutes: 25,
    notes: [
      '**who** người · **which** vật · **that** cả hai · **whose** sở hữu · **where** nơi · **when** thời gian.',
      'Mệnh đề **không xác định** có dấu phẩy, không dùng **that**.',
      'Có thể bỏ who/which/that khi nó là **tân ngữ**: the book (that) I read.'
    ],
    examples: [['The woman who lives next door is a pilot.', 'Người phụ nữ ở cạnh nhà là phi công.']],
    choices: choices(`
      The man ___ helped me was very kind.|who|which|whose
      This is the town ___ I grew up.|where|which|that
      I know a girl ___ father is a pilot.|whose|who|which
      My car, ___ is ten years old, still runs well.|which|that|who
      The film ___ we watched was great.|that|who|where
    `),
    fills: fills(`
      The summer ___ we met was very hot.=when
      She's the doctor ___ saved my life.=who|that
    `),
    orders: ['The house where I was born has gone.']
  },
  {
    id: 'reported', stage: 'b1', cat: 'grammar', title: 'Câu tường thuật', minutes: 25,
    notes: [
      'Lùi thì: am/is → **was**; do → **did**; will → **would**; can → **could**; did/have done → **had done**.',
      'Đổi từ: now → then; today → that day; tomorrow → the next day.',
      'Câu hỏi: **asked if/whether** hoặc wh-, trật tự **S + V**.',
      'Mệnh lệnh: **told/asked sb (not) to V**.',
      '**say** something; **tell** someone.'
    ],
    choices: choices(`
      "I’m tired." → She said she ___ tired.|was|is being|has
      "I will call." → He said he ___ call.|would|will to|is
      "Where do you live?" → He asked me where ___.|I lived|did I live|do I live
      "Don’t be late." → She told us ___ late.|not to be|to not been|don’t be
      He ___ me that he was busy.|told|said|spoke
      "Do you like tea?" → She asked ___ I liked tea.|if|that|what
    `),
    fills: fills(`
      "I can swim." → He said he ___ swim.=could
      "Sit down." → The teacher told me ___ down.=to sit
    `),
    orders: ['She asked me if I was hungry.']
  },
  {
    id: 'deduction', stage: 'b1', cat: 'grammar', title: 'Suy đoán: must, might, can’t', minutes: 15,
    notes: [
      '**must be**: chắc là. **might/may/could be**: có lẽ. **can’t be**: chắc không phải.',
      'Quá khứ: **must/might/can’t have + V3**.',
      'Rất hữu ích khi **mô tả tranh** ở Aptis Speaking: They must be on holiday.'
    ],
    choices: choices(`
      He’s been working all night. He ___ be exhausted.|must|can’t|mustn’t
      That ___ be Lan. She’s in Japan this week.|can’t|must|should
      I’m not sure where he is. He ___ be at the gym.|might|must|can’t
      The ground is wet. It must ___.|have rained|rain|had rain
    `),
    fills: fills(`
      She might have ___ (forget) the meeting.=forgotten
    `),
    orders: ['They must be very happy together.']
  },
  {
    id: 'phrasal', stage: 'b1', cat: 'vocab', title: 'Cụm động từ hay gặp', minutes: 30, rowQuiz: 'pairs',
    notes: ['Học cụm động từ theo **câu và hình ảnh**, đừng học nghĩa rời rạc.'],
    rows: pairs(`
      get up|thức dậy ⏰
      give up|từ bỏ 🏳️
      look after|chăm sóc 🤱
      look for|tìm kiếm 🔍
      look forward to|mong chờ 🤩
      turn on|bật 💡
      turn off|tắt 🔌
      put on|mặc vào 🧥
      take off|cởi ra; cất cánh ✈️
      find out|tìm ra, phát hiện 🕵️
      carry on|tiếp tục ➡️
      run out of|hết sạch ⛽
      set up|thành lập 🏗️
      call off|hủy bỏ ❌
      put off|hoãn lại ⏳
      come across|tình cờ gặp 👀
      get on with|hòa thuận với 🤝
      bring up|nuôi nấng; nêu ra 👶
      turn down|từ chối; vặn nhỏ 🔉
      fill in|điền vào 📝
      grow up|lớn lên 🌱
      break down|hỏng máy 🚗
      pick up|nhặt; đón 🚕
      work out|tập thể dục; giải ra 🏋️
    `).map(([label, note]) => ({ label, say: label, note })),
    choices: choices(`
      We’ve ___ milk. Can you buy some?|run out of|put off|taken off
      Don’t ___! You’re nearly there.|give up|give in to up|put on
      The match was ___ because of snow.|called off|called up|turned on
      Could you ___ this form, please?|fill in|find out|set up
      She ___ her grandmother at weekends.|looks after|looks for|looks up
    `)
  },
  {
    id: 'linking', stage: 'b1', cat: 'writing', title: 'Từ nối cho bài viết và bài nói', minutes: 20,
    notes: [
      '➕ **Thêm ý**: also, in addition, moreover, furthermore.',
      '↔️ **Tương phản**: but, however, on the other hand, nevertheless, whereas.',
      '🎯 **Nguyên nhân/kết quả**: because, since, so, therefore, as a result, consequently.',
      '🔢 **Trình tự**: first, then, after that, finally. 📌 **Ví dụ**: for example, such as.',
      '🏁 **Kết luận**: in conclusion, to sum up, overall.',
      '**However / Therefore** đứng đầu câu, theo sau là dấu phẩy.'
    ],
    choices: choices(`
      The hotel was cheap. ___, it was very dirty.|However|Therefore|Moreover
      He didn’t study. ___, he failed.|As a result|However|In addition
      I love sports, ___ football and tennis.|such as|for example of|as such
      The flat is big. ___, it is close to work.|Moreover|However|Whereas
      My sister likes tea, ___ I prefer coffee.|whereas|therefore|moreover
      ___, I believe online learning has more benefits.|To sum up|Such as|Whereas
    `),
    fills: fills(`
      On the one hand it is fast; on the other ___, it is expensive.=hand
      In ___ to English, she speaks French.=addition
    `)
  },
  {
    id: 'conditional-3', stage: 'b2', cat: 'grammar', title: 'Điều kiện loại 3, hỗn hợp, wish', minutes: 30,
    notes: [
      '**3**: If + had V3, **would have** V3 → tiếc chuyện đã qua.',
      '**Hỗn hợp**: If I **had studied** (quá khứ), I **would be** a doctor now (hiện tại).',
      '**wish / if only** + quá khứ: ước khác hiện tại; + had V3: tiếc quá khứ; + would: muốn ai đó thay đổi.'
    ],
    timeline: [{ label: 'Giả định ngược quá khứ', points: [20] }, { label: 'Kết quả giả định ở hiện tại', points: [50] }],
    choices: choices(`
      If I had left earlier, I ___ the bus.|would have caught|would catch|caught
      I wish I ___ speak Japanese.|could|can|will
      If only I ___ that email. Now my boss is angry.|hadn’t sent|didn’t send|wouldn’t send
      If she had taken the job, she ___ in London now.|would be living|would have live|lived
      I wish you ___ making that noise!|would stop|stop|stopped had
    `),
    fills: fills(`
      If he ___ (know), he would have helped.=had known
      I wish I ___ (have) a bigger flat now.=had
      If you had told me, I ___ (come).=would have come|would've come
    `),
    orders: ['If I had known, I would have told you.']
  },
  {
    id: 'advanced-passive', stage: 'b2', cat: 'grammar', title: 'Bị động nâng cao & thể sai khiến', minutes: 25,
    notes: [
      '**It is said that** he is rich = **He is said to be** rich.',
      '**have/get something done**: nhờ người khác làm (I had my hair cut).',
      '**make sb V** · **let sb V** · **get sb to V** · bị động: be **made to** V.'
    ],
    choices: choices(`
      I need to have my car ___.|repaired|repair|repairing
      He is believed ___ abroad.|to be|that is|being to
      My boss made me ___ late.|stay|to stay|staying
      It ___ that prices will rise.|is expected|expects|is expecting
      I’ll get a friend ___ me.|to help|help|helped
      We were made ___ outside.|to wait|wait|waiting
    `),
    fills: fills(`
      She had her photo ___ (take).=taken
      My parents let me ___ (go) out.=go
    `),
    orders: ['I had my hair cut yesterday.']
  },
  {
    id: 'future-advanced', stage: 'b2', cat: 'grammar', title: 'Tương lai tiếp diễn & hoàn thành', minutes: 20,
    notes: [
      '**will be V-ing**: đang diễn ra tại một lúc tương lai.',
      '**will have V3**: sẽ xong trước một mốc (**by** next year).',
      '**be about to / be due to / be likely to**.'
    ],
    timeline: [{ label: 'will have done: xong trước mốc', points: [68] }, { label: 'will be doing: đang diễn ra', span: [78, 94], wave: true }],
    choices: choices(`
      This time tomorrow I ___ on a beach.|will be lying|will have lain|lie
      By 2030, she ___ university.|will have finished|will be finish|finishes
      Hurry! The train is ___ to leave.|about|going|near
      Prices are likely ___ again.|to rise|rising|rise
    `),
    fills: fills(`
      By Friday, I ___ (complete) the project.=will have completed|'ll have completed
      At 9 p.m. I will be ___ (work).=working
    `),
    orders: ['By next month we will have moved house.']
  },
  {
    id: 'emphasis', stage: 'b2', cat: 'grammar', title: 'Đảo ngữ & câu nhấn mạnh', minutes: 20,
    notes: [
      'Đảo ngữ sau trạng ngữ phủ định: **Never have I** seen…; **Not only did he**…; **Hardly had we**… when.',
      'Câu chẻ: **It was** John **who** broke it. **What** I need **is** a holiday.',
      'Điều kiện trang trọng: **Had I known** = If I had known.'
    ],
    choices: choices(`
      Never ___ such a beautiful view.|have I seen|I have seen|I saw have
      Not only ___ late, but he also forgot the files.|was he|he was|he did be
      ___ I need is some sleep.|What|That|Which
      It was my mother ___ taught me to cook.|who|which|what
      ___ I known, I would have called.|Had|Have|If
    `),
    orders: ['What I really want is a long holiday.']
  },
  {
    id: 'tense-review', stage: 'b2', cat: 'grammar', title: 'Tổng ôn 12 thì', minutes: 30,
    notes: [
      '**Đơn**: sự việc · **Tiếp diễn**: đang diễn ra · **Hoàn thành**: xong trước một mốc · **Hoàn thành tiếp diễn**: kéo dài tới một mốc.',
      'Hiện tại: I work · I am working · I have worked · I have been working.',
      'Quá khứ: I worked · I was working · I had worked · I had been working.',
      'Tương lai: I will work · I will be working · I will have worked · I will have been working.'
    ],
    timeline: [{ label: 'Quá khứ', points: [20] }, { label: 'Hiện tại', points: [50] }, { label: 'Tương lai', points: [80] }],
    choices: choices(`
      She ___ for two hours before the bus finally came.|had been waiting|has waited|waits
      Look! The children ___ in the garden.|are playing|play|have played
      I ___ my keys. Can you help me look?|’ve lost|was losing|lose
      By June, I ___ here for five years.|will have been working|will work|am working
      While I ___ dinner, the lights went out.|was making|made|have made
      The earth ___ round the sun.|goes|is going|has gone
      I ___ him since we left school.|haven’t seen|didn’t see|don’t see
    `)
  }
]
