/** Hand-written practice sets in the Aptis General format. These are not real British Council exams. */
import { choices, pairs, type Choice } from './types'

/* ---------- Core: four vocabulary types ---------- */

export const SYNONYMS = pairs(`
  big|large
  begin|start
  happy|glad
  quick|rapid
  buy|purchase
  help|assist
  end|finish
  choose|select
  difficult|challenging
  enough|sufficient
  answer|reply
  mistake|error
  famous|well-known
  quiet|silent
  need|require
  improve|enhance
  increase|rise
  allow|permit
  keep|retain
  show|demonstrate
`)

export const DEFINITIONS = pairs(`
  to give money for a short time|lend
  to take something for a short time|borrow
  a person who lives next to you|neighbour
  money that you get for your work|salary
  a place where you can borrow books|library
  to say that you are sorry|apologise
  the time when something must be finished|deadline
  a person you work with|colleague
  to make something less|reduce
  something that you want to achieve|goal
  a person who is visiting a place for fun|tourist
  to say no to an offer|refuse
  not expensive|affordable
  to put off until later|postpone
  a very old building that is damaged|ruin
`)

/** Distractors chosen by hand: random pairing easily yields two correct answers (make/break a promise). */
export const COLLOCATIONS = choices(`
  ___ a decision|make|do|work
  ___ homework|do|make|work
  ___ a photo|take|do|catch
  ___ a shower|have|do|make
  ___ attention|pay|do|make
  ___ a secret|keep|stay|catch
  ___ a cold|catch|make|do
  ___ money for a new bike|save|rescue|protect
  ___ a promise and disappoint someone|break|crash|tear
  ___ a lie|tell|say|speak
  ___ a speech|give|say|tell
  ___ rain|heavy|strong|big
  ___ coffee|strong|heavy|powerful
  ___ food|fast|hurry|early
  ___ a club|join|enter|participate
`)

export const COMPLETIONS = choices(`
  The company will ___ ten new workers.|employ|apply|deploy
  Please ___ your phone before the film starts.|switch off|put off|take off
  The doctor gave me some useful ___.|advice|advise|opinion of
  The price ___ breakfast and dinner.|includes|contains of|consists
  We had to cancel the trip ___ to bad weather.|due|because|thanks of
  She has a good ___ with her colleagues.|relationship|relative|relation to
  I can't ___ to buy a new car this year.|afford|spend|pay
  The meeting has been ___ until Monday.|postponed|prevented|preserved
  Regular exercise has a positive ___ on mood.|effect|affect|effort
  You need a ticket to ___ the museum.|enter|enter into at|arrive
  The students are ___ research on pollution.|doing|making|taking
  He was ___ of stealing the money.|accused|blamed|charged for
`)

/* ---------- Reading ---------- */

export interface ReadingSet {
  id: string
  title: string
  p1: Choice[]
  /** The first sentence is the opening given; the rest are written in the right order. */
  p2: { topic: string; sentences: string[] }
  p3: { topic: string; people: [name: string, text: string][]; statements: [text: string, name: string][] }
  /** headings[i] is the correct heading of paragraphs[i]; extra holds the spare headings. */
  p4: { title: string; headings: string[]; extra: string; paragraphs: string[] }
}

