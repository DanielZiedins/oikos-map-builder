// Body for /blog/christmas-prayers-for-family-and-friends. Every verse is NIV,
// word for word, inside quotation marks (speech inside a verse uses single
// quotes). The prayers are original and use [name], which the journal fills
// in when the reader types a name at the top of the article.

const p = (ref, text, prayer) => `<strong>${ref}</strong> — <em>"${text}"</em> <br>Pray: <em>${prayer}</em>`;

export default {
  intro: [
    'Christmas puts us in the same room as the people we love most, and for many of us, some of them do not yet know Jesus. It is the one time of year when the whole culture sings about Him, and the one week when you may sit across the table from someone you have prayed for all year.',
    'Here are 14 Christmas prayers for family and friends who do not know Jesus, each built on a verse from the Christmas story. Type a name at the top and every prayer becomes theirs. Pray one a day through December, or pray them all on the drive to the family dinner.',
  ],
  sections: [
    {
      heading: 'How to use these prayers',
      list: [
        '<strong>Pick one person.</strong> Most of us pray more faithfully for one name than for a crowd. Start with the person you will see this Christmas.',
        '<strong>Pray the verse first.</strong> Read the Scripture slowly, then the prayer. You are agreeing with what God has already said, not persuading Him.',
        '<strong>Pray before you arrive.</strong> Two minutes in the car or the driveway changes how you walk in the door.',
        '<strong>Keep praying after the 25th.</strong> Christmas conversations often bear fruit in January, when the decorations are down and life is quiet again.',
      ],
    },
    {
      heading: 'For an open heart',
      list: [
        p('Isaiah 9:2', 'The people walking in darkness have seen a great light; on those living in the land of deep darkness a light has dawned.', 'Father, let the light of Christmas be more than lights on a tree for [name]. Let it dawn on them that Jesus is the light they have been looking for.'),
        p('John 1:5', 'The light shines in the darkness, and the darkness has not overcome it.', 'Whatever darkness [name] is carrying this year, it is not stronger than You. Shine into it.'),
        p('John 1:12', 'Yet to all who did receive him, to those who believed in his name, he gave the right to become children of God—', 'Jesus, You came to make strangers into children. Make [name] Your child. Give them the right to call You Father.'),
        p('John 3:17', 'For God did not send his Son into the world to condemn the world, but to save the world through him.', 'Lord, if [name] thinks You are only waiting to judge them, show them the Christmas truth: You came to save.'),
      ],
    },
    {
      heading: 'For the table and the gathering',
      list: [
        p('Luke 2:10', 'But the angel said to them, ‘Do not be afraid. I bring you good news that will cause great joy for all the people.', 'Take away my fear of saying the wrong thing, and take away [name]’s fear of hearing it. Let the good news sound like great joy.'),
        p('Luke 2:14', 'Glory to God in the highest heaven, and on earth peace to those on whom his favor rests.', 'Bring Your peace into our home this Christmas. Let [name] feel it, and wonder where it comes from.'),
        p('Colossians 4:5–6', 'Be wise in the way you act toward outsiders; make the most of every opportunity. Let your conversation be always full of grace, seasoned with salt, so that you may know how to answer everyone.', 'Give me grace in every conversation with [name]. Show me the opportunity, and give me the words when it comes.'),
        p('Colossians 4:3', 'And pray for us, too, that God may open a door for our message, so that we may proclaim the mystery of Christ, for which I am in chains.', 'Open a door with [name] this Christmas. Let me notice it, and let me walk through it gently.'),
      ],
      after: ['If you are nervous about the conversation itself, <a href="/blog/talking-about-jesus-with-family-at-the-holidays">How to Talk About Jesus With Family at the Holidays</a> walks through it, and <a href="/blog/spiritual-conversation-starters">these conversation starters</a> give you a natural first question.'],
    },
    {
      heading: 'For the ones who are far away',
      list: [
        p('Matthew 1:23', '‘The virgin will conceive and give birth to a son, and they will call him Immanuel’ (which means ‘God with us’).', 'Immanuel, be with [name] this Christmas, especially if they are alone, far from home, or far from You.'),
        p('Isaiah 9:6', 'For to us a child is born, to us a son is given, and the government will be on his shoulders. And he will be called Wonderful Counselor, Mighty God, Everlasting Father, Prince of Peace.', 'Be [name]’s Wonderful Counselor in their confusion, their Mighty God in their weakness, and their Prince of Peace in whatever is broken.'),
        p('Titus 3:4–5', 'But when the kindness and love of God our Savior appeared, he saved us, not because of righteous things we had done, but because of his mercy.', 'Thank You that salvation is not earned. Let [name] stop trying to be good enough, and receive Your mercy.'),
      ],
    },
    {
      heading: 'For the days after Christmas',
      list: [
        p('Luke 2:19', 'But Mary treasured up all these things and pondered them in her heart.', 'Whatever [name] heard or saw this Christmas, let them keep pondering it. Do not let it fade with the decorations.'),
        p('Matthew 1:21', 'She will give birth to a son, and you are to give him the name Jesus, because he will save his people from their sins.', 'Jesus, You are a Saviour by name. Save [name]. Let this be the year.'),
        p('1 John 4:9', 'This is how God showed his love among us: He sent his one and only Son into the world that we might live through him.', 'Let [name] know they are loved by You, and let them begin to live through Jesus.'),
      ],
    },
    {
      heading: 'Keep the names in front of you',
      paragraphs: [
        'Prayers like these are easy to pray once and forget by January. Write the names on a <a href="/#builder">free Oikos Map</a>, then use prayer mode to pray through them one at a time, with a verse for each person. You can add a daily reminder to your own calendar, and the map stays private on your device.',
        'For a verse a day through the season, use <a href="/blog/advent-prayer-calendar-for-your-oikos">the 25-day Advent prayer calendar</a>, and for more Scripture to pray, <a href="/blog/bible-verses-to-pray-for-unsaved-loved-ones">23 verses to pray for unsaved loved ones</a>.',
      ],
    },
  ],
  scripture: {
    text: 'The people walking in darkness have seen a great light; on those living in the land of deep darkness a light has dawned.',
    ref: 'Isaiah 9:2',
  },
  network: ['JesusFestival.ca', 'LoveonTheWorld.com', 'IAmReborn.net'],
  cta: { text: 'Name the people you will pray for this Christmas', url: '/#builder' },
  faq: [
    {
      q: 'What is a good Christmas prayer for family members who are not saved?',
      a: 'Pray Scripture from the Christmas story over them. For example, from Isaiah 9:2: "Father, let the light of Christmas dawn on them; let them see that Jesus is the light they have been looking for." Praying God’s own words keeps the prayer hopeful rather than anxious.',
    },
    {
      q: 'What Bible verse can I pray for an unsaved family member at Christmas?',
      a: 'John 1:12 ("to all who did receive him, to those who believed in his name, he gave the right to become children of God"), John 3:17 ("God did not send his Son into the world to condemn the world, but to save the world through him") and Titus 3:4–5 are all strong verses to pray at Christmas.',
    },
    {
      q: 'How can I pray before a Christmas family gathering?',
      a: 'Pray for peace in the room (Luke 2:14), for wisdom and grace in your words (Colossians 4:5–6), and for an open door (Colossians 4:3). Two minutes of prayer before you walk in the door changes how you listen and what you notice.',
    },
    {
      q: 'Should I keep praying after Christmas?',
      a: 'Yes. Like Mary, who "treasured up all these things and pondered them in her heart" (Luke 2:19), people often keep thinking about what they heard at Christmas. Keep praying through January, when life is quiet again and conversations are easier.',
    },
  ],
};
