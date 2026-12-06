import { choices, fills, rows, type Lesson } from './types'

export const FOUNDATION: Lesson[] = [
  {
    id: 'alphabet', stage: 'start', cat: 'basic', title: 'Bảng chữ cái (26 chữ)', minutes: 20, rowQuiz: 'letters',
    notes: [
      'Bấm vào từng chữ để nghe, đọc to theo 3 lần. Phiên âm trong ô là **tên chữ cái**, dùng khi đánh vần tên, email.',
      '5 nguyên âm: **A E I O U**. 21 chữ còn lại là phụ âm.',
      'Dễ nhầm: **A /eɪ/ – E /iː/ – I /aɪ/**; **G /dʒiː/ – J /dʒeɪ/**; **M – N**; **B – P – V**.'
    ],
    rows: rows(`
      A a|A|/eɪ/
      B b|B|/biː/
      C c|C|/siː/
      D d|D|/diː/
      E e|E|/iː/
      F f|F|/ef/
      G g|G|/dʒiː/
      H h|H|/eɪtʃ/
      I i|I|/aɪ/
      J j|J|/dʒeɪ/
      K k|K|/keɪ/
      L l|L|/el/
      M m|M|/em/
      N n|N|/en/
      O o|O|/əʊ/
      P p|P|/piː/
      Q q|Q|/kjuː/
      R r|R|/ɑː/
      S s|S|/es/
      T t|T|/tiː/
      U u|U|/juː/
      V v|V|/viː/
      W w|W|/ˈdʌbljuː/
      X x|X|/eks/
      Y y|Y|/waɪ/
      Z z|Z|/zed/ (Mỹ: /ziː/)
    `),
    examples: [['How do you spell your name?', 'Bạn đánh vần tên thế nào?'], ['It’s H-O-A-N-G.', 'Là H-O-A-N-G.'], ['@ is "at", . is "dot"', 'Đọc email: @ = at, . = dot']],
    choices: choices(`
      Chữ nào đọc là /dʒeɪ/?|J|G|Z
      Chữ nào đọc là /aɪ/?|I|A|E
      Khi đọc email, ký hiệu "@" đọc là:|at|a|and
      Chữ nào là nguyên âm?|U|W|Y
    `)
  },
  {
    id: 'sounds', stage: 'start', cat: 'basic', title: 'Phát âm: âm khó, đuôi -s và -ed', minutes: 20, rowQuiz: 'pairs',
    notes: [
      'Nguyên âm dài/ngắn đổi nghĩa từ: **ship /ɪ/** (tàu) – **sheep /iː/** (cừu).',
      'Đuôi **-s/-es**: /s/ sau p, t, k, f (cats); /ɪz/ sau s, z, sh, ch, ge (watches); còn lại /z/ (dogs).',
      'Đuôi **-ed**: /ɪd/ sau t, d (wanted); /t/ sau p, k, f, s, sh, ch (worked); còn lại /d/ (played).',
      'Đừng nuốt **âm cuối**: nice – night – nine nghe khác nhau chỉ ở âm cuối.'
    ],
    rows: rows(`
      ship / sheep|ship. sheep.|/ɪ/ ngắn – /iː/ dài
      full / fool|full. fool.|/ʊ/ ngắn – /uː/ dài
      cat / cut|cat. cut.|/æ/ – /ʌ/
      think / sink|think. sink.|/θ/ (đặt lưỡi giữa răng) – /s/
      they / day|they. day.|/ð/ – /d/
      cats|cats|-s đọc /s/
      dogs|dogs|-s đọc /z/
      watches|watches|-es đọc /ɪz/
      worked|worked|-ed đọc /t/
      played|played|-ed đọc /d/
      wanted|wanted|-ed đọc /ɪd/
    `),
    choices: choices(`
      Đuôi -ed trong "needed" đọc là:|/ɪd/|/t/|/d/|Sau t, d đọc /ɪd/.
      Đuôi -ed trong "stopped" đọc là:|/t/|/d/|/ɪd/|Sau p đọc /t/.
      Đuôi -ed trong "opened" đọc là:|/d/|/t/|/ɪd/
      Đuôi -s trong "books" đọc là:|/s/|/z/|/ɪz/|Sau k đọc /s/.
      Đuôi -es trong "buses" đọc là:|/ɪz/|/s/|/z/
      Đuôi -s trong "pens" đọc là:|/z/|/s/|/ɪz/
    `)
  },
  {
    id: 'numbers', stage: 'start', cat: 'basic', title: 'Số đếm: 0 → 1.000.000', minutes: 25, rowQuiz: 'numbers',
    notes: [
      '13–19 đuôi **-teen** (nhấn cuối: thir**TEEN**); 30–90 đuôi **-ty** (nhấn đầu: **THIR**ty).',
      '21 = twenty-one (có gạch nối). 345 = three hundred **and** forty-five.',
      '**hundred, thousand, million** không thêm s khi có số cụ thể: two hundred (không phải two hundreds).',
      'Số điện thoại đọc từng chữ số; 0 đọc "oh" hoặc "zero". 55 = double five.'
    ],
    rows: rows(`
      0|zero|
      1|one|
      2|two|
      3|three|
      4|four|
      5|five|
      6|six|
      7|seven|
      8|eight|
      9|nine|
      10|ten|
      11|eleven|
      12|twelve|
      13|thirteen|
      14|fourteen|
      15|fifteen|
      16|sixteen|
      17|seventeen|
      18|eighteen|
      19|nineteen|
      20|twenty|
      30|thirty|
      40|forty|
      50|fifty|
      60|sixty|
      70|seventy|
      80|eighty|
      90|ninety|
      100|one hundred|
      256|two hundred and fifty-six|
      1,000|one thousand|
      2,026|two thousand and twenty-six|
      1,000,000|one million|
    `),
    choices: choices(`
      40 viết đúng là:|forty|fourty|fourteen|forty không có chữ u.
      Câu nào đúng?|three hundred people|three hundreds people|three hundred of people
      Số 118 đọc là:|one hundred and eighteen|one hundred and eighty|eleven eight
    `),
    fills: fills(`
      Viết số 12 thành chữ:=twelve
      Viết số 15 thành chữ:=fifteen
      Viết số 80 thành chữ:=eighty
      Viết số 21 thành chữ:=twenty-one|twenty one
    `)
  },
  {
    id: 'ordinals', stage: 'start', cat: 'basic', title: 'Số thứ tự: 1st → 100th', minutes: 15, rowQuiz: 'numbers',
    notes: [
      'Thường thêm **-th**: four → fourth. Ngoại lệ: **first, second, third, fifth, eighth, ninth, twelfth**.',
      'Số chục: twenty → **twentieth**. Số ghép chỉ đổi số cuối: **twenty-first**.',
      'Dùng cho ngày tháng, tầng nhà, thứ hạng: the **third** floor, **May 5th** (the fifth of May).'
    ],
    rows: rows(`
      1st|first|
      2nd|second|
      3rd|third|
      4th|fourth|
      5th|fifth|
      6th|sixth|
      7th|seventh|
      8th|eighth|
      9th|ninth|
      10th|tenth|
      11th|eleventh|
      12th|twelfth|
      13th|thirteenth|
      20th|twentieth|
      21st|twenty-first|
      22nd|twenty-second|
      23rd|twenty-third|
      30th|thirtieth|
      31st|thirty-first|
      100th|one hundredth|
    `),
    choices: choices(`
      Viết tắt đúng của "twenty-second":|22nd|22th|22rd
      Viết đúng của 5th:|fifth|fiveth|fith
      Câu đúng:|My office is on the third floor.|My office is on the three floor.|My office is in third floor.
    `)
  },
  {
    id: 'calendar', stage: 'start', cat: 'basic', title: 'Thứ, tháng, mùa, ngày tháng', minutes: 25, rowQuiz: 'pairs',
    notes: [
      'Thứ và tháng **luôn viết hoa**.',
      '**on** + thứ/ngày (on Monday, on 5 May); **in** + tháng/năm/mùa (in May, in 2026, in summer); **at** + giờ.',
      'Ngày: "5 May" đọc là **the fifth of May**; "May 5" đọc **May the fifth**.',
      'Năm: 1999 = nineteen ninety-nine; 2005 = two thousand and five; 2026 = twenty twenty-six.'
    ],
    rows: rows(`
      Monday|Monday|Thứ Hai
      Tuesday|Tuesday|Thứ Ba
      Wednesday|Wednesday|Thứ Tư
      Thursday|Thursday|Thứ Năm
      Friday|Friday|Thứ Sáu
      Saturday|Saturday|Thứ Bảy
      Sunday|Sunday|Chủ Nhật
      January|January|Tháng 1
      February|February|Tháng 2
      March|March|Tháng 3
      April|April|Tháng 4
      May|May|Tháng 5
      June|June|Tháng 6
      July|July|Tháng 7
      August|August|Tháng 8
      September|September|Tháng 9
      October|October|Tháng 10
      November|November|Tháng 11
      December|December|Tháng 12
      spring|spring|mùa xuân 🌸
      summer|summer|mùa hè ☀️
      autumn|autumn|mùa thu 🍂
      winter|winter|mùa đông ❄️
      yesterday|yesterday|hôm qua
      tomorrow|tomorrow|ngày mai
      the day after tomorrow|the day after tomorrow|ngày kia
      weekend|weekend|cuối tuần
    `),
    choices: choices(`
      I was born ___ 2001.|in|on|at|in + năm
      The meeting is ___ Friday.|on|in|at|on + thứ
      We often travel ___ summer.|in|on|at
      The class starts ___ 8 o’clock.|at|on|in
      What day comes after Tuesday?|Wednesday|Thursday|Monday
    `),
    orders: ['My birthday is on the third of June.', 'What is the date today?']
  },
  {
    id: 'time', stage: 'start', cat: 'basic', title: 'Giờ và giá tiền', minutes: 20, rowQuiz: 'pairs',
    notes: [
      'Cách dễ: đọc **giờ + phút**: 7:15 = seven fifteen.',
      'Cách truyền thống: **past** (phút 1–30), **to** (phút 31–59): 7:45 = quarter **to** eight.',
      '**quarter** = 15 phút, **half past** = rưỡi, **o’clock** = giờ đúng.',
      'Giá: £4.50 = four pounds fifty; $12 = twelve dollars. Hỏi: **How much is it?**'
    ],
    rows: rows(`
      7:00 🕖|It's seven o'clock|7 giờ đúng
      7:15|It's quarter past seven|7 giờ 15
      7:30 🕢|It's half past seven|7 giờ rưỡi
      7:45|It's quarter to eight|8 giờ kém 15
      7:10|It's ten past seven|7 giờ 10
      7:50|It's ten to eight|8 giờ kém 10
      12:00 trưa|It's midday|giữa trưa
      0:00|It's midnight|nửa đêm
      £4.50|four pounds fifty|4 bảng 50
      $12.99|twelve dollars ninety-nine|12 đô 99
    `),
    choices: choices(`
      9:30 là:|half past nine|half to nine|nine and half past
      5:45 là:|quarter to six|quarter past five to|quarter to five
      3:20 là:|twenty past three|twenty to three|three past twenty
      Hỏi giá một món đồ:|How much is it?|How many is it?|How price is it?
      Hỏi giờ lịch sự:|Could you tell me the time, please?|What hour is it now you?|How time is it?
    `)
  }
]