export const READING: ReadingSet[] = [
  {
    id: 'r1', title: 'Đề đọc 1',
    p1: choices(`
      Hi Anna, I am going to be ___ late today.|a bit|a few|many
      The train from the city was ___ again.|delayed|forgotten|missed
      Could you ___ some bread on your way home?|buy|pay|spend
      I have left the key ___ the table.|on|at|to
      We can ___ dinner together at eight.|have|do|take
    `),
    p2: {
      topic: 'How to join the sports centre',
      sentences: [
        'If you want to join our sports centre, follow these steps.',
        'First, visit the front desk and ask for an application form.',
        'Fill it in with your name, address and phone number.',
        'Then hand it back to the staff together with a photo.',
        'They will use that photo to make your membership card.',
        'Once you have the card, you can use the pool and the gym.'
      ]
    },
    p3: {
      topic: 'Four people talk about working from home',
      people: [
        ['A. Minh', 'I save almost two hours a day because I no longer sit in traffic. I use that time to run in the morning. I do miss chatting with my team, though.'],
        ['B. Sara', 'My flat is small and my neighbours are renovating, so it is hard to concentrate. I would happily go back to the office tomorrow.'],
        ['C. David', 'Since I started working at home, I have spent much less on lunch and bus fares. The only problem is that I often keep working late into the evening.'],
        ['D. Linh', 'I find I get more done without people stopping at my desk. Still, my company should pay part of my electricity bill, which has gone up.']
      ],
      statements: [
        ['I am more productive because nobody interrupts me.', 'D. Linh'],
        ['I spend less money than before.', 'C. David'],
        ['Noise makes it difficult for me to focus.', 'B. Sara'],
        ['I now have more time to exercise.', 'A. Minh'],
        ['I find it hard to stop working at the end of the day.', 'C. David'],
        ['I think my employer should help with some costs.', 'D. Linh'],
        ['I would prefer to return to my workplace.', 'B. Sara']
      ]
    },
    p4: {
      title: 'Cities are going green',
      headings: [
        'A growing problem in modern cities',
        'Why trees keep streets cool',
        'Benefits for the mind',
        'Gardens on top of buildings',
        'The question of money',
        'Residents take part',
        'Planning for the future'
      ],
      extra: 'The history of public parks',
      paragraphs: [
        'More than half of the world’s population now lives in urban areas, and the number is still rising. As buildings and roads replace fields, many cities are becoming hotter, noisier and more polluted. Planners increasingly agree that this cannot continue without damaging the health of the people who live there.',
        'On a summer afternoon, a street without shade can be many degrees warmer than one lined with trees. Leaves block sunlight before it reaches the pavement, and trees release water into the air, which lowers the temperature around them. As a result, people nearby use less electricity for air conditioning.',
        'Green spaces do more than change the weather. Researchers have found that people who can see plants from their homes or offices often report lower levels of stress. Even a short walk in a park may improve concentration and mood after a demanding day.',
        'Where land is expensive, some architects are looking upwards. Flat roofs can be covered with soil and plants, creating space for vegetables or places to sit. These roofs also absorb rainwater and help to keep the rooms underneath at a comfortable temperature all year.',
        'Nevertheless, these projects are not free. Trees must be watered and cut, and a roof garden needs a strong structure to support its weight. City councils with limited budgets sometimes argue that houses and transport should come first, although others reply that greener areas save money on health care later.',
        'In several places, local people have not waited for officials. Neighbours have turned empty corners into shared gardens, and schools have invited pupils to grow herbs. Such schemes tend to last longer, because those who help to create a garden usually want to look after it.',
        'If cities are to remain pleasant places in the coming decades, nature will need to be part of the design from the start rather than added at the end. This means protecting existing trees, setting rules for new buildings and thinking about children who have not yet been born.'
      ]
    }
  },
  {
    id: 'r2', title: 'Đề đọc 2',
    p1: choices(`
      Dear Mr Lee, thank you for your ___ about our course.|question|answer|advertisement
      Classes ___ at 6 p.m. every Tuesday.|begin|open up to|arrive
      You do not need to ___ any books.|bring|come|carry out
      The room is ___ the second floor.|on|in|at
      We look ___ to seeing you.|forward|after|for
    `),
    p2: {
      topic: 'Nam’s first job',
      sentences: [
        'Nam started looking for a job just after he left university.',
        'At first, he sent applications to many companies but received no replies.',
        'A friend then suggested that he should rewrite his CV.',
        'After doing so, he was invited to two interviews within a week.',
        'The second of these went particularly well.',
        'A few days later, that company offered him the position.'
      ]
    },
    p3: {
      topic: 'Four people talk about learning English',
      people: [
        ['A. Hoa', 'I watch series with English subtitles every night. It has helped my listening enormously, but my writing is still weak.'],
        ['B. Tom', 'I tried apps for a year, yet nothing worked for me until I joined a class. Having a teacher correct me made the difference.'],
        ['C. Yuki', 'I do not have much free time, so I study vocabulary for fifteen minutes on the bus. Small steps are better than one long session at the weekend.'],
        ['D. Omar', 'I am rather shy, which makes speaking difficult. Recording myself and listening back has slowly made me feel braver.']
      ],
      statements: [
        ['I prefer short, regular study.', 'C. Yuki'],
        ['Feedback from another person was what I needed.', 'B. Tom'],
        ['Entertainment has improved one of my skills.', 'A. Hoa'],
        ['I practise speaking on my own to gain confidence.', 'D. Omar'],
        ['I still need to work on writing.', 'A. Hoa'],
        ['Technology alone did not help me.', 'B. Tom'],
        ['I study while travelling.', 'C. Yuki']
      ]
    },
    p4: {
      title: 'Why sleep matters',
      headings: [
        'A habit many people sacrifice',
        'What the brain does at night',
        'Effects on the body',
        'Screens before bed',
        'Short naps: help or harm?',
        'Teenagers have a different clock',
        'Simple steps to rest better'
      ],
      extra: 'Medicines that cure poor sleep',
      paragraphs: [
        'When life becomes busy, sleep is often the first thing to be given up. Many adults go to bed late in order to finish work or enjoy a few quiet hours, and then rely on coffee to get through the following morning.',
        'Sleep is far from a period of inactivity. While we rest, the brain sorts through the events of the day and strengthens important memories. This is one reason why students who sleep after studying frequently remember more than those who stay awake all night.',
        'Poor sleep is also linked to physical problems. People who regularly sleep too little are more likely to catch colds, gain weight and have high blood pressure. Their reactions become slower, which is particularly risky for drivers.',
        'Phones and laptops present a further difficulty. Their light and constant messages can keep the mind alert at exactly the time when it should be slowing down. Many experts advise putting devices away at least half an hour before bed.',
        'A brief sleep after lunch can restore energy, and some companies even provide quiet rooms for it. However, a nap that lasts too long or happens too late in the day may leave a person feeling confused and make it harder to sleep at night.',
        'Young people often feel awake late in the evening and find early mornings painful. This is not simply laziness, since their natural sleep pattern shifts during these years. For this reason, some schools have experimented with later starting times.',
        'Improving sleep does not require expensive equipment. Going to bed at the same time every day, keeping the bedroom dark and cool, and avoiding heavy meals late at night are modest changes that many people find effective.'
      ]
    }
  }
]

