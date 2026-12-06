/** Giao tiếp theo chức năng, viết/học thuật và chiến thuật cho từng phần Aptis. */
import { choices, pairs, rows, type Lesson, type Row, type Stage } from './types'

const phrases = (text: string): Row[] => pairs(text).map(([label, note]) => ({ label, say: label, note }))

const talk = (id: string, stage: Stage, title: string, list: string, quiz: string): Lesson =>
  ({ id, stage, cat: 'talk', title, minutes: 15, rowQuiz: 'pairs', rows: phrases(list), choices: choices(quiz) })

export const TALK: Lesson[] = [
  talk('t-greet', 'start', 'Chào hỏi & giới thiệu', `
    Hello, nice to meet you.|Xin chào, rất vui được gặp bạn.
    How are you? – I'm fine, thanks.|Bạn khỏe không? – Mình khỏe, cảm ơn.
    My name is Lan.|Tên tôi là Lan.
    Where are you from?|Bạn từ đâu đến?
    I'm from Vietnam.|Tôi đến từ Việt Nam.
    What do you do?|Bạn làm nghề gì?
    See you later.|Hẹn gặp lại.
    Have a nice day!|Chúc một ngày tốt lành!
  `, `
    "How do you do?" – Đáp:|How do you do?|I do it well.|I’m a doctor.
    "Nice to meet you." – Đáp:|Nice to meet you too.|You are welcome.|Never mind.
    "What do you do?" hỏi về:|nghề nghiệp|việc đang làm lúc này|sức khỏe
  `),
  talk('t-class', 'start', 'Khi chưa hiểu & xin giúp', `
    Sorry, I don't understand.|Xin lỗi, tôi không hiểu.
    Could you say that again, please?|Bạn nói lại được không?
    Could you speak more slowly?|Bạn nói chậm hơn được không?
    What does this word mean?|Từ này nghĩa là gì?
    How do you say this in English?|Cái này tiếng Anh nói sao?
    Can you help me?|Bạn giúp tôi được không?
    Excuse me.|Xin phép, xin hỏi.
    Thank you very much. – You're welcome.|Cảm ơn nhiều. – Không có gì.
  `, `
    Bạn không nghe rõ, bạn nói:|Sorry, could you repeat that?|Repeat!|What you say?
    "Thank you." – Đáp:|You’re welcome.|Yes, please.|Excuse me.
  `),
  talk('t-shop', 'a1', 'Mua sắm', `
    How much is this?|Cái này giá bao nhiêu?
    Can I try it on?|Tôi mặc thử được không?
    Do you have this in a bigger size?|Có cỡ lớn hơn không?
    I'm just looking, thanks.|Tôi chỉ xem thôi, cảm ơn.
    I'll take it.|Tôi lấy cái này.
    Can I pay by card?|Tôi trả bằng thẻ được không?
    Here's your change.|Tiền thừa của bạn đây.
    Could I have a refund?|Tôi được hoàn tiền không?
  `, `
    Nhân viên hỏi "Can I help you?" khi bạn chỉ muốn xem:|I’m just looking, thanks.|No help.|I don’t help.
    Muốn mặc thử:|Can I try it on?|Can I wear it out?|Can I test it up?
  `),
  talk('t-restaurant', 'a1', 'Nhà hàng & quán cà phê', `
    A table for two, please.|Cho bàn hai người.
    Could I see the menu?|Cho tôi xem thực đơn.
    I'd like a coffee, please.|Cho tôi một cà phê.
    What do you recommend?|Bạn gợi ý món nào?
    I'm allergic to peanuts.|Tôi dị ứng lạc.
    Anything to drink?|Anh chị uống gì?
    Could we have the bill, please?|Cho xin hóa đơn.
    Keep the change.|Không cần trả lại tiền thừa.
  `, `
    Cách gọi món lịch sự:|I’d like the soup, please.|Give me soup.|I want soup now.
    "Could we have the bill?" dùng khi:|muốn thanh toán|muốn đặt bàn|muốn đổi món
  `),
  talk('t-direction', 'a2', 'Hỏi & chỉ đường', `
    Excuse me, how do I get to the station?|Cho hỏi đến nhà ga đi thế nào?
    Go straight on.|Đi thẳng.
    Turn left at the corner.|Rẽ trái ở góc đường.
    It's opposite the bank.|Nó đối diện ngân hàng.
    It's about a ten-minute walk.|Đi bộ khoảng mười phút.
    You can't miss it.|Bạn sẽ thấy ngay.
    Is it far from here?|Chỗ đó xa không?
    Take the second on the right.|Rẽ phải ở ngã thứ hai.
  `, `
    "You can’t miss it" nghĩa là:|rất dễ thấy|bạn không được nhớ nó|đừng bỏ lỡ chuyến xe
    Hỏi đường lịch sự:|Excuse me, could you tell me the way to the museum?|Where museum?|Tell me museum.
  `),
  talk('t-phone', 'a2', 'Điện thoại & hẹn lịch', `
    May I speak to Mr Brown?|Tôi xin gặp ông Brown.
    Who's calling, please?|Xin hỏi ai gọi ạ?
    Hold on a moment, please.|Vui lòng giữ máy.
    Can I take a message?|Tôi nhận lời nhắn được không?
    I'll call you back.|Tôi sẽ gọi lại.
    Are you free on Friday?|Thứ Sáu bạn rảnh không?
    Can we make it another day?|Mình đổi sang hôm khác được không?
    That works for me.|Lịch đó ổn với tôi.
  `, `
    "Hold on" qua điện thoại nghĩa là:|chờ máy|cúp máy|gọi lại
    Người cần gặp đi vắng, bạn hỏi:|Can I take a message?|Can I give a massage?|Can I get a word?
  `),
  talk('t-suggest', 'a2', 'Mời, gợi ý, xin lỗi', `
    Would you like to join us?|Bạn tham gia cùng nhé?
    Why don't we go to the cinema?|Sao mình không đi xem phim?
    How about meeting at six?|Sáu giờ gặp nhé?
    That sounds great!|Nghe hay đấy!
    I'd love to, but I'm busy.|Tôi muốn lắm nhưng bận rồi.
    I'm really sorry for being late.|Xin lỗi vì đến muộn.
    Never mind. / Don't worry.|Không sao đâu.
    Would you mind helping me?|Bạn phiền giúp tôi được không?
  `, `
    "How about ___ for a walk?"|going|go|to go
    "Why don’t we ___ pizza?"|order|ordering|to order
    Từ chối lịch sự:|I’d love to, but I can’t.|No, I don’t want.|Never.
  `),
  talk('t-opinion', 'b1', 'Nêu ý kiến, đồng ý, phản đối', `
    In my opinion, it's a good idea.|Theo tôi, đó là ý hay.
    As far as I'm concerned, health comes first.|Với tôi, sức khỏe là trên hết.
    I totally agree with you.|Tôi hoàn toàn đồng ý.
    I see your point, but I disagree.|Tôi hiểu ý bạn nhưng không đồng ý.
    It depends on the situation.|Còn tùy tình huống.
    What do you think about it?|Bạn nghĩ sao?
    Personally, I'd prefer to stay.|Cá nhân tôi muốn ở lại.
    That's a good point.|Ý đó hay.
  `, `
    Phản đối mà vẫn lịch sự:|I see what you mean, but…|You’re wrong.|No way, stupid idea.
    "It depends" nghĩa là:|còn tùy|tôi phụ thuộc|chắc chắn rồi
  `),
  talk('t-describe', 'b1', 'Mô tả tranh (Speaking part 2–3)', `
    In this picture, I can see a family.|Trong tranh tôi thấy một gia đình.
    In the foreground, there is a table.|Ở tiền cảnh có một cái bàn.
    In the background, there are some trees.|Ở hậu cảnh có vài cái cây.
    On the left-hand side, a man is reading.|Bên trái, một người đàn ông đang đọc.
    It looks like they are on holiday.|Có vẻ họ đang đi nghỉ.
    They seem to be enjoying themselves.|Họ có vẻ đang rất vui.
    Both pictures show people working.|Cả hai tranh đều có người làm việc.
    The main difference is the place.|Khác biệt chính là địa điểm.
  `, `
    Mô tả người trong tranh đang làm gì dùng thì:|hiện tại tiếp diễn|quá khứ đơn|tương lai đơn
    "___ the background, there is a mountain."|In|On|At
    So sánh hai tranh:|The first picture is busier than the second.|The first picture is more busy as the second.|The first picture busier second.
  `)
]

