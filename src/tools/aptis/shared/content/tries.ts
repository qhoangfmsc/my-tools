/** Speaking try during study (ungraded): the prompt in Vietnamese, the model sentence in English, and the text for the machine to read if different. */
export type Try = [prompt: string, sample: string, say?: string]

export const TRIES: Record<string, Try[]> = {
  alphabet: [
    ['Đánh vần tên của bạn thành từng chữ cái. Ví dụ tên là Lan:', 'L – A – N', 'L. A. N.'],
    ['Có người hỏi “How do you spell your name?”. Hãy đánh vần họ của bạn, ví dụ họ Tran:', 'T – R – A – N. Tran is my last name.', 'T. R. A. N. Tran is my last name.'],
    ['Đánh vần tên nơi bạn sống. Ví dụ Hanoi:', 'H – A – N – O – I', 'H. A. N. O. I.']
  ],
  sounds: [
    ['Đọc to hai từ ship và sheep (ngắn và dài), rồi đọc cả câu:', 'Look at the sheep on the ship.'],
    ['Đọc to ba từ có đuôi -s và nghe âm cuối khác nhau thế nào:', 'Books, cats, dogs.']
  ],
  numbers: [
    ['Đếm từ 1 đến 10 thành tiếng.', 'One, two, three, four, five, six, seven, eight, nine, ten.'],
    ['Đọc to số 13 rồi số 30. Nhấn đúng chỗ: thir-TEEN, THIR-ty.', 'Thirteen. Thirty.'],
    ['Đọc to số 1.250.', 'One thousand, two hundred and fifty.']
  ],
  ordinals: [
    ['Nói ngày sinh nhật của bạn bằng số thứ tự. Ví dụ ngày mùng 3:', 'My birthday is on the third.'],
    ['Đọc tên ba tầng nhà: tầng 1, tầng 2, tầng 3.', 'First floor, second floor, third floor.']
  ],
  calendar: [
    ['Nói hôm nay là thứ mấy. Ví dụ thứ Hai:', 'Today is Monday.'],
    ['Nói tháng sinh của bạn. Ví dụ tháng 5:', 'My birthday is in May.']
  ],
  pronouns: [
    ['Nói về bạn: một câu với I và một câu với my.', 'I am a student. My name is Lan.'],
    ['Nói về một người bạn: dùng she (hoặc he) và her (hoặc his).', 'She is my friend. Her name is Mai.']
  ],
  colors: [
    ['Nói màu bạn thích nhất.', 'My favourite colour is blue.'],
    ['Tả một đồ vật quanh bạn bằng màu sắc.', 'I have a red bag.']
  ],
  verbs: [
    ['Nói ba việc bạn làm mỗi ngày bằng các động từ vừa học.', 'I eat breakfast. I go to work. I read books.']
  ],
  opposites: [
    ['Tả hai đồ vật quanh bạn bằng hai tính từ trái nghĩa.', 'My bag is big, but my phone is small.']
  ],
  time: [
    ['Nói giờ trên đồng hồ của bạn bây giờ. Ví dụ 7:30:', 'It is half past seven.'],
    ['Nói bạn thức dậy lúc mấy giờ.', 'I get up at six thirty.']
  ],
  'num-life': [
    ['Đọc số điện thoại của bạn từng chữ số (hoặc đọc thử 0912 345 678).', 'Oh nine one two, three four five, six seven eight.'],
    ['Nói năm bạn sinh. Ví dụ 1998:', 'I was born in nineteen ninety-eight.']
  ],
  'num-parts': [
    ['Đọc to 3,5 và 0,25.', 'Three point five. Zero point two five.'],
    ['Đọc to 50%.', 'Fifty percent.']
  ],
  countries: [
    ['Nói bạn đến từ đâu.', 'I am from Vietnam. I am Vietnamese.'],
    ['Hỏi một người khác họ đến từ đâu.', 'Where are you from?']
  ],
  ipa: [
    ['Đọc to hai từ ví dụ của hai âm “th”: think (/θ/) và this (/ð/).', 'Think. This.']
  ],
  preps: [
    ['Nói điện thoại của bạn đang ở đâu.', 'My phone is on the table.'],
    ['Nói bạn làm gì vào lúc nào, dùng at / on / in.', 'I get up at six. I rest on Sunday. I was born in May.']
  ],
  weather: [
    ['Nói thời tiết hôm nay chỗ bạn.', 'It is sunny today.'],
    ['Nói bạn thích thời tiết nào.', 'I like sunny days.']
  ],
  irregular: [
    ['Đọc ba dạng của động từ go, rồi đặt một câu ở quá khứ.', 'Go, went, gone. I went to school yesterday.']
  ],
  phrasal: [
    ['Chọn một cụm động từ trong bảng và nói thành câu về chính bạn.', 'I get up at six every day.']
  ],
  be: [
    ['Giới thiệu bạn và người thân bằng ba câu với am / is / are.', 'I am a student. My mother is a teacher. We are happy.']
  ],
  'present-simple': [
    ['Nói một việc bạn làm mỗi ngày và một việc người thân làm mỗi ngày.', 'I get up at six. My father works in an office.']
  ],
  'present-continuous': [
    ['Nói bạn đang làm gì ngay lúc này.', 'I am studying English now.']
  ],
  questions: [
    ['Hỏi người bên cạnh ba câu: tên, nơi ở, nghề nghiệp.', 'What is your name? Where do you live? What do you do?']
  ],
  can: [
    ['Nói hai việc bạn có thể làm và một việc bạn không thể làm.', 'I can swim. I can cook. I cannot drive.']
  ],
  thereis: [
    ['Tả phòng của bạn có gì, dùng There is / There are.', 'There is a bed. There are two chairs.']
  ],
  articles: [
    ['Nói về đồ vật quanh bạn, dùng a, an hoặc the.', 'I have a book and an apple. The book is new.']
  ],
  comparative: [
    ['So sánh hai đồ vật quanh bạn.', 'My phone is smaller than my laptop.']
  ],
  'past-simple': [
    ['Kể một việc bạn đã làm hôm qua.', 'Yesterday I watched a film.']
  ],
  future: [
    ['Nói kế hoạch ngày mai của bạn.', 'Tomorrow I will study English.']
  ],
  modals: [
    ['Khuyên một người bạn bằng should.', 'You should drink more water.']
  ],
  countable: [
    ['Nói đồ trong tủ lạnh của bạn, dùng some và any.', 'There is some milk. There aren’t any eggs.']
  ]
}