/* ---------- Listening (read aloud by machine voice) ---------- */

export interface ListeningSet {
  id: string
  title: string
  p1: [script: string, question: string, right: string, wrong1: string, wrong2: string][]
  p2: { topic: string; speakers: [script: string, answer: string][]; extra: string[] }
  p3: { topic: string; dialog: [who: 'M' | 'W', line: string][]; statements: [text: string, who: 'Man' | 'Woman' | 'Both'][] }
  p4: { script: string; qs: Choice[] }[]
}

export const LISTENING: ListeningSet[] = [
  {
    id: 'l1', title: 'Đề nghe 1',
    p1: [
      ['Hi, it’s Ben. The film starts at quarter past seven, so let’s meet outside the cinema at seven.', 'What time will they meet?', '7:00', '7:15', '6:45'],
      ['I was going to buy the red jacket, but the blue one was cheaper, so I got that.', 'Which jacket did the speaker buy?', 'The blue one', 'The red one', 'Both of them'],
      ['Attention please. The train to Hue will now leave from platform five, not platform three.', 'Which platform should passengers go to?', 'Five', 'Three', 'Nine'],
      ['The total is forty pounds, but as a member you get ten pounds off.', 'How much will the customer pay?', '£30', '£40', '£50'],
      ['I used to go to work by car. These days I cycle unless it’s raining, when I take the bus.', 'How does the speaker travel on a dry day?', 'By bicycle', 'By car', 'By bus']
    ],
    p2: {
      topic: 'Four people say why they exercise',
      speakers: [
        ['I sit at a desk all day and my back started to hurt. Swimming twice a week has really helped with the pain.', 'To solve a physical problem'],
        ['When I moved here I didn’t know anyone. I joined a football team mainly to meet people.', 'To make new friends'],
        ['After a difficult day at the office, a long run is the only thing that clears my head.', 'To reduce stress'],
        ['I’ve signed up for a mountain race in June, so I’m training hard because I want a good time.', 'To prepare for an event']
      ],
      extra: ['To lose weight', 'Because a family member asked']
    },
    p3: {
      topic: 'A man and a woman discuss online shopping',
      dialog: [
        ['M', 'I buy almost everything online now. It saves me so much time.'],
        ['W', 'It does save time, I agree. But I like to touch clothes before I pay for them.'],
        ['M', 'You can always send them back if they don’t fit.'],
        ['W', 'That’s exactly what annoys me. Returning parcels is such a nuisance.'],
        ['M', 'Fair enough. I do worry about all the packaging, though. It’s a huge waste.'],
        ['W', 'Yes, that bothers me too. Still, I think small local shops will survive if they offer good service.'],
        ['M', 'I’m not so sure. I think many of them will have closed within ten years.']
      ],
      statements: [
        ['Online shopping saves time.', 'Both'],
        ['Sending items back is irritating.', 'Woman'],
        ['Packaging is a problem.', 'Both'],
        ['Many local shops are likely to disappear.', 'Man']
      ]
    },
    p4: [
      {
        script: 'Many people imagine that learning a language as an adult is almost impossible. I disagree. It is true that children often develop better accents, but adults have advantages of their own. They can understand explanations, plan their study and set clear goals. What usually holds them back is not age but the fear of looking foolish.',
        qs: choices(`
          What is the speaker’s main point?|Adults can learn languages successfully.|Children learn everything faster.|Accents are the most important thing.
          According to the speaker, what often stops adults?|Worry about seeming silly|Lack of intelligence|Poor textbooks
        `)
      },
      {
        script: 'Our town recently closed the main street to cars at weekends. Shop owners were nervous at first and expected to lose customers. Six months on, most of them report the opposite, as people stay longer and spend more. I would still like better buses, because older residents find the walk from the car park tiring.',
        qs: choices(`
          How did shop owners feel at the beginning?|Anxious|Delighted|Uninterested
          What does the speaker want to see?|Improved public transport|More car parks closed|Shops open longer
        `)
      }
    ]
  },
  {
    id: 'l2', title: 'Đề nghe 2',
    p1: [
      ['Mum, I’ve finished at the library. Can you pick me up from the bank on the corner instead? It’s easier to park there.', 'Where should they meet?', 'At the bank', 'At the library', 'At the car park'],
      ['Your appointment was on Tuesday the third, but the dentist is away. Could you come on Thursday the fifth?', 'Which day is the new appointment?', 'Thursday', 'Tuesday', 'Friday'],
      ['I’d love a coffee, but I’ve already had three today. Just a glass of water, please.', 'What does the speaker order?', 'Water', 'Coffee', 'Tea'],
      ['Take bus number fifteen, not fifty. The fifty goes to the airport.', 'Which bus is correct?', '15', '50', '5'],
      ['We were going to have the party in the garden, but it looks like rain, so we’ll use the living room.', 'Where will the party be?', 'In the living room', 'In the garden', 'In a restaurant']
    ],
    p2: {
      topic: 'Four people describe their jobs',
      speakers: [
        ['The hours are long, but when a patient goes home healthy, I feel it was all worth it.', 'It is rewarding'],
        ['I do the same thing from Monday to Friday. I could probably do it with my eyes closed.', 'It is repetitive'],
        ['One week I’m in Tokyo, the next in Berlin. I rarely sleep in my own bed.', 'It involves a lot of travel'],
        ['I can start at six or at eleven, as long as the work gets done. That suits my family.', 'It is flexible']
      ],
      extra: ['It is badly paid', 'It is dangerous']
    },
    p3: {
      topic: 'A man and a woman discuss living in the countryside',
      dialog: [
        ['W', 'I’d move to the countryside tomorrow if I could. The air is so much cleaner.'],
        ['M', 'The air is better, no doubt about that. But I think I’d be bored within a month.'],
        ['W', 'Not me. I find city entertainment overrated and expensive.'],
        ['M', 'Expensive, certainly. I just enjoy having it on my doorstep.'],
        ['W', 'The one thing that would worry me is finding work out there.'],
        ['M', 'Absolutely, jobs are the real difficulty.']
      ],
      statements: [
        ['The air is cleaner outside the city.', 'Both'],
        ['Country life might be dull.', 'Man'],
        ['City entertainment is not as good as people say.', 'Woman'],
        ['Finding a job could be difficult.', 'Both']
      ]
    },
    p4: [
      {
        script: 'People often ask whether I miss paper books now that I read on a screen. Honestly, I carry hundreds of titles in my pocket, which is wonderful on long journeys. Yet I notice that I remember less of what I read digitally. So for anything I need to study seriously, I still buy the printed copy.',
        qs: choices(`
          What does the speaker like about digital reading?|It is convenient when travelling.|It improves memory.|It is always free.
          When does the speaker choose paper?|For serious study|For holidays|Never
        `)
      },
      {
        script: 'Volunteering is sometimes described as giving up your time. I think that is misleading. When I began helping at a food bank, I expected to do something for others. What I did not expect was how much I would learn about organising people, and how many friends I would make.',
        qs: choices(`
          What surprised the speaker?|How much they gained personally|How little work there was|How unfriendly people were
          What is the speaker’s attitude to the phrase "giving up your time"?|It does not tell the whole story.|It is completely accurate.|It is funny.
        `)
      }
    ]
  }
]

