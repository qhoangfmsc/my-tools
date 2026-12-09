/** Word families in the sense of Bauer & Nation: one base with its inflected and derived forms. */
import { families, type Lesson, type Stage } from './types'

const group = (id: string, stage: Stage, title: string, list: string, notes?: string[]): Lesson =>
  ({ id, stage, cat: 'family', title, minutes: 20, notes, families: families(list) })

export const FAMILIES: Lesson[] = [
  group('f-1', 'a2', 'Họ từ 1: cảm xúc cơ bản', `
    😊|happy|hạnh phúc|adj happy;n happiness;adv happily;adj unhappy|Money can't buy ___.=happiness
    🎉|excite|làm hào hứng|v excite;n excitement;adj exciting;adj excited|The children screamed with ___.=excitement
    🥱|bore|làm chán|v bore;n boredom;adj boring;adj bored|The lesson was so ___ that I fell asleep.=boring
    😱|fear|nỗi sợ|n fear;adj fearful;adj fearless;adv fearlessly|The ___ firefighter ran into the building.=fearless
    😌|relax|thư giãn|v relax;n relaxation;adj relaxing;adj relaxed|We had a very ___ weekend by the lake.=relaxing
    🤩|interest|làm hứng thú|n interest;adj interesting;adj interested;adv interestingly|Are you ___ in music?=interested
    😟|worry|lo lắng|v worry;n worry;adj worried;adj worrying|She looked ___ about the test.=worried
    ❤️|love|yêu|v love;n love;adj lovely;adj loving|What a ___ garden!=lovely
  `, [
    '**-ness, -ment, -dom, -ation** thường tạo **danh từ**.',
    '**-ing** tả thứ gây ra cảm xúc (a boring film), **-ed** tả người cảm thấy (I’m bored).'
  ]),
  group('f-2', 'b1', 'Họ từ 2: công việc & học tập', `
    🎓|educate|giáo dục|v educate;n education;adj educational;n educator|This is an ___ programme for children.=educational
    👔|employ|thuê, tuyển|v employ;n employment;n employer;n employee;adj unemployed|He has been ___ since the factory closed.=unemployed
    📝|apply|nộp đơn, áp dụng|v apply;n application;n applicant;adj applicable|There were fifty ___ forms.=application
    🏆|succeed|thành công|v succeed;n success;adj successful;adv successfully|She ___ completed the course.=successfully
    📚|know|biết|v know;n knowledge;adj known;adj unknown|His ___ of history is amazing.=knowledge
    🛠️|improve|cải thiện|v improve;n improvement;adj improved|There has been a big ___ in your writing.=improvement
    🤝|manage|quản lý|v manage;n management;n manager;adj managerial|Ask the ___ if you can leave early.=manager
    🧠|train|đào tạo|v train;n training;n trainer;n trainee|New staff get two weeks of ___.=training
  `, ['**-er/-or/-ist** người làm · **-ee** người nhận hành động (employee) · **-al** tạo tính từ.']),
  group('f-3', 'b1', 'Họ từ 3: quyết định & sáng tạo', `
    🤔|decide|quyết định|v decide;n decision;adj decisive;adj indecisive|It's time to make a ___.=decision
    🎨|create|tạo ra|v create;n creation;n creativity;adj creative;adv creatively|The job needs someone with new ideas and ___.=creativity
    💬|communicate|giao tiếp|v communicate;n communication;adj communicative|Good ___ is essential in a team.=communication
    💡|imagine|tưởng tượng|v imagine;n imagination;adj imaginative;adj imaginary|Children often have an ___ friend.=imaginary
    ⚖️|differ|khác|v differ;n difference;adj different;adv differently|I see things ___ now.=differently
    🔀|choose|chọn|v choose;n choice;adj choosy|You have no ___.=choice
    🙌|agree|đồng ý|v agree;n agreement;v disagree;adj agreeable|The two sides reached an ___.=agreement
    📣|inform|thông báo|v inform;n information;adj informative;adj informed|The talk was very ___.=informative
  `, ['Tiền tố phủ định: **un-, in-, im-, ir-, il-, dis-** (unhappy, indecisive, impossible, irregular, illegal, disagree).']),
  group('f-4', 'b1', 'Họ từ 4: sức khỏe & an toàn', `
    💪|health|sức khỏe|n health;adj healthy;adj unhealthy;adv healthily|Eating too much sugar is ___.=unhealthy
    🛡️|safe|an toàn|adj safe;n safety;adv safely;adj unsafe|Wear a helmet for your own ___.=safety
    ⚠️|danger|nguy hiểm|n danger;adj dangerous;adv dangerously;v endanger|Smoking can ___ your life.=endanger
    💊|treat|điều trị|v treat;n treatment;adj treatable|She is receiving ___ in hospital.=treatment
    🧼|care|chăm sóc|v care;n care;adj careful;adj careless;adv carefully|One ___ mistake caused the accident.=careless
    🏃|act|hành động|v act;n action;n activity;adj active;adv actively|My grandfather is still very ___.=active
    🤕|injure|làm bị thương|v injure;n injury;adj injured;adj uninjured|He suffered a serious knee ___.=injury
    💤|rest|nghỉ ngơi|v rest;n rest;adj restful;adj restless|I had a ___ night and couldn't sleep.=restless
  `, ['**-ful** đầy (careful) ↔ **-less** thiếu (careless).']),
  group('f-5', 'b2', 'Họ từ 5: xã hội & môi trường', `
    🏭|pollute|gây ô nhiễm|v pollute;n pollution;n pollutant;adj polluted|The river is badly ___.=polluted
    🌱|environment|môi trường|n environment;adj environmental;adv environmentally;n environmentalist|These bags are ___ friendly.=environmentally
    🏗️|develop|phát triển|v develop;n development;n developer;adj developing|Vietnam is a ___ country.=developing
    🌍|protect|bảo vệ|v protect;n protection;adj protective;adj protected|Sun cream gives ___ against burning.=protection
    📉|reduce|giảm|v reduce;n reduction;adj reducible|There was a sharp ___ in sales.=reduction
    🌟|popular|phổ biến|adj popular;n popularity;adj unpopular;adv popularly|The singer’s ___ has grown since the show.=popularity
    ⚡|produce|sản xuất|v produce;n product;n production;adj productive;n producer|I'm most ___ in the morning.=productive
    🤲|economy|nền kinh tế|n economy;adj economic;adj economical;n economist|This small car is very ___ to run.=economical
  `),
  group('f-6', 'b2', 'Họ từ 6: học thuật', `
    🔍|analyse|phân tích|v analyse;n analysis;n analyst;adj analytical|We need a detailed ___ of the results.=analysis
    ⭐|signify|biểu thị|v signify;n significance;adj significant;adv significantly|Costs have risen ___.=significantly
    🏁|achieve|đạt được|v achieve;n achievement;n achiever;adj achievable|Set goals that are ___.=achievable
    🧪|prove|chứng minh|v prove;n proof;adj proven;adj unproven|Do you have any ___?=proof
    🎯|benefit|lợi ích|n benefit;v benefit;adj beneficial;n beneficiary|Reading is highly ___ for learners.=beneficial
    🔁|vary|thay đổi|v vary;n variety;n variation;adj various;adj variable|The shop sells a wide ___ of cheese.=variety
    💪|strong|mạnh|adj strong;n strength;v strengthen;adv strongly|Exercises that ___ your back can help.=strengthen
    📏|long|dài|adj long;n length;v lengthen;adj lengthy|What is the ___ of the pool?=length
  `, ['**-ity, -th, -ance, -sis** tạo danh từ · **-en** tạo động từ (strengthen, widen) · **-able** có thể · **-ive, -ical** tính từ.']),
  {
    id: 'affixes', stage: 'a2', cat: 'family', title: 'Tiền tố & hậu tố: chìa khóa đoán từ', minutes: 20,
    notes: [
      '**un-, in-, dis-** không · **re-** lại · **mis-** sai · **over-** quá mức · **pre-** trước.',
      '**-tion, -ment, -ness, -ity** → danh từ · **-ful, -less, -able, -ive, -al** → tính từ · **-ly** → trạng từ · **-ise, -en** → động từ.',
      'Thấy từ lạ: tách **tiền tố + gốc + hậu tố** rồi đoán nghĩa.'
    ],
    choices: [
      ['"Rewrite" nghĩa là:', 'viết lại', 'viết sai', 'viết trước'],
      ['"Misunderstand" nghĩa là:', 'hiểu sai', 'hiểu lại', 'không cần hiểu'],
      ['Trái nghĩa của "possible":', 'impossible', 'unpossible', 'dispossible'],
      ['Hậu tố nào tạo trạng từ?', '-ly', '-ment', '-ful'],
      ['"Overcooked" nghĩa là:', 'nấu quá chín', 'chưa nấu', 'nấu lại'],
      ['Danh từ của "kind":', 'kindness', 'kindment', 'kindtion'],
      ['"Useless" nghĩa là:', 'vô dụng', 'hữu ích', 'dùng lại'],
      ['Trái nghĩa của "legal":', 'illegal', 'unlegal', 'inlegal']
    ]
  }
]
