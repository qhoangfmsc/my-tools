/** Bài thực hành phần 2: sở thích, ăn uống, mua sắm, hẹn gặp, kể chuyện, kế hoạch, sức khoẻ, công việc qua điện thoại và email. */
import { unit } from './types'

export const UNITS_B = [
  unit('u-hobby', 'a1', '🎸', 'Sở thích & thời gian rảnh', [15, 20], {
    phrases: `
      What do you like doing in your free time?|Lúc rảnh bạn thích làm gì?
      I enjoy playing the guitar.|Tôi thích chơi guitar.
      I'm really into photography.|Tôi rất mê chụp ảnh.
      I love going to the cinema.|Tôi thích đi xem phim.
      I don't mind cooking.|Tôi không ngại nấu ăn.
      I can't stand getting up early.|Tôi không chịu nổi việc dậy sớm.
      I play football twice a week.|Tôi đá bóng hai lần một tuần.
      I go swimming at weekends.|Cuối tuần tôi đi bơi.
      I can swim quite well.|Tôi bơi khá tốt.
      I started drawing three years ago.|Tôi bắt đầu vẽ ba năm trước.
      It helps me relax.|Nó giúp tôi thư giãn.
      I'm not very good at singing.|Tôi hát không hay lắm.
      Would you like to try it?|Bạn muốn thử không?
      My favourite kind of music is pop.|Thể loại nhạc tôi thích nhất là pop.
    `,
    patterns: `
      I enjoy ___.|Tôi thích ___.|reading novels;gardening;cycling;taking photos
      I'm good at ___.|Tôi giỏi ___.|cooking;drawing;fixing things;speaking in public
      I like it because it is ___.|Tôi thích vì nó ___.|relaxing;exciting;cheap;healthy
    `,
    model: `
      In my free time, I'm really into cycling.|Lúc rảnh tôi rất mê đạp xe.
      I started two years ago because I wanted to get fit.|Tôi bắt đầu hai năm trước vì muốn khỏe hơn.
      I usually ride around the lake on Saturday mornings.|Sáng thứ Bảy tôi thường đạp quanh hồ.
      Sometimes my friend joins me, and we stop for coffee afterwards.|Đôi khi bạn tôi đi cùng, xong chúng tôi uống cà phê.
      I enjoy it because it helps me relax after a busy week.|Tôi thích vì nó giúp thư giãn sau tuần bận rộn.
      When the weather is bad, I stay at home and watch films.|Khi trời xấu tôi ở nhà xem phim.
    `,
    dialogue: `
      Alex|What are you doing this weekend?
      Thu|I'm going to my painting class.
      Alex|I didn't know you could paint!
      Thu|I'm not very good yet. I only started in May.
      Alex|Do you enjoy it?
      Thu|Very much. It helps me forget about work. What about you?
      Alex|I'm into running. I run three times a week.
      Thu|I can't stand running!
    `,
    check: `
      Thu bắt đầu học vẽ khi nào?|in May|in March|three years ago
      Alex chạy bao nhiêu lần một tuần?|three times|twice|every day
      Thu nghĩ gì về chạy bộ?|rất ghét|rất thích|muốn thử
    `,
    choices: `
      I enjoy ___ in the sea.|swimming|to swim|swim|enjoy + V-ing.
      She is good ___ drawing.|at|in|on
      I can ___ the piano.|play|to play|playing
      I go ___ every Sunday.|fishing|to fishing|fish
      ___ you like to come with us?|Would|Do|Are
      I'm interested in ___ Japanese.|learning|learn|to learn
      "I can't stand it" nghĩa là:|tôi không chịu nổi|tôi không đứng được|tôi không ngại
    `,
    fills: `
      I'm really ___ photography. (mê)=into
      I play tennis ___ a week. (hai lần)=twice
      I started painting three years ___.=ago
      It helps me ___. (thư giãn)=relax
      What do you do in your free ___?=time
    `,
    orders: ['What do you like doing in your free time?', 'I am not very good at singing.', 'I started learning the guitar last year.'],
    talk: `
      What do you like doing in your free time?|I'm really into cycling.
      When did you start?|I started two years ago.
      How often do you do it?|I do it every Saturday morning.
      Why do you enjoy it?|Because it helps me relax.
      Is there anything you would like to learn?|I'd like to learn how to play the piano.
    `,
    writing: ['Viết về một sở thích: là gì, bắt đầu khi nào, làm bao lâu một lần, vì sao thích, rủ người đọc thử.', 50, 90,
      "In my free time, I really enjoy cycling. I started two years ago because I wanted to get fit. I usually ride around the lake on Saturday mornings, and sometimes my friend joins me. I love it because it helps me relax after a busy week. Would you like to try it with us one day?"]
  }),

  unit('u-food', 'a1', '🍜', 'Ăn uống & gọi món', [35], {
    phrases: `
      What would you like to eat?|Bạn muốn ăn gì?
      I'd like a bowl of noodles, please.|Cho tôi một tô mì.
      Can I have a glass of water?|Cho tôi một ly nước được không?
      I'm a bit hungry.|Tôi hơi đói.
      I'm really thirsty.|Tôi khát lắm.
      This soup is delicious.|Món súp này ngon quá.
      It's too spicy for me.|Cay quá với tôi.
      I don't eat meat.|Tôi không ăn thịt.
      How much sugar do you want?|Bạn muốn bao nhiêu đường?
      Just a little, please.|Chỉ một chút thôi.
      Could we have the bill, please?|Cho chúng tôi hóa đơn.
      I usually cook at home.|Tôi thường nấu ở nhà.
      We need some eggs and a few tomatoes.|Mình cần ít trứng và vài quả cà chua.
      My favourite dish is chicken rice.|Món tôi thích nhất là cơm gà.
    `,
    patterns: `
      I'd like ___, please.|Cho tôi ___.|a cup of tea;a plate of rice;some bread;the fish soup
      We haven't got any ___.|Mình không còn ___ nào.|milk;rice;onions;oil
      This dish is too ___.|Món này quá ___.|salty;sweet;hot;sour
    `,
    model: `
      My favourite food is pho, a Vietnamese noodle soup.|Món tôi thích nhất là phở.
      It's made with rice noodles, beef or chicken, and fresh herbs.|Phở gồm bánh phở, thịt bò hoặc gà và rau thơm.
      I usually have it for breakfast at a small shop near my house.|Tôi thường ăn sáng món này ở quán nhỏ gần nhà.
      A bowl doesn't cost much, and it keeps me full until lunch.|Một tô không đắt mà no đến trưa.
      I sometimes add a little chilli, but not too much.|Đôi khi tôi thêm chút ớt, không nhiều.
      If you visit Vietnam, you should definitely try it.|Nếu đến Việt Nam, bạn nhất định nên thử.
    `,
    dialogue: `
      Waiter|Good evening. Are you ready to order?
      Guest|Yes. I'd like the grilled fish, please.
      Waiter|Would you like rice or potatoes with that?
      Guest|Rice, please.
      Waiter|And anything to drink?
      Guest|Can I have an orange juice without ice?
      Waiter|Certainly. Anything else?
      Guest|No, thank you. That's all.
    `,
    check: `
      Khách gọi món gì?|grilled fish|fried chicken|noodle soup
      Khách ăn kèm:|rice|potatoes|bread
      Nước cam được yêu cầu:|không đá|thêm đường|cỡ lớn
    `,
    choices: `
      How ___ eggs do we need?|many|much|any
      How ___ water is there?|much|many|few
      Would you like ___ coffee?|some|any of|a few
      There isn't ___ bread.|any|some|many
      I'd like ___ apple.|an|a|some of
      Gọi món lịch sự:|Can I have the soup, please?|Give me the soup.|I take soup now, you bring.
      "Bill" ở nhà hàng là:|hóa đơn|thực đơn|tiền boa
    `,
    fills: `
      I'd ___ a cup of tea, please.=like
      Could we have the ___, please? (hóa đơn)=bill
      How ___ rice do you want?=much
      This soup is ___ salty for me. (quá)=too
      We need a ___ tomatoes. (vài)=few
    `,
    orders: ['Can I have a glass of water please?', 'How much sugar do you want?', 'We do not have any milk.', 'What would you like to drink?'],
    talk: `
      Are you ready to order?|Yes. I'd like a bowl of noodle soup, please.
      Anything to drink?|Can I have a glass of water, please?
      What is your favourite food?|My favourite food is pho.
      Do you often cook at home?|Yes, I usually cook dinner at home.
      Is there any food you don't like?|I don't like very spicy food.
    `,
    writing: ['Giới thiệu món ăn bạn thích: tên, nguyên liệu, ăn khi nào, ở đâu, vì sao nên thử.', 50, 90,
      "My favourite food is pho. It is a Vietnamese soup made with rice noodles, beef or chicken and fresh herbs. I usually have it for breakfast at a small shop near my house. It is not expensive and it is very delicious. If you visit Vietnam, you should definitely try it."]
  }),

  unit('u-shop', 'a2', '🛍️', 'Mua sắm & giá tiền', [14], {
    phrases: `
      Can I help you?|Tôi giúp gì được cho bạn?
      I'm looking for a jacket.|Tôi đang tìm áo khoác.
      I'm just looking, thanks.|Tôi chỉ xem thôi.
      How much is this shirt?|Áo này bao nhiêu?
      How much are these shoes?|Đôi giày này bao nhiêu?
      Do you have this in a smaller size?|Có cỡ nhỏ hơn không?
      Can I try it on?|Tôi thử được không?
      It doesn't fit me.|Nó không vừa tôi.
      It really suits you.|Bạn mặc hợp lắm.
      That's too expensive.|Đắt quá.
      Is there a discount?|Có giảm giá không?
      I'll take it.|Tôi lấy cái này.
      Can I pay by card?|Trả bằng thẻ được không?
      Can I return it if there is a problem?|Có vấn đề tôi trả lại được không?
    `,
    patterns: `
      I'm looking for ___.|Tôi đang tìm ___.|a present for my mum;a pair of jeans;a phone case
      Do you have this in ___?|Cái này có ___ không?|blue;a larger size;another colour
      It's too ___.|Nó quá ___.|big;long;tight;expensive
    `,
    model: `
      I usually go shopping at the weekend.|Tôi thường đi mua sắm cuối tuần.
      Last Saturday, I was looking for a pair of running shoes.|Thứ Bảy trước tôi tìm giày chạy bộ.
      The first pair I tried on was too small.|Đôi đầu tiên tôi thử quá chật.
      The second pair fitted well, but it was more expensive.|Đôi thứ hai vừa nhưng đắt hơn.
      Luckily, there was a twenty percent discount, so I bought it.|May là giảm 20% nên tôi mua.
      I prefer shopping in real shops because I can try things on.|Tôi thích mua ở cửa hàng vì thử được.
    `,
    dialogue: `
      Assistant|Hello. Can I help you?
      Customer|Yes, please. How much is this blue sweater?
      Assistant|It's thirty-five dollars.
      Customer|Do you have it in a medium?
      Assistant|Here you are. The changing room is over there.
      Customer|It fits perfectly. Is there a discount?
      Assistant|Yes, it's ten percent off today.
      Customer|Great, I'll take it. Can I pay by card?
      Assistant|Of course.
    `,
    check: `
      Áo len giá gốc:|35 dollars|53 dollars|45 dollars
      Khách hỏi cỡ nào?|medium|small|large
      Hôm nay được giảm:|10%|20%|50%
    `,
    choices: `
      How much ___ these jeans?|are|is|cost|jeans luôn ở số nhiều.
      Can I try ___ on? (đôi giày)|them|it|its
      This bag is ___ than that one.|cheaper|more cheap|cheapest
      This shirt isn't big ___.|enough|too|very
      "It suits you" nghĩa là:|bạn mặc hợp|nó vừa túi tiền|nó đi kèm bộ
      I'll ___ it.|take|buying|get to
      Hỏi cỡ khác:|Do you have this in a bigger size?|Have you bigger?|Is there big more?
    `,
    fills: `
      I'm just ___, thanks.=looking
      Can I pay ___ card?=by
      It doesn't ___ me. (vừa cỡ)=fit
      How ___ is this hat?=much
      Is there a ___? (giảm giá)=discount|sale
    `,
    orders: ['How much are these shoes?', 'Do you have this in a smaller size?', 'The second pair was more expensive.'],
    talk: `
      Hello. Can I help you?|Yes, please. I'm looking for a jacket.
      What size are you?|I'm a medium.
      How often do you go shopping?|I go shopping once or twice a month.
      Do you prefer online shopping or real shops?|I prefer real shops because I can try things on.
      What was the last thing you bought?|I bought a pair of running shoes last week.
    `,
    writing: ['Viết tin nhắn cho bạn kể về món đồ vừa mua: mua gì, ở đâu, giá, vì sao chọn, rủ đi cùng lần sau.', 40, 80,
      "Hi Lan, guess what? I bought a new pair of running shoes at the mall yesterday. They were quite expensive, but there was a twenty percent discount. I chose them because they are light and comfortable. There is a sale until Sunday. Would you like to go with me?"]
  }),

  unit('u-invite', 'a2', '📅', 'Mời & hẹn gặp', [17, 21], {
    phrases: `
      Are you free on Friday evening?|Tối thứ Sáu bạn rảnh không?
      Would you like to have dinner with me?|Bạn muốn ăn tối với mình không?
      Do you want to come to my party?|Bạn muốn đến tiệc của mình không?
      That sounds great.|Nghe hay đấy.
      I'd love to, thank you.|Mình rất muốn, cảm ơn.
      I'm sorry, I can't.|Xin lỗi, mình không đi được.
      I have to work that day.|Hôm đó mình phải làm.
      How about Sunday instead?|Hay chuyển sang Chủ nhật?
      What time shall we meet?|Mình gặp lúc mấy giờ?
      Let's meet at seven.|Gặp lúc 7 giờ nhé.
      Where shall we meet?|Gặp ở đâu?
      In front of the cinema.|Trước rạp phim.
      I'm running a bit late.|Mình đến hơi trễ.
      See you there.|Gặp ở đó nhé.
    `,
    patterns: `
      Would you like to ___?|Bạn muốn ___ không?|go for a coffee;watch a film;join our team;come over for dinner
      I'm sorry, I can't. I have to ___.|Xin lỗi, mình không được. Mình phải ___.|study for a test;look after my brother;finish a report
      How about ___?|Hay là ___?|tomorrow;next weekend;meeting at the park
    `,
    model: `
      Hi Tom, are you free this Saturday?|Chào Tom, thứ Bảy này bạn rảnh không?
      It's my birthday, and I'm having a small party at my flat.|Sinh nhật mình, mình làm tiệc nhỏ ở nhà.
      It starts at seven, and there'll be lots of food.|Bắt đầu lúc 7 giờ, nhiều đồ ăn lắm.
      My address is twelve Green Street, next to the library.|Nhà mình số 12 Green Street, cạnh thư viện.
      You don't need to bring anything.|Bạn không cần mang gì.
      Please let me know if you can come.|Báo mình biết bạn có đến được không nhé.
    `,
    dialogue: `
      Hana|Are you doing anything on Friday night?
      Leo|I'm not sure. Why?
      Hana|There's a food festival near the river. Would you like to come?
      Leo|I'd love to, but I'm working until nine.
      Hana|How about Saturday afternoon instead?
      Leo|Saturday is perfect. What time shall we meet?
      Hana|Let's meet at four at the bus stop.
      Leo|Great. See you then.
    `,
    check: `
      Vì sao thứ Sáu Leo không đi được?|đang làm đến 9 giờ|bị ốm|đi ăn tiệc khác
      Họ hẹn lại khi nào?|Saturday afternoon|Saturday night|Sunday morning
      Gặp nhau ở:|the bus stop|the river|Hana's house
    `,
    choices: `
      Would you like ___ with us?|to come|coming|come
      ___ we meet at six?|Shall|Do|Are
      How about ___ a film?|watching|to watch|watch|How about + V-ing.
      Let's ___ at the station.|meet|to meet|meeting
      Từ chối lịch sự:|I'd love to, but I can't.|No, I don't want.|I refuse.
      I ___ visit my grandma tomorrow, so I can't come.|have to|must to|has to
      Can you ___ to my party?|come|to come|coming
    `,
    fills: `
      Are you ___ on Sunday? (rảnh)=free
      That ___ great! (nghe có vẻ)=sounds
      How ___ next week instead?=about
      Please let me ___ if you can come.=know
      I'm sorry, I'm running ___. (trễ)=late
    `,
    orders: ['Would you like to have dinner with me?', 'What time shall we meet?', 'I am sorry I have to work that day.', 'How about going to the park?'],
    talk: `
      Are you free this weekend?|Yes, I'm free on Sunday.
      Would you like to go for a coffee?|That sounds great. I'd love to.
      What time shall we meet?|Let's meet at ten.
      Sorry, ten is too early for me.|How about two in the afternoon instead?
      Can you help me move house on Monday?|I'm sorry, I can't. I have to work.
    `,
    writing: ['Viết lời mời bạn đến một sự kiện: sự kiện gì, khi nào, ở đâu, cần mang gì, nhờ trả lời.', 40, 70,
      "Hi Tom, are you free this Saturday? It is my birthday and I am having a small party at my flat at seven. My address is twelve Green Street, next to the library. You do not need to bring anything. Please let me know if you can come."]
  }),

  unit('u-past', 'a2', '📸', 'Kể chuyện cuối tuần', [24, 28, 29], {
    phrases: `
      How was your weekend?|Cuối tuần của bạn thế nào?
      It was fantastic.|Tuyệt lắm.
      I stayed at home and relaxed.|Mình ở nhà nghỉ ngơi.
      I visited my parents.|Mình về thăm bố mẹ.
      We went to the beach.|Bọn mình đi biển.
      I saw an interesting film.|Mình xem một phim hay.
      I met some old friends.|Mình gặp vài người bạn cũ.
      We had a great time.|Bọn mình rất vui.
      The weather was awful.|Thời tiết tệ lắm.
      I didn't do anything special.|Mình không làm gì đặc biệt.
      What did you do on Sunday?|Chủ nhật bạn làm gì?
      Did you enjoy it?|Bạn thích không?
      First we had lunch, and then we went shopping.|Đầu tiên ăn trưa rồi đi mua sắm.
      I came back late at night.|Tối muộn mình mới về.
    `,
    patterns: `
      Last weekend, I ___.|Cuối tuần trước mình ___.|went camping;cleaned my room;played football;baked a cake
      It was really ___.|Nó rất ___.|fun;boring;tiring;beautiful
      While I was walking home, ___.|Khi đang đi bộ về, ___.|it started to rain;I met my old teacher;my phone rang
    `,
    model: `
      Last weekend was really good.|Cuối tuần trước rất vui.
      On Saturday morning, I took a bus to my hometown to see my parents.|Sáng thứ Bảy tôi bắt xe về quê thăm bố mẹ.
      My mother cooked my favourite dishes, and we talked for hours.|Mẹ nấu món tôi thích, cả nhà nói chuyện hàng giờ.
      In the afternoon, I helped my father in the garden.|Buổi chiều tôi phụ bố làm vườn.
      While we were working, it suddenly started to rain.|Đang làm thì trời đổ mưa.
      We didn't finish the job, but we had a lot of fun.|Chưa làm xong nhưng rất vui.
      I came back to the city on Sunday evening feeling relaxed.|Tối Chủ nhật tôi trở lại thành phố, thấy thư thái.
    `,
    dialogue: `
      Omar|You look happy. How was your weekend?
      Vy|Brilliant! I went to Vung Tau with my cousins.
      Omar|Did you swim?
      Vy|No, I didn't. The sea was too rough.
      Omar|So what did you do?
      Vy|We rode bikes along the beach and ate lots of seafood.
      Omar|When did you get back?
      Vy|Late last night. I'm still tired.
    `,
    check: `
      Vy đi Vũng Tàu với:|cousins|parents|colleagues
      Sao Vy không bơi?|biển động quá|không biết bơi|trời mưa
      Vy làm gì ở biển?|rode bikes and ate seafood|swam and took photos|played football
    `,
    choices: `
      I ___ to the park yesterday.|went|go|have gone
      She ___ come to class last week.|didn't|doesn't|wasn't
      ___ you see the match?|Did|Do you did|Were
      We ___ a great time.|had|have yesterday|haved
      I was cooking when he ___.|arrived|was arrive|arrives
      The film was ___, so I fell asleep.|boring|bored|bore
      I ___ my homework two hours ago.|finished|have finished|finish
    `,
    fills: `
      I ___ my grandmother last Sunday. (visit)=visited
      We ___ seafood for dinner. (eat)=ate
      She ___ an old friend at the market. (meet)=met
      I didn't ___ anything special. (do)=do
      How ___ your weekend?=was
    `,
    orders: ['What did you do last weekend?', 'We had a really great time.', 'I did not do anything special.', 'It started to rain while we were working.'],
    talk: `
      How was your weekend?|It was great, thanks.
      What did you do on Saturday?|I visited my parents in my hometown.
      Who did you go with?|I went with my sister.
      What was the best part?|The best part was my mother's cooking.
      Did anything go wrong?|Yes, it started to rain when we were in the garden.
    `,
    writing: ['Kể lại cuối tuần gần nhất: đi đâu, làm gì, với ai, một chuyện bất ngờ, cảm nhận.', 50, 100,
      "Last weekend, I went to my hometown to see my parents. My mother cooked my favourite dishes and we talked for hours. In the afternoon, I helped my father in the garden. While we were working, it suddenly started to rain. We did not finish the job, but we had a lot of fun. I felt very relaxed."]
  }),

  unit('u-plan', 'a2', '🚀', 'Kế hoạch & ước mơ', [22, 34, 43], {
    phrases: `
      What are your plans for next year?|Năm tới bạn có kế hoạch gì?
      I'm going to take an English test.|Tôi sẽ thi tiếng Anh.
      I'm meeting my friend tonight.|Tối nay tôi gặp bạn.
      I think I'll stay at home.|Chắc tôi sẽ ở nhà.
      I want to get a better job.|Tôi muốn có việc tốt hơn.
      I'd like to study abroad.|Tôi muốn du học.
      I hope to visit Japan one day.|Tôi mong một ngày đến Nhật.
      I'm planning to save more money.|Tôi định tiết kiệm nhiều hơn.
      It depends on my exam results.|Còn tùy kết quả thi.
      If I pass, I'll apply for the job.|Nếu đỗ, tôi sẽ nộp đơn.
      I'm looking forward to the holiday.|Tôi đang mong kỳ nghỉ.
      I haven't decided yet.|Tôi chưa quyết định.
      In five years, I hope I'll have my own business.|Năm năm nữa tôi mong có việc kinh doanh riêng.
      Wish me luck!|Chúc tôi may mắn nhé!
    `,
    patterns: `
      Next month, I'm going to ___.|Tháng sau tôi sẽ ___.|join a gym;start a course;move house;buy a laptop
      I'd like to ___ one day.|Một ngày nào đó tôi muốn ___.|run a café;work abroad;write a book
      If I have time, I'll ___.|Nếu có thời gian, tôi sẽ ___.|learn to cook;visit my parents;read more
    `,
    model: `
      I have some clear plans for the next year.|Tôi có vài kế hoạch rõ ràng cho năm tới.
      First, I'm going to take the Aptis test in June.|Đầu tiên, tháng Sáu tôi sẽ thi Aptis.
      I'm studying English every evening because I want to reach level B1.|Tối nào tôi cũng học vì muốn đạt B1.
      If I get a good result, I'll apply for a better position at my company.|Nếu điểm tốt tôi sẽ xin vị trí cao hơn.
      I'd also like to travel to Japan, but I need to save money first.|Tôi cũng muốn đi Nhật nhưng phải tiết kiệm trước.
      It won't be easy, but I'm looking forward to it.|Không dễ nhưng tôi rất mong chờ.
    `,
    dialogue: `
      Rita|Have you got any plans for the summer?
      Bao|Yes, I'm going to do an internship in Da Nang.
      Rita|That's exciting! How long will you be there?
      Bao|Three months, from June to August.
      Rita|Where are you going to stay?
      Bao|I haven't decided yet. Maybe I'll share a room.
      Rita|If I visit Da Nang, I'll call you.
      Bao|Please do!
    `,
    check: `
      Mùa hè Bảo làm gì?|an internship|a holiday|an English course
      Bảo ở đó bao lâu?|three months|two weeks|six months
      Chỗ ở thế nào?|chưa quyết định|ở với họ hàng|đã thuê căn hộ
    `,
    choices: `
      Look at those clouds! It ___ rain.|is going to|will to|goes to|Có dấu hiệu trước mắt dùng be going to.
      I'm thirsty. – I ___ get you some water.|'ll|'m going|am
      If it ___ tomorrow, we'll stay in.|rains|will rain|rained
      I'm looking forward to ___ you.|seeing|see|saw
      I'd like ___ abroad.|to study|studying|study
      We ___ dinner with Lan on Friday. (đã hẹn)|are having|have had|had
      I haven't decided ___.|yet|already|still
    `,
    fills: `
      I'm ___ to start a new course. (định, be ___ to)=going
      I hope ___ visit Korea.=to
      If I pass, I ___ be very happy.=will|'ll
      It ___ on the weather. (tùy)=depends
      Wish me ___!=luck
    `,
    orders: ['What are you going to do next summer?', 'I would like to study abroad.', 'If I pass the test I will apply.', 'I have not decided yet.'],
    talk: `
      What are you doing this weekend?|I'm meeting some friends on Saturday.
      What are your plans for next year?|I'm going to take an English test.
      Why is that important to you?|Because I want to get a better job.
      What will you do if you pass?|If I pass, I'll apply for a new position.
      Where would you like to be in five years?|I hope I'll have my own business.
    `,
    writing: ['Viết về kế hoạch một năm tới: mục tiêu, vì sao, sẽ làm gì mỗi ngày, nếu đạt thì sao.', 50, 100,
      "Next year, I am going to take the Aptis test because I want to reach level B1. I am planning to study English for one hour every evening. If I get a good result, I will apply for a better job at my company. I would also like to visit Japan one day. Wish me luck!"]
  }),

  unit('u-health', 'a2', '🩺', 'Sức khỏe & đi khám', [25, 44], {
    phrases: `
      What's the matter?|Bạn bị làm sao?
      I don't feel very well.|Tôi thấy không khỏe.
      I've got a headache.|Tôi bị đau đầu.
      I have a sore throat.|Tôi bị đau họng.
      I think I've caught a cold.|Chắc tôi bị cảm rồi.
      My stomach hurts.|Tôi đau bụng.
      How long have you felt like this?|Bạn bị vậy bao lâu rồi?
      Since yesterday morning.|Từ sáng hôm qua.
      You should get some rest.|Bạn nên nghỉ ngơi.
      You shouldn't eat spicy food.|Bạn không nên ăn cay.
      Take this medicine twice a day.|Uống thuốc này ngày hai lần.
      I'd like to make an appointment.|Tôi muốn đặt lịch khám.
      I try to keep fit.|Tôi cố giữ dáng khỏe.
      I hope you feel better soon.|Mong bạn mau khỏe.
    `,
    patterns: `
      I've got a ___.|Tôi bị ___.|fever;cough;toothache;backache
      You should ___.|Bạn nên ___.|drink more water;see a doctor;go to bed early;take a day off
      To stay healthy, I ___.|Để khỏe mạnh, tôi ___.|walk every day;eat vegetables;sleep eight hours
    `,
    model: `
      I try to live a healthy life, although it isn't always easy.|Tôi cố sống lành mạnh dù không phải lúc nào cũng dễ.
      I walk for thirty minutes every morning before work.|Sáng nào tôi cũng đi bộ 30 phút trước khi làm.
      I eat plenty of vegetables and drink two litres of water a day.|Tôi ăn nhiều rau và uống hai lít nước mỗi ngày.
      My biggest problem is that I often go to bed too late.|Vấn đề lớn nhất là tôi hay ngủ muộn.
      Last month I got a bad cold and had to stay at home for three days.|Tháng trước tôi cảm nặng, phải nghỉ ở nhà ba ngày.
      Since then, I've tried to sleep at least seven hours a night.|Từ đó tôi cố ngủ ít nhất bảy tiếng.
    `,
    dialogue: `
      Doctor|Good morning. What's the matter?
      Patient|I've got a sore throat and a headache.
      Doctor|How long have you had them?
      Patient|Since Sunday.
      Doctor|Do you have a temperature?
      Patient|Yes, a little.
      Doctor|You've got a cold. You should rest and drink lots of water.
      Patient|Do I need any medicine?
      Doctor|Take these tablets three times a day after meals.
    `,
    check: `
      Bệnh nhân bị:|sore throat and headache|stomach ache and cough|toothache
      Bị từ khi nào?|since Sunday|since Monday|for three weeks
      Uống thuốc thế nào?|ba lần một ngày sau ăn|hai lần trước ăn|một lần trước ngủ
    `,
    choices: `
      You ___ see a doctor.|should|should to|ought
      I've had a cough ___ three days.|for|since|from
      I've felt ill ___ Monday.|since|for|during
      I've ___ a headache.|got|get|getting
      You ___ smoke here. It is not allowed.|mustn't|don't have to|needn't
      "What's the matter?" nghĩa là:|bạn bị sao vậy?|chất liệu gì?|có quan trọng không?
      She looks tired. She ___ go to bed.|should|shoulds|is should
    `,
    fills: `
      I've got a sore ___. (họng)=throat
      You should get some ___. (nghỉ ngơi)=rest
      Take this medicine twice ___ day.=a
      I'd like to make an ___. (cuộc hẹn khám)=appointment
      I hope you feel ___ soon.=better
    `,
    orders: ['How long have you had a headache?', 'You should drink more water.', 'I would like to make an appointment.'],
    talk: `
      What's the matter?|I don't feel very well. I've got a headache.
      How long have you felt like this?|Since yesterday evening.
      What do you do to keep fit?|I walk every morning and eat lots of vegetables.
      How many hours do you usually sleep?|I usually sleep about seven hours.
      Your friend is stressed. What's your advice?|You should take a break and get some rest.
    `,
    writing: ['Viết email ngắn xin nghỉ vì ốm: bị gì, từ khi nào, nghỉ mấy ngày, công việc ai lo, lời kết lịch sự.', 40, 90,
      "Dear Ms Hoa, I am afraid I cannot come to work today because I am not well. I have had a fever and a sore throat since last night. The doctor said I should rest for two days. My colleague Nam will check my emails. I am sorry for the problem. Best regards, Minh"]
  }),

  unit('u-office', 'a2', '📞', 'Gọi điện & email công việc', [46, 47], {
    phrases: `
      Hello, this is Minh from ABC Company.|Xin chào, tôi là Minh bên công ty ABC.
      Can I speak to Ms Brown, please?|Cho tôi gặp cô Brown.
      Who's calling, please?|Ai đang gọi vậy ạ?
      Hold on a moment, please.|Xin giữ máy một chút.
      I'm afraid she's not available.|Rất tiếc cô ấy đang bận.
      Can I take a message?|Tôi nhắn lại giúp được không?
      Could you ask her to call me back?|Nhờ cô ấy gọi lại cho tôi.
      I'm calling about the meeting.|Tôi gọi về cuộc họp.
      Could we move it to Thursday?|Mình dời sang thứ Năm được không?
      I am writing to ask about your course.|Tôi viết thư để hỏi về khóa học.
      Please find the file attached.|Tôi gửi kèm tệp.
      Could you send me more information?|Bạn gửi thêm thông tin được không?
      I look forward to hearing from you.|Mong nhận được phản hồi.
      Best regards.|Trân trọng.
    `,
    patterns: `
      I'm calling about ___.|Tôi gọi về ___.|my order;the job advertisement;tomorrow's meeting
      Could you ___, please?|Bạn ___ được không?|spell your name;send the invoice;confirm the time
      I am writing to ___.|Tôi viết thư để ___.|book a room;complain about a delay;thank you
    `,
    model: `
      Dear Mr Davis,|Kính gửi ông Davis,
      I am writing to ask about the evening English course on your website.|Tôi viết để hỏi về khóa tiếng Anh buổi tối trên trang web.
      Could you tell me how much it costs and when it starts?|Ông cho biết học phí và ngày khai giảng được không?
      I would also like to know how many students there are in each class.|Tôi cũng muốn biết mỗi lớp bao nhiêu học viên.
      I work during the day, so I can only study after six o'clock.|Tôi làm ban ngày nên chỉ học được sau 6 giờ.
      I look forward to hearing from you.|Mong nhận phản hồi của ông.
      Best regards, Linh Pham.|Trân trọng, Phạm Linh.
    `,
    dialogue: `
      Receptionist|Good morning, Sunrise Hotel. How can I help you?
      Caller|Hello. Can I speak to the manager, please?
      Receptionist|I'm afraid he's in a meeting. Can I take a message?
      Caller|Yes, please. My name is David Cole.
      Receptionist|Could you spell your surname?
      Caller|C, O, L, E.
      Receptionist|And what's it about?
      Caller|It's about a booking for next month. Could he call me back?
      Receptionist|Certainly. I'll tell him.
    `,
    check: `
      Quản lý đang:|in a meeting|on holiday|at lunch
      Họ của người gọi là:|Cole|Coal|Call
      Cuộc gọi về việc:|a booking for next month|a complaint about a room|a job
    `,
    choices: `
      Can I speak ___ Mr Lee?|to|at|for
      "Hold on, please" nghĩa là:|xin giữ máy|xin cúp máy|xin gọi lại
      I'm writing ___ about the job.|to ask|for ask|asking to
      I look forward to ___ from you.|hearing|hear|heard
      Mở đầu email trang trọng:|Dear Ms Brown,|Hey Brown!|Yo,
      Could you ___ me back this afternoon?|call|to call|calling
      Nhờ lịch sự nhất:|I was wondering if you could help me.|Help me.|You help me now?
    `,
    fills: `
      Can I take a ___? (lời nhắn)=message
      Please find the document ___. (đính kèm)=attached
      I'm calling ___ the meeting. (về)=about
      Could you call me ___? (gọi lại)=back
      I look ___ to your reply.=forward
    `,
    orders: ['Can I speak to the manager please?', 'Could you send me more information?', 'I look forward to hearing from you.', 'I am writing to ask about your course.'],
    talk: `
      Good morning. How can I help you?|Hello. Can I speak to Ms Brown, please?
      Who's calling, please?|This is Minh from ABC Company.
      I'm afraid she's not here. Can I take a message?|Yes, please. Could you ask her to call me back?
      What is it about?|It's about the meeting on Friday.
      Could you spell your name?|Sure. M, I, N, H.
    `,
    writing: ['Viết email trang trọng hỏi thông tin một khóa học: lý do viết, hỏi học phí và lịch, nêu điều kiện của bạn, lời kết.', 50, 100,
      "Dear Mr Davis, I am writing to ask about the evening English course on your website. Could you tell me how much it costs and when it starts? I would also like to know how many students there are in each class. I work during the day, so I can only study after six. I look forward to hearing from you. Best regards, Linh"]
  })
]