/* ---------- Writing ---------- */

export type Prompt = [question: string, model: string]

export interface WritingSet {
  id: string
  title: string
  club: string
  p1: Prompt[]
  p2: Prompt
  p3: Prompt[]
  p4: { notice: string; informal: Prompt; formal: Prompt }
}

export const WRITING_SETS: WritingSet[] = [
  {
    id: 'wr1', title: 'Câu lạc bộ du lịch', club: 'You are joining a travel club.',
    p1: [
      ['What is your name?', 'Linh Tran'],
      ['What do you do?', 'I’m a student.'],
      ['Where do you live?', 'In Da Nang.'],
      ['What is your favourite season?', 'Summer.'],
      ['How do you usually travel to work or school?', 'By motorbike.']
    ],
    p2: ['Please tell us why you want to join the travel club. (20–30 words)', 'I want to join this club because I love visiting new places. I would like to share my experiences and get useful advice from other members.'],
    p3: [
      ['Welcome! What was the last place you visited?', 'Thank you! Last summer I went to Ha Giang with two friends. The mountain roads were breathtaking and the local people were very friendly. I would definitely go back. Have you ever been there?'],
      ['Do you prefer travelling alone or with others?', 'I prefer travelling with friends because we can share the costs and help each other when there are problems. However, I think travelling alone could be a great way to build confidence.'],
      ['What should a new visitor to your country see?', 'I would recommend Hoi An. It is a beautiful old town with colourful lanterns, delicious food and tailors who can make clothes in one day. Try to visit in spring, when the weather is pleasant.']
    ],
    p4: {
      notice: 'Dear member, we are sorry to tell you that next month’s trip to the mountains has been cancelled. We plan to organise a museum visit instead, at the same price.',
      informal: ['Write an email to your friend, who is also a member. Tell your friend how you feel and what you plan to do. (40–50 words)', 'Hi Mai,\nHave you read the news? The mountain trip is off! I’m really disappointed because I’d already bought some new boots. I’m not keen on the museum, so how about going hiking ourselves that weekend? Let me know.\nLinh'],
      formal: ['Write an email to the manager of the club. Tell them how you feel and suggest alternatives. (120–150 words)', 'Dear Sir or Madam,\n\nI am writing regarding the cancellation of next month’s trip to the mountains. I must say that I was very disappointed to receive this news, as I had been looking forward to it for several weeks and had already purchased some equipment.\n\nAlthough I appreciate the offer of a museum visit, I do not believe it is a suitable replacement. Many members joined the club because they enjoy outdoor activities. Furthermore, charging the same price seems unfair, since a museum visit usually costs far less.\n\nI would therefore like to suggest two alternatives. Firstly, the mountain trip could be moved to a later date. Secondly, if this is not possible, members could be offered a full refund.\n\nI look forward to hearing from you.\n\nYours faithfully,\nLinh Tran']
    }
  },
  {
    id: 'wr2', title: 'Câu lạc bộ đọc sách', club: 'You are joining a book club.',
    p1: [
      ['What is your first name?', 'Quan'],
      ['How old are you?', 'Twenty-five.'],
      ['What is your job?', 'Software developer.'],
      ['When do you usually read?', 'Before bed.'],
      ['What is your favourite colour?', 'Blue.']
    ],
    p2: ['Please tell us about the kind of books you like. (20–30 words)', 'I mostly read detective stories because they keep me guessing until the end. Recently, I have also started reading books about history to learn something new.'],
    p3: [
      ['Welcome to the club! What are you reading at the moment?', 'Thanks! I am reading a novel about a family who moves to another country. It is quite long, but the characters feel real, so I can’t put it down. What about you?'],
      ['Do you prefer paper books or e-books?', 'I usually choose e-books because I can carry many of them on my phone. Nevertheless, I still love the feeling of a real book, especially when I am relaxing at home.'],
      ['How can we encourage children to read?', 'I think parents should read aloud to their children from an early age. It also helps if children are allowed to choose books they enjoy, rather than only the ones adults like.']
    ],
    p4: {
      notice: 'Dear member, from next month our weekly meetings will move from Saturday morning to Wednesday evening, and the membership fee will increase.',
      informal: ['Write an email to your friend in the club about this change. (40–50 words)', 'Hi Nam,\nDid you see the email? Meetings are moving to Wednesday evenings and it’s going to cost more! I finish work late on Wednesdays, so I probably can’t go any more. What are you going to do now?\nQuan'],
      formal: ['Write an email to the club president. Explain your feelings and make suggestions. (120–150 words)', 'Dear Sir or Madam,\n\nI am writing to express my concern about the recent announcement regarding our weekly meetings and the membership fee.\n\nSince I joined the club, the Saturday sessions have been the highlight of my week. Unfortunately, I work until late on Wednesdays, which means that I would no longer be able to attend. I imagine that many other members are in a similar position. In addition, it is difficult to understand why the fee is being increased at the same time.\n\nMay I suggest that members be asked to vote on the most convenient day? Alternatively, the club could hold meetings online for those who cannot come in person. It would also be helpful to explain how the extra money will be spent.\n\nI look forward to your reply.\n\nYours faithfully,\nQuan Le']
    }
  }
]

