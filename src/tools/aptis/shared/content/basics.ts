/** The most basic material, hand-written: everyday numbers, pronouns, prepositions, colours, water, weather, verbs, phonetics. */
import { choices, rows, type Lesson } from './types'

export const BASICS: Lesson[] = [
  {
    id: 'ipa', stage: 'start', cat: 'basic', title: 'Đọc phiên âm (IPA)', minutes: 20, rowQuiz: 'pairs',
    notes: [
      'Phiên âm cho biết từ đọc thế nào, viết giữa hai gạch chéo: **/siː/**.',
      'Dấu **ː** là âm kéo dài. Dấu **ˈ** đứng trước âm tiết được nhấn.',
      'Bảng này theo giọng Anh-Anh. Kho 3000 từ ghi giọng Mỹ, khác vài ký hiệu (ví dụ /oʊ/ thay cho /əʊ/).'
    ],
    rows: rows(`
      /iː/ see|see|i dài
      /ɪ/ sit|sit|i ngắn
      /e/ bed|bed|e
      /æ/ cat|cat|a bẹt, miệng mở rộng
      /ɑː/ car|car|a dài
      /ɔː/ door|door|o dài
      /ʊ/ book|book|u ngắn
      /uː/ food|food|u dài
      /ʌ/ cup|cup|á ngắn
      /ɜː/ bird|bird|ơ dài
      /eɪ/ day|day|ây
      /aɪ/ my|my|ai
      /əʊ/ go|go|âu
      /aʊ/ now|now|ao
      /θ/ think|think|th không rung, lưỡi giữa răng
      /ð/ this|this|th có rung
      /ʃ/ she|she|s nặng, tròn môi
      /tʃ/ chair|chair|ch bật hơi
      /dʒ/ job|job|j, bật và rung
      /ŋ/ sing|sing|ng cuối từ
    `),
    choices: choices(`
      Ký hiệu của âm đầu trong "think" là:|/θ/|/t/|/ð/
      Ký hiệu của âm đầu trong "she" là:|/ʃ/|/s/|/tʃ/
      Dấu ː trong /siː/ nghĩa là:|đọc kéo dài|nhấn mạnh|không đọc
      Từ nào có âm /æ/?|cat|cut|car
    `)
  },
  {
    id: 'num-life', stage: 'start', cat: 'basic', title: 'Đọc số điện thoại, số phòng, năm', minutes: 15, rowQuiz: 'numbers',
    notes: [
      'Số điện thoại đọc **từng chữ số**; số 0 đọc là **oh** hoặc **zero**.',
      'Hai số giống nhau liền nhau có thể đọc **double**: 55 = double five.',
      'Năm thường tách đôi: 1990 = **nineteen ninety**. Từ 2000 đến 2009: **two thousand and** …',
      'Email: @ đọc là **at**, dấu chấm đọc là **dot**.'
    ],
    rows: rows(`
      0912 345 678|oh nine one two, three four five, six seven eight
      0905 117 733|oh nine oh five, double one seven, seven double three
      Room 304|room three oh four
      Bus 52|bus fifty-two
      1905|nineteen oh five
      1990|nineteen ninety
      2008|two thousand and eight
      2015|twenty fifteen
      2026|twenty twenty-six
    `),
    examples: [['What’s your phone number?', 'Số điện thoại của bạn là gì?'], ['My email is lan dot tran at mail dot com.', 'Email của tôi là lan.tran@mail.com.'], ['I was born in nineteen ninety-eight.', 'Tôi sinh năm 1998.']],
    choices: choices(`
      Số 0 trong số điện thoại thường đọc là:|oh|nought point|nothing
      "double three" là:|33|23|3 nhân 2
      Năm 2005 đọc là:|two thousand and five|twenty hundred five|two zero zero five years
      Trong email, dấu chấm đọc là:|dot|point|stop
    `)
  },
  {
    id: 'num-parts', stage: 'start', cat: 'basic', title: 'Số lẻ, phân số, phần trăm, đơn vị', minutes: 15, rowQuiz: 'numbers',
    notes: [
      'Số thập phân dùng **point**, đọc từng chữ số phía sau: 3.14 = three point one four.',
      'Phân số: 1/2 = **a half**, 1/4 = **a quarter**, 2/3 = **two thirds**.',
      'Dấu phẩy ngăn hàng nghìn: 1,500 = one thousand five hundred.'
    ],
    rows: rows(`
      3.5|three point five
      0.25|zero point two five
      1/2|a half
      1/4|a quarter
      2/3|two thirds
      50%|fifty percent
      100%|one hundred percent
      25°C|twenty-five degrees Celsius
      5 km|five kilometres
      2 kg|two kilos
      1,500|one thousand five hundred
    `),
    choices: choices(`
      4.7 đọc là:|four point seven|four comma seven|four dot seven
      3/4 đọc là:|three quarters|three four|third of four
      20% đọc là:|twenty percent|twenty per hundreds|percent twenty
      "half an hour" là:|30 phút|nửa ngày|90 phút
    `)
  },
  {
    id: 'pronouns', stage: 'start', cat: 'basic', title: 'Đại từ: I, me, my…', minutes: 15, rowQuiz: 'pairs',
    notes: [
      'Mỗi người có ba dạng: **chủ ngữ** (I), **tân ngữ** (me), **sở hữu** (my).',
      'Chủ ngữ đứng trước động từ: **I** like her. Tân ngữ đứng sau: She likes **me**.',
      'Sở hữu đứng trước danh từ: **my** book.'
    ],
    rows: rows(`
      I, me, my|I, me, my|tôi
      you, you, your|you, you, your|bạn
      he, him, his|he, him, his|anh ấy
      she, her, her|she, her, her|cô ấy
      it, it, its|it, it, its|nó
      we, us, our|we, us, our|chúng tôi
      they, them, their|they, them, their|họ
    `),
    choices: choices(`
      ___ am a student.|I|Me|My
      This is ___ phone. (của tôi)|my|me|I
      I know ___. (anh ấy)|him|he|his
      ___ house is big. (của họ)|Their|They|Them
      Can you help ___? (chúng tôi)|us|we|our
    `)
  },
  {
    id: 'colors', stage: 'start', cat: 'basic', title: 'Màu sắc & hình dạng', minutes: 10, rowQuiz: 'pairs',
    notes: ['Màu đứng **trước** danh từ: a **red** car.', 'Hỏi màu: **What colour is it?**'],
    rows: rows(`
      red|red|🔴 đỏ
      blue|blue|🔵 xanh dương
      green|green|🟢 xanh lá
      yellow|yellow|🟡 vàng
      orange|orange|🟠 cam
      purple|purple|🟣 tím
      black|black|⚫ đen
      white|white|⚪ trắng
      brown|brown|🟤 nâu
      pink|pink|🌸 hồng
      grey|grey|🐘 xám
      circle|circle|⭕ hình tròn
      square|square|🟦 hình vuông
      triangle|triangle|🔺 hình tam giác
      rectangle|rectangle|▭ hình chữ nhật
    `),
    choices: choices(`
      Câu nào đúng?|I have a blue bag.|I have a bag blue.|I have blue a bag.
      Hỏi màu của một vật:|What colour is it?|How colour is it?|What is colour it?
      Chuối chín màu:|yellow|purple|grey
    `)
  },
  {
    id: 'preps', stage: 'start', cat: 'basic', title: 'Giới từ chỉ chỗ và thời gian', minutes: 15, rowQuiz: 'pairs',
    notes: [
      'Thời gian: **at** + giờ, **on** + thứ/ngày, **in** + tháng/năm.',
      'Vị trí: **in** ở trong, **on** ở trên bề mặt, **at** tại một điểm.'
    ],
    rows: rows(`
      in the box|in the box|📦 ở trong hộp
      on the table|on the table|ở trên mặt bàn
      under the chair|under the chair|ở dưới ghế
      next to the bank|next to the bank|bên cạnh ngân hàng
      between the shops|between the shops|ở giữa các cửa hàng
      behind the door|behind the door|phía sau cửa
      in front of the house|in front of the house|phía trước nhà
      above the bed|above the bed|phía trên giường (không chạm)
      at seven o'clock|at seven o'clock|lúc 7 giờ
      on Monday|on Monday|vào thứ Hai
      in May|in May|vào tháng Năm
    `),
    choices: choices(`
      The meeting is ___ 9 o’clock.|at|on|in
      My birthday is ___ June.|in|on|at
      I don’t work ___ Sunday.|on|in|at
      The cat is ___ the box. (ở trong)|in|on|at
      The keys are ___ the table. (trên mặt bàn)|on|in|under
    `)
  },
  {
    id: 'countries', stage: 'start', cat: 'basic', title: 'Quốc gia, quốc tịch, ngôn ngữ', minutes: 15, rowQuiz: 'pairs',
    notes: [
      'Hỏi quê: **Where are you from?** — I’m from Vietnam. I’m Vietnamese.',
      'Quốc tịch và ngôn ngữ **luôn viết hoa**.'
    ],
    rows: rows(`
      Vietnam, Vietnamese|Vietnam, Vietnamese|🇻🇳 Việt Nam
      Japan, Japanese|Japan, Japanese|🇯🇵 Nhật Bản
      China, Chinese|China, Chinese|🇨🇳 Trung Quốc
      Korea, Korean|Korea, Korean|🇰🇷 Hàn Quốc
      Thailand, Thai|Thailand, Thai|🇹🇭 Thái Lan
      England, English|England, English|🏴 Anh
      America, American|America, American|🇺🇸 Mỹ
      France, French|France, French|🇫🇷 Pháp
      Germany, German|Germany, German|🇩🇪 Đức
      Australia, Australian|Australia, Australian|🇦🇺 Úc
    `),
    choices: choices(`
      Where are you ___?|from|at|of
      She is from Japan. She is ___.|Japanese|Japan|Japanish
      People in France speak ___.|French|France|Franch
      Câu nào viết đúng?|I speak English.|I speak english.|I speak England.
    `)
  },
  {
    id: 'weather', stage: 'start', cat: 'basic', title: 'Thời tiết', minutes: 10, rowQuiz: 'pairs',
    notes: ['Nói về thời tiết bắt đầu bằng **It’s** …', 'Hỏi: **What’s the weather like?**'],
    rows: rows(`
      It's sunny.|It's sunny.|☀️ trời nắng
      It's rainy.|It's rainy.|🌧️ trời mưa
      It's cloudy.|It's cloudy.|☁️ nhiều mây
      It's windy.|It's windy.|💨 nhiều gió
      It's hot.|It's hot.|🥵 trời nóng
      It's cold.|It's cold.|🥶 trời lạnh
      It's warm.|It's warm.|🌤️ ấm áp
      It's cool.|It's cool.|🍃 mát mẻ
      It's snowing.|It's snowing.|❄️ tuyết đang rơi
      There's a storm.|There's a storm.|⛈️ có bão
    `),
    choices: choices(`
      Hỏi thời tiết:|What’s the weather like?|How is weather like?|What weather like is?
      Take an umbrella. It’s ___.|rainy|sunny|hot
      ___ very cold today.|It’s|There|Its is
    `)
  },
  {
    id: 'verbs', stage: 'start', cat: 'basic', title: '30 động từ cơ bản nhất', minutes: 20, rowQuiz: 'pairs',
    notes: ['Với **he, she, it** thêm -s: He work**s**.', '**do** là làm một việc, **make** là làm ra một thứ.'],
    rows: rows(`
      go|go|đi
      come|come|đến
      eat|eat|ăn
      drink|drink|uống
      sleep|sleep|ngủ
      work|work|làm việc
      study|study|học bài
      read|read|đọc
      write|write|viết
      speak|speak|nói
      listen|listen|lắng nghe
      watch|watch|xem
      buy|buy|mua
      give|give|cho, tặng
      take|take|cầm, lấy
      make|make|làm ra
      do|do|làm (một việc)
      have|have|có
      want|want|muốn
      like|like|thích
      know|know|biết
      think|think|nghĩ
      see|see|nhìn thấy
      get|get|nhận được
      cook|cook|nấu ăn
      play|play|chơi
      walk|walk|đi bộ
      run|run|chạy
      open|open|mở
      close|close|đóng
    `),
    choices: choices(`
      I ___ breakfast at seven.|eat|drink|sleep
      She ___ to work by bus.|goes|go|going
      Can you ___ the window, please?|open|do|make
      I ___ my homework in the evening.|do|make|take
    `)
  },
  {
    id: 'opposites', stage: 'start', cat: 'basic', title: 'Tính từ trái nghĩa', minutes: 10, rowQuiz: 'pairs',
    notes: ['Tính từ đứng sau **to be** (It is big) hoặc trước danh từ (a big house).'],
    rows: rows(`
      big, small|big, small|to – nhỏ
      hot, cold|hot, cold|nóng – lạnh
      new, old|new, old|mới – cũ
      young, old|young, old|trẻ – già
      long, short|long, short|dài – ngắn
      tall, short|tall, short|cao – thấp
      fast, slow|fast, slow|nhanh – chậm
      easy, difficult|easy, difficult|dễ – khó
      cheap, expensive|cheap, expensive|rẻ – đắt
      happy, sad|happy, sad|vui – buồn
      good, bad|good, bad|tốt – xấu
      clean, dirty|clean, dirty|sạch – bẩn
      early, late|early, late|sớm – muộn
      full, empty|full, empty|đầy – rỗng
    `),
    choices: choices(`
      Trái nghĩa của "cheap":|expensive|empty|early
      Trái nghĩa của "difficult":|easy|early|empty
      My grandfather is 80. He is ___.|old|new|young
      The bottle has no water. It is ___.|empty|full|clean
    `)
  }
]