export const WRITING: Lesson[] = [
  {
    id: 'w-forms', stage: 'a2', cat: 'writing', title: 'Điền form & câu ngắn (Writing part 1–2)', minutes: 15,
    notes: [
      '**Part 1**: trả lời 1–5 từ, không cần câu đầy đủ: "What do you do at weekends?" → *Play football*.',
      '**Part 2**: viết 20–30 từ về bản thân, 2–3 câu đúng, có **because / and / but**.',
      'Mẫu: I joined this club because I love reading. I usually read novels at night, and I want to meet new friends.',
      'Soát lỗi: viết hoa đầu câu, chữ **I**, dấu chấm, động từ ngôi ba có **-s**.'
    ],
    choices: choices(`
      Part 1 hỏi "What is your favourite food?", trả lời phù hợp:|Chicken rice.|My favourite food is something that I have loved since I was a very small child.|Yes, I do.
      Câu viết đúng:|I enjoy swimming because it is relaxing.|i enjoy swim because relaxing.|I am enjoy swimming because is relax.
    `)
  },
  {
    id: 'w-chat', stage: 'b1', cat: 'writing', title: 'Chat nhóm (Writing part 3)', minutes: 15,
    notes: [
      'Ba câu hỏi từ thành viên câu lạc bộ, mỗi câu trả lời **30–40 từ**.',
      'Công thức: **Phản hồi** (Great question!) → **Trả lời** → **Lý do/ví dụ** → **Hỏi lại** (What about you?).',
      'Giọng thân mật, được dùng viết tắt (I’m, don’t).'
    ],
    examples: [['Great question! I usually go cycling at weekends because it helps me relax after a busy week. Last Sunday I rode around the lake. What about you?', 'Mẫu 33 từ']],
    choices: choices(`
      Mở đầu phù hợp trong chat câu lạc bộ:|Hi Tom, that’s a great question!|Dear Sir or Madam,|To whom it may concern,
      Độ dài mục tiêu mỗi câu trả lời Part 3:|30–40 từ|5 từ|120–150 từ
    `)
  },
  {
    id: 'w-email', stage: 'b1', cat: 'writing', title: 'Email thân mật & trang trọng (Writing part 4)', minutes: 25,
    notes: [
      'Cùng một thông báo, viết **2 email**: cho bạn **40–50 từ**, cho quản lý **120–150 từ**.',
      'Thân mật: Hi Sam, · Guess what? · How about…? · See you, ',
      'Trang trọng: Dear Sir or Madam, · I am writing to express… · I would like to suggest… · I look forward to hearing from you. · Yours faithfully,',
      'Bố cục thư trang trọng: **lý do viết → cảm nhận/vấn đề → đề xuất (2 ý) → kết**.',
      'Trang trọng: **không viết tắt**, không dùng "!!", ưu tiên bị động và could/would.'
    ],
    mistakes: [['I want you to give money back.', 'I would be grateful if you could refund the fee.'], ['It’s really bad!!', 'I am rather disappointed with this decision.']],
    choices: choices(`
      Câu hợp với thư trang trọng:|I am writing to express my concern.|Guess what? I’m so mad!|Hey, what’s up?
      Kết thư bắt đầu bằng "Dear Sir or Madam":|Yours faithfully,|Love,|Cheers,
      Đề xuất trang trọng:|I would like to suggest an alternative date.|Why not change the date, OK?|Change the date.
      Đề xuất thân mật:|How about going another day?|I would be grateful if you could reschedule.|I hereby propose a new date.
    `),
    orders: ['I look forward to hearing from you.', 'I am writing to complain about the new fee.']
  },
  {
    id: 'w-paraphrase', stage: 'b2', cat: 'writing', title: 'Diễn đạt lại (paraphrase) & nâng từ', minutes: 20,
    notes: [
      'Aptis đọc và nghe hiếm khi lặp nguyên từ: câu hỏi **diễn đạt lại** ý trong bài.',
      '3 cách: **đổi từ đồng nghĩa**, **đổi loại từ** (decide → make a decision), **đổi cấu trúc** (chủ động → bị động).',
      'Nâng từ: very big → **enormous**; very tired → **exhausted**; a lot of → **a wide range of**; think → **believe**.'
    ],
    choices: choices(`
      "The museum is free." gần nghĩa nhất:|You do not have to pay to enter.|The museum is empty.|The museum is open all day.
      "She rarely eats out." gần nghĩa:|She hardly ever goes to restaurants.|She often eats outside.|She never eats.
      "very hungry" =|starving|furious|freezing
      "very small" =|tiny|vast|shallow
      "Prices went up sharply." =|There was a dramatic rise in prices.|Prices were slightly lower.|Prices stayed the same.
    `)
  },
  {
    id: 'w-argue', stage: 'b2', cat: 'writing', title: 'Lập luận & bài nói dài (Speaking part 4)', minutes: 25,
    notes: [
      'Có **1 phút chuẩn bị, 2 phút nói** cho 3 câu hỏi: chia khoảng 40 giây mỗi câu.',
      'Ghi nháp **từ khóa**, không viết cả câu.',
      'Khung: **trải nghiệm** (I remember when…) → **cảm xúc** (I felt…) → **ý kiến chung** (In general, I believe… because… For example…).'
    ],
    examples: [['I remember when I gave my first presentation. At first I was extremely nervous, but after a few minutes I started to relax.', 'Kể trải nghiệm'], ['In general, I believe that facing new challenges helps people grow, since it builds confidence.', 'Nêu quan điểm']],
    choices: choices(`
      Trong 1 phút chuẩn bị nên:|ghi từ khóa cho cả 3 câu|viết nguyên bài rồi đọc|chỉ chuẩn bị câu 1
      Dẫn ví dụ:|For instance,|Therefore,|Nevertheless,
    `)
  }
]