/* ---------- Speaking ---------- */

export interface Scene { art: string; alt: string }

export interface SpeakingSet {
  id: string
  title: string
  p1: Prompt[]
  p2: { scene: Scene; qs: Prompt[] }
  p3: { scenes: [Scene, Scene]; qs: Prompt[] }
  p4: { scene: Scene; qs: string[]; model: string }
}

export const SPEAKING: SpeakingSet[] = [
  {
    id: 'sp1', title: 'Đề nói 1: gia đình & du lịch',
    p1: [
      ['Please tell me about your family.', 'There are four people in my family: my parents, my younger sister and me. We are very close, and we usually have dinner together because it is the best time to talk.'],
      ['What do you like doing in your free time?', 'I enjoy cycling in the evenings. It helps me relax after work, and it also keeps me fit. At weekends I sometimes ride with my friends.'],
      ['What is the weather like in your hometown today?', 'It is quite hot and sunny today, which is normal at this time of year. I prefer cooler days, because I can walk outside comfortably.']
    ],
    p2: {
      scene: { art: '🌤️⛱️🌊\n👨👩👧  🏰🪣\n🐚  🏖️  ⚽', alt: 'A family on a sunny beach, building a sandcastle next to the sea.' },
      qs: [
        ['Describe the picture.', 'In this picture, I can see a family on a beach. The child seems to be building a sandcastle, and in the background there is the sea. It looks warm and sunny, so they are probably on holiday and enjoying themselves.'],
        ['Tell me about a holiday you enjoyed.', 'Last year I went to Phu Quoc with my family. We swam every morning and ate fresh seafood. What I enjoyed most was having time to talk without looking at our phones.'],
        ['Why do many people like going to the beach?', 'I think people like it because the sound of the waves is relaxing. In addition, there are many things to do there, such as swimming or playing games, so it suits all ages.']
      ]
    },
    p3: {
      scenes: [
        { art: '🚆\n🧑‍💼📱  👩📖\n🪟🏞️', alt: 'People travelling by train, reading and using phones.' },
        { art: '🛣️🌄\n🚗💨\n👨👩👦🧳', alt: 'A family travelling by car with luggage.' }
      ],
      qs: [
        ['Compare the two pictures.', 'Both pictures show people travelling. In the first one, passengers are sitting on a train, whereas in the second a family is going by car. The train passengers seem to be doing their own activities, while the family is probably chatting together.'],
        ['Which way of travelling would you prefer? Why?', 'I would prefer the train because I can read or sleep during the journey. Driving can be tiring, especially when there is heavy traffic.'],
        ['How might travel change in the future?', 'I believe more people will use electric vehicles and high-speed trains. As a result, journeys will probably be faster and cause less pollution.']
      ]
    },
    p4: {
      scene: { art: '🧗‍♀️⛰️\n😨 ➡️ 💪', alt: 'A person climbing a high rock, looking nervous but determined.' },
      qs: ['Tell me about a time when you did something difficult.', 'How did you feel about it?', 'Why is it important for people to face challenges?'],
      model: 'I remember giving my first presentation in English at university. The topic was pollution, and I had practised for a week. At first I was extremely nervous and my hands were shaking, but after a minute or two I began to relax. When I finished, I felt proud and relieved. In general, I believe facing challenges is important because it shows us what we are capable of. For example, if I had refused that presentation, I would never have discovered that I could speak in public. Of course, failure is possible, but even then we learn something useful for next time.'
    }
  },
  {
    id: 'sp2', title: 'Đề nói 2: công việc & học tập',
    p1: [
      ['What did you do last weekend?', 'Last weekend I visited my grandparents in the countryside. We cooked lunch together, and in the afternoon I helped them in the garden.'],
      ['Tell me about your favourite food.', 'My favourite food is pho. I usually eat it for breakfast because it is warm and tasty. My mother makes the best one.'],
      ['Describe your daily routine.', 'I get up at half past six, have a quick breakfast and go to work. In the evening I cook, study English for half an hour and go to bed at eleven.']
    ],
    p2: {
      scene: { art: '🏫 🕘\n👩‍🏫📊\n🧑‍🎓🙋‍♀️🧑‍🎓📝', alt: 'A teacher showing a chart while students take notes and one raises a hand.' },
      qs: [
        ['Describe the picture.', 'This picture shows a classroom. A teacher is standing at the front and explaining a chart. One student is raising her hand, so she may want to ask a question, while the others are taking notes.'],
        ['Tell me about a teacher you remember.', 'I remember my high school English teacher. She was patient and always gave us real examples. Thanks to her, I stopped being afraid of making mistakes.'],
        ['What makes a good lesson?', 'In my view, a good lesson is clear and active. Students should have a chance to practise, not just listen, because we remember things better when we use them.']
      ]
    },
    p3: {
      scenes: [
        { art: '🏢\n👩‍💻👨‍💻\n☕🗂️💬', alt: 'Colleagues working together in a busy office.' },
        { art: '🏡\n🧑‍💻🐈\n🛋️☕', alt: 'A person working at home with a cat nearby.' }
      ],
      qs: [
        ['Compare the two pictures.', 'Both pictures show people working on computers. The first one is set in an office with several colleagues, whereas the second shows someone alone at home. The office looks busier, while the home seems quieter and more comfortable.'],
        ['What are the advantages of working in an office?', 'The main advantage is that you can ask colleagues for help immediately. It is also easier to separate work from private life.'],
        ['Do you think working from home will become more common?', 'I think it will, mainly because technology keeps improving. However, many companies will probably ask staff to come in a few days a week.']
      ]
    },
    p4: {
      scene: { art: '🏆🥇\n😄🙌\n📚🌙', alt: 'A happy person holding a trophy after a long period of study.' },
      qs: ['Tell me about something you are proud of.', 'How did you feel when you achieved it?', 'Do you think success depends more on hard work or luck?'],
      model: 'Something I am really proud of is getting my first job after university. I had sent many applications and been rejected several times, so when the company finally called, I could hardly believe it. I felt delighted and also grateful to my family for encouraging me. As for the last question, I would say that hard work matters more than luck. Luck may give you an opportunity, but you need preparation to use it. For instance, I only did well in that interview because I had practised for weeks. Having said that, some people clearly start with more advantages than others.'
    }
  }
]
