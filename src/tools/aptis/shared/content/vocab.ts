import { words, type Lesson, type Stage } from './types'

const topic = (id: string, stage: Stage, title: string, list: string): Lesson =>
  ({ id, stage, cat: 'vocab', title, minutes: 20, words: words(list) })

export const VOCAB: Lesson[] = [
  topic('v-family', 'start', 'Gia đình & con người', `
    👩|mother|mẹ|My mother is a nurse.
    👨|father|bố|His father cooks well.
    👫|parents|bố mẹ|My parents live in Hue.
    👦|brother|anh, em trai|I have one brother.
    👧|sister|chị, em gái|Her sister is a student.
    👴|grandfather|ông|My grandfather is eighty.
    👵|grandmother|bà|My grandmother tells great stories.
    👶|baby|em bé|The baby is sleeping.
    🤵|husband|chồng|Her husband works in a bank.
    👰|wife|vợ|His wife is a doctor.
    🧒|child|đứa trẻ|Every child needs love.
    🧑‍🤝‍🧑|friend|bạn bè|She is my best friend.
  `),
  topic('v-things', 'start', 'Đồ vật & màu sắc', `
    📖|book|quyển sách|This book is interesting.
    🖊️|pen|cái bút|Can I borrow your pen?
    🪑|chair|cái ghế|Sit on the chair.
    🚪|door|cái cửa|Please close the door.
    🪟|window|cửa sổ|Open the window.
    📱|phone|điện thoại|My phone is new.
    🔑|key|chìa khóa|I lost my key.
    👜|bag|cái túi|Her bag is heavy.
    🔴|red|màu đỏ|She wears a red dress.
    🔵|blue|màu xanh dương|The sky is blue.
    🟢|green|màu xanh lá|The grass is green.
    🟡|yellow|màu vàng|Bananas are yellow.
    ⚫|black|màu đen|He has black hair.
    ⚪|white|màu trắng|Snow is white.
  `),
  topic('v-food', 'a1', 'Đồ ăn & thức uống', `
    🍚|rice|cơm, gạo|We eat rice every day.
    🍞|bread|bánh mì|I buy bread in the morning.
    🥚|egg|trứng|I had an egg for breakfast.
    🐟|fish|cá|The fish is fresh.
    🍗|chicken|thịt gà|She likes chicken soup.
    🥩|meat|thịt|He doesn't eat meat.
    🥦|vegetable|rau củ|Eat more vegetable soup.
    🍎|fruit|trái cây|Fruit is good for you.
    🥛|milk|sữa|Children drink milk.
    ☕|coffee|cà phê|I need a cup of coffee.
    🍵|tea|trà|Would you like some tea?
    💧|water|nước|Drink enough water.
    🍽️|meal|bữa ăn|That was a delicious meal.
    😋|delicious|ngon|The cake is delicious.
  `),
  topic('v-house', 'a1', 'Nhà cửa & đồ gia dụng', `
    🏠|house|ngôi nhà|Their house has a garden.
    🏢|flat|căn hộ|I rent a small flat.
    🛏️|bedroom|phòng ngủ|My bedroom is quiet.
    🍳|kitchen|nhà bếp|Dad is in the kitchen.
    🛁|bathroom|phòng tắm|The bathroom is upstairs.
    🛋️|sofa|ghế sô pha|The cat is on the sofa.
    🌳|garden|khu vườn|We grow flowers in the garden.
    🧊|fridge|tủ lạnh|Put the milk in the fridge.
    🪞|mirror|gương|She looked in the mirror.
    💡|lamp|đèn|Turn on the lamp.
    🧹|clean|lau dọn|I clean the house on Sundays.
    🏘️|neighbour|hàng xóm|Our neighbour is friendly.
  `),
  topic('v-daily', 'a1', 'Hoạt động hằng ngày', `
    ⏰|wake up|thức dậy|I wake up at six.
    🪥|brush|đánh, chải|Brush your teeth twice a day.
    🚿|shower|tắm vòi sen|He takes a shower at night.
    🥣|breakfast|bữa sáng|Breakfast is ready.
    🚌|commute|đi làm, đi học hằng ngày|My commute takes an hour.
    💻|work|làm việc|They work from home.
    📚|study|học|I study English every evening.
    🛒|shopping|mua sắm|We go shopping on Saturday.
    👩‍🍳|cook|nấu ăn|Can you cook?
    📺|relax|thư giãn|I relax after dinner.
    😴|sleep|ngủ|I sleep eight hours.
    🧺|laundry|giặt giũ|She does the laundry on Monday.
  `),
  topic('v-places', 'a2', 'Thành phố & chỉ đường', `
    🏥|hospital|bệnh viện|The hospital is near here.
    🏦|bank|ngân hàng|The bank opens at nine.
    🏫|school|trường học|The school is on this street.
    💊|pharmacy|hiệu thuốc|Is there a pharmacy nearby?
    📮|post office|bưu điện|I'm going to the post office.
    🏬|supermarket|siêu thị|The supermarket is huge.
    🚉|station|nhà ga|Meet me at the station.
    🌉|bridge|cây cầu|Cross the bridge.
    🚦|traffic lights|đèn giao thông|Turn left at the traffic lights.
    🛣️|straight|thẳng|Go straight on.
    ⬅️|left|bên trái|Turn left.
    ➡️|right|bên phải|It's on your right.
    🗿|museum|bảo tàng|The museum is free on Sunday.
  `),
  topic('v-travel', 'a2', 'Du lịch & giao thông', `
    ✈️|flight|chuyến bay|Our flight was delayed.
    🛂|passport|hộ chiếu|Show your passport.
    🎫|ticket|vé|I bought a return ticket.
    🧳|luggage|hành lý|My luggage is missing.
    🏨|hotel|khách sạn|The hotel is by the sea.
    🛎️|reservation|sự đặt chỗ|I have a reservation.
    🗺️|map|bản đồ|Let's check the map.
    🏖️|beach|bãi biển|We walked along the beach.
    🏔️|mountain|núi|They climbed the mountain.
    📸|sightseeing|ngắm cảnh|We went sightseeing in Rome.
    ⏳|delay|sự chậm trễ|There was a long delay.
    🧭|destination|điểm đến|Paris is a popular destination.
  `),
  topic('v-health', 'a2', 'Sức khỏe & cơ thể', `
    🤕|headache|đau đầu|I have a headache.
    🤒|fever|sốt|The boy has a fever.
    🤧|cold|cảm lạnh|I caught a cold.
    👨‍⚕️|doctor|bác sĩ|You should see a doctor.
    💊|medicine|thuốc|Take this medicine twice a day.
    🦷|toothache|đau răng|She has a toothache.
    🏃|exercise|tập thể dục|Regular exercise keeps you fit.
    🥗|diet|chế độ ăn|A balanced diet is important.
    💪|healthy|khỏe mạnh|He looks healthy.
    😫|tired|mệt|I feel tired today.
    🩹|injury|chấn thương|His injury is not serious.
    🧘|stress|căng thẳng|Yoga helps reduce stress.
  `),
  topic('v-hobby', 'a2', 'Sở thích & giải trí', `
    ⚽|football|bóng đá|We play football on Friday.
    🏊|swimming|bơi lội|Swimming is great exercise.
    🎨|painting|vẽ tranh|Painting helps me relax.
    📷|photography|nhiếp ảnh|Her hobby is photography.
    🎸|guitar|đàn ghi ta|He plays the guitar.
    🎬|film|phim|That film was exciting.
    🌱|gardening|làm vườn|My mum loves gardening.
    🎣|fishing|câu cá|Grandpa goes fishing.
    🧗|adventure|cuộc phiêu lưu|It was a great adventure.
    🎤|concert|buổi hòa nhạc|The concert was sold out.
    🏅|competition|cuộc thi|She won the competition.
    🎟️|member|thành viên|I am a member of a reading club.
  `),
  topic('v-feelings', 'b1', 'Cảm xúc & tính cách', `
    😀|cheerful|vui vẻ|She is always cheerful.
    😰|anxious|lo lắng|I feel anxious before exams.
    😠|annoyed|bực mình|He was annoyed by the noise.
    😲|astonished|kinh ngạc|We were astonished at the news.
    😳|embarrassed|xấu hổ, ngượng|I was embarrassed by my mistake.
    🥱|bored|chán|The children got bored.
    🤗|generous|hào phóng|It was generous of you.
    🤫|shy|nhút nhát|He is too shy to ask.
    🦁|confident|tự tin|She sounds confident.
    🐢|patient|kiên nhẫn|A teacher must be patient.
    🙄|selfish|ích kỷ|Don't be so selfish.
    🤝|reliable|đáng tin cậy|He is a reliable worker.
  `),
  topic('v-work', 'b1', 'Công việc & sự nghiệp', `
    💼|career|sự nghiệp|She wants a career in law.
    📄|application|đơn xin việc|I sent my application yesterday.
    🗣️|interview|phỏng vấn|The interview went well.
    💰|salary|lương|The salary is very good.
    👔|employer|chủ lao động|My employer offers training.
    🧑‍💼|employee|nhân viên|The firm has fifty employees.
    🤝|colleague|đồng nghiệp|My colleagues are helpful.
    📅|deadline|hạn chót|We must meet the deadline.
    📈|promotion|sự thăng chức|He got a promotion.
    🧾|experience|kinh nghiệm|Do you have any experience?
    🎓|qualification|bằng cấp|This job requires a qualification.
    🏖️|holiday leave|nghỉ phép|I get two weeks of holiday leave.
  `),
  topic('v-study', 'b1', 'Giáo dục & học tập', `
    📝|assignment|bài được giao|The assignment is due Monday.
    🎓|degree|bằng đại học|He has a degree in physics.
    🔬|research|nghiên cứu|They are doing research on sleep.
    👩‍🏫|lecture|bài giảng|The lecture lasted two hours.
    📊|result|kết quả|I'm waiting for my exam result.
    💳|tuition fee|học phí|Tuition fees are rising.
    🏆|scholarship|học bổng|She won a scholarship.
    🧠|knowledge|kiến thức|Knowledge is power.
    🛠️|skill|kỹ năng|Speaking is a useful skill.
    🖥️|online course|khóa học trực tuyến|I joined an online course.
    📚|library|thư viện|We study in the library.
    🎯|goal|mục tiêu|My goal is level B2.
  `),
  topic('v-tech', 'b1', 'Công nghệ & truyền thông', `
    📱|device|thiết bị|Please turn off your device.
    🌐|website|trang web|Visit our website.
    ⬇️|download|tải xuống|You can download the form.
    🔐|password|mật khẩu|Change your password regularly.
    👥|social media|mạng xã hội|Social media takes up my time.
    📰|article|bài báo|I read an interesting article.
    📢|advertisement|quảng cáo|The advertisement is everywhere.
    🔋|battery|pin|My battery is low.
    🤖|artificial intelligence|trí tuệ nhân tạo|Artificial intelligence is changing jobs.
    🛡️|privacy|quyền riêng tư|People worry about privacy.
    ⚙️|update|cập nhật|Install the latest update.
    📶|connection|kết nối|The connection is slow.
  `),
  topic('v-environment', 'b2', 'Môi trường', `
    🏭|pollution|ô nhiễm|Air pollution is a serious problem.
    ♻️|recycle|tái chế|We recycle paper and glass.
    🌡️|climate change|biến đổi khí hậu|Climate change affects farmers.
    🌳|deforestation|nạn phá rừng|Deforestation destroys habitats.
    🐼|endangered|có nguy cơ tuyệt chủng|Pandas were once endangered.
    ☀️|renewable energy|năng lượng tái tạo|Solar power is renewable energy.
    🗑️|waste|rác thải, lãng phí|We produce too much waste.
    🌊|flood|lũ lụt|The flood damaged homes.
    🏜️|drought|hạn hán|The drought lasted months.
    🚲|sustainable|bền vững|Cycling is sustainable transport.
    🛢️|fossil fuel|nhiên liệu hóa thạch|We should use less fossil fuel.
    🌍|conservation|bảo tồn|She works in wildlife conservation.
  `),
  topic('v-academic', 'b2', 'Từ học thuật hay gặp', `
    📈|increase|tăng|Prices increase every year.
    📉|decline|giảm|Sales began to decline.
    🔍|analyse|phân tích|We need to analyse the data.
    ⚖️|significant|đáng kể|There was a significant change.
    🧩|factor|yếu tố|Cost is a key factor.
    ✅|benefit|lợi ích|Better sleep is one benefit of exercise.
    ⚠️|drawback|hạn chế|The main drawback is the price.
    💡|solution|giải pháp|We found a simple solution.
    🧪|evidence|bằng chứng|There is no evidence for that.
    🎯|achieve|đạt được|You can achieve your goals.
    🔄|affect|ảnh hưởng|Stress can affect sleep.
    🏛️|government|chính phủ|The government introduced a new law.
    🤔|argue|lập luận|Some people argue that cities are too crowded.
    📌|require|đòi hỏi|This task requires attention.
  `)
]