export const STRATEGY: Lesson[] = [
  {
    id: 's-overview', stage: 'start', cat: 'exam', title: 'Aptis General là gì? Cấu trúc đề', minutes: 10,
    notes: [
      'Thi trên máy, 5 phần, tổng khoảng 2 giờ 40 phút. Kết quả theo khung CEFR cho từng kỹ năng.',
      '**Core – Ngữ pháp & Từ vựng**: 50 câu / 25 phút.',
      '**Reading**: 25 câu / 35 phút. **Listening**: 25 câu / 40 phút.',
      '**Writing**: 4 phần / 50 phút. **Speaking**: 4 phần / khoảng 12 phút.',
      'Số liệu tổng hợp từ nguồn công khai; hãy đối chiếu Candidate Guide mới nhất của Hội đồng Anh trước khi thi.'
    ],
    choices: choices(`
      Phần Core có bao nhiêu câu?|50|25|100
      Phần Speaking kéo dài khoảng:|12 phút|40 phút|2 phút
    `)
  },
  {
    id: 's-core', stage: 'a2', cat: 'exam', title: 'Mẹo làm Core', minutes: 10,
    notes: [
      'Trung bình **30 giây/câu**: không chắc thì chọn rồi đi tiếp, không bỏ trống.',
      'Ngữ pháp: nhìn **dấu hiệu thời gian** và **chủ ngữ** trước khi nhìn đáp án.',
      'Từ vựng gồm dạng **đồng nghĩa, định nghĩa, điền câu, kết hợp từ (collocation)**: học từ theo cặp.'
    ],
    choices: choices(`
      Gặp câu quá khó trong Core nên:|chọn đáp án khả dĩ nhất rồi đi tiếp|dừng 3 phút để nghĩ|bỏ trống
    `)
  },
  {
    id: 's-reading', stage: 'b1', cat: 'exam', title: 'Mẹo làm Reading', minutes: 15,
    notes: [
      '**Part 1** chọn từ điền câu: đọc cả câu trước và sau.',
      '**Part 2** sắp xếp câu: tìm câu mở đầu, lần theo **đại từ (he, this)**, mốc thời gian, từ nối.',
      '**Part 3** ghép ý kiến: đọc 7 nhận định trước, gạch từ khóa, tìm **ý được diễn đạt lại**.',
      '**Part 4** ghép tiêu đề: đọc câu đầu và cuối đoạn; tiêu đề tóm **cả đoạn**, không chỉ một chi tiết.',
      'Chia giờ gợi ý: 5 – 7 – 10 – 13 phút.'
    ],
    choices: choices(`
      Part 2: câu bắt đầu bằng "After that" thường:|không phải câu đầu tiên|là câu mở đầu|là tiêu đề
      Part 4: tiêu đề đúng là tiêu đề:|tóm được ý chính cả đoạn|có từ giống y trong đoạn|dài nhất
    `)
  },
  {
    id: 's-listening', stage: 'b1', cat: 'exam', title: 'Mẹo làm Listening', minutes: 10,
    notes: [
      'Mỗi đoạn được nghe **tối đa 2 lần**: lần 1 chọn, lần 2 kiểm tra.',
      '**Đọc câu hỏi trước** khi bấm nghe.',
      'Coi chừng bẫy: người nói đưa một đáp án rồi **đổi ý** (…but actually…).',
      'Part 2–4 hỏi **thái độ, ý kiến**: chú ý I suppose, to be honest, I doubt.'
    ],
    choices: choices(`
      "I wanted to take the bus, but in the end I walked." Người nói đã:|đi bộ|đi xe buýt|không đi đâu
    `)
  },
  {
    id: 's-speaking', stage: 'b1', cat: 'exam', title: 'Mẹo làm Speaking', minutes: 10,
    notes: [
      '**Part 1**: 3 câu cá nhân, 30 giây/câu: trả lời + lý do + ví dụ.',
      '**Part 2**: tả 1 ảnh rồi 2 câu hỏi, 45 giây/câu. **Part 3**: so sánh 2 ảnh rồi 2 câu hỏi, 45 giây/câu.',
      '**Part 4**: chủ đề trừu tượng, 3 câu, chuẩn bị 1 phút, nói 2 phút.',
      'Nói liên tục; sai thì sửa nhanh (I mean…). Câu giờ: Well, let me think…'
    ],
    choices: choices(`
      Bí từ khi đang nói nên:|diễn đạt bằng cách khác rồi nói tiếp|im lặng|nói tiếng Việt
    `)
  }
]
