/** Hand-written practice chapters, part 2: school, describing people and scenes, directions, the part 1 lessons. */
import { chapter } from './types'

export const CHAPTERS_B = [
  chapter('c-school', 'a1', 'talk', 'Giới thiệu trường học', {
    goal: 'Giới thiệu trường: ở đâu, to nhỏ, có gì, bạn thích gì.',
    notes: ['**There is** + một · **There are** + nhiều.', 'Nói vị trí: **It’s in the centre of…**, **next to…**', 'Hỏi: **What is your school like?**'],
    words: `
      🏫|school|trường học|My school is big.
      🎓|university|đại học|I study at a university.
      🚪|classroom|phòng học|Our classroom is clean.
      📚|library|thư viện|I read in the library.
      🧪|laboratory|phòng thí nghiệm|We have a new laboratory.
      🍱|canteen|căng tin|We eat in the canteen.
      🛝|playground|sân chơi|Children run in the playground.
      👩‍🏫|teacher|giáo viên|My teacher is kind.
      🧑‍🎓|classmate|bạn cùng lớp|My classmates are friendly.
      🏀|gym|nhà thể chất|We play in the gym.
    `,
    frames: `
      My school has a big ___.|Trường tôi có một ___ lớn.|library=thư viện;canteen=căng tin;playground=sân chơi;gym=nhà thể chất
      My school is near the ___.|Trường tôi gần ___.|market=chợ;river=sông;park=công viên;hospital=bệnh viện
      The teachers at my school are ___.|Giáo viên ở trường tôi ___.|friendly=thân thiện;helpful=hay giúp đỡ;strict=nghiêm khắc;funny=vui tính
    `,
    examples: `
      I study at Nguyen Hue High School.|Tôi học ở trường THPT Nguyễn Huệ.
      There are forty classrooms in my school.|Trường tôi có bốn mươi phòng học.
      There is a small garden next to the library.|Có một khu vườn nhỏ cạnh thư viện.
      My favourite place is the library.|Nơi tôi thích nhất là thư viện.
      About two thousand students study here.|Khoảng hai nghìn học sinh học ở đây.
    `,
    choices: `
      There ___ a library in my school.|is|are|have
      There ___ many classrooms.|are|is|has
      I study ___ a university.|at|on|to
      Nơi bạn ăn trưa ở trường:|canteen|library|laboratory
      "What is your school like?" – Đáp:|It's big and modern.|I like it at seven.|Yes, I do.
    `,
    fills: `
      I borrow books from the ___.=library
      There ___ two gyms.=are
      My school is next ___ a park.=to
    `,
    orders: ['There is a big library in my school.', 'My classmates are very friendly.'],
    listens: `
      My school is small. There are only ten classrooms.|Trường có mấy phòng học?|10|2|20
      The canteen is behind the library.|Căng tin ở đâu?|Sau thư viện|Trước thư viện|Trong thư viện
      What I like most is the playground.|Người nói thích nhất:|sân chơi|phòng học|căng tin
    `,
    reading: ['My school is in the centre of town. It is old but beautiful. There are thirty classrooms, a library and a large playground. There isn\'t a swimming pool. About one thousand students study there.', `
      Trường ở đâu?|Trung tâm thị trấn|Gần biển|Ngoại ô
      Trường KHÔNG có:|bể bơi|thư viện|sân chơi
      Số học sinh khoảng:|1000|100|3000
    `],
    talk: `
      Where do you study?|I study at a university in Hue.
      What is your school like?|It's big and modern. There is a large library.
      What do you like about your school?|I like the teachers because they are helpful.
    `,
    writing: ['Viết đoạn giới thiệu trường (hiện tại hoặc cũ): ở đâu, có gì, bao nhiêu người, bạn thích gì.', 40, 90, 'My school is in the centre of my town. It is not very big, but it is beautiful. There are twenty classrooms, a library and a canteen. About eight hundred students study there. I like the library best because it is quiet and I can read many books.']
  }),

  chapter('c-class', 'a1', 'talk', 'Mô tả một tiết học', {
    goal: 'Nói tiết học dài bao lâu, học gì, làm gì trong giờ.',
    notes: ['Thời lượng: **The lesson lasts 45 minutes.** Hỏi: **How long is the lesson?**', '**from … to …**: from seven to nine.', 'Trình tự: **First, …, Then …, After that …, Finally …**'],
    words: `
      🕐|lesson|tiết học|The lesson starts at seven.
      ⏳|last|kéo dài|The class lasts ninety minutes.
      📘|subject|môn học|English is my favourite subject.
      👂|listen|lắng nghe|We listen to the teacher.
      📝|take notes|ghi chép|I take notes in class.
      🙋|ask questions|đặt câu hỏi|Students ask many questions.
      👥|group work|làm việc nhóm|We do group work.
      🏠|homework|bài tập về nhà|I do my homework at night.
      ☕|break|giờ giải lao|We have a short break.
      🧮|practise|luyện tập|We practise speaking.
    `,
    frames: `
      The lesson lasts ___ minutes.|Tiết học kéo dài ___ phút.|forty-five=bốn mươi lăm;sixty=sáu mươi;ninety=chín mươi;fifteen=mười lăm
      In class, we usually ___.|Trong lớp, chúng tôi thường ___.|take notes=ghi chép;ask questions=đặt câu hỏi;do group work=làm việc nhóm;listen to the teacher=nghe thầy cô giảng
      My favourite subject is ___.|Môn tôi thích nhất là ___.|English=tiếng Anh;maths=toán;history=lịch sử;music=âm nhạc
    `,
    examples: `
      How long is your English class?|Tiết tiếng Anh của bạn dài bao lâu?
      It lasts ninety minutes, with one break.|Kéo dài chín mươi phút, có một giờ giải lao.
      First, the teacher checks our homework.|Đầu tiên, cô giáo kiểm tra bài tập.
      Then we learn new words.|Sau đó chúng tôi học từ mới.
      Finally, we practise speaking in pairs.|Cuối cùng, chúng tôi luyện nói theo cặp.
    `,
    choices: `
      ___ long is the lesson?|How|What|When
      The class ___ one hour.|lasts|last|lasting
      We ___ notes in class.|take|make do|get
      I ___ my homework in the evening.|do|make|take
      The class is ___ seven to nine.|from|at|since
      Từ chỉ bước cuối cùng:|Finally|First|Then
    `,
    fills: `
      How ___ is the lesson?=long
      We have a ten-minute ___. (giải lao)=break
      I always ___ notes.=take
    `,
    orders: ['The lesson lasts forty five minutes.', 'We practise speaking after the break.'],
    listens: `
      Our class starts at eight and finishes at half past nine.|Lớp kéo dài bao lâu?|90 phút|30 phút|60 phút
      First we listen, then we take notes.|Việc làm đầu tiên:|Nghe|Ghi chép|Hỏi bài
      We don't have homework on Fridays.|Hôm nào không có bài tập?|Thứ Sáu|Thứ Năm|Thứ Bảy
    `,
    reading: ['I have an English class on Tuesdays and Thursdays. It lasts ninety minutes, from six to half past seven. There are fifteen students. First we review old words, then we learn a new grammar point. In the last twenty minutes we speak in groups.', `
      Lớp học mấy buổi một tuần?|2|3|1
      Lớp có bao nhiêu người?|15|50|90
      Hai mươi phút cuối làm gì?|Nói theo nhóm|Ôn từ cũ|Làm bài kiểm tra
    `],
    talk: `
      How long is your class?|It lasts ninety minutes.
      What do you usually do in class?|We learn new words and practise speaking.
      Which subject do you like best, and why?|I like English best because it is useful.
    `,
    writing: ['Mô tả một tiết học: mấy giờ, dài bao lâu, học gì, làm gì theo thứ tự.', 40, 90, 'My English class is on Monday evening. It lasts ninety minutes. First, we review old words. Then the teacher explains new grammar and we take notes. After the break, we work in groups. Finally, we get our homework. I like this class because it is fun.']
  }),

  chapter('c-classmates', 'a1', 'talk', 'Lớp học và bạn bè', {
    goal: 'Nói lớp có bao nhiêu người, bạn bè ra sao, làm gì cùng nhau.',
    notes: ['Hỏi sĩ số: **How many students are there in your class?**', '**Some of / Most of / All of** us…', 'Làm cùng nhau: **study together**, **help each other**.'],
    words: `
      🧑‍🤝‍🧑|class|lớp học|My class is very friendly.
      🤗|friendly|thân thiện|My friends are friendly.
      🤝|help each other|giúp nhau|We help each other.
      📖|together|cùng nhau|We study together.
      👦|boy|con trai|There are ten boys.
      👧|girl|con gái|There are twelve girls.
      🏆|monitor|lớp trưởng|Hoa is our class monitor.
      😄|funny|vui tính|Nam is very funny.
      🧠|clever|thông minh|She is a clever student.
      🤫|shy|nhút nhát|I was shy at first.
    `,
    frames: `
      There are ___ students in my class.|Lớp tôi có ___ học sinh.|twelve=mười hai;twenty=hai mươi;thirty-five=ba mươi lăm;forty=bốn mươi
      My best friend is very ___.|Bạn thân của tôi rất ___.|funny=vui tính;clever=thông minh;shy=nhút nhát;friendly=thân thiện
      We often ___ together.|Chúng tôi thường ___ cùng nhau.|study=học;have lunch=ăn trưa;play games=chơi game;go home=về nhà
    `,
    examples: `
      How many students are there in your class?|Lớp bạn có bao nhiêu người?
      There are thirty: sixteen girls and fourteen boys.|Có ba mươi: mười sáu nữ, mười bốn nam.
      Most of us come from the same town.|Phần lớn chúng tôi cùng quê.
      My desk mate often helps me with maths.|Bạn cùng bàn hay giúp tôi môn toán.
      We have a group chat for homework.|Chúng tôi có nhóm chat về bài tập.
    `,
    choices: `
      How ___ students are there?|many|much|long
      We help ___ other.|each|every|all
      Most ___ my classmates are girls.|of|for|from
      Người ít nói, hay ngại:|shy|funny|clever
      There ___ twenty students in my class.|are|is|be
    `,
    fills: `
      We often study ___. (cùng nhau)=together
      How many ___ are there in your class? (học sinh)=students
      She is the class ___. (lớp trưởng)=monitor
    `,
    orders: ['There are thirty students in my class.', 'My best friend helps me a lot.'],
    listens: `
      There are eighteen girls and twelve boys.|Lớp có tổng cộng:|30|18|20
      Hoa is clever but a bit shy.|Hoa thế nào?|Thông minh, hơi nhát|Vui tính|Lười học
      After class, we usually have coffee.|Sau giờ học họ thường:|uống cà phê|chơi bóng|về nhà ngay
    `,
    reading: ['There are twenty-five students in my class. My best friend is Duc. He is clever and very funny. We sit together and we help each other. On Fridays, some of us play football after school.', `
      Lớp có:|25 người|20 người|52 người
      Đức là người:|thông minh và vui tính|nhút nhát|nghiêm khắc
      Đá bóng vào:|thứ Sáu|thứ Bảy|hằng ngày
    `],
    talk: `
      How many students are there in your class?|There are thirty students in my class.
      Tell me about your best friend.|My best friend is Duc. He is clever and funny.
      What do you do with your classmates?|We study together and sometimes have lunch.
    `,
    writing: ['Viết về lớp của bạn: sĩ số, một người bạn thân, việc làm cùng nhau.', 40, 90, 'There are thirty students in my class. Most of them are friendly. My best friend is Hoa. She is clever but a little shy. We sit together and help each other with English. At the weekend we often have coffee and study together.']
  }),

  chapter('c-appearance', 'a1', 'talk', 'Mô tả ngoại hình', {
    goal: 'Tả dáng người, tóc, mắt, gương mặt của một người.',
    notes: ['**He is** + tính từ: He is tall.', '**He has** + tính từ + bộ phận: She has long black hair.', 'Thứ tự: **độ dài → kiểu → màu**: long straight black hair.', 'Hỏi: **What does he look like?**'],
    words: `
      📏|tall|cao|My brother is tall.
      🧍|short|thấp, ngắn|I am quite short.
      🪶|slim|mảnh mai|She is slim.
      💇|hair|tóc|She has long hair.
      👀|eyes|đôi mắt|He has brown eyes.
      〰️|curly|xoăn|My hair is curly.
      ➖|straight|thẳng|She has straight hair.
      👓|glasses|kính mắt|My father wears glasses.
      🧔|beard|râu quai nón|He has a beard.
      😊|smile|nụ cười|She has a lovely smile.
    `,
    frames: `
      She has long ___ hair.|Cô ấy có mái tóc dài ___.|black=màu đen;brown=màu nâu;curly=xoăn;straight=thẳng
      He is quite ___.|Anh ấy khá ___.|tall=cao;short=thấp;slim=mảnh khảnh;young=trẻ
      My father has ___.|Bố tôi có ___.|glasses=kính;a beard=bộ râu;brown eyes=mắt nâu;short hair=tóc ngắn
    `,
    examples: `
      What does your mother look like?|Mẹ bạn trông thế nào?
      She is short and slim.|Bà ấy thấp và mảnh mai.
      She has shoulder-length black hair.|Bà ấy có tóc đen dài ngang vai.
      He wears glasses and he has a big smile.|Anh ấy đeo kính và cười rất tươi.
      I look like my father.|Tôi giống bố.
    `,
    choices: `
      She ___ long hair.|has|is|does
      He ___ very tall.|is|has|have
      Thứ tự đúng:|long black hair|black long hair|hair long black
      "What does he look like?" – Đáp:|He's tall and thin.|He likes football.|He's a doctor.
      I ___ like my mother.|look|see|watch
      Trái nghĩa của "curly" (nói về tóc):|straight|short|slim
    `,
    fills: `
      What does she look ___?=like
      He ___ glasses. (đeo)=wears
      She has big brown ___.=eyes
    `,
    orders: ['My sister has long straight hair.', 'What does your brother look like?'],
    listens: `
      He is tall, with short brown hair and glasses.|Người được tả:|Cao, tóc ngắn nâu, đeo kính|Thấp, tóc dài|Cao, có râu
      My aunt has curly red hair.|Tóc của cô thế nào?|Xoăn, đỏ|Thẳng, đen|Xoăn, nâu
      She isn't tall, but she has a lovely smile.|Điểm được khen:|Nụ cười|Chiều cao|Mái tóc
    `,
    reading: ['I am looking for my friend Mark. He is about thirty. He is not very tall and he is quite slim. He has short black hair and a small beard. Today he is wearing glasses and a green jacket.', `
      Mark khoảng bao nhiêu tuổi?|30|13|40
      Tóc của Mark:|Ngắn, đen|Dài, đen|Ngắn, nâu
      Hôm nay Mark mặc:|áo khoác xanh lá|áo sơ mi trắng|áo khoác đỏ
    `],
    talk: `
      What do you look like?|I'm quite short and slim. I have long black hair.
      Describe someone in your family.|My father is tall. He has short hair and he wears glasses.
      Who do you look like?|I look like my mother.
    `,
    writing: ['Tả ngoại hình một người bạn biết rõ: tuổi, dáng, tóc, mắt, nét đáng nhớ.', 40, 90, 'My mother is forty-five years old. She is not very tall, and she is slim. She has shoulder-length black hair and big brown eyes. She often wears glasses when she reads. The best thing about her is her warm smile. People say I look like her.']
  }),

  chapter('c-personality', 'a2', 'talk', 'Mô tả tính cách', {
    goal: 'Tả tính tình và đưa ví dụ chứng minh.',
    notes: ['**She is** + tính từ, rồi chứng minh: **For example, …**', '**un-** đổi nghĩa: friendly → unfriendly, kind → unkind.', 'Mức độ: **a bit**, **quite**, **very**, **really**.'],
    words: `
      💗|kind|tốt bụng|My grandmother is kind.
      🗣️|talkative|nói nhiều|My sister is talkative.
      🤐|quiet|trầm tính|He is a quiet man.
      💪|hard-working|chăm chỉ|She is hard-working.
      🛋️|lazy|lười|My cat is lazy.
      😂|funny|hài hước|He tells funny stories.
      🎁|generous|hào phóng|My uncle is generous.
      🧘|patient|kiên nhẫn|A teacher must be patient.
      🦁|confident|tự tin|She is confident.
      🤝|honest|trung thực|I like honest people.
    `,
    frames: `
      My best friend is really ___.|Bạn thân tôi thật sự ___.|kind=tốt bụng;funny=hài hước;honest=trung thực;generous=hào phóng
      My boss is quite ___.|Sếp tôi khá ___.|patient=kiên nhẫn;quiet=trầm tính;confident=tự tin;talkative=nói nhiều
      I like people who are ___.|Tôi thích người ___.|hard-working=chăm chỉ;honest=trung thực;funny=hài hước;confident=tự tin
    `,
    examples: `
      What is she like?|Cô ấy là người thế nào?
      She's very patient. For example, she never shouts.|Cô ấy rất kiên nhẫn. Ví dụ, không bao giờ quát.
      He is a bit shy with new people.|Anh ấy hơi nhát với người lạ.
      My brother is lazy but very funny.|Em trai tôi lười nhưng rất vui tính.
      I think I am a hard-working person.|Tôi nghĩ mình là người chăm chỉ.
    `,
    choices: `
      "What is he like?" hỏi về:|tính cách|sở thích|nghề nghiệp
      Người hay giúp, cho đi nhiều:|generous|lazy|quiet
      Trái nghĩa của "hard-working":|lazy|kind|patient
      Trái nghĩa của "talkative":|quiet|honest|funny
      She never gets angry. She is very ___.|patient|talkative|lazy
      He always tells the truth. He is ___.|honest|shy|funny
    `,
    fills: `
      What is your teacher ___? She's very kind.=like
      He works day and night. He is hard-___.=working
      She talks all the time. She is very ___.=talkative
    `,
    orders: ['My father is a very patient man.', 'What is your best friend like?'],
    listens: `
      My sister is quiet at school but talkative at home.|Ở nhà chị người nói:|Nói nhiều|Trầm lặng|Lười
      He always shares his food with us.|Anh ấy là người:|hào phóng|nhút nhát|nóng tính
      I'm not confident when I speak English.|Người nói thiếu:|tự tin|kiên nhẫn|trung thực
    `,
    reading: ['My new colleague, Linh, is very friendly. She is hard-working and often stays late. She is also generous: she brings fruit for everyone on Mondays. The only problem is that she is a bit talkative in the morning!', `
      Linh là:|đồng nghiệp mới|sếp|hàng xóm
      Thứ Hai Linh mang gì?|Trái cây|Cà phê|Bánh
      Điểm hơi phiền:|Hơi nói nhiều buổi sáng|Hay đi trễ|Hơi lười
    `],
    talk: `
      What are you like?|I think I'm quiet and hard-working.
      What is your best friend like?|She's really funny. For example, she always makes me laugh.
      What kind of people do you like?|I like people who are honest and kind.
    `,
    writing: ['Tả tính cách một người, mỗi tính từ kèm một ví dụ.', 40, 90, 'My best friend Nam is a really kind person. For example, he always helps me with my homework. He is also very funny, so we laugh a lot. Sometimes he is a bit lazy and gets up late. But he is honest, and that is why I trust him.']
  }),

  chapter('c-clothes', 'a2', 'talk', 'Quần áo và cách ăn mặc', {
    goal: 'Nói ai đang mặc gì và thích mặc gì.',
    notes: ['Đang mặc: **is wearing**. Thường mặc: **wears**.', '**a pair of** jeans / shoes (luôn số nhiều).', '**It suits you.** = Hợp với bạn đó.'],
    words: `
      👕|T-shirt|áo thun|I wear a T-shirt.
      👔|shirt|áo sơ mi|He has a white shirt.
      👖|jeans|quần bò|These jeans are new.
      👗|dress|váy liền|She is wearing a red dress.
      🧥|jacket|áo khoác|Take your jacket.
      👟|shoes|giày|My shoes are black.
      🧢|cap|mũ lưỡi trai|He wears a blue cap.
      👜|bag|túi xách|Her bag is big.
      🧦|socks|tất|I need clean socks.
      👘|uniform|đồng phục|Students wear a uniform.
    `,
    frames: `
      He is wearing a blue ___.|Anh ấy đang mặc/đội ___ màu xanh.|shirt=áo sơ mi;jacket=áo khoác;cap=mũ;T-shirt=áo thun
      I usually wear ___ to work.|Tôi thường mặc ___ đi làm.|jeans=quần bò;a uniform=đồng phục;a dress=váy liền;a suit=bộ vest
      Her new ___ are very nice.|___ mới của cô ấy rất đẹp.|shoes=đôi giày;jeans=chiếc quần bò;glasses=cặp kính;socks=đôi tất
    `,
    examples: `
      What are you wearing today?|Hôm nay bạn mặc gì?
      I'm wearing a white T-shirt and black jeans.|Tôi mặc áo thun trắng và quần bò đen.
      She likes wearing comfortable clothes.|Cô ấy thích mặc đồ thoải mái.
      That jacket suits you.|Áo khoác đó hợp với bạn.
    `,
    choices: `
      Look! She ___ a red dress today.|is wearing|wears|wear
      He ___ a uniform every day.|wears|is wear|wearing
      These jeans ___ new.|are|is|am
      a ___ of shoes|pair|piece|couple's
      It's cold. Put on your ___.|jacket|socks only|cap off
    `,
    fills: `
      She is ___ a green dress. (mặc)=wearing
      I bought a ___ of jeans.=pair
      Students must wear a school ___.=uniform
    `,
    orders: ['What are you wearing today?', 'He usually wears jeans and a T-shirt.'],
    listens: `
      I'm wearing a black jacket and white shoes.|Giày màu gì?|Trắng|Đen|Xanh
      At work she wears a uniform, but at home she likes T-shirts.|Ở nhà cô ấy thích mặc:|áo thun|đồng phục|váy
      Your blue shirt suits you.|Người nói:|khen cái áo hợp|chê áo chật|hỏi giá áo
    `,
    reading: ['At my company we don\'t wear a uniform. On weekdays I usually wear a shirt and trousers. On Fridays we can wear jeans. My favourite thing is an old brown jacket from my father.', `
      Công ty có đồng phục không?|Không|Có|Chỉ thứ Sáu
      Thứ Sáu được mặc:|quần bò|vest|váy
      Món yêu thích là:|áo khoác nâu cũ|áo sơ mi mới|đôi giày đen
    `],
    talk: `
      What are you wearing now?|I'm wearing a grey T-shirt and shorts.
      What do you usually wear to work or school?|I usually wear a shirt and jeans.
      What colours do you like to wear?|I like wearing blue and white.
    `,
    writing: ['Viết về cách bạn ăn mặc ngày thường và cuối tuần.', 40, 90, 'On weekdays I wear a uniform to work. It is a white shirt and black trousers. At the weekend I like comfortable clothes, such as a T-shirt and jeans. My favourite shoes are white because they go with everything.']
  }),

  chapter('c-scenery', 'a2', 'talk', 'Mô tả cảnh vật', {
    goal: 'Tả một nơi: có gì, ở đâu, cảm giác thế nào.',
    notes: ['**There is / There are** + vật + vị trí.', '**In the distance** (ở xa) · **in the foreground** (gần).', 'Cảm nhận: **It looks / It feels** + tính từ.'],
    words: `
      ⛰️|mountain|núi|There is a high mountain.
      🌊|sea|biển|The sea is blue.
      🏞️|river|sông|A river runs through the town.
      🌳|tree|cây|There are many trees.
      🌸|flower|hoa|The flowers are yellow.
      🌤️|sky|bầu trời|The sky is clear.
      🌾|field|cánh đồng|I can see rice fields.
      🌉|bridge|cây cầu|There is an old bridge.
      🕊️|peaceful|thanh bình|The village is peaceful.
      🚗|crowded|đông đúc|The street is crowded.
    `,
    frames: `
      There is a beautiful ___ in the distance.|Phía xa có ___ rất đẹp.|mountain=ngọn núi;river=dòng sông;bridge=cây cầu;beach=bãi biển
      The ___ is very peaceful.|___ rất thanh bình.|village=ngôi làng;lake=hồ nước;garden=khu vườn;park=công viên
      The street looks ___ today.|Con phố hôm nay trông ___.|crowded=đông đúc;quiet=vắng lặng;clean=sạch sẽ;colourful=rực rỡ
    `,
    examples: `
      This is a view from my window.|Đây là cảnh nhìn từ cửa sổ nhà tôi.
      There are green rice fields on the left.|Bên trái là những cánh đồng lúa xanh.
      A small river runs next to the road.|Một con sông nhỏ chảy cạnh đường.
      In the distance, I can see mountains.|Phía xa, tôi thấy núi.
      It makes me feel calm.|Nó làm tôi thấy bình yên.
    `,
    choices: `
      There ___ many boats on the river.|are|is|has
      Nơi yên tĩnh, thanh bình:|peaceful|crowded|noisy
      ___ the distance, you can see a mountain.|In|At|On
      The bridge goes ___ the river.|over|in|between of
      The town looks ___ at night.|beautiful|beautifully|beauty
      Trái nghĩa của "crowded":|empty|busy|noisy
    `,
    fills: `
      ___ the left, there is a big tree.=On
      There ___ a lake near my house.=is
      The sky is blue and ___. (quang)=clear
    `,
    orders: ['There is a small bridge over the river.', 'I can see mountains in the distance.'],
    listens: `
      On the right there is a church, and on the left a market.|Bên trái có:|chợ|nhà thờ|trường học
      The beach is empty in winter.|Mùa đông bãi biển:|vắng|đông|đóng cửa
      I can see three boats on the blue water.|Có mấy con thuyền?|3|13|2
    `,
    reading: ['My village is between a river and the mountains. In spring there are yellow flowers along the road. In the morning it is very peaceful: you can only hear birds. In the evening, children play near the old bridge.', `
      Làng nằm giữa:|sông và núi|biển và núi|hai con đường
      Buổi sáng nghe thấy:|tiếng chim|tiếng xe|tiếng trẻ con
      Trẻ con chơi ở:|gần cây cầu cũ|trên núi|ngoài đồng
    `],
    talk: `
      What can you see from your window?|I can see a street, some trees and many houses.
      Describe your favourite place.|My favourite place is a quiet lake. There are trees around it.
      Do you prefer the sea or the mountains? Why?|I prefer the sea because it is relaxing.
    `,
    writing: ['Tả một cảnh bạn thích: có gì, ở vị trí nào, bạn cảm thấy gì.', 45, 100, 'My favourite place is the river near my grandmother’s house. There is an old bridge over the water. On the left there are green rice fields, and in the distance you can see blue mountains. In the evening the sky turns orange. It is very peaceful, and I always feel calm there.']
  }),

  chapter('c-picture', 'a2', 'talk', 'Tả một bức tranh (Speaking part 2)', {
    goal: 'Tả tranh theo khung: tổng quan → người → hành động → cảm nhận.',
    notes: ['Mở đầu: **In this picture, I can see…**', 'Hành động đang diễn ra: **is/are + V-ing**.', 'Đoán: **It looks like… / Maybe… / They might be…**', 'Nói đủ khoảng **45 giây**.'],
    words: `
      🖼️|picture|bức tranh|This is a nice picture.
      👀|can see|nhìn thấy|I can see two people.
      🧍‍♂️|standing|đang đứng|A man is standing there.
      🪑|sitting|đang ngồi|A girl is sitting on a chair.
      😀|smiling|đang mỉm cười|They are smiling.
      🔭|background|phía sau tranh|There are trees in the background.
      🔍|foreground|phía trước tranh|A dog is in the foreground.
      🤔|maybe|có lẽ|Maybe they are friends.
      👈|on the left|bên trái|On the left, there is a car.
      👉|on the right|bên phải|On the right, there is a shop.
    `,
    frames: `
      In this picture, a woman is ___.|Trong tranh, một người phụ nữ đang ___.|cooking=nấu ăn;reading=đọc sách;running=chạy bộ;shopping=mua sắm
      I can see two children ___.|Tôi thấy hai đứa trẻ đang ___.|playing=chơi;swimming=bơi;drawing=vẽ;laughing=cười
      Maybe they are in a ___.|Có lẽ họ đang ở trong ___.|park=công viên;kitchen=nhà bếp;library=thư viện;restaurant=nhà hàng
    `,
    examples: `
      In this picture, I can see a family at the beach.|Trong tranh, tôi thấy một gia đình ở biển.
      The father is sitting under an umbrella.|Người bố đang ngồi dưới ô.
      Two children are playing with sand.|Hai đứa trẻ đang nghịch cát.
      In the background, there is a boat.|Phía sau có một chiếc thuyền.
      They look happy. I think it is a holiday.|Họ trông vui. Tôi nghĩ đang là kỳ nghỉ.
    `,
    choices: `
      In this picture, a boy ___ football.|is playing|plays|play
      They ___ very happy.|look|looks like|looking
      ___ the background, there are mountains.|In|On|At
      Câu mở đầu phù hợp:|In this picture, I can see…|Yesterday I saw…|I want to buy…
      Maybe they ___ waiting for a bus.|are|is|do
    `,
    fills: `
      Two women are ___ (sit) on a bench.=sitting
      A man is ___ (run) in the park.=running
      ___ the left, there is a café.=On
    `,
    orders: ['In this picture I can see a family.', 'They are probably enjoying their holiday.'],
    listens: `
      In the photo, an old man is feeding birds in a park.|Ông lão đang:|cho chim ăn|đọc báo|ngủ
      There are three people. Two are standing and one is sitting.|Mấy người đang đứng?|2|1|3
      It looks cold because everyone is wearing a jacket.|Vì sao đoán trời lạnh?|Mọi người mặc áo khoác|Có tuyết|Trời tối
    `,
    reading: ['This picture shows a busy market. In the foreground, a woman is selling fruit. Behind her, two men are carrying boxes. I think it is early morning because the light is soft. Everybody looks busy but friendly.', `
      Tranh vẽ:|một khu chợ|một công viên|một lớp học
      Người phụ nữ đang:|bán trái cây|mang thùng|mua rau
      Vì sao đoán là sáng sớm?|Ánh sáng dịu|Có đồng hồ|Chợ vắng
    `],
    talk: `
      Describe a picture of a family having dinner.|In this picture, I can see a family having dinner. The mother is serving rice and the children are smiling. They look happy.
      Tell me about the last photo on your phone.|It's a photo of my friends. We are sitting in a café and laughing.
      Why do people like taking photos?|Because photos help them remember happy moments.
    `,
    writing: ['Tưởng tượng một bức tranh ở công viên và tả bằng 6–8 câu.', 45, 100, 'In this picture, I can see a park on a sunny day. In the foreground, a girl is riding a bicycle. On the left, an old man is reading a newspaper on a bench. In the background, some children are playing football. The sky is blue. Everyone looks relaxed. Maybe it is Sunday morning.']
  }),

  chapter('c-guide', 'a2', 'talk', 'Dẫn đường cho người khác', {
    goal: 'Hướng dẫn một người đi từ A đến B, có mốc và phương tiện.',
    notes: ['Chỉ đường dùng **mệnh lệnh**: Go…, Turn…, Take…', '**the first / second turning** on the left.', 'Chốt: **You can’t miss it.** (Không lạc được đâu.)'],
    words: `
      ⬆️|go straight|đi thẳng|Go straight for two minutes.
      ⬅️|turn left|rẽ trái|Turn left at the bank.
      ➡️|turn right|rẽ phải|Turn right at the school.
      🚦|traffic lights|đèn giao thông|Stop at the traffic lights.
      ✝️|crossroads|ngã tư|Go over the crossroads.
      🔄|roundabout|vòng xuyến|Take the second exit at the roundabout.
      🚶|cross the road|băng qua đường|Cross the road carefully.
      🔚|at the end of|ở cuối|It is at the end of the street.
      ↔️|opposite|đối diện|The café is opposite the park.
      🗺️|get to|đi đến|How do I get to the station?
    `,
    frames: `
      Turn left at the ___.|Rẽ trái ở ___.|bank=ngân hàng;traffic lights=đèn giao thông;crossroads=ngã tư;post office=bưu điện
      How do I get to the ___?|Đến ___ đi thế nào?|station=nhà ga;airport=sân bay;museum=bảo tàng;supermarket=siêu thị
      The café is ___ the park.|Quán cà phê ở ___ công viên.|opposite=đối diện;next to=bên cạnh;behind=phía sau;in front of=phía trước
    `,
    examples: `
      Excuse me, how do I get to the hospital?|Xin lỗi, đến bệnh viện đi thế nào?
      Go straight and take the second turning on the right.|Đi thẳng rồi rẽ phải ở ngã rẽ thứ hai.
      Walk past the school and cross the bridge.|Đi qua trường học rồi qua cầu.
      It's on your left, opposite the cinema.|Nó ở bên trái, đối diện rạp phim.
      It takes about ten minutes on foot.|Đi bộ mất khoảng mười phút.
    `,
    choices: `
      ___ straight and turn left.|Go|Going|Goes
      It takes ten minutes ___ foot.|on|by|with
      It takes five minutes ___ bus.|by|on|with a
      Take the second turning ___ the left.|on|at|in
      "How do I get there?" – Đáp:|Go straight, then turn right.|I get there at five.|Yes, you do.
      You can't ___ it.|miss|lose|forget go
    `,
    fills: `
      Excuse me, how do I ___ to the market?=get
      Turn ___ at the lights. (phải)=right
      The bank is at the ___ of the street. (cuối)=end
    `,
    orders: ['How do I get to the train station?', 'Go straight and turn right at the bank.'],
    listens: `
      Go straight, then turn left at the bank. It's next to the café.|Rẽ ở đâu?|Ở ngân hàng|Ở quán cà phê|Ở trường
      Take the third turning on the right.|Rẽ ở ngã rẽ thứ mấy?|3|1|13
      It's about fifteen minutes by bus.|Đi bằng gì?|Xe buýt, 15 phút|Đi bộ, 50 phút|Taxi, 15 phút
    `,
    reading: ['Hi Anna! From the bus stop, walk straight to the traffic lights. Turn right into Rose Street. Go past the pharmacy. My house is the blue one at the end of the street, opposite a small park. It takes about eight minutes.', `
      Rẽ phải ở:|đèn giao thông|hiệu thuốc|trạm xe buýt
      Nhà màu:|xanh dương|đỏ|vàng
      Đi mất khoảng:|8 phút|18 phút|80 phút
    `],
    talk: `
      How do I get from your house to the nearest market?|Go out of my house and turn left. Walk for five minutes. The market is on your right.
      How do you get to school or work?|I go by motorbike. It takes twenty minutes.
      A tourist asks for a good café. Help them.|Go straight and cross the road. The café is opposite the park.
    `,
    writing: ['Viết tin nhắn chỉ bạn đường đến nhà bạn từ trạm xe buýt.', 45, 100, 'Hi Tom, here is the way to my house. Get off at the bus stop on Le Loi Street. Walk straight to the traffic lights and turn left. Go past the bank and take the first turning on the right. My house is number 20, opposite a small school. It takes about five minutes. Call me if you get lost!']
  }),

  chapter('c-p1-speak', 'a2', 'talk', 'Speaking part 1: trả lời câu hỏi cá nhân', {
    goal: 'Trả lời mỗi câu hỏi trong 30 giây với 3 ý.',
    notes: ['Công thức **Trả lời → Lý do → Ví dụ**.', 'Không trả lời một từ. Nói ít nhất **3 câu**.', 'Câu giờ tự nhiên: **Well, let me think.**'],
    words: `
      🤔|let me think|để tôi nghĩ|Well, let me think.
      👍|enjoy|thích thú|I enjoy cooking.
      💯|prefer|thích hơn|I prefer tea to coffee.
      📌|for example|ví dụ|For example, I cook pho.
      🧩|because of|vì (+ danh từ)|I stay home because of the rain.
      📅|usually|thường|I usually walk.
      ⭐|especially|đặc biệt là|I like fruit, especially mangoes.
      🔚|that's why|đó là lý do|That's why I love it.
      💭|in my opinion|theo tôi|In my opinion, it is great.
      🕒|free time|thời gian rảnh|I read in my free time.
    `,
    frames: `
      In my free time, I enjoy ___.|Lúc rảnh tôi thích ___.|gardening=làm vườn;singing=hát;cycling=đạp xe;painting=vẽ tranh
      I prefer ___ to watching TV.|Tôi thích ___ hơn xem tivi.|reading=đọc sách;walking=đi bộ;cooking=nấu ăn;sleeping=ngủ
      In my opinion, my city is very ___.|Theo tôi, thành phố của tôi rất ___.|lively=sôi động;peaceful=yên bình;expensive=đắt đỏ;convenient=tiện lợi
    `,
    examples: `
      Well, let me think. I love Sunday.|Ừm, để tôi nghĩ. Tôi thích Chủ nhật.
      I like it because I can see my family.|Tôi thích vì được gặp gia đình.
      For example, last week we cooked together.|Ví dụ, tuần trước chúng tôi nấu ăn cùng nhau.
      That's why Sunday is my favourite day.|Đó là lý do Chủ nhật là ngày tôi thích nhất.
    `,
    choices: `
      I enjoy ___ in the park.|walking|walk|to walking
      I prefer tea ___ coffee.|to|than|from
      I stayed home because ___ the weather.|of|for|that
      Câu trả lời tốt nhất cho "Do you like music?":|Yes, I do. I often listen to pop because it relaxes me.|Yes.|Music.
      Cụm dùng để đưa ví dụ:|For example|That's why|In the end
    `,
    fills: `
      In my ___, English is useful. (ý kiến)=opinion
      I enjoy ___ (swim) in summer.=swimming
      That's ___ I like it.=why
    `,
    orders: ['I prefer walking to watching TV.', 'Let me think about that question.'],
    listens: `
      I prefer the morning because it is quiet and cool.|Vì sao thích buổi sáng?|Yên tĩnh và mát|Được ngủ|Có nắng
      My favourite food is fish, especially grilled fish.|Đặc biệt thích:|cá nướng|cá hấp|canh cá
      I don't really enjoy shopping.|Người nói:|không thích mua sắm lắm|rất thích mua sắm|mua sắm hằng ngày
    `,
    reading: ['Question: What do you do in your free time? Answer: Well, I really enjoy cycling. I usually ride around the lake on Saturday mornings because the air is fresh. For example, last week I rode for two hours. That\'s why I always feel good after the weekend.', `
      Sở thích:|đạp xe|chạy bộ|câu cá
      Đạp quanh:|hồ|công viên|trường
      Tuần trước đạp:|2 tiếng|20 phút|cả ngày
    `],
    talk: `
      Please tell me about your family.|There are four people in my family. We are very close. For example, we always eat dinner together.
      What do you like doing in your free time?|I enjoy cooking because it relaxes me. For example, I make soup on Sundays.
      Tell me about your hometown.|I come from Hue. In my opinion, it is very peaceful. That's why I love going back.
      What did you do last weekend?|I visited my friends. We had lunch and talked for hours. It was great.
      What is your favourite season? Why?|I like spring because it is warm. Flowers are everywhere.
    `,
    writing: ['Chọn một câu hỏi part 1 và viết câu trả lời theo công thức Trả lời → Lý do → Ví dụ.', 30, 70, 'My favourite day is Sunday because I do not work. For example, last Sunday I cooked lunch for my family. That is why I always look forward to it.']
  }),

  chapter('c-p1-listen', 'a2', 'basic', 'Listening part 1: bắt thông tin ngắn', {
    goal: 'Nghe ra số, giờ, giá, ngày, nơi chốn trong đoạn ngắn.',
    notes: ['Đọc **câu hỏi trước**, đoán cần nghe loại thông tin nào.', 'Coi chừng **bẫy sửa lời**: “at six… no, sorry, at seven”.', 'Được nghe **hai lần**: lần 1 bắt ý, lần 2 kiểm tra.'],
    words: `
      🏷️|price|giá|What is the price?
      🎫|ticket|vé|I need two tickets.
      🚉|platform|sân ga|The train leaves from platform two.
      ⏱️|delay|trễ, hoãn|There is a short delay.
      💸|discount|giảm giá|Students get a discount.
      🔓|open|mở cửa|The shop opens at nine.
      🔒|close|đóng cửa|It closes at five.
      🔄|change|thay đổi|There is a change of time.
      📢|announcement|thông báo|Listen to the announcement.
      🅿️|car park|bãi đỗ xe|The car park is full.
    `,
    frames: `
      The shop opens at ___.|Cửa hàng mở lúc ___.|eight=tám giờ;nine=chín giờ;half past nine=chín rưỡi;ten=mười giờ
      The train leaves from platform ___.|Tàu rời từ sân ga số ___.|two=hai;five=năm;twelve=mười hai;twenty=hai mươi
      The ticket costs ___ pounds.|Vé giá ___ bảng.|thirteen=mười ba;thirty=ba mươi;fifteen=mười lăm;fifty=năm mươi
    `,
    examples: `
      The museum is open from nine to five.|Bảo tàng mở từ chín đến năm giờ.
      It's closed on Mondays.|Đóng cửa các thứ Hai.
      The meeting has moved to Room 12.|Cuộc họp chuyển sang phòng 12.
      The total is eight pounds fifty.|Tổng cộng tám bảng năm mươi.
    `,
    choices: `
      "thirteen" khác "thirty" ở:|trọng âm và âm n cuối|chữ đầu|không khác
      The shop ___ at nine.|opens|open|opening
      "It's closed on Mondays" nghĩa là:|thứ Hai nghỉ|chỉ mở thứ Hai|mở muộn thứ Hai
      "There is a delay" nghĩa là:|bị trễ|đã hủy vé|đến sớm
      Nghe "at six, no, sorry, at seven", đáp án là:|7 giờ|6 giờ|6 rưỡi
    `,
    fills: `
      The bank ___ at five. (đóng)=closes
      Students get a ten percent ___.=discount
      The train leaves from ___ three.=platform
    `,
    orders: ['What time does the museum open?', 'The meeting is now in room twelve.'],
    listens: `
      The film starts at seven fifteen, but please arrive at seven.|Phim bắt đầu lúc:|7:15|7:00|7:50
      That jacket was forty pounds, but today it's only thirty.|Giá hôm nay:|30 bảng|40 bảng|13 bảng
      I wanted to meet on Tuesday. Actually, can we make it Thursday?|Hẹn gặp ngày:|Thứ Năm|Thứ Ba|Thứ Tư
      The train to York is now leaving from platform six, not platform four.|Sân ga đúng:|6|4|16
      The library opens at eight on weekdays and at ten on Saturdays.|Thứ Bảy mở lúc:|10 giờ|8 giờ|9 giờ
      My new number is double seven, oh, three, nine.|Số là:|77039|70739|77309
    `,
    reading: ['SWIMMING POOL — Open daily 6 a.m. to 9 p.m. Closed on Monday mornings for cleaning. Adults £5, children £3. Free for children under five.', `
      Khi nào đóng để dọn?|Sáng thứ Hai|Tối thứ Hai|Chủ nhật
      Trẻ 8 tuổi trả:|3 bảng|5 bảng|miễn phí
      Đóng cửa lúc:|9 giờ tối|6 giờ tối|9 giờ sáng
    `],
    talk: `
      What time do shops open in your town?|Most shops open at eight.
      How much is a bus ticket where you live?|A ticket costs about seven thousand dong.
    `,
    writing: ['Viết một thông báo ngắn về giờ mở cửa và giá vé của một nơi.', 25, 60, 'City Museum. Open from 9 a.m. to 5 p.m. Closed on Mondays. Adults pay 30,000 dong and students get a discount.']
  }),

  chapter('c-p1-read', 'a2', 'basic', 'Reading part 1: tin nhắn và thông báo ngắn', {
    goal: 'Đọc tin nhắn, biển báo, email ngắn và chọn đúng từ.',
    notes: ['Đọc **cả câu** trước khi chọn từ.', 'Nhìn từ **trước và sau** chỗ trống: giới từ, mạo từ, thì.', 'Biển báo hay dùng: **No …**, **Please …**, **… only**.'],
    words: `
      💌|message|tin nhắn|I got your message.
      🪧|notice|thông báo|Read the notice on the door.
      ⛔|not allowed|không được phép|Smoking is not allowed.
      🙏|please|xin vui lòng|Please wait here.
      ⌛|late|muộn|Sorry, I will be late.
      🔙|back|trở lại|I will be back soon.
      📦|deliver|giao hàng|They deliver on Fridays.
      ❌|cancel|hủy|We must cancel the class.
      🆓|free|miễn phí, rảnh|Entry is free.
      📌|remember|nhớ|Remember to bring your book.
    `,
    frames: `
      Sorry, I will be ___.|Xin lỗi, tôi sẽ ___.|late=đến muộn;busy=bận;back soon=quay lại ngay;away=đi vắng
      Please remember to ___ your book.|Nhớ ___ sách nhé.|bring=mang theo;return=trả lại;read=đọc;buy=mua
      ___ is not allowed here.|Ở đây không được ___.|Smoking=hút thuốc;Parking=đỗ xe;Swimming=bơi;Eating=ăn uống
    `,
    examples: `
      Back in ten minutes.|Mười phút nữa quay lại.
      Please keep quiet in the library.|Vui lòng giữ trật tự trong thư viện.
      Today's class is cancelled.|Buổi học hôm nay bị hủy.
      Can you buy some milk on your way home?|Trên đường về mua giúp ít sữa nhé?
    `,
    choices: `
      Can you pick me ___ at six?|up|on|out
      I'm waiting ___ the bus.|for|to|at
      Please don't ___ late.|be|is|being
      "No parking" nghĩa là:|cấm đỗ xe|bãi đỗ miễn phí|không có xe
      "Staff only" nghĩa là:|chỉ dành cho nhân viên|nhân viên nghỉ|tuyển nhân viên
      Thank you ___ your email.|for|to|of
    `,
    fills: `
      The lesson is cancel___. (viết cả từ)=cancelled|canceled
      I will be ___ in five minutes. (quay lại)=back
      Remember ___ bring your ID.=to
    `,
    orders: ['Please keep quiet in this room.', 'Can you buy some milk for me?'],
    listens: `
      I'm going to be twenty minutes late.|Trễ bao lâu?|20 phút|12 phút|2 tiếng
      The class is cancelled today, but we meet on Friday.|Hôm nay:|nghỉ học|học bù|thi
      Don't forget to bring your passport.|Cần mang:|hộ chiếu|vé|tiền
    `,
    reading: ['Hi Sam, the meeting is now at 3, not 2. Can you print the report before then? I have to leave early, so please send me your notes tonight. Thanks, Jo', `
      Họp lúc:|3 giờ|2 giờ|4 giờ
      Sam cần làm gì trước họp?|In báo cáo|Gửi ghi chú|Đặt phòng
      Khi nào gửi ghi chú?|Tối nay|Ngày mai|Trước 2 giờ
    `],
    talk: `
      What messages do you usually send?|I usually send messages to my family about dinner.
      What notices can you see at your school or work?|There is a notice: "Please keep quiet".
    `,
    writing: ['Viết tin nhắn báo bạn rằng bạn sẽ đến muộn, nêu lý do và giờ đến.', 25, 55, 'Hi Mai, I am sorry but I will be late. The bus is very slow today. I will be there at half past seven. Please wait for me. Nam']
  })
]
