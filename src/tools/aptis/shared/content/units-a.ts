/** Practice lessons for real situations, part 1: oneself, home, workplace, a day. Hand-written; `voa` is the course lesson on the same topic. */
import { unit } from './types'

export const UNITS_A = [
  unit('u-hello', 'start', '🤝', 'Chào hỏi & câu cứu nguy', [1], {
    phrases: `
      Hello! Nice to meet you.|Xin chào! Rất vui được gặp bạn.
      How are you today?|Hôm nay bạn thế nào?
      I'm fine, thank you. And you?|Mình khỏe, cảm ơn. Còn bạn?
      Good morning.|Chào buổi sáng.
      Good evening.|Chào buổi tối.
      Goodbye. See you tomorrow.|Tạm biệt. Mai gặp lại.
      Sorry, I don't understand.|Xin lỗi, tôi không hiểu.
      Can you say that again, please?|Bạn nói lại được không?
      Please speak more slowly.|Làm ơn nói chậm hơn.
      What does this word mean?|Từ này nghĩa là gì?
      How do you spell it?|Từ đó đánh vần thế nào?
      Excuse me, can you help me?|Xin lỗi, bạn giúp tôi được không?
      Thank you very much.|Cảm ơn bạn rất nhiều.
      You're welcome.|Không có gì.
    `,
    patterns: `
      Good ___, teacher.|Chào buổi ___, thầy/cô.|morning;afternoon;evening
      See you ___.|Hẹn gặp bạn ___.|tomorrow;on Monday;next week;soon
      How do you say ___ in English?|___ tiếng Anh nói thế nào?|"quả táo";"trường học";"con mèo"
    `,
    model: `
      Hello, everyone.|Chào mọi người.
      My name is Hoa.|Tên tôi là Hoa.
      I'm learning English.|Tôi đang học tiếng Anh.
      My English is not very good yet.|Tiếng Anh của tôi chưa tốt lắm.
      Please speak slowly.|Xin hãy nói chậm.
      Thank you for your help.|Cảm ơn bạn đã giúp.
    `,
    dialogue: `
      Ben|Good morning! Are you new here?
      Hoa|Yes, I am. Sorry, can you speak more slowly?
      Ben|Of course. I am Ben. What is your name?
      Hoa|My name is Hoa.
      Ben|How do you spell it?
      Hoa|H, O, A.
      Ben|Nice to meet you, Hoa.
      Hoa|Nice to meet you too.
    `,
    check: `
      Hoa muốn Ben làm gì?|Nói chậm hơn|Nói to hơn|Viết ra giấy
      Tên Hoa đánh vần là:|H, O, A|H, A, O|W, H, A
    `,
    choices: `
      "How are you?" – Đáp:|I'm fine, thanks.|I'm twenty.|I'm a student.
      "Thank you." – Đáp:|You're welcome.|Yes, I am.|Goodbye.
      Gặp ai lần đầu, bạn nói:|Nice to meet you.|See you again yesterday.|You're welcome.
      Không nghe rõ, bạn nói:|Sorry, can you repeat that?|Sorry, can you meet that?|Sorry, what you say?
      Chào lúc 8 giờ tối khi vừa gặp:|Good evening.|Good night.|Good morning.|"Good night" là lời chào khi đi ngủ hoặc chia tay buổi tối.
      Cách hỏi nghĩa của từ:|What does this word mean?|What mean this word?|What is mean this word?
    `,
    fills: `
      Nice to ___ you.=meet
      How ___ you today?=are
      Can you ___ me, please?=help
      My name ___ Hoa.=is|'s
      Sorry, I don't ___ .=understand
    `,
    orders: ['Can you say that again please?', 'I am learning English.', 'What does this word mean?'],
    talk: `
      Hello! How are you today?|I'm fine, thank you. And you?
      What's your name?|My name is Hoa.
      How do you spell your name?|It's H, O, A.
      Are you learning English?|Yes, I am. I study every day.
      It's late. Goodbye!|Goodbye. See you tomorrow.
    `,
    writing: ['Viết lời chào lớp học mới: chào, nói tên, nói bạn đang học tiếng Anh, nhờ mọi người nói chậm.', 20, 40,
      'Hello, everyone. My name is Hoa. I am new here. I am learning English, but my English is not very good yet. Please speak slowly. Thank you.']
  }),

  unit('u-intro', 'start', '🙋', 'Giới thiệu bản thân', [2, 16], {
    phrases: `
      Let me introduce myself.|Để tôi tự giới thiệu.
      My name is Minh Tran.|Tên tôi là Trần Minh.
      You can call me Minh.|Bạn có thể gọi tôi là Minh.
      I am twenty-five years old.|Tôi 25 tuổi.
      I come from Vietnam.|Tôi đến từ Việt Nam.
      I was born in Hue.|Tôi sinh ra ở Huế.
      Now I live in Ho Chi Minh City.|Hiện tôi sống ở TP. Hồ Chí Minh.
      I work as a software developer.|Tôi làm lập trình viên.
      I am a student at a university.|Tôi là sinh viên đại học.
      I am single.|Tôi còn độc thân.
      I am married and I have one child.|Tôi đã lập gia đình và có một con.
      In my free time, I like reading.|Lúc rảnh tôi thích đọc sách.
      I want to improve my English.|Tôi muốn cải thiện tiếng Anh.
      That's all about me.|Đó là tất cả về tôi.
    `,
    patterns: `
      I come from ___.|Tôi đến từ ___.|Vietnam;Da Nang;a small town;the countryside
      I work as ___.|Tôi làm ___.|a nurse;a teacher;an accountant;a sales assistant
      In my free time, I like ___.|Lúc rảnh tôi thích ___.|cooking;playing football;listening to music;watching films
      I am learning English because ___.|Tôi học tiếng Anh vì ___.|I need it for work;I want to travel;I have an exam
    `,
    model: `
      Hi, let me introduce myself.|Chào, để tôi tự giới thiệu.
      My name is Tran Minh, but you can call me Minh.|Tên tôi là Trần Minh, bạn cứ gọi tôi là Minh.
      I'm twenty-five years old and I come from Hue.|Tôi 25 tuổi, quê ở Huế.
      I now live in Ho Chi Minh City with two friends.|Hiện tôi sống ở TP.HCM với hai người bạn.
      I work as a software developer for a small company.|Tôi làm lập trình viên cho một công ty nhỏ.
      In my free time, I like playing football and listening to music.|Lúc rảnh tôi thích đá bóng và nghe nhạc.
      I'm learning English because I need it for my job.|Tôi học tiếng Anh vì công việc cần.
    `,
    dialogue: `
      Emma|Hi, I'm Emma. I don't think we've met.
      Minh|Hi Emma, I'm Minh. Nice to meet you.
      Emma|Nice to meet you too. Where are you from, Minh?
      Minh|I'm from Hue, but I live in Ho Chi Minh City now.
      Emma|Oh, nice. What do you do?
      Minh|I'm a software developer. And you?
      Emma|I teach English at a language centre.
      Minh|Really? I'd love to improve my English!
      Emma|Then let's talk more often.
    `,
    check: `
      Minh quê ở đâu?|Hue|Ho Chi Minh City|Hanoi
      Emma làm nghề gì?|an English teacher|a software developer|a student
      Hiện Minh sống ở đâu?|Ho Chi Minh City|Hue|a language centre
    `,
    choices: `
      Câu đúng:|I am twenty-five years old.|I have twenty-five years old.|I am twenty-five years.|Nói tuổi dùng "be", không dùng "have".
      Câu đúng:|I'm a student.|I'm student.|I a student.|Nghề số ít cần a/an.
      "Where are you from?" – Đáp:|I'm from Vietnam.|I'm in the morning.|I go to Vietnam.
      "What do you do?" hỏi về:|nghề nghiệp|việc đang làm ngay lúc này|sở thích cuối tuần
      I work ___ a teacher.|as|like to|for being
      I was born ___ 1999.|in|on|at
      I'm interested ___ music.|in|on|with
    `,
    fills: `
      Let me introduce ___.=myself
      I come ___ Vietnam.=from
      You can ___ me Minh.=call
      I was ___ in Hue.=born
      I'm learning English ___ I need it for work.=because
    `,
    orders: ['I come from a small town in Vietnam.', 'What do you do in your free time?', 'I am learning English because I need it.', 'Let me introduce myself.'],
    talk: `
      Can you introduce yourself?|Hi, my name is Minh. I'm twenty-five and I come from Hue.
      Where do you live now?|I live in Ho Chi Minh City with two friends.
      What do you do?|I work as a software developer.
      What do you like doing in your free time?|I like playing football and listening to music.
      Why are you learning English?|Because I need it for my job.
    `,
    writing: ['Viết đoạn giới thiệu bản thân: tên, tuổi, quê, nơi ở, công việc/học tập, sở thích, lý do học tiếng Anh.', 40, 70,
      "Hi, my name is Minh and I am twenty-five years old. I come from Hue, but now I live in Ho Chi Minh City. I work as a software developer. In my free time, I like playing football and listening to music. I am learning English because I need it for my job."]
  }),

  unit('u-family', 'start', '👨‍👩‍👧', 'Giới thiệu gia đình', [12], {
    phrases: `
      There are four people in my family.|Gia đình tôi có bốn người.
      This is my father.|Đây là bố tôi.
      My mother is a nurse.|Mẹ tôi là y tá.
      I have an older brother.|Tôi có một anh trai.
      I have a younger sister.|Tôi có một em gái.
      I am an only child.|Tôi là con một.
      My parents live in the countryside.|Bố mẹ tôi sống ở quê.
      How old is your sister?|Em gái bạn bao nhiêu tuổi?
      She is two years younger than me.|Em ấy kém tôi hai tuổi.
      My grandparents are retired.|Ông bà tôi đã nghỉ hưu.
      We usually have dinner together.|Chúng tôi thường ăn tối cùng nhau.
      I get on well with my brother.|Tôi hợp với anh trai.
      My father is tall and quiet.|Bố tôi cao và ít nói.
      I love my family very much.|Tôi rất yêu gia đình.
    `,
    patterns: `
      My ___ is a farmer.|___ tôi là nông dân.|father;mother;uncle;aunt
      She is very ___.|Cô ấy rất ___.|kind;funny;hard-working;friendly
      We often ___ together at the weekend.|Cuối tuần chúng tôi thường ___ cùng nhau.|cook;watch films;go to the park;visit our grandparents
    `,
    model: `
      There are five people in my family: my parents, my brother, my sister and me.|Nhà tôi có năm người: bố mẹ, anh trai, em gái và tôi.
      My father is fifty-two and he drives a bus.|Bố tôi 52 tuổi, lái xe buýt.
      My mother is a nurse at a local hospital.|Mẹ tôi là y tá ở bệnh viện địa phương.
      My brother is older than me, and my sister is still at school.|Anh trai lớn hơn tôi, em gái còn đi học.
      I get on very well with my mother because she is a good listener.|Tôi rất hợp với mẹ vì mẹ biết lắng nghe.
      At the weekend, we usually cook and eat together.|Cuối tuần chúng tôi thường nấu và ăn cùng nhau.
    `,
    dialogue: `
      Lucy|Is this a photo of your family?
      Nam|Yes, it is. This is my mother and this is my father.
      Lucy|Who is the girl in the red dress?
      Nam|That's my younger sister, Chi. She is ten.
      Lucy|She looks like your mother.
      Nam|Yes, everyone says that. Do you have any brothers or sisters?
      Lucy|No, I don't. I'm an only child.
    `,
    check: `
      Cô bé mặc váy đỏ là ai?|Nam's younger sister|Nam's mother|Lucy's sister
      Lucy có anh chị em không?|Không, là con một|Có một em gái|Có một anh trai
      Chi mấy tuổi?|ten|seven|twelve
    `,
    choices: `
      My sister ___ long black hair.|has|have|is|Chủ ngữ she/he dùng "has".
      There ___ four people in my family.|are|is|have
      My brother is ___ than me.|taller|more tall|tallest
      "Who is she?" – Đáp:|She's my aunt.|She's fine.|She's thirty o'clock.
      Mẹ của bố là:|grandmother|aunt|mother-in-law
      This is my ___ car. (của bố mẹ tôi)|parents'|parent|parents is
      I get on well ___ my sister.|with|to|for
    `,
    fills: `
      How many people ___ there in your family?=are
      My father's brother is my ___.=uncle
      I'm an only ___.=child
      She looks ___ her mother.=like
      My mother ___ in a hospital.=works
    `,
    orders: ['There are four people in my family.', 'Do you have any brothers or sisters?', 'My mother is a very kind person.'],
    talk: `
      How many people are there in your family?|There are four people: my parents, my sister and me.
      What does your father do?|He is a bus driver.
      Do you have any brothers or sisters?|Yes, I have a younger sister.
      Who do you get on well with?|I get on well with my mother because she listens to me.
      What do you do together at the weekend?|We usually cook and eat together.
    `,
    writing: ['Tả gia đình bạn: số người, nghề của bố mẹ, một người bạn thân nhất trong nhà và lý do, việc cả nhà làm cùng nhau.', 40, 70,
      'There are four people in my family. My father is a bus driver and my mother is a nurse. I also have a younger sister. I get on very well with my mother because she is a good listener. At the weekend, we usually cook and eat together.']
  }),

  unit('u-home', 'a1', '🏠', 'Giới thiệu nơi ở', [9, 10], {
    phrases: `
      I live in a small flat.|Tôi sống trong một căn hộ nhỏ.
      My house is in the city centre.|Nhà tôi ở trung tâm thành phố.
      It is on the third floor.|Nó ở tầng ba.
      There are two bedrooms.|Có hai phòng ngủ.
      There is a balcony with some plants.|Có ban công trồng vài cây.
      The kitchen is next to the living room.|Bếp cạnh phòng khách.
      My bedroom is small but comfortable.|Phòng ngủ của tôi nhỏ nhưng thoải mái.
      There is a desk near the window.|Có bàn làm việc gần cửa sổ.
      I share the flat with a friend.|Tôi ở chung căn hộ với một người bạn.
      The rent is quite cheap.|Tiền thuê khá rẻ.
      It is very quiet at night.|Ban đêm rất yên tĩnh.
      My favourite room is the kitchen.|Phòng tôi thích nhất là bếp.
      I have lived here for two years.|Tôi sống ở đây hai năm rồi.
      Would you like to come over?|Bạn muốn qua nhà tôi chơi không?
    `,
    patterns: `
      I live in ___.|Tôi sống ở ___.|a flat;a house;a shared room;a dormitory
      There is ___ in my room.|Phòng tôi có ___.|a bed;a wardrobe;a bookshelf;a fan
      The sofa is ___ the window.|Ghế sofa ở ___ cửa sổ.|next to;under;opposite;in front of
      I like my home because it is ___.|Tôi thích nhà mình vì nó ___.|quiet;bright;convenient;cosy
    `,
    model: `
      I live in a small flat in District Seven.|Tôi sống trong một căn hộ nhỏ ở Quận 7.
      It's on the fifth floor, so I get a nice view.|Nó ở tầng năm nên tôi có tầm nhìn đẹp.
      There are two bedrooms, a living room, a kitchen and a bathroom.|Có hai phòng ngủ, phòng khách, bếp và phòng tắm.
      My bedroom isn't big, but it's very comfortable.|Phòng ngủ của tôi không lớn nhưng rất thoải mái.
      There's a desk next to the window where I study every evening.|Có bàn học cạnh cửa sổ, tối nào tôi cũng học ở đó.
      I share the flat with a friend, so the rent isn't too high.|Tôi ở chung với bạn nên tiền thuê không quá cao.
      I like living here because it's quiet and close to a market.|Tôi thích ở đây vì yên tĩnh và gần chợ.
    `,
    dialogue: `
      Anna|So, where do you live now?
      Duy|I've just moved into a flat near the river.
      Anna|Great! What's it like?
      Duy|It's small, but it's bright. There's one bedroom and a big balcony.
      Anna|Is there a lift?
      Duy|No, there isn't, and I live on the fourth floor.
      Anna|That's good exercise! Is the rent expensive?
      Duy|Not really. Would you like to come over on Saturday?
      Anna|I'd love to.
    `,
    check: `
      Căn hộ của Duy có mấy phòng ngủ?|one|two|four
      Điều nào đúng?|There is no lift.|The flat is dark.|The rent is very high.
      Duy mời Anna đến khi nào?|on Saturday|on Sunday|tonight
    `,
    choices: `
      ___ two windows in my bedroom.|There are|There is|It has got are
      ___ a fridge in the kitchen.|There is|There are|They are
      The lamp is ___ the table.|on|in the|at
      I live ___ the second floor.|on|in|at
      "What's your flat like?" – Đáp:|It's small but bright.|Yes, I like it.|I like flats.
      There aren't ___ chairs.|any|some|a
      Nói thời gian đã sống:|I have lived here for two years.|I live here since two years.|I am living here from two years.
    `,
    fills: `
      There ___ a balcony in my flat.=is
      My house is ___ the city centre.=in
      The bathroom is next ___ the bedroom.=to
      I ___ the flat with a friend. (ở chung)=share
      Would you like to come ___?=over|round
    `,
    orders: ['There are two bedrooms in my flat.', 'The kitchen is next to the living room.', 'I have lived here for two years.', 'What is your new house like?'],
    talk: `
      Where do you live?|I live in a small flat in District Seven.
      How many rooms are there?|There are two bedrooms, a living room and a kitchen.
      What is your favourite room?|My favourite room is the kitchen because I love cooking.
      Who do you live with?|I share the flat with a friend.
      Is there anything you would like to change?|I would like to have a bigger balcony.
    `,
    writing: ['Tả nơi bạn ở cho một người bạn nước ngoài: loại nhà, vị trí, các phòng, phòng bạn thích, một điều muốn thay đổi.', 50, 80,
      "I live in a small flat on the fifth floor. There are two bedrooms, a living room and a kitchen. My favourite place is my bedroom because there is a desk next to the window. It is quiet and comfortable. The only problem is that there is no balcony, so I would like to have one."]
  }),

  unit('u-area', 'a1', '🗺️', 'Khu phố & hỏi đường', [5, 6, 11], {
    phrases: `
      Excuse me, where is the bank?|Xin hỏi ngân hàng ở đâu?
      Is there a pharmacy near here?|Gần đây có hiệu thuốc không?
      Go straight on.|Đi thẳng.
      Turn left at the traffic lights.|Rẽ trái ở đèn giao thông.
      Take the second street on the right.|Rẽ vào đường thứ hai bên phải.
      It is opposite the post office.|Nó đối diện bưu điện.
      It is between the café and the school.|Nó nằm giữa quán cà phê và trường học.
      It is on the corner.|Nó ở góc đường.
      It is about five minutes on foot.|Đi bộ khoảng năm phút.
      How far is it from here?|Cách đây bao xa?
      My neighbourhood is quite lively.|Khu tôi khá sôi động.
      There is a big park near my house.|Gần nhà tôi có công viên lớn.
      The streets are crowded in the evening.|Buổi tối đường đông.
      Everything is close to my home.|Mọi thứ đều gần nhà tôi.
    `,
    patterns: `
      Is there ___ near here?|Gần đây có ___ không?|a supermarket;a bus stop;an ATM;a hospital
      It's ___ the library.|Nó ___ thư viện.|next to;opposite;behind;in front of
      My neighbourhood is ___.|Khu tôi ___.|quiet;busy;safe;green
    `,
    model: `
      I live in a busy neighbourhood not far from the centre.|Tôi sống ở một khu đông đúc không xa trung tâm.
      There's a market at the end of my street.|Cuối đường nhà tôi có một cái chợ.
      Opposite the market, there's a small café where I often have breakfast.|Đối diện chợ có quán cà phê nhỏ, tôi hay ăn sáng ở đó.
      The nearest bus stop is only two minutes away on foot.|Trạm xe buýt gần nhất đi bộ chỉ hai phút.
      The only thing I don't like is the traffic in the morning.|Điều duy nhất tôi không thích là giao thông buổi sáng.
      Overall, it's a convenient place to live.|Nhìn chung đó là nơi sống tiện lợi.
    `,
    dialogue: `
      Visitor|Excuse me, is there a bank near here?
      Local|Yes, there's one on King Street.
      Visitor|How do I get there?
      Local|Go straight on and turn right at the traffic lights.
      Visitor|Right at the lights. And then?
      Local|The bank is on your left, opposite the cinema.
      Visitor|Is it far?
      Local|No, it's about five minutes on foot.
      Visitor|Thank you very much.
    `,
    check: `
      Ở đèn giao thông phải rẽ:|right|left|không rẽ, đi thẳng
      Ngân hàng đối diện:|the cinema|the post office|the café
      Đi bộ mất khoảng:|five minutes|fifteen minutes|fifty minutes
    `,
    choices: `
      ___ at the traffic lights.|Turn left|Turning left|Turns left|Chỉ đường dùng động từ nguyên mẫu.
      The park is ___ the school and the library.|between|among|middle
      It's ten minutes ___ foot.|on|by|with|on foot, nhưng by bus, by car.
      I go to work ___ bus.|by|on foot with|in the
      Hỏi đường lịch sự:|Excuse me, could you tell me where the station is?|Where station?|Tell me station now.
      "Opposite" nghĩa là:|đối diện|bên cạnh|phía sau
      There aren't many trees, ___ there is a nice lake.|but|because|so
    `,
    fills: `
      Go ___ on until you see the church.=straight
      The shop is ___ the corner.=on|at
      How ___ is it from here?=far
      Is ___ a supermarket near here?=there
      The bank is next ___ the hotel.=to
    `,
    orders: ['Is there a bank near here?', 'Turn left at the traffic lights.', 'The café is opposite the market.', 'How do I get to the station?'],
    talk: `
      What is your neighbourhood like?|It's busy but very convenient.
      What is there near your house?|There's a market, a café and a bus stop.
      How do you get from your house to the nearest shop?|I go straight on and turn left. It takes two minutes.
      What don't you like about your area?|The traffic is terrible in the morning.
      Excuse me, is there a pharmacy near here?|Yes, there is. It's next to the bank.
    `,
    writing: ['Viết về khu phố của bạn: ở đâu, có gì gần nhà, điều thích và không thích.', 50, 80,
      "I live in a busy neighbourhood near the city centre. There is a market at the end of my street and a small café opposite it. The bus stop is only two minutes away on foot. I like my area because everything is close. However, I don't like the traffic in the morning because it is very noisy."]
  }),

  unit('u-work', 'a1', '💼', 'Công việc & nơi làm việc', [3, 4, 19], {
    phrases: `
      I work for a technology company.|Tôi làm cho một công ty công nghệ.
      I work in the sales department.|Tôi làm ở phòng kinh doanh.
      My office is on the tenth floor.|Văn phòng tôi ở tầng mười.
      I am responsible for answering emails.|Tôi phụ trách trả lời email.
      I usually start work at eight thirty.|Tôi thường bắt đầu làm lúc 8 rưỡi.
      I finish work at six o'clock.|Tôi tan làm lúc 6 giờ.
      I have a meeting every Monday.|Thứ Hai nào tôi cũng họp.
      My colleagues are very helpful.|Đồng nghiệp của tôi rất nhiệt tình.
      My manager is friendly but strict.|Quản lý của tôi thân thiện nhưng nghiêm.
      I sit next to the window.|Tôi ngồi cạnh cửa sổ.
      We have a one-hour lunch break.|Chúng tôi được nghỉ trưa một tiếng.
      Sometimes I have to work late.|Đôi khi tôi phải làm muộn.
      I enjoy my job because I learn a lot.|Tôi thích công việc vì học được nhiều.
      I work from home on Fridays.|Thứ Sáu tôi làm ở nhà.
    `,
    patterns: `
      I am responsible for ___.|Tôi phụ trách ___.|training new staff;writing reports;helping customers;testing software
      I have to ___ every day.|Ngày nào tôi cũng phải ___.|answer the phone;check my email;talk to clients;fill in forms
      The best thing about my job is ___.|Điều tuyệt nhất trong việc của tôi là ___.|my team;the flexible hours;the salary;learning new things
    `,
    model: `
      I work for a small technology company in the city centre.|Tôi làm cho một công ty công nghệ nhỏ ở trung tâm.
      I've worked there for about two years.|Tôi làm ở đó khoảng hai năm rồi.
      My job is to test our mobile app and report problems.|Việc của tôi là kiểm thử ứng dụng di động và báo lỗi.
      Our office is bright, with large windows and lots of plants.|Văn phòng sáng sủa, cửa sổ lớn và nhiều cây.
      I usually start at half past eight and finish at six.|Tôi thường làm từ 8 rưỡi đến 6 giờ.
      My colleagues are friendly, and we often have lunch together.|Đồng nghiệp thân thiện, chúng tôi hay ăn trưa cùng nhau.
      The only problem is that we sometimes have too many meetings.|Vấn đề duy nhất là đôi khi họp quá nhiều.
    `,
    dialogue: `
      Sam|How's your new job, Linh?
      Linh|It's great, thanks. I'm really enjoying it.
      Sam|What do you do exactly?
      Linh|I work in customer service. I answer questions by phone and email.
      Sam|What time do you start?
      Linh|At eight, but on Fridays I work from home and start at nine.
      Sam|And what are your colleagues like?
      Linh|They're very helpful. My manager is a bit strict, though.
    `,
    check: `
      Linh làm ở bộ phận nào?|customer service|sales|accounting
      Thứ Sáu Linh làm gì?|works from home|has a day off|starts at eight
      Linh nhận xét gì về quản lý?|hơi nghiêm khắc|rất vui tính|hay đi vắng
    `,
    choices: `
      I work ___ a bank.|for|as|to|work for + công ty; work as + nghề.
      She works ___ an accountant.|as|for|in
      I am responsible ___ the website.|for|of|with
      I ___ to wear a uniform. (bắt buộc)|have|must|can
      My brother ___ in an office.|works|work|working
      What time ___ you finish work?|do|are|does
      "Colleague" nghĩa là:|đồng nghiệp|khách hàng|sếp
    `,
    fills: `
      I work ___ home on Fridays.=from
      We have a meeting ___ Monday morning.=on
      I am responsible ___ answering emails.=for
      I ___ worked here for two years.=have|'ve
      I start work ___ eight o'clock.=at
    `,
    orders: ['I work for a small technology company.', 'What time do you start work?', 'My colleagues are very friendly.', 'Sometimes I have to work late.'],
    talk: `
      Where do you work?|I work for a small technology company.
      What do you do there?|I test our mobile app and report problems.
      What time do you start and finish?|I start at half past eight and finish at six.
      What are your colleagues like?|They're friendly and helpful.
      What do you like about your job?|I like it because I learn a lot.
    `,
    writing: ['Viết về công việc (hoặc việc học) của bạn: nơi làm, nhiệm vụ, giờ giấc, đồng nghiệp, điều thích và chưa thích.', 50, 90,
      "I work for a small technology company in the city centre. My job is to test our app and report problems. I usually start at half past eight and finish at six. My colleagues are friendly and we often have lunch together. I enjoy my job because I learn a lot, but sometimes we have too many meetings."]
  }),

  unit('u-commute', 'a1', '🛵', 'Nói về nơi ở và chỗ làm: đi lại', [8, 11], {
    phrases: `
      I live about ten kilometres from my office.|Tôi ở cách chỗ làm khoảng mười cây số.
      It takes me thirty minutes to get to work.|Tôi mất ba mươi phút để đến chỗ làm.
      I go to work by motorbike.|Tôi đi làm bằng xe máy.
      I usually take the bus.|Tôi thường đi xe buýt.
      I walk to school.|Tôi đi bộ đến trường.
      I leave home at half past seven.|Tôi ra khỏi nhà lúc 7 rưỡi.
      The traffic is very bad in the morning.|Buổi sáng giao thông rất tệ.
      I often get stuck in a traffic jam.|Tôi hay bị kẹt xe.
      It is faster than going by car.|Nhanh hơn đi ô tô.
      My office is closer than my old school.|Chỗ làm gần hơn trường cũ.
      I listen to English on the way.|Trên đường tôi nghe tiếng Anh.
      I get home at about seven.|Khoảng 7 giờ tôi về đến nhà.
      I would like to live closer to work.|Tôi muốn ở gần chỗ làm hơn.
      Working from home saves a lot of time.|Làm ở nhà tiết kiệm nhiều thời gian.
    `,
    patterns: `
      It takes me ___ to get to work.|Tôi mất ___ để đến chỗ làm.|ten minutes;half an hour;nearly an hour
      I usually go there by ___.|Tôi thường đến đó bằng ___.|motorbike;bus;bike;train
      I prefer working ___ because ___.|Tôi thích làm ở ___ vì ___.|at home — it is quiet;at the office — I can talk to my team;in a café — I like the music
    `,
    model: `
      I live in the south of the city, but my office is in the centre.|Tôi ở phía nam thành phố, còn văn phòng ở trung tâm.
      It's about ten kilometres, and it takes me around half an hour by motorbike.|Khoảng mười cây số, đi xe máy mất chừng nửa tiếng.
      I leave home at half past seven to avoid the worst traffic.|Tôi đi lúc 7 rưỡi để tránh giờ kẹt xe nặng nhất.
      Sometimes I take the bus, because I can listen to English podcasts on the way.|Đôi khi tôi đi buýt vì trên đường nghe được podcast tiếng Anh.
      My home is quieter than my workplace, so I like studying there in the evening.|Nhà tôi yên tĩnh hơn chỗ làm nên tối tôi thích học ở nhà.
      In the future, I'd like to live closer to work.|Sau này tôi muốn ở gần chỗ làm hơn.
    `,
    dialogue: `
      Kim|Do you live near the office?
      Phong|Not really. I live in Thu Duc.
      Kim|That's quite far. How do you get here?
      Phong|I usually come by motorbike. It takes about fifty minutes.
      Kim|Why don't you take the metro?
      Phong|I tried it last week. It was faster than my motorbike!
      Kim|Then you should take it every day.
      Phong|Yes, I think I will.
    `,
    check: `
      Phong thường đi làm bằng gì?|motorbike|metro|bus
      Đi xe máy mất bao lâu?|about fifty minutes|about fifteen minutes|about an hour and a half
      Phong thấy metro thế nào?|faster than his motorbike|more expensive|too crowded
    `,
    choices: `
      It ___ me twenty minutes to get there.|takes|spends|costs|It takes + người + thời gian + to V.
      I go to work ___ foot.|on|by|with
      The metro is ___ than the bus.|faster|more fast|fastest
      My new flat is ___ to the office than my old one.|closer|more close|close
      ___ do you get to work? – By bus.|How|What|Where
      How long does it ___?|take|takes|taking
      I'd like ___ closer to work.|to live|living in|live
    `,
    fills: `
      It takes me half ___ hour.=an
      I usually go to work ___ motorbike.=by
      I often get stuck in a traffic ___.=jam
      ___ long does it take?=how
      My home is quieter ___ my office.=than
    `,
    orders: ['How do you get to work every day?', 'It takes me about thirty minutes.', 'My home is quieter than my workplace.', 'I would like to live closer to work.'],
    talk: `
      Where do you live, and where do you work?|I live in the south of the city and I work in the centre.
      How do you get to work or school?|I usually go by motorbike.
      How long does it take?|It takes me about half an hour.
      Do you prefer working at home or at the office?|I prefer the office because I can talk to my team.
      What would you change about your journey?|I'd like to have less traffic.
    `,
    writing: ['So sánh nơi ở và chỗ làm/học: khoảng cách, đi bằng gì, mất bao lâu, nơi nào yên tĩnh hơn, mong muốn của bạn.', 50, 90,
      "I live in the south of the city, about ten kilometres from my office. I usually go to work by motorbike and it takes me half an hour. The traffic is very bad in the morning. My home is quieter than my workplace, so I like studying there. In the future, I would like to live closer to work."]
  }),

  unit('u-day', 'a1', '⏰', 'Một ngày của tôi', [7, 18], {
    phrases: `
      I wake up at six o'clock.|Tôi thức dậy lúc 6 giờ.
      I get up ten minutes later.|Mười phút sau tôi rời giường.
      I brush my teeth and wash my face.|Tôi đánh răng và rửa mặt.
      I have breakfast at home.|Tôi ăn sáng ở nhà.
      Then I get dressed.|Rồi tôi thay quần áo.
      I have lunch with my colleagues.|Tôi ăn trưa với đồng nghiệp.
      After work, I go to the gym.|Tan làm tôi đi tập gym.
      I cook dinner at seven.|Tôi nấu bữa tối lúc 7 giờ.
      I do the washing-up after dinner.|Ăn xong tôi rửa bát.
      I take a shower before bed.|Tôi tắm trước khi ngủ.
      I always study English for thirty minutes.|Tôi luôn học tiếng Anh ba mươi phút.
      I usually go to bed at eleven.|Tôi thường đi ngủ lúc 11 giờ.
      I never drink coffee at night.|Tôi không bao giờ uống cà phê buổi tối.
      At weekends, I sleep a bit longer.|Cuối tuần tôi ngủ thêm một chút.
    `,
    patterns: `
      I usually ___ in the morning.|Buổi sáng tôi thường ___.|do exercise;drink a cup of tea;read the news;water the plants
      After dinner, I often ___.|Sau bữa tối tôi hay ___.|watch TV;call my parents;go for a walk;play games
      I never ___ on weekdays.|Ngày thường tôi không bao giờ ___.|stay up late;eat out;sleep in
    `,
    model: `
      On weekdays, I usually get up at six.|Ngày thường tôi thường dậy lúc 6 giờ.
      First, I drink a glass of water and do some exercise.|Đầu tiên tôi uống ly nước và tập thể dục.
      Then I take a shower, get dressed and have breakfast.|Rồi tôi tắm, thay đồ và ăn sáng.
      I leave home at half past seven and start work at half past eight.|Tôi đi lúc 7 rưỡi, bắt đầu làm lúc 8 rưỡi.
      After work, I often buy some food and cook dinner.|Tan làm tôi hay mua đồ ăn và nấu tối.
      In the evening, I study English for half an hour before bed.|Buổi tối tôi học tiếng Anh nửa tiếng trước khi ngủ.
      I'm usually asleep by eleven o'clock.|Khoảng 11 giờ là tôi ngủ.
    `,
    dialogue: `
      Joe|What time do you usually get up?
      Mai|At half past five.
      Joe|So early! What do you do then?
      Mai|I go running in the park, and then I make breakfast.
      Joe|Do you ever sleep in?
      Mai|Only on Sundays.
      Joe|What do you do in the evening?
      Mai|I usually read, and I'm in bed by ten.
    `,
    check: `
      Mai dậy lúc mấy giờ?|half past five|half past six|five o'clock
      Mai chỉ ngủ nướng vào:|Sunday|Saturday|Monday
      Buổi sáng Mai làm gì?|goes running|goes to the gym|reads a book
    `,
    choices: `
      She ___ up at six every day.|gets|get|getting
      He ___ TV in the morning.|doesn't watch|don't watch|doesn't watches
      I ___ late. (không bao giờ)|am never|never am|am not never|Trạng từ tần suất đứng sau "be".
      I ___ breakfast at seven. (luôn)|always have|have always the|always am have
      ___ she cook every night?|Does|Do|Is
      "Do the washing-up" nghĩa là:|rửa bát|giặt quần áo|dọn phòng
      I take a shower ___ I go to bed.|before|during|until
    `,
    fills: `
      I usually get ___ at six. (rời giường)=up
      What time do you go to ___?=bed
      She ___ lunch at noon. (have)=has
      I brush my ___ twice a day.=teeth
      First I get dressed, ___ I have breakfast. (rồi)=then|and then
    `,
    orders: ['What time do you usually get up?', 'I never drink coffee at night.', 'She always has breakfast at home.', 'After work I go to the gym.'],
    talk: `
      What time do you get up on weekdays?|I usually get up at six.
      What do you do in the morning?|I do some exercise, take a shower and have breakfast.
      What do you do after work or school?|I often cook dinner and call my parents.
      What time do you go to bed?|I go to bed at about eleven.
      How is your weekend different?|At weekends, I sleep longer and meet my friends.
    `,
    writing: ['Viết về một ngày thường của bạn từ sáng đến tối, dùng trạng từ tần suất và từ nối (first, then, after that).', 50, 90,
      "On weekdays, I usually get up at six. First, I do some exercise and take a shower. Then I have breakfast and leave home at half past seven. After work, I often buy some food and cook dinner. In the evening, I always study English for half an hour. I go to bed at about eleven."]
  })
]
