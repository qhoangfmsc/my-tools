/** Hand-written practice chapters, part 1: spelling, age, dates, time, addresses, introductions, joining sentences. */
import { chapter } from './types'

export const CHAPTERS_A = [
  chapter('c-spell-name', 'start', 'basic', 'Đánh vần tên của bạn', {
    goal: 'Hỏi và đánh vần tên, email, tên đường từng chữ cái.',
    notes: ['Hỏi: **How do you spell your name?**', 'Chữ lặp đọc là **double**: LL = double L.', 'Dễ nhầm: **A / E / I**, **G / J**, **M / N**, **B / P / V**.'],
    words: `
      🔤|letter|chữ cái|"A" is the first letter.
      📝|name|tên|My name is Lan.
      🔡|spell|đánh vần|Can you spell your name?
      👤|first name|tên riêng|My first name is Minh.
      👨‍👩‍👧|surname|họ|My surname is Tran.
      🔠|capital letter|chữ in hoa|Write it in capital letters.
      🔁|repeat|nhắc lại|Can you repeat that, please?
      ✍️|write down|ghi lại|Please write down your name.
      ✅|correct|đúng, chính xác|Yes, that is correct.
      2️⃣|double|gấp đôi (hai chữ giống nhau)|It is double L.
    `,
    frames: `
      My name is ___.|Tên tôi là ___.|Lan=Lan;Minh=Minh;Anna=Anna;Peter=Peter
      How do you spell your ___?|Bạn đánh vần ___ của bạn thế nào?|name=tên;surname=họ;street=tên đường;email=email
      Can you ___ it, please?|Bạn ___ lại được không?|spell=đánh vần;repeat=nhắc;write=viết;say=nói
    `,
    examples: `
      What's your first name?|Tên riêng của bạn là gì?
      It's Hoa, H-O-A.|Là Hoa, H-O-A.
      Is that with one N or two?|Một chữ N hay hai?
      Double N, please.|Hai chữ N nhé.
      Let me spell it for you.|Để tôi đánh vần cho bạn.
    `,
    choices: `
      "How do you spell your name?" – Đáp:|It's M-A-I.|I'm fine, thanks.|I'm from Hue.
      "double T" là:|TT|2T = hai mươi|DT
      Họ của "Anna Brown" là:|Brown|Anna|Mrs
      Không nghe rõ chữ cái, bạn nói:|Sorry, can you repeat that?|Sorry, can you spell me?|Repeat you, please.
      Chữ cái đọc là /dʒeɪ/:|J|G|A
    `,
    fills: `
      How do you ___ your surname?=spell
      My first ___ is Nam.=name
      Can you ___ that, please? (nhắc lại)=repeat
    `,
    orders: ['How do you spell your name?', 'Can you write it down?'],
    listens: `
      L, I, N, H.|Tên được đánh vần là:|Linh|Lien|Ninh
      My surname is Green. G, R, double E, N.|Họ của người nói là:|Green|Gren|Brown
      It's P, A, R, K Street.|Tên đường là:|Park|Bark|Pack
    `,
    reading: ['Hello. My first name is Julia and my surname is Webb. You spell Julia J-U-L-I-A. Webb has a double B at the end.', `
      Tên riêng của người viết:|Julia|Webb|Judy
      Họ được đánh vần:|W-E-B-B|W-E-B|V-E-B-B
      Chữ nào được viết hai lần trong họ?|B|E|W
    `],
    talk: `
      What's your name?|My name is Lan.
      How do you spell it?|It's L, A, N.
      What's your surname, and how do you spell it?|My surname is Tran. T, R, A, N.
    `,
    writing: ['Viết 3–4 câu giới thiệu tên riêng, họ và cách đánh vần tên bạn.', 15, 40, 'My first name is Minh. My surname is Le. You spell Minh M-I-N-H. My friends call me Mi.']
  }),

  chapter('c-spell-words', 'start', 'basic', 'Đánh vần từ thông dụng', {
    goal: 'Nhìn, nghe và viết đúng chính tả những từ gặp hằng ngày.',
    notes: ['Đọc từ, đánh vần, rồi đọc lại: **book — B, O, O, K — book**.', 'Chữ câm: k trong **know**, w trong **write**.', '**ee / ea** thường đọc /iː/: see, tea.'],
    words: `
      📖|book|quyển sách|This is my book.
      🏠|house|ngôi nhà|Our house is small.
      🏫|school|trường học|I walk to school.
      💧|water|nước|I drink water every day.
      👫|friend|bạn bè|She is my best friend.
      👪|family|gia đình|I love my family.
      🌅|morning|buổi sáng|I run in the morning.
      ❓|question|câu hỏi|I have a question.
      💡|answer|câu trả lời|Your answer is right.
      🪟|window|cửa sổ|Please open the window.
      📱|phone|điện thoại|My phone is new.
      🍎|apple|quả táo|I eat an apple.
    `,
    frames: `
      How do you spell "___"?|Từ "___" đánh vần thế nào?|friend=friend;school=school;family=family;question=question
      This is my ___.|Đây là ___ của tôi.|book=quyển sách;house=ngôi nhà;phone=điện thoại;family=gia đình
      I can't find the ___.|Tôi không tìm thấy ___.|book=quyển sách;phone=điện thoại;answer=câu trả lời;window=cửa sổ
    `,
    examples: `
      Friend is spelled F-R-I-E-N-D.|Friend đánh vần là F-R-I-E-N-D.
      The word "write" starts with a silent W.|Từ "write" mở đầu bằng chữ W câm.
      Is this spelling right?|Viết thế này đúng chính tả chưa?
      There is a mistake in this word.|Từ này có một lỗi.
    `,
    choices: `
      Từ viết đúng:|friend|freind|frend
      Từ viết đúng:|school|scool|shcool
      Từ viết đúng:|question|qestion|questoin
      Từ viết đúng:|family|famly|familly
      Từ viết đúng:|morning|moning|morningue
      Từ có chữ K câm:|know|book|park
    `,
    fills: `
      W-A-T-E-R spells ___.=water
      quyển sách: b__k (viết cả từ)=book
      cửa sổ: win___ (viết cả từ)=window
    `,
    orders: ['How do you spell this word?', 'This is my new phone.'],
    listens: `
      H, O, U, S, E.|Từ được đánh vần là:|house|horse|hose
      A, N, S, W, E, R.|Từ được đánh vần là:|answer|anser|enter
      F, R, I, E, N, D.|Từ được đánh vần là:|friend|find|fried
    `,
    reading: ['Today I learn five words: book, house, school, friend and water. "Friend" is difficult for me because the I comes before the E.', `
      Người viết học mấy từ?|5|4|6
      Từ nào khó với người viết?|friend|school|water
      Trong "friend", chữ nào đứng trước?|I|E|N
    `],
    talk: `
      What English word is difficult for you?|"Friend" is difficult for me.
      Can you spell your favourite word?|My favourite word is water. W, A, T, E, R.
    `,
    writing: ['Viết 4 câu, mỗi câu dùng một từ: book, school, friend, family.', 16, 45, 'I have a new book. My school is big. My friend is kind. My family is small.']
  }),

  chapter('c-age', 'start', 'basic', 'Tuổi và số lượng', {
    goal: 'Hỏi và nói tuổi, đếm người và đồ vật.',
    notes: ['Hỏi tuổi: **How old are you?** — I’m twenty (years old).', 'Hỏi số lượng: **How many** + danh từ số nhiều.', 'Phân biệt **thirteen** (nhấn sau) và **thirty** (nhấn trước).'],
    words: `
      🎂|age|tuổi|What is your age?
      👶|baby|em bé|The baby is one.
      🧒|child|đứa trẻ|The child is five.
      🧑|teenager|thiếu niên|My brother is a teenager.
      🧓|old|già, ... tuổi|He is ten years old.
      🌱|young|trẻ|My teacher is young.
      🔢|number|con số|Seven is my number.
      👥|people|người (số nhiều)|There are five people.
      📅|year|năm, tuổi|She is one year older.
      🎉|birthday|sinh nhật|Today is my birthday.
    `,
    frames: `
      I am ___ years old.|Tôi ___ tuổi.|eighteen=mười tám;twenty=hai mươi;twenty-five=hai mươi lăm;thirty=ba mươi
      There are ___ people in my family.|Gia đình tôi có ___ người.|three=ba;four=bốn;five=năm;six=sáu
      My sister is ___ years old.|Chị gái tôi ___ tuổi.|thirteen=mười ba;fifteen=mười lăm;nineteen=mười chín;forty=bốn mươi
    `,
    examples: `
      How old are you?|Bạn bao nhiêu tuổi?
      I'm twenty-two.|Tôi hai mươi hai.
      How many brothers do you have?|Bạn có mấy anh em trai?
      I have two brothers.|Tôi có hai anh em trai.
      My father is older than my mother.|Bố tôi lớn tuổi hơn mẹ tôi.
    `,
    choices: `
      "How old are you?" – Đáp:|I'm nineteen.|I'm fine.|I have nineteen.
      ___ people are there in your class?|How many|How much|How old
      30 viết là:|thirty|thirteen|threety
      14 viết là:|fourteen|forty|fourty
      I have two ___.|children|childs|child
    `,
    fills: `
      How ___ are you? I'm ten.=old
      I am twenty ___ old.=years
      How ___ sisters do you have?=many
    `,
    orders: ['How old is your brother?', 'There are four people in my family.'],
    listens: `
      My brother is thirteen.|Em trai người nói bao nhiêu tuổi?|13|30|3
      There are forty students here.|Có bao nhiêu học sinh?|40|14|4
      I'm twenty-one and my sister is sixteen.|Chị/em gái bao nhiêu tuổi?|16|21|60
    `,
    reading: ['I am Hoa. I am nineteen years old. There are four people in my family: my parents, my little brother and me. My brother is eight.', `
      Hoa bao nhiêu tuổi?|19|90|9
      Gia đình Hoa có mấy người?|4|3|5
      Em trai Hoa mấy tuổi?|8|18|4
    `],
    talk: `
      How old are you?|I'm twenty years old.
      How many people are there in your family?|There are four people in my family.
      How old are your parents?|My father is fifty and my mother is forty-eight.
    `,
    writing: ['Viết 4–5 câu về tuổi của bạn và những người trong gia đình.', 20, 50, 'I am twenty years old. There are five people in my family. My father is fifty. My sister is fifteen. She is a student.']
  }),

  chapter('c-date-today', 'start', 'basic', 'Viết và nói ngày hôm nay', {
    goal: 'Nói và viết đủ thứ, ngày, tháng của hôm nay.',
    notes: ['Thứ tự kiểu Anh: **Monday, 5th May**. Kiểu Mỹ: **Monday, May 5th**.', 'Viết thì dùng 1st, 2nd, 3rd, 4th; **đọc** là the first, the second…', 'Hỏi: **What day is it today?** (thứ) · **What’s the date today?** (ngày).'],
    words: `
      📆|today|hôm nay|Today is Monday.
      ⏭️|tomorrow|ngày mai|Tomorrow is Tuesday.
      ⏮️|yesterday|hôm qua|Yesterday was Sunday.
      🗓️|date|ngày (tháng)|What is the date today?
      📅|day|ngày, thứ|What day is it?
      🈷️|month|tháng|May is my favourite month.
      7️⃣|week|tuần|There are seven days in a week.
      🛌|weekend|cuối tuần|I rest at the weekend.
      💼|weekday|ngày trong tuần|I work on weekdays.
      🥇|first|thứ nhất, mùng một|It is the first of June.
    `,
    frames: `
      Today is ___.|Hôm nay là ___.|Monday=thứ Hai;Wednesday=thứ Tư;Friday=thứ Sáu;Sunday=Chủ nhật
      Tomorrow is ___.|Ngày mai là ___.|Tuesday=thứ Ba;Thursday=thứ Năm;Saturday=thứ Bảy;Sunday=Chủ nhật
      It is the ___ of May.|Hôm nay là ___ tháng Năm.|first=mùng một;second=mùng hai;third=mùng ba;tenth=mùng mười;twentieth=ngày hai mươi
    `,
    examples: `
      What day is it today?|Hôm nay là thứ mấy?
      It's Thursday.|Thứ Năm.
      What's the date today?|Hôm nay ngày bao nhiêu?
      It's the sixth of December.|Ngày sáu tháng Mười hai.
      Yesterday was the fifth.|Hôm qua là ngày năm.
    `,
    choices: `
      "What day is it today?" – Đáp:|It's Friday.|It's May.|It's 2026.
      "What's the date?" – Đáp:|It's the third of June.|It's Monday.|It's three o'clock.
      Cách viết đúng:|21st March|21th March|21nd March
      Cách viết đúng:|2nd April|2st April|2rd April
      If today is Monday, yesterday was ___.|Sunday|Tuesday|Saturday
      Câu nào viết đúng?|Today is Tuesday.|Today is tuesday.|today is Tuesday
    `,
    fills: `
      What ___ is it today? It's Monday.=day
      If today is Friday, tomorrow is ___.=Saturday
      It's the 3___ of May. (viết hai chữ còn thiếu)=rd
    `,
    orders: ['What is the date today?', 'Today is the first of June.'],
    listens: `
      Today is Wednesday, the twelfth of March.|Hôm nay là ngày nào?|Thứ Tư, 12/3|Thứ Ba, 12/3|Thứ Tư, 20/3
      Tomorrow is Saturday.|Hôm nay là thứ mấy?|Thứ Sáu|Thứ Bảy|Chủ nhật
      My exam is on the thirtieth of June.|Ngày thi là:|30/6|13/6|3/6
    `,
    reading: ['Dear Tom, today is Monday, the 3rd of May. I start my new job tomorrow. At the weekend I want to visit you. See you on Saturday! Mai', `
      Hôm nay là thứ mấy?|Thứ Hai|Thứ Ba|Thứ Bảy
      Mai bắt đầu việc mới ngày nào?|4/5|3/5|8/5
      Mai muốn gặp Tom khi nào?|Cuối tuần|Ngày mai|Hôm nay
    `],
    talk: `
      What day is it today?|Today is Thursday.
      What's the date today?|It's the sixth of December.
      What do you usually do at the weekend?|I usually meet my friends at the weekend.
    `,
    writing: ['Viết 4 câu: hôm nay thứ mấy, ngày bao nhiêu, hôm qua và ngày mai.', 20, 45, 'Today is Sunday. It is the 6th of December. Yesterday was Saturday. Tomorrow is Monday and I will go to work.'],
    gen: 'date'
  }),

  chapter('c-date-any', 'start', 'basic', 'Ngày bất kỳ: sinh nhật, ngày lễ', {
    goal: 'Nói được ngày sinh và bất kỳ ngày nào trong năm.',
    notes: ['**on** + ngày cụ thể: on 2nd September. **in** + tháng: in September.', 'Hỏi: **When is your birthday?**', 'Ngày 11, 12, 13 dùng **th**: 11th, 12th, 13th.'],
    words: `
      🎂|birthday|sinh nhật|My birthday is in May.
      🎆|New Year|Năm mới|New Year is on 1st January.
      🧧|holiday|ngày lễ, kỳ nghỉ|We have a holiday in April.
      🎄|Christmas|Giáng sinh|Christmas is in December.
      💍|wedding|đám cưới|Their wedding is in June.
      📝|exam|kỳ thi|My exam is on Friday.
      🤝|meeting|cuộc họp|The meeting is on the tenth.
      ⏰|when|khi nào|When is your birthday?
      🎁|party|bữa tiệc|The party is on Saturday.
      🔜|next|tới, kế tiếp|See you next month.
    `,
    frames: `
      My birthday is in ___.|Sinh nhật tôi vào ___.|January=tháng Một;April=tháng Tư;August=tháng Tám;October=tháng Mười
      The party is on the ___ of June.|Bữa tiệc vào ___ tháng Sáu.|fifth=ngày năm;twelfth=ngày mười hai;fifteenth=ngày mười lăm;thirtieth=ngày ba mươi
      The exam is on ___.|Kỳ thi vào ___.|Monday=thứ Hai;Tuesday=thứ Ba;Thursday=thứ Năm;Saturday=thứ Bảy
    `,
    examples: `
      When is your birthday?|Sinh nhật bạn khi nào?
      It's on the ninth of July.|Ngày chín tháng Bảy.
      I was born on 13th January.|Tôi sinh ngày 13 tháng Một.
      Our holiday starts next week.|Kỳ nghỉ của chúng tôi bắt đầu tuần sau.
    `,
    choices: `
      My birthday is ___ August.|in|on|at
      The meeting is ___ 12th May.|on|in|at
      12 đọc theo thứ tự:|twelfth|twelveth|twelves
      Ngày 2/9 là:|the second of September|the ninth of February|the second of November
      "When is the party?" – Đáp:|On Saturday.|At the club.|With my friends.
    `,
    fills: `
      When ___ your birthday?=is
      I was born ___ May. (giới từ)=in
      The test is ___ Friday. (giới từ)=on
    `,
    orders: ['When is your birthday?', 'The party is on Saturday evening.'],
    listens: `
      My birthday is on the fourteenth of February.|Sinh nhật người nói là:|14/2|4/2|14/12
      The wedding is in October.|Đám cưới vào tháng:|10|11|8
      Let's meet on the twenty-second.|Hẹn gặp ngày:|22|12|20
    `,
    reading: ['Party! Come to my birthday party on Saturday, 15th August, at 6 p.m. My birthday is on Friday, but we are all free on Saturday. Please answer before 10th August. Nam', `
      Bữa tiệc vào ngày nào?|15/8|10/8|14/8
      Sinh nhật thật của Nam là thứ mấy?|Thứ Sáu|Thứ Bảy|Chủ nhật
      Phải trả lời trước ngày:|10/8|15/8|6/8
    `],
    talk: `
      When is your birthday?|My birthday is on the fifth of May.
      What is your favourite holiday?|My favourite holiday is New Year.
      What do you do on your birthday?|I eat cake with my family.
    `,
    writing: ['Viết lời mời dự sinh nhật: ngày, giờ, nơi chốn.', 25, 60, 'Dear Linh, my birthday is on Friday, the 5th of May. I have a party at my house at 6 p.m. Please come! Love, Mai'],
    gen: 'date'
  }),

  chapter('c-time-routine', 'start', 'basic', 'Giờ trong một ngày', {
    goal: 'Hỏi giờ và nói mình làm gì lúc mấy giờ.',
    notes: ['Hỏi: **What time is it?** · **What time do you get up?**', '**at** + giờ: at seven o’clock.', '**from … to …**: from eight to five.'],
    words: `
      ⏰|get up|thức dậy|I get up at six.
      🪥|brush my teeth|đánh răng|I brush my teeth twice a day.
      🍳|have breakfast|ăn sáng|I have breakfast at seven.
      🚌|leave home|ra khỏi nhà|I leave home at half past seven.
      💼|start work|bắt đầu làm|I start work at eight.
      🍱|have lunch|ăn trưa|We have lunch at twelve.
      🏡|get home|về đến nhà|I get home at six.
      🍲|have dinner|ăn tối|We have dinner together.
      📺|relax|thư giãn|I relax in the evening.
      🛏️|go to bed|đi ngủ|I go to bed at eleven.
    `,
    frames: `
      I get up at ___.|Tôi thức dậy lúc ___.|five o'clock=năm giờ;six o'clock=sáu giờ;half past six=sáu rưỡi;seven o'clock=bảy giờ
      I ___ at twelve o'clock.|Tôi ___ lúc mười hai giờ.|have lunch=ăn trưa;get home=về đến nhà;start work=bắt đầu làm;go to bed=đi ngủ
      What time do you ___?|Bạn ___ lúc mấy giờ?|get up=thức dậy;have dinner=ăn tối;leave home=ra khỏi nhà;go to bed=đi ngủ
    `,
    examples: `
      What time is it now?|Bây giờ là mấy giờ?
      It's quarter past nine.|Chín giờ mười lăm.
      I work from eight to five.|Tôi làm từ tám giờ đến năm giờ.
      After dinner, I watch TV.|Sau bữa tối, tôi xem tivi.
      Before bed, I read a book.|Trước khi ngủ, tôi đọc sách.
    `,
    choices: `
      I get up ___ six o'clock.|at|on|in
      7:30 là:|half past seven|half to seven|seven and half hour
      8:45 là:|quarter to nine|quarter past nine|quarter to eight
      "What time do you get up?" – Đáp:|At six.|On Monday.|In my room.
      I work ___ eight to five.|from|at|in
    `,
    fills: `
      What ___ is it?=time
      I go to ___ at eleven.=bed
      We ___ breakfast at seven.=have
    `,
    orders: ['What time do you get up?', 'I have dinner with my family.'],
    listens: `
      I get up at quarter to six.|Người nói dậy lúc:|5:45|6:15|6:45
      The class starts at half past eight.|Lớp bắt đầu lúc:|8:30|7:30|8:50
      I go to bed at ten fifteen.|Người nói đi ngủ lúc:|10:15|10:50|9:45
    `,
    reading: ['I am a nurse. I get up at half past five and leave home at six. I work from seven to three. In the afternoon I sleep for an hour. I go to bed at ten.', `
      Y tá rời nhà lúc:|6:00|5:30|7:00
      Giờ làm việc:|7:00 – 15:00|6:00 – 15:00|7:00 – 17:00
      Buổi chiều người viết làm gì?|Ngủ một tiếng|Đi chợ|Học tiếng Anh
    `],
    talk: `
      What time do you get up?|I usually get up at six.
      What do you do in the morning?|I have breakfast and go to work.
      What do you do in the evening?|I have dinner and study English.
    `,
    writing: ['Viết 5–6 câu về một ngày của bạn, có giờ cụ thể.', 30, 70, 'I get up at six. I have breakfast at half past six. I start work at eight. I have lunch at twelve. I get home at six and I go to bed at eleven.']
  }),

  chapter('c-address', 'start', 'basic', 'Đọc địa chỉ nhà', {
    goal: 'Nói và hỏi địa chỉ: số nhà, ngõ, đường, quận, thành phố.',
    notes: ['Thứ tự **từ nhỏ đến lớn**: 12 Le Loi Street, District 1, Hue City.', 'Số nhà đọc như số thường; số dài đọc từng chữ số.', 'Ngõ là **alley** hoặc **lane**. Dấu gạch chéo đọc là **slash**.'],
    words: `
      📮|address|địa chỉ|What is your address?
      🔢|house number|số nhà|My house number is twelve.
      🛣️|street|đường, phố|I live on Park Street.
      🌿|alley|ngõ, hẻm|The house is in a small alley.
      🏘️|district|quận, huyện|I live in District Three.
      🏙️|city|thành phố|Da Nang is a big city.
      🌾|village|làng|My parents live in a village.
      🏢|apartment|căn hộ|I rent an apartment.
      🪜|floor|tầng|I am on the third floor.
      📍|near|gần|My house is near the market.
    `,
    frames: `
      I live on ___ Street.|Tôi sống trên đường ___.|Park=Park;King=King;Green=Green;Station=Station
      My apartment is on the ___ floor.|Căn hộ của tôi ở tầng ___.|second=hai;third=ba;fifth=năm;tenth=mười
      My house is near the ___.|Nhà tôi gần ___.|market=chợ;school=trường học;park=công viên;hospital=bệnh viện
    `,
    examples: `
      Where do you live?|Bạn sống ở đâu?
      I live at 25 Green Street.|Tôi sống ở số 25 đường Green.
      What's your address?|Địa chỉ của bạn là gì?
      It's 12 slash 3 Park Lane.|Là 12/3 ngõ Park.
      I live in a small town near Hue.|Tôi sống ở một thị trấn nhỏ gần Huế.
    `,
    choices: `
      I live ___ 25 Green Street. (số nhà đầy đủ)|at|in|on
      I live ___ District 1.|in|at|on
      My flat is on the ___ floor.|third|three|threeth
      "What's your address?" – Đáp:|It's 8 King Street.|I'm eight.|At eight o'clock.
      Viết địa chỉ kiểu Anh đúng:|8 King Street, Hue|Hue, Street King 8|King 8 Street Hue
    `,
    fills: `
      Where do you ___?=live
      What is your ___? It's 5 Park Street.=address
      I live ___ Da Nang City. (giới từ)=in
    `,
    orders: ['Where do you live now?', 'My house is near the market.'],
    listens: `
      I live at thirty-five Park Street.|Số nhà là:|35|53|25
      My apartment is number twelve, on the fourth floor.|Căn hộ ở tầng:|4|12|14
      The address is eighty King Street.|Địa chỉ là:|80 King Street|18 King Street|8 King Street
    `,
    reading: ['My new address is 14 Station Road, District 7. It is a small apartment on the second floor. There is a bakery on the first floor and a park near the building.', `
      Số nhà mới:|14|40|7
      Căn hộ ở tầng:|2|1|7
      Tầng một có gì?|Tiệm bánh|Công viên|Nhà ga
    `],
    talk: `
      Where do you live?|I live in Da Nang.
      What's your address?|It's 20 Park Street.
      What is near your house?|There is a market near my house.
    `,
    writing: ['Viết 4–5 câu: địa chỉ của bạn (có thể bịa), loại nhà, gần đó có gì.', 25, 60, 'I live at 20 Park Street, District 3. My house is small but nice. It is near a market and a school. I like my street because it is quiet.']
  }),

  chapter('c-contact', 'start', 'basic', 'Hỏi và cho số điện thoại, email', {
    goal: 'Trao đổi thông tin liên lạc và điền form cá nhân.',
    notes: ['Hỏi lịch sự: **Can I have your phone number?**', '@ đọc **at**, . đọc **dot**, _ đọc **underscore**.', 'Số điện thoại đọc từng chữ số theo nhóm 3–4 số.'],
    words: `
      📞|phone number|số điện thoại|What is your phone number?
      ✉️|email address|địa chỉ email|My email address is short.
      📇|contact|liên lạc|Here is my contact information.
      📲|call|gọi điện|Please call me tonight.
      💬|text|nhắn tin|I will text you tomorrow.
      📩|send|gửi|Can you send me an email?
      🧾|form|mẫu đơn|Please fill in this form.
      🪪|information|thông tin|I need some information.
      💾|save|lưu|I will save your number.
      🔗|dot|dấu chấm (email)|It ends in dot com.
    `,
    frames: `
      Can I have your ___, please?|Cho tôi xin ___ của bạn được không?|phone number=số điện thoại;email address=địa chỉ email;full name=họ tên;address=địa chỉ
      Please ___ me tomorrow.|Ngày mai hãy ___ cho tôi.|call=gọi điện;text=nhắn tin;email=gửi email;write=viết thư
      My phone number is oh nine ___.|Số của tôi là 09___.|one two=12;three five=35;seven eight=78;six four=64
    `,
    examples: `
      What's your email address?|Địa chỉ email của bạn là gì?
      It's minh dot le at mail dot com.|Là minh.le@mail.com.
      Let me save your number.|Để tôi lưu số của bạn.
      I'll text you the address.|Tôi sẽ nhắn địa chỉ cho bạn.
    `,
    choices: `
      @ đọc là:|at|and|dot
      "Can I have your number?" – Đáp:|Sure, it's 0912 345 678.|Yes, I am.|I'm number one.
      Please fill ___ this form.|in|on|at
      Xin thông tin lịch sự:|Can I have your name, please?|Give me name.|What you name?
      Ô "Surname" trên form là:|họ|tên đệm|tên riêng
    `,
    fills: `
      Please fill in this ___. (mẫu đơn)=form
      Can you ___ me an email? (gửi)=send
      My email ends in dot ___.=com
    `,
    orders: ['Can I have your email address?', 'I will call you this evening.'],
    listens: `
      My number is oh nine oh five, three three two one.|Số điện thoại là:|0905 3321|0950 3321|0905 3312
      It's anna dot kim at mail dot com.|Email là:|anna.kim@mail.com|anna_kim@mail.com|ana.kim@mail.com
      Please text me, don't call.|Người nói muốn:|Nhắn tin|Gọi điện|Gửi thư
    `,
    reading: ['NEW STUDENT FORM — Surname: Pham. First name: Quang. Age: 22. Phone: 0988 123 456. Email: quang.pham@mail.com. Free time: weekday evenings.', `
      Tên riêng của học viên:|Quang|Pham|Mail
      Học viên bao nhiêu tuổi?|22|12|20
      Khi nào rảnh?|Tối ngày thường|Cuối tuần|Buổi sáng
    `],
    talk: `
      What's your phone number?|It's oh nine one two, three four five, six seven eight.
      What's your email address?|It's lan dot tran at mail dot com.
      When is a good time to call you?|The evening is a good time.
    `,
    writing: ['Viết tin nhắn cho bạn mới: tên bạn, số điện thoại, email, giờ nên gọi.', 25, 60, 'Hi Tom, this is Mai. My phone number is 0912 345 678 and my email is mai.le@mail.com. Please call me in the evening. See you soon!']
  }),

  chapter('c-intro-full', 'a1', 'talk', 'Giới thiệu bản thân trọn vẹn', {
    goal: 'Nói liền 8–10 câu về tên, tuổi, quê, việc học/làm, sở thích.',
    notes: ['Khung 5 ý: **tên → tuổi → quê → học/làm → sở thích**.', 'Nối ý bằng **and**, **but**, **because**.', '**I like** + V-ing: I like reading.'],
    words: `
      🙋|introduce|giới thiệu|Let me introduce myself.
      🏡|hometown|quê quán|My hometown is Hue.
      🎓|student|học sinh, sinh viên|I am a university student.
      👩‍💼|job|công việc|My job is interesting.
      🎸|hobby|sở thích|My hobby is music.
      ❤️|favourite|yêu thích nhất|My favourite food is pho.
      🗣️|language|ngôn ngữ|I speak two languages.
      🎯|goal|mục tiêu|My goal is to pass Aptis.
      🤝|meet|gặp|Nice to meet you.
      🌟|interested in|quan tâm đến|I am interested in films.
    `,
    frames: `
      I come from ___.|Tôi đến từ ___.|Hue=Huế;Hanoi=Hà Nội;Can Tho=Cần Thơ;Da Lat=Đà Lạt
      I work as ___.|Tôi làm nghề ___.|a teacher=giáo viên;a nurse=y tá;an engineer=kỹ sư;a designer=nhà thiết kế
      In my free time, I like ___.|Lúc rảnh, tôi thích ___.|reading=đọc sách;cooking=nấu ăn;swimming=bơi;travelling=đi du lịch
    `,
    examples: `
      Hello everyone, let me introduce myself.|Chào mọi người, cho tôi tự giới thiệu.
      My name is Khanh and I'm twenty-three.|Tôi tên Khánh, hai mươi ba tuổi.
      I live in Saigon, but I come from Hue.|Tôi sống ở Sài Gòn nhưng quê ở Huế.
      I'm learning English because I want a better job.|Tôi học tiếng Anh vì muốn có việc tốt hơn.
      Thank you for listening.|Cảm ơn mọi người đã lắng nghe.
    `,
    choices: `
      I ___ from Vietnam.|come|comes|coming
      I work ___ a nurse.|as|like to|for being
      I like ___ books.|reading|read|reads
      I'm interested ___ music.|in|on|at
      I'm learning English ___ I want to travel.|because|but|or
      "Where do you come from?" – Đáp:|I come from Hue.|I came by bus.|I come at six.
    `,
    fills: `
      Let me ___ myself.=introduce
      Nice to ___ you.=meet
      I am interested ___ sport.=in
    `,
    orders: ['Let me introduce myself to you.', 'I like cooking in my free time.'],
    listens: `
      I'm Nam. I'm from Can Tho but I live in Hanoi.|Nam đang sống ở đâu?|Hà Nội|Cần Thơ|Huế
      I work as an engineer and I love swimming.|Sở thích của người nói:|bơi|đọc sách|vẽ
      I study English because I want to work abroad.|Lý do học tiếng Anh:|Muốn làm việc ở nước ngoài|Để đi thi|Vì bạn bè rủ
    `,
    reading: ['Hi, I am Thao. I am twenty-one and I come from Da Lat. I study business at a university in Saigon. I like cooking and taking photos. At weekends I work in a coffee shop because I want to practise English with tourists.', `
      Thảo học ngành gì?|Kinh doanh|Nấu ăn|Nhiếp ảnh
      Cuối tuần Thảo làm ở:|quán cà phê|trường đại học|công ty du lịch
      Vì sao Thảo làm ở đó?|Để luyện tiếng Anh với khách du lịch|Để học chụp ảnh|Vì gần nhà
    `],
    talk: `
      Please tell me about yourself.|My name is Khanh. I'm twenty-three and I come from Hue. I work as a designer. In my free time I like reading.
      What do you do?|I'm a university student.
      Why are you learning English?|Because I want a better job.
    `,
    writing: ['Viết đoạn tự giới thiệu: tên, tuổi, quê, học hoặc làm gì, sở thích, vì sao học tiếng Anh.', 40, 90, 'Hello, my name is Khanh and I am twenty-three years old. I come from Hue, but I live in Saigon now. I work as a designer for a small company. In my free time, I like reading and swimming. I am learning English because I want to work with people from other countries.']
  }),

  chapter('c-build-1', 'a1', 'grammar', 'Ghép câu 1: ai làm gì', {
    goal: 'Tự ghép câu đúng trật tự: chủ ngữ + động từ + tân ngữ.',
    notes: ['Trật tự: **Who + does + what**: I / read / books.', 'He, she, it: động từ thêm **-s / -es**.', 'Phủ định: **don’t / doesn’t** + động từ nguyên mẫu.'],
    words: `
      📖|read|đọc|I read books.
      🍚|eat|ăn|We eat rice.
      ☕|drink|uống|She drinks coffee.
      📺|watch|xem|They watch TV.
      ✍️|write|viết|He writes emails.
      🛒|buy|mua|I buy vegetables.
      🍳|cook|nấu|My mother cooks dinner.
      🎧|listen to|nghe|I listen to music.
      ⚽|play|chơi|We play football.
      🧹|clean|dọn dẹp|He cleans his room.
    `,
    frames: `
      I read ___ every day.|Ngày nào tôi cũng đọc ___.|books=sách;emails=email;the news=tin tức;stories=truyện
      She drinks ___ in the morning.|Cô ấy uống ___ vào buổi sáng.|coffee=cà phê;tea=trà;milk=sữa;water=nước
      We don't ___ at night.|Chúng tôi không ___ vào ban đêm.|cook=nấu ăn;play=chơi;study=học;work=làm việc
    `,
    examples: `
      I like fish.|Tôi thích cá.
      My father reads the newspaper.|Bố tôi đọc báo.
      She doesn't eat meat.|Cô ấy không ăn thịt.
      Do you play football?|Bạn có chơi bóng đá không?
      We clean the house on Sundays.|Chúng tôi dọn nhà vào các Chủ nhật.
    `,
    choices: `
      Câu đúng trật tự:|I drink tea.|I tea drink.|Drink I tea.
      She ___ TV in the evening.|watches|watch|watching
      He ___ like fish.|doesn't|don't|isn't
      ___ you cook?|Do|Does|Are
      My parents ___ in a shop.|work|works|working
      Câu hỏi đúng:|Does she play tennis?|Does she plays tennis?|Do she play tennis?
    `,
    fills: `
      My brother ___ (play) football.=plays
      I ___ (not, drink) beer.=don't drink|do not drink
      ___ he speak English?=Does
    `,
    orders: ['My mother cooks dinner every day.', 'They do not watch TV.'],
    listens: `
      My sister reads books but she doesn't watch TV.|Chị người nói KHÔNG làm gì?|Xem tivi|Đọc sách|Nghe nhạc
      We play football on Saturdays.|Họ chơi bóng khi nào?|Thứ Bảy|Chủ nhật|Hằng ngày
      He buys vegetables and she cooks them.|Ai nấu ăn?|Cô ấy|Anh ấy|Cả hai
    `,
    reading: ['In my house everyone has a job. My father buys food. My mother cooks. I clean the kitchen and my little sister feeds the cat. We eat together at seven.', `
      Ai nấu ăn?|Mẹ|Bố|Người viết
      Người viết làm gì?|Dọn bếp|Mua đồ ăn|Cho mèo ăn
      Cả nhà ăn lúc:|7 giờ|6 giờ|8 giờ
    `],
    talk: `
      What do you drink in the morning?|I drink coffee in the morning.
      Who cooks in your family?|My mother cooks in my family.
      What do you do in the evening?|I read books and listen to music.
    `,
    writing: ['Viết 6 câu “ai làm gì” về gia đình bạn, có ít nhất 1 câu phủ định.', 30, 70, 'My father drinks tea. My mother cooks dinner. I clean my room. My brother plays football. We watch TV together. My sister doesn’t like TV.']
  }),

  chapter('c-build-2', 'a1', 'grammar', 'Ghép câu 2: thêm tính từ, nơi chốn, thời gian', {
    goal: 'Kéo dài câu ngắn thành câu đầy đủ chi tiết.',
    notes: ['Tính từ đứng **trước danh từ**: a **big** house.', 'Cuối câu: **nơi chốn trước, thời gian sau**: I study **at home** **in the evening**.', 'Trạng từ tần suất đứng **trước động từ thường**: I **often** read.'],
    words: `
      🐘|big|to|It is a big dog.
      🐜|small|nhỏ|I have a small bag.
      🆕|new|mới|This is my new shirt.
      😊|beautiful|đẹp|Hue is a beautiful city.
      🤫|quiet|yên tĩnh|I study in a quiet room.
      🔁|always|luôn luôn|I always get up early.
      📈|often|thường xuyên|We often eat out.
      🔀|sometimes|thỉnh thoảng|I sometimes walk to work.
      🚫|never|không bao giờ|He never smokes.
      🌙|in the evening|vào buổi tối|I read in the evening.
    `,
    frames: `
      I live in a ___ house.|Tôi sống trong một ngôi nhà ___.|big=to;small=nhỏ;new=mới;quiet=yên tĩnh
      I ___ study English at home.|Tôi ___ học tiếng Anh ở nhà.|always=luôn;often=thường;sometimes=thỉnh thoảng;never=không bao giờ
      We have lunch at school ___.|Chúng tôi ăn trưa ở trường ___.|every day=hằng ngày;on Mondays=vào thứ Hai;at noon=lúc giữa trưa;on weekdays=vào ngày thường
    `,
    examples: `
      I have a cat.|Tôi có một con mèo.
      I have a small black cat.|Tôi có một con mèo đen nhỏ.
      I read.|Tôi đọc.
      I often read English books in my room at night.|Tôi thường đọc sách tiếng Anh trong phòng vào buổi tối.
      She is always happy in the morning.|Buổi sáng cô ấy luôn vui vẻ.
    `,
    choices: `
      Câu đúng:|She has a new red car.|She has a car new red.|She has red new a car.
      Câu đúng:|I often play chess.|I play often chess.|Often play I chess.
      Câu đúng:|He is never late.|He never is late.|Never he is late.
      Câu đúng trật tự:|I study at home in the evening.|I study in the evening at home my.|At home I in evening study.
      Hue is a ___ city.|beautiful|beauty|beautifully
    `,
    fills: `
      I ___ get up late. (không bao giờ)=never
      She has a ___ bag. (nhỏ)=small
      We study ___ the evening.=in
    `,
    orders: ['I often read books at night.', 'He lives in a big new house.'],
    listens: `
      I sometimes walk to school, but I often take the bus.|Người nói thường đi bằng:|xe buýt|đi bộ|xe máy
      She has a small white dog.|Con chó thế nào?|Nhỏ, màu trắng|To, màu trắng|Nhỏ, màu đen
      We always have dinner at home on Sundays.|Chủ nhật họ ăn tối ở:|nhà|quán|trường
    `,
    reading: ['Lan lives in a small quiet village. She always gets up early. She often walks to the river in the morning, and she sometimes reads there. She never drives.', `
      Làng của Lan thế nào?|Nhỏ và yên tĩnh|To và ồn|Mới và đẹp
      Buổi sáng Lan thường đi đâu?|Ra sông|Đến trường|Ra chợ
      Lan có lái xe không?|Không bao giờ|Thỉnh thoảng|Luôn luôn
    `],
    talk: `
      Describe your house in one long sentence.|I live in a small new house near the market.
      What do you often do in the evening?|I often study English in my room in the evening.
      What do you never do?|I never smoke.
    `,
    writing: ['Viết 5 câu dài: mỗi câu có tính từ hoặc nơi chốn, thời gian, trạng từ tần suất.', 35, 75, 'I live in a small quiet house. I always get up early in the morning. I often drink hot tea in the garden. I sometimes meet old friends at the weekend. I never watch TV at night.']
  }),

  chapter('c-build-3', 'a1', 'grammar', 'Ghép câu 3: and, but, because, so', {
    goal: 'Nối hai câu ngắn thành một câu có ý rõ ràng.',
    notes: ['**and** thêm ý · **but** ý trái ngược.', '**because** nêu lý do · **so** nêu kết quả.', '**or** lựa chọn: tea or coffee?'],
    words: `
      ➕|and|và|I like tea and coffee.
      ↩️|but|nhưng|It is small but nice.
      ❓|because|bởi vì|I am happy because it is Friday.
      ➡️|so|nên, vì vậy|It is raining, so I stay home.
      🔀|or|hoặc|Tea or coffee?
      ➕|also|cũng|I also like music.
      ⏭️|then|sau đó|I eat, then I study.
      😴|tired|mệt|I am tired today.
      🌧️|rain|mưa|I do not like rain.
      🏖️|stay home|ở nhà|We stay home on Sundays.
    `,
    frames: `
      I am tired, so I ___.|Tôi mệt nên tôi ___.|go to bed=đi ngủ;stay home=ở nhà;take a break=nghỉ một chút;drink coffee=uống cà phê
      I like English because it is ___.|Tôi thích tiếng Anh vì nó ___.|useful=hữu ích;fun=vui;interesting=thú vị;important=quan trọng
      I want to go out, but it is ___.|Tôi muốn ra ngoài nhưng trời ___.|raining=đang mưa;too hot=quá nóng;too late=quá muộn;very cold=rất lạnh
    `,
    examples: `
      I have a brother and a sister.|Tôi có một anh trai và một chị gái.
      He is rich but unhappy.|Anh ấy giàu nhưng không hạnh phúc.
      I can't come because I am busy.|Tôi không đến được vì bận.
      She was hungry, so she made a sandwich.|Cô ấy đói nên làm bánh mì kẹp.
      Would you like rice or noodles?|Bạn muốn cơm hay mì?
    `,
    choices: `
      I like dogs ___ I don't like cats.|but|because|so
      I stay home ___ it is raining.|because|so|but
      It is hot, ___ I open the window.|so|because|or
      Do you want tea ___ coffee?|or|so|because
      She sings ___ dances.|and|because|but not
      He studies hard ___ he wants to pass.|because|so that not|but
    `,
    fills: `
      I am happy ___ today is Friday. (vì)=because
      It is late, ___ I must go. (nên)=so
      The room is small ___ clean. (nhưng)=but
    `,
    orders: ['I stay home because I am tired.', 'It is raining so we play inside.'],
    listens: `
      I wanted to call you, but my phone was dead.|Vì sao không gọi?|Điện thoại hết pin|Quên số|Bận việc
      She is hungry, so she is cooking.|Cô ấy đang làm gì?|Nấu ăn|Đi ngủ|Gọi điện
      We can go by bus or walk.|Có mấy cách đi?|2|1|3
    `,
    reading: ['I love the weekend because I can sleep late. On Saturday I want to go to the beach, but my friend is busy. So I will stay home and cook. In the evening we can watch a film or play games.', `
      Vì sao người viết thích cuối tuần?|Được ngủ muộn|Được đi làm|Được gặp thầy cô
      Vì sao không đi biển?|Bạn bận|Trời mưa|Hết tiền
      Thứ Bảy sẽ làm gì?|Ở nhà nấu ăn|Đi biển|Đi học
    `],
    talk: `
      Why do you learn English?|I learn English because it is useful.
      What do you like and what don't you like?|I like music, but I don't like loud noise.
      What do you do when you are tired?|I am tired, so I go to bed early.
    `,
    writing: ['Viết 5 câu, lần lượt dùng and, but, because, so, or.', 35, 75, 'I have a dog and a cat. The dog is big but friendly. I like them because they are funny. It is hot today, so they sleep inside. I will walk them this evening or tomorrow.']
  })
]
