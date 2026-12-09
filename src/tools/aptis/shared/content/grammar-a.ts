/** Ordered in the common A1–B2 sequence; not yet checked item by item against the British Council – EAQUALS Core Inventory. Lessons and questions are hand-written. */
import { choices, fills, pairs, type Lesson } from './types'

export const GRAMMAR_A: Lesson[] = [
  {
    id: 'be', stage: 'a1', cat: 'grammar', title: 'Đại từ & động từ to be', minutes: 20,
    notes: [
      'I **am** · he/she/it **is** · you/we/they **are**.',
      'Phủ định: thêm **not** (isn’t, aren’t, I’m not). Câu hỏi: đưa be lên đầu (**Are** you…?).',
      'Tính từ sở hữu: I→**my**, you→**your**, he→**his**, she→**her**, it→**its**, we→**our**, they→**their**.'
    ],
    examples: [['I’m a student.', 'Tôi là sinh viên.'], ['Is she from Hue?', 'Cô ấy quê Huế à?'], ['Their house isn’t big.', 'Nhà họ không to.']],
    mistakes: [['She a nurse.', 'She is a nurse.'], ['I am agree.', 'I agree.']],
    choices: choices(`
      My parents ___ teachers.|are|is|am
      ___ your brother at home?|Is|Are|Do
      I ___ not tired.|am|is|are
      This is Nam. ___ is my friend.|He|His|Him
      Mai loves ___ job.|her|she|hers
      The dog is eating ___ food.|its|it’s|it|its = của nó; it’s = it is.
      We are in ___ classroom.|our|we|us
    `),
    fills: fills(`
      They ___ (be) from Vietnam.=are
      She ___ (be, not) a doctor.=isn't|is not
      ___ (be) you hungry?=Are
    `),
    orders: ['Where are you from?', 'My sister is a nurse.']
  },
  {
    id: 'articles', stage: 'a1', cat: 'grammar', title: 'Mạo từ a/an/the, số nhiều, this/that', minutes: 20,
    notes: [
      '**a** trước âm phụ âm, **an** trước âm nguyên âm (an apple, an hour, a university).',
      '**the** khi người nghe biết là cái nào, hoặc vật duy nhất (the sun).',
      'Số nhiều: -s, -es (boxes), y→ies (cities). Bất quy tắc: man→**men**, child→**children**, person→**people**, foot→**feet**.',
      '**this/these** gần, **that/those** xa.'
    ],
    examples: [['I have a cat. The cat is black.', 'Tôi có một con mèo. Con mèo đó màu đen.'], ['These shoes are new.', 'Đôi giày này mới.']],
    choices: choices(`
      She is ___ engineer.|an|a|the
      I’ll wait for an hour. "hour" dùng "an" vì:|bắt đầu bằng âm nguyên âm|bắt đầu bằng chữ h|là danh từ số nhiều
      There are three ___ in the room.|children|childs|childrens
      ___ shoes over there are expensive.|Those|This|That
      I have a dog. ___ dog is very friendly.|The|A|An
      He studies at ___ university in Hanoi.|a|an|—|"university" bắt đầu bằng âm /j/.
    `),
    fills: fills(`
      Số nhiều của "city":=cities
      Số nhiều của "woman":=women
      Số nhiều của "watch":=watches
    `),
    orders: ['There is an apple on the table.']
  },
  {
    id: 'thereis', stage: 'a1', cat: 'grammar', title: 'There is/are, some/any, giới từ nơi chốn', minutes: 20,
    notes: [
      '**There is** + số ít/không đếm được; **There are** + số nhiều.',
      '**some** trong câu khẳng định, **any** trong phủ định và câu hỏi.',
      '📦 **in** (trong) · **on** (trên) · **under** (dưới) · **next to** (cạnh) · **between** (giữa) · **behind** (sau) · **in front of** (trước) · **opposite** (đối diện).'
    ],
    examples: [['There’s a bank next to the school.', 'Có ngân hàng cạnh trường.'], ['Are there any chairs?', 'Có ghế nào không?']],
    choices: choices(`
      There ___ two windows in my room.|are|is|be
      Is there ___ milk in the fridge?|any|some|many
      I need ___ eggs.|some|any|a
      The cat is ___ the box. (trong)|in|on|at
      The pharmacy is ___ the bank and the café.|between|among|middle
      The park is ___ front of my house.|in|on|at
    `),
    fills: fills(`
      There ___ (be) some water in the bottle.=is
      There aren't ___ students here. (some/any)=any
    `),
    orders: ['There is a book under the chair.', 'Are there any shops near here?']
  },
  {
    id: 'present-simple', stage: 'a1', cat: 'grammar', title: 'Hiện tại đơn & trạng từ tần suất', minutes: 30,
    notes: [
      'Dùng cho **thói quen, sự thật**: S + V(s/es).',
      'He/She/It thêm **-s/-es**: goes, watches, studies, **has**.',
      'Phủ định/hỏi: **do/does** + V nguyên mẫu (She doesn’t **like**…; Does he **work**…?).',
      'always 100% > usually > often > sometimes > rarely > never 0%: đứng **trước động từ thường**, **sau to be**.'
    ],
    timeline: [{ label: 'Thói quen lặp lại', points: [10, 25, 40, 50, 60, 75, 90] }],
    examples: [['She walks to work every day.', 'Ngày nào cô ấy cũng đi bộ đi làm.'], ['I don’t usually eat breakfast.', 'Tôi thường không ăn sáng.']],
    mistakes: [['He go to school.', 'He goes to school.'], ['Does she likes tea?', 'Does she like tea?']],
    choices: choices(`
      My father ___ coffee every morning.|drinks|drink|is drink
      ___ they live near here?|Do|Does|Are
      She ___ like spicy food.|doesn’t|don’t|isn’t
      Water ___ at 100°C.|boils|boil|is boil
      I ___ late for class.|am never|never am|never be
      He ___ plays football on Sundays.|usually|usual|is usually
    `),
    fills: fills(`
      My sister ___ (study) English at night.=studies
      We ___ (not/work) on Sunday.=don't work|do not work
      What time ___ the shop open?=does
      Tom ___ (have) two cats.=has
    `),
    orders: ['I usually get up at six o’clock.', 'What does your mother do?']
  },
  {
    id: 'questions', stage: 'a1', cat: 'grammar', title: 'Từ để hỏi & trật tự câu S-V-O', minutes: 20,
    notes: [
      'Câu cơ bản: **S + V + O + nơi chốn + thời gian**: I read books at home every night.',
      '**What** cái gì · **Where** ở đâu · **When** khi nào · **Who** ai · **Why** tại sao · **Which** cái nào · **Whose** của ai.',
      '**How**: how old, how much (không đếm được/giá), how many, how often, how long.',
      'Câu hỏi: **Wh + trợ động từ + S + V?**'
    ],
    examples: [['How often do you exercise?', 'Bạn tập thể dục bao lâu một lần?'], ['Whose bag is this?', 'Túi này của ai?']],
    choices: choices(`
      ___ do you live? – In Da Nang.|Where|What|When
      ___ old are you?|How|What|Who
      ___ brothers do you have?|How many|How much|How often
      ___ do you go swimming? – Twice a week.|How often|How long|How many
      ___ are you late? – Because of the traffic.|Why|When|Who
      Câu đúng trật tự:|She speaks English very well.|She speaks very well English.|Speaks she English very well.
    `),
    orders: ['Where does your brother work?', 'I do my homework in the evening.', 'How much is this shirt?']
  },
  {
    id: 'can', stage: 'a1', cat: 'grammar', title: 'can/can’t, mệnh lệnh, like + V-ing', minutes: 15,
    notes: [
      '**can + V nguyên mẫu**: khả năng, xin phép. Không thêm s, không có to.',
      'Mệnh lệnh: **Open** the door. **Don’t** run.',
      '**like / love / enjoy / hate + V-ing**: I enjoy reading.'
    ],
    examples: [['Can I use your phone?', 'Tôi dùng nhờ điện thoại được không?'], ['She can’t drive.', 'Cô ấy không biết lái xe.']],
    choices: choices(`
      He can ___ three languages.|speak|speaks|to speak
      ___ I sit here?|Can|Do|Am
      I enjoy ___ to music.|listening|listen|to listening
      ___ touch it! It’s hot.|Don’t|Not|No
      She loves ___.|cooking|cook|cooks
    `),
    fills: fills(`
      I can't ___ (swim).=swim
      They hate ___ (wait).=waiting
    `),
    orders: ['Can you help me, please?']
  },
  {
    id: 'present-continuous', stage: 'a1', cat: 'grammar', title: 'Hiện tại tiếp diễn', minutes: 25,
    notes: [
      '**am/is/are + V-ing**: việc đang xảy ra lúc nói hoặc tạm thời.',
      'Chính tả: make→**making**, sit→**sitting**, lie→**lying**.',
      'Dấu hiệu: now, at the moment, Look!, this week.',
      'Động từ trạng thái (know, like, want, need) **không** chia tiếp diễn.'
    ],
    timeline: [{ label: 'Đang diễn ra quanh lúc này', span: [38, 62], wave: true }],
    examples: [['Look! It’s raining.', 'Nhìn kìa! Trời đang mưa.'], ['I’m staying with friends this week.', 'Tuần này tôi ở nhờ bạn.']],
    mistakes: [['I am knowing him.', 'I know him.']],
    choices: choices(`
      Be quiet! The baby ___.|is sleeping|sleeps|sleep
      What ___ you doing now?|are|do|is
      I ___ what you mean.|understand|am understanding|understanding
      She usually ___ jeans, but today she’s wearing a dress.|wears|is wearing|wear
      Listen! Someone ___.|is singing|sings|sing
    `),
    fills: fills(`
      They ___ (play) football now.=are playing
      He ___ (sit) next to me at the moment.=is sitting
      I ___ (not/watch) TV right now.=am not watching|'m not watching
    `),
    orders: ['What are you doing at the moment?']
  },
  {
    id: 'countable', stage: 'a2', cat: 'grammar', title: 'Đếm được/không đếm được & lượng từ', minutes: 20,
    notes: [
      'Không đếm được: water, money, information, advice, furniture, news, homework.',
      '**many / a few** + đếm được số nhiều; **much / a little** + không đếm được; **a lot of** dùng cho cả hai.',
      '**few / little** = gần như không; **a few / a little** = có một ít.',
      '**too** (quá mức) · **enough** (đủ): too much noise, big enough, enough money.'
    ],
    examples: [['Can I have a little sugar?', 'Cho tôi chút đường được không?'], ['There aren’t many seats.', 'Không còn nhiều chỗ.']],
    mistakes: [['an information', 'some information / a piece of information']],
    choices: choices(`
      How ___ money do you have?|much|many|few
      Could you give me some ___?|advice|advices|an advice
      I have ___ friends in Hue, so I visit often.|a few|a little|much
      The coffee is ___ hot to drink.|too|enough|very much
      He isn’t old ___ to drive.|enough|too|much
      There’s only ___ milk left.|a little|a few|many
    `),
    fills: fills(`
      How ___ eggs do we need?=many
      The news ___ (be) good today.=is
    `)
  },
  {
    id: 'past-simple', stage: 'a2', cat: 'grammar', title: 'Quá khứ đơn', minutes: 30,
    notes: [
      'Việc **đã xong** ở thời điểm xác định: V-ed hoặc cột 2 bất quy tắc.',
      'to be: I/he/she/it **was**, you/we/they **were**.',
      'Phủ định/hỏi: **did** + V nguyên mẫu (Did you **go**?).',
      'Dấu hiệu: yesterday, last week, two days ago, in 2020.'
    ],
    timeline: [{ label: 'Xảy ra và đã kết thúc', points: [22] }],
    examples: [['I visited Hoi An last year.', 'Năm ngoái tôi đi Hội An.'], ['She didn’t come.', 'Cô ấy đã không đến.']],
    mistakes: [['Did you went?', 'Did you go?'], ['I was go home.', 'I went home.']],
    choices: choices(`
      We ___ to the beach last weekend.|went|go|have gone
      ___ you see the film yesterday?|Did|Do|Were
      They ___ at home last night.|were|was|did
      She didn’t ___ breakfast.|have|had|has
      I ___ this phone two years ago.|bought|buy|buyed
      Where ___ born?|were you|did you|you were
    `),
    fills: fills(`
      He ___ (study) very hard last night.=studied
      I ___ (see) her yesterday.=saw
      We ___ (not/enjoy) the party.=didn't enjoy|did not enjoy
      She ___ (stop) the car.=stopped
    `),
    orders: ['What did you do last weekend?', 'I didn’t go to work yesterday.']
  },
  {
    id: 'irregular', stage: 'a2', cat: 'grammar', title: 'Động từ bất quy tắc thông dụng', minutes: 30, rowQuiz: 'pairs',
    notes: ['Học theo nhóm âm: **sing–sang–sung**, **buy–bought–bought**, **cut–cut–cut**.', 'Cột 2 dùng cho quá khứ đơn, cột 3 dùng cho hoàn thành và bị động.'],
    rows: pairs(`
      be – was/were – been|thì, là, ở
      become – became – become|trở thành
      begin – began – begun|bắt đầu
      break – broke – broken|làm vỡ
      bring – brought – brought|mang đến
      buy – bought – bought|mua
      catch – caught – caught|bắt
      choose – chose – chosen|chọn
      come – came – come|đến
      cut – cut – cut|cắt
      do – did – done|làm
      drink – drank – drunk|uống
      drive – drove – driven|lái xe
      eat – ate – eaten|ăn
      fall – fell – fallen|ngã, rơi
      feel – felt – felt|cảm thấy
      find – found – found|tìm thấy
      fly – flew – flown|bay
      forget – forgot – forgotten|quên
      get – got – got|nhận được
      give – gave – given|cho
      go – went – gone|đi
      have – had – had|có
      know – knew – known|biết
      leave – left – left|rời đi
      lose – lost – lost|mất
      make – made – made|làm ra
      meet – met – met|gặp
      pay – paid – paid|trả tiền
      read – read – read|đọc
      run – ran – run|chạy
      say – said – said|nói
      see – saw – seen|nhìn thấy
      sell – sold – sold|bán
      send – sent – sent|gửi
      sleep – slept – slept|ngủ
      speak – spoke – spoken|nói (tiếng)
      spend – spent – spent|tiêu, dành
      swim – swam – swum|bơi
      take – took – taken|lấy, mang đi
      teach – taught – taught|dạy
      tell – told – told|kể, bảo
      think – thought – thought|nghĩ
      understand – understood – understood|hiểu
      wear – wore – worn|mặc
      win – won – won|thắng
      write – wrote – written|viết
    `).map(([label, note]) => ({ label, say: label.replaceAll(' – ', ', ').replace('was/were', 'was, were'), note })),
    fills: fills(`
      Quá khứ đơn của "bring":=brought
      Phân từ 2 của "write":=written
      Quá khứ đơn của "teach":=taught
      Phân từ 2 của "choose":=chosen
      Quá khứ đơn của "fall":=fell
      Phân từ 2 của "speak":=spoken
      Quá khứ đơn của "think":=thought
      Phân từ 2 của "eat":=eaten
    `)
  },
  {
    id: 'past-continuous', stage: 'a2', cat: 'grammar', title: 'Quá khứ tiếp diễn: when & while', minutes: 20,
    notes: [
      '**was/were + V-ing**: đang diễn ra tại một lúc trong quá khứ.',
      'Việc dài (tiếp diễn) bị việc ngắn (quá khứ đơn) cắt ngang: I **was cooking** **when** he **called**.',
      '**while** + tiếp diễn; **when** + thường là việc ngắn.'
    ],
    timeline: [{ label: 'Việc dài đang diễn ra', span: [10, 40], wave: true }, { label: 'Việc ngắn chen vào', points: [26] }],
    examples: [['While I was walking, it started to rain.', 'Đang đi thì trời đổ mưa.']],
    choices: choices(`
      I ___ TV when the phone rang.|was watching|watched|am watching
      While they ___, the baby woke up.|were talking|talked|are talking
      What ___ you doing at 8 p.m. yesterday?|were|was|did
      She was driving when she ___ the accident.|saw|was seeing|sees
      It ___ when we left the house.|was raining|rains|is raining
    `),
    fills: fills(`
      He ___ (sleep) when I arrived.=was sleeping
      We ___ (walk) home when it started to snow.=were walking
    `),
    orders: ['I was having dinner when you called.']
  },
  {
    id: 'future', stage: 'a2', cat: 'grammar', title: 'Tương lai: will, going to, hiện tại tiếp diễn', minutes: 25,
    notes: [
      '**will + V**: quyết định ngay lúc nói, lời hứa, dự đoán cảm tính.',
      '**be going to + V**: dự định từ trước, dự đoán có bằng chứng (Look at those clouds!).',
      '**Hiện tại tiếp diễn**: lịch hẹn đã sắp xếp (I’m meeting Lan at six).',
      'Mệnh đề **when/if/as soon as** dùng hiện tại, không dùng will.'
    ],
    timeline: [{ label: 'Sẽ xảy ra', points: [78] }],
    choices: choices(`
      The phone is ringing. – I ___ it.|’ll answer|’m answering|answer
      Look at those clouds! It ___ rain.|is going to|will to|rains
      I ___ the dentist at 3 p.m. tomorrow. It’s booked.|am seeing|see|will to see
      I’ll call you when I ___ home.|get|will get|am going to get
      I promise I ___ tell anyone.|won’t|don’t|am not
      We ___ visit Japan next year. We’ve bought the tickets.|are going to|will to|going
    `),
    fills: fills(`
      She is going to ___ (study) abroad.=study
      If it ___ (be) sunny tomorrow, we'll go out.=is
    `),
    orders: ['What are you going to do tonight?']
  },
  {
    id: 'comparative', stage: 'a2', cat: 'grammar', title: 'So sánh hơn, nhất, bằng', minutes: 25,
    notes: [
      'Tính từ ngắn: **-er than**, **the -est** (tall → taller → the tallest). big → bigger, happy → happier.',
      'Tính từ dài: **more … than**, **the most …**',
      'Bất quy tắc: good→**better**→**best**, bad→**worse**→**worst**, far→**further**.',
      'Bằng: **as … as**; không bằng: **not as … as**.'
    ],
    examples: [['📏 Nam is taller than Binh.', 'Nam cao hơn Bình.'], ['🏆 It’s the best day of my life.', 'Ngày tuyệt nhất đời tôi.']],
    mistakes: [['more cheaper', 'cheaper'], ['the most good', 'the best']],
    choices: choices(`
      A car is ___ than a bike.|faster|more fast|fastest
      This is ___ film I’ve ever seen.|the most boring|more boring|the boringest
      My English is ___ than last year.|better|more good|best
      She isn’t as tall ___ her mother.|as|than|like
      Today is ___ than yesterday.|hotter|hoter|more hot
      Which is ___ river in the world?|the longest|longer|the most long
    `),
    fills: fills(`
      Bad → so sánh hơn:=worse
      Heavy → so sánh hơn:=heavier
      This test is ___ (easy) than the last one.=easier
    `),
    orders: ['Ho Chi Minh City is bigger than Hue.']
  },
  {
    id: 'modals', stage: 'a2', cat: 'grammar', title: 'must, have to, should, may', minutes: 25,
    notes: [
      '**must / have to**: bắt buộc. **mustn’t**: cấm. **don’t have to**: không cần (khác hẳn mustn’t).',
      '**should / shouldn’t**: lời khuyên.',
      '**may / might**: có thể (không chắc). **Could/Would you…?**: yêu cầu lịch sự.'
    ],
    examples: [['🚭 You mustn’t smoke here.', 'Cấm hút thuốc ở đây.'], ['🆓 You don’t have to pay.', 'Bạn không cần trả tiền.']],
    choices: choices(`
      Entry is free. You ___ pay.|don’t have to|mustn’t|can’t
      You ___ use your phone during the exam. It’s forbidden.|mustn’t|don’t have to|needn’t
      You look tired. You ___ go to bed.|should|may to|have
      She ___ to wear a uniform at work.|has|must|should
      Take an umbrella. It ___ rain later.|might|must to|has
      ___ you open the window, please?|Could|May|Should to
    `),
    fills: fills(`
      You should ___ (see) a doctor.=see
      Yesterday I ___ (have to) work late.=had to
    `),
    orders: ['You should drink more water.']
  },
  {
    id: 'perfect-intro', stage: 'a2', cat: 'grammar', title: 'Hiện tại hoàn thành: trải nghiệm', minutes: 25,
    notes: [
      '**have/has + V3**: trải nghiệm, việc vừa xong, kết quả còn đến giờ.',
      '**ever / never**: đã từng / chưa từng. **just** vừa mới, **already** rồi, **yet** chưa (phủ định, hỏi).',
      '**been to** (đi rồi về) ≠ **gone to** (đi chưa về).',
      'Có mốc quá khứ rõ ràng (yesterday, in 2020) → dùng **quá khứ đơn**.'
    ],
    timeline: [{ label: 'Quá khứ nối tới hiện tại', span: [18, 50] }],
    choices: choices(`
      Have you ever ___ sushi?|eaten|ate|eat
      I haven’t finished ___.|yet|already|just
      She has ___ to Paris. She’s back now.|been|gone|went
      I ___ him yesterday.|saw|have seen|have saw
      He ___ never flown before.|has|have|is
      I’ve ___ had lunch, so I’m not hungry.|already|yet|ever
    `),
    fills: fills(`
      We have ___ (live) here for ten years.=lived
      She has just ___ (leave).=left
    `),
    orders: ['Have you ever been to Singapore?', 'I have never seen snow.']
  },
  {
    id: 'verb-patterns', stage: 'a2', cat: 'grammar', title: 'to V hay V-ing', minutes: 20,
    notes: [
      '**+ to V**: want, need, decide, hope, plan, learn, agree, would like, promise.',
      '**+ V-ing**: enjoy, finish, mind, avoid, suggest, keep, and **sau giới từ** (good at swimming).',
      'Đổi nghĩa: **stop smoking** (bỏ hẳn) ≠ **stop to smoke** (dừng lại để hút). **remember to do** ≠ **remember doing**.',
      'Mục đích: I came here **to study**.'
    ],
    choices: choices(`
      I want ___ a new job.|to find|finding|find
      Would you mind ___ the door?|closing|to close|close
      She’s good at ___.|drawing|draw|to draw
      We decided ___ at home.|to stay|staying|stay
      He avoids ___ at night.|driving|to drive|drive
      Remember ___ the door when you leave.|to lock|locking|lock
    `),
    fills: fills(`
      I look forward to ___ (hear) from you.=hearing
      She hopes ___ (pass) the exam.=to pass
      They finished ___ (clean) the house.=cleaning
    `),
    orders: ['I would like to book a room.']
  }
]
