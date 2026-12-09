export type CollectionName =
  | 'Literary & Classic Fiction'
  | 'Science Fiction & Speculative'
  | 'Fantasy & Mythology'
  | 'Mystery, Thriller & Crime'
  | 'Historical Fiction'
  | 'Science, Astronomy & Nature'
  | 'Philosophy, History & Essays'
  | 'Biography, Memoir & Psychology'
  | 'Architecture, Design & Art'
  | 'Poetry, Drama & Letters';

export type AvailabilityStatus = 'Available' | 'Digital Edition' | 'Reading Room Only';

export type BookPacing = 'Fast-paced' | 'Measured' | 'Contemplative';

export type CoverMotif =
  | 'astrolabe'
  | 'botanical'
  | 'arch'
  | 'waves'
  | 'compass'
  | 'prism'
  | 'folio'
  | 'columns'
  | 'moon'
  | 'lantern'
  | 'key'
  | 'quill';

export interface LibraryBook {
  id: string;
  title: string;
  subtitle: string;
  author: string;
  authorDates: string;
  year: number;
  collection: CollectionName;
  callNumber: string;
  pages: number;
  readingMinutes: number;
  isbn: string;
  publisher: string;
  language: string;
  availability: AvailabilityStatus;
  copiesAvailable: number;
  totalCopies: number;
  coverImage?: string;
  openLibraryUrl?: string;
  hasFullText?: boolean;
  coverPalette: {
    bg: string;
    ink: string;
    accent: string;
  };
  coverMotif: CoverMotif;
  subjects: string[];
  moods: string[];
  pacing: BookPacing;
  similarTo?: string[];
  synopsis: string;
  curatorNote: string;
  excerpt: string[];
  featured?: boolean;
}

export const COLLECTIONS: CollectionName[] = [
  'Literary & Classic Fiction',
  'Science Fiction & Speculative',
  'Fantasy & Mythology',
  'Mystery, Thriller & Crime',
  'Historical Fiction',
  'Science, Astronomy & Nature',
  'Philosophy, History & Essays',
  'Biography, Memoir & Psychology',
  'Architecture, Design & Art',
  'Poetry, Drama & Letters',
];

export const HERO_READING_ROOM_IMAGE = '/src/assets/images/hero_reading_room_1796782748416.jpg';
export const LIBRARIAN_AVATAR_IMAGE = '/src/assets/images/librarian_avatar_1796782750164.jpg';

export const LIBRARY_CATALOG: LibraryBook[] = [
  // 1. Literary & Classic Fiction
  {
    id: 'pride-and-prejudice',
    title: 'Pride and Prejudice',
    subtitle: 'A Novel of Manners, Wit, and Misjudgment',
    author: 'Jane Austen',
    authorDates: '1775–1817',
    year: 1813,
    collection: 'Literary & Classic Fiction',
    callNumber: 'PR 4034 .P7',
    pages: 432,
    readingMinutes: 65,
    isbn: '978-0-14143-951-8',
    publisher: 'Penguin Classics',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 4,
    totalCopies: 5,
    hasFullText: true,
    coverImage: '/src/assets/covers/pride-and-prejudice.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL66554W',
    coverPalette: { bg: '#2F4858', ink: '#F7F4EE', accent: '#D4A373' },
    coverMotif: 'quill',
    subjects: ['Classic Fiction', 'Social Satire', 'Regency England'],
    moods: ['Witty', 'Romantic', 'Character-Driven'],
    pacing: 'Measured',
    similarTo: ['Emma', 'Sense and Sensibility', 'Little Women'],
    synopsis:
      'Set in rural Regency England, Austen follows Elizabeth Bennet as she navigates family pressures, class expectations, and her evolving perception of the proud Mr. Darcy.',
    curatorNote:
      'A cornerstone of English social comedy, prized for its razor-sharp dialogue and enduring study of first impressions.',
    excerpt: [
      'The opening chapters introduce the bustling Bennet household in Hertfordshire, where news of a wealthy newcomer sets Mrs. Bennet’s matchmaking ambitions into immediate motion.',
      'Across drawing rooms and country assemblies, Elizabeth’s playful skepticism clashes with Darcy’s guarded reserve, establishing a duel of wit that anchors the entire novel.',
    ],
    featured: true,
  },
  {
    id: 'the-great-gatsby',
    title: 'The Great Gatsby',
    subtitle: 'Illusion and Ambition in the Jazz Age',
    author: 'F. Scott Fitzgerald',
    authorDates: '1896–1940',
    year: 1925,
    collection: 'Literary & Classic Fiction',
    callNumber: 'PS 3511 .I9',
    pages: 180,
    readingMinutes: 35,
    isbn: '978-0-74327-356-5',
    publisher: 'Scribner',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 4,
    hasFullText: true,
    coverImage: '/src/assets/covers/the-great-gatsby.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL468431W',
    coverPalette: { bg: '#16283B', ink: '#F5EFE6', accent: '#E0BA73' },
    coverMotif: 'lantern',
    subjects: ['American Literature', 'Jazz Age', 'Tragedy'],
    moods: ['Atmospheric', 'Melancholic', 'Lyrical'],
    pacing: 'Fast-paced',
    similarTo: ['The Sun Also Rises', 'Brideshead Revisited'],
    synopsis:
      'Narrated by bond salesman Nick Carraway, this compact tragedy chronicles the mysterious millionaire Jay Gatsby and his obsessive pursuit of Daisy Buchanan on Long Island.',
    curatorNote:
      'Compact enough for a single weekend read, yet endlessly rewarding for its luminous prose and critique of the American Dream.',
    excerpt: [
      'From his modest cottage in West Egg, Nick watches the glittering weekend gatherings next door, where orchestras play beside the bay for guests who barely know their host.',
      'Beneath the champagne and brass music lies a quieter portrait of longing—a man trying to rewrite time itself through sheer spectacle.',
    ],
  },
  {
    id: 'one-hundred-years-of-solitude',
    title: 'One Hundred Years of Solitude',
    subtitle: 'The Multi-Generational Chronicle of Macondo',
    author: 'Gabriel García Márquez',
    authorDates: '1927–2014',
    year: 1967,
    collection: 'Literary & Classic Fiction',
    callNumber: 'PQ 8180.17 .A73',
    pages: 417,
    readingMinutes: 70,
    isbn: '978-0-06088-328-7',
    publisher: 'Harper Perennial',
    language: 'Spanish (Translated to English)',
    availability: 'Available',
    copiesAvailable: 2,
    totalCopies: 3,
    coverImage: '/src/assets/covers/one-hundred-years-of-solitude.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL43108828W',
    coverPalette: { bg: '#4E2A1E', ink: '#FAF3E7', accent: '#E09F3E' },
    coverMotif: 'botanical',
    subjects: ['Magical Realism', 'Family Saga', 'Latin American Literature'],
    moods: ['Dreamlike', 'Sweeping', 'Mythic'],
    pacing: 'Measured',
    similarTo: ['The House of the Spirits', 'Midnight’s Children'],
    synopsis:
      'Spanning seven generations of the Buendía family, this landmark of magical realism traces the rise and eventual unraveling of the isolated town of Macondo.',
    curatorNote:
      'Recommended for readers who enjoy lush, cyclical storytelling where ordinary civic history intertwines with the miraculous.',
    excerpt: [
      'In Macondo’s earliest years, the world is so young that traveling gypsies arrive with magnets, magnifying glasses, and blocks of ice that astonish the townsfolk.',
      'As decades turn, inventions, civil wars, and repeating family names weave a tapestry where memory and prophecy blur together.',
    ],
  },
  {
    id: 'piranesi',
    title: 'Piranesi',
    subtitle: 'A Labyrinth of Tides and Marble Halls',
    author: 'Susanna Clarke',
    authorDates: 'b. 1959',
    year: 2020,
    collection: 'Literary & Classic Fiction',
    callNumber: 'PR 6103 .L37',
    pages: 245,
    readingMinutes: 40,
    isbn: '978-1-63557-563-7',
    publisher: 'Bloomsbury',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 3,
    coverImage: '/src/assets/covers/piranesi.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL20893680W',
    coverPalette: { bg: '#2B2927', ink: '#F5F2EB', accent: '#A8A29E' },
    coverMotif: 'arch',
    subjects: ['Speculative Literary Fiction', 'Labyrinths', 'Mystery'],
    moods: ['Atmospheric', 'Mysterious', 'Contemplative'],
    pacing: 'Measured',
    similarTo: ['The Shadow of the Wind', 'Invisible Cities', 'Jonathan Strange & Mr Norrell'],
    synopsis:
      'A gentle journals-keeper explores an infinite House of Classical halls, towering statues, and crashing indoor oceans—until fragments of a forgotten truth surface in his notebooks.',
    curatorNote:
      'An ideal bridge between literary fiction, architectural wonder, and quiet psychological mystery.',
    excerpt: [
      'The narrator charts the tides with scientific devotion, recording which staircases flood at noon and which alcoves shelter nesting seabirds.',
      'Yet when unfamiliar chalk marks appear in the lower vestibules, his serene catalog of the House begins to reveal a far darker human story.',
    ],
    featured: true,
  },

  // 2. Science Fiction & Speculative
  {
    id: 'dune',
    title: 'Dune',
    subtitle: 'Ecology, Empire, and Prophecy on Arrakis',
    author: 'Frank Herbert',
    authorDates: '1920–1986',
    year: 1965,
    collection: 'Science Fiction & Speculative',
    callNumber: 'PS 3558 .E63',
    pages: 688,
    readingMinutes: 95,
    isbn: '978-0-44117-271-9',
    publisher: 'Ace Books',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 4,
    totalCopies: 6,
    coverImage: '/src/assets/covers/dune.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL893414W',
    coverPalette: { bg: '#6E3B1E', ink: '#FAF1E4', accent: '#E6B655' },
    coverMotif: 'compass',
    subjects: ['Space Opera', 'Ecology', 'Political Intrigue'],
    moods: ['Epic', 'Political', 'Atmospheric'],
    pacing: 'Measured',
    similarTo: ['Foundation', 'Hyperion', 'The Three-Body Problem'],
    synopsis:
      'When House Atreides is assigned stewardship of the desert planet Arrakis—sole source of the priceless spice melange—young Paul Atreides is thrust into imperial betrayal and desert survival.',
    curatorNote:
      'One of science fiction’s deepest ecological world-builds, pairing feudal politics with hydrological and religious themes.',
    excerpt: [
      'Before departing oceanic Caladan, Paul undergoes a painful test of self-command while his father prepares the household for a dangerous posting among shifting dunes.',
      'On Arrakis, every drop of moisture is accounted for, and survival belongs to those who learn the rhythms of wind, sandworm, and Fremen custom.',
    ],
    featured: true,
  },
  {
    id: 'project-hail-mary',
    title: 'Project Hail Mary',
    subtitle: 'A Lone Astronaut’s Race to Save the Sun',
    author: 'Andy Weir',
    authorDates: 'b. 1972',
    year: 2021,
    collection: 'Science Fiction & Speculative',
    callNumber: 'PS 3623 .E45',
    pages: 476,
    readingMinutes: 60,
    isbn: '978-0-59313-520-4',
    publisher: 'Ballantine Books',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 4,
    coverImage: '/src/assets/covers/project-hail-mary.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL21745884W',
    coverPalette: { bg: '#1B3B6F', ink: '#F5EFE6', accent: '#C6A15B' },
    coverMotif: 'astrolabe',
    subjects: ['Hard Science Fiction', 'Space Exploration', 'Problem Solving'],
    moods: ['Uplifting', 'Witty', 'Suspenseful'],
    pacing: 'Fast-paced',
    similarTo: ['The Martian', 'Children of Time', 'Contact'],
    synopsis:
      'Ryland Grace wakes aboard a spacecraft millions of miles from Earth with partial amnesia, piecing together his mission to halt a solar-dimming crisis with an unexpected ally.',
    curatorNote:
      'Our top recommendation for readers who love brisk, optimistic engineering puzzles and heartfelt camaraderie.',
    excerpt: [
      'Gradually recovering his memories in zero gravity, a former middle-school science teacher realizes he is the sole surviving crew member of an interstellar hail-Mary mission.',
      'Each crisis aboard the Hail Mary becomes an ingenious laboratory problem solved with physics, humor, and stubborn curiosity.',
    ],
  },
  {
    id: 'left-hand-of-darkness',
    title: 'The Left Hand of Darkness',
    subtitle: 'Winter Diplomacy on the Ice World Gethen',
    author: 'Ursula K. Le Guin',
    authorDates: '1929–2018',
    year: 1969,
    collection: 'Science Fiction & Speculative',
    callNumber: 'PS 3562 .E42',
    pages: 304,
    readingMinutes: 50,
    isbn: '978-0-44147-812-5',
    publisher: 'Ace Books',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 2,
    totalCopies: 3,
    coverImage: '/src/assets/covers/left-hand-of-darkness.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL59800W',
    coverPalette: { bg: '#223A47', ink: '#F4F7F9', accent: '#9FC5D6' },
    coverMotif: 'moon',
    subjects: ['Anthropological Sci-Fi', 'Gender & Society', 'Survival'],
    moods: ['Thought-Provoking', 'Atmospheric', 'Contemplative'],
    pacing: 'Measured',
    similarTo: ['The Dispossessed', 'Ancillary Justice', 'Station Eleven'],
    synopsis:
      'Envoy Genly Ai attempts to persuade the icy nations of Gethen to join an interstellar coalition, forging a profound bond with a disgraced local statesman during an arctic crossing.',
    curatorNote:
      'A landmark of anthropological science fiction that turns political suspicion into an unforgettable study of trust.',
    excerpt: [
      'Amid snow-bound parades and courtly intrigue in Karhide, Genly discovers how deeply his own assumptions blind him to Gethenian culture.',
      'Later, stranded across the Gobrin Ice, two reluctant companions must haul a sledge across crevasses with nothing left between them but honesty.',
    ],
  },
  {
    id: 'nineteen-eighty-four',
    title: '1984',
    subtitle: 'Surveillance, Language, and Resistance in Oceania',
    author: 'George Orwell',
    authorDates: '1903–1950',
    year: 1949,
    collection: 'Science Fiction & Speculative',
    callNumber: 'PR 6029 .R8',
    pages: 328,
    readingMinutes: 50,
    isbn: '978-0-45152-493-5',
    publisher: 'Signet Classic',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 5,
    totalCopies: 6,
    coverImage: '/src/assets/covers/nineteen-eighty-four.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL1168083W',
    coverPalette: { bg: '#2C1E1E', ink: '#F5EFE6', accent: '#C84B31' },
    coverMotif: 'key',
    subjects: ['Dystopian Fiction', 'Political Philosophy', 'Surveillance'],
    moods: ['Dark', 'Tense', 'Thought-Provoking'],
    pacing: 'Fast-paced',
    similarTo: ['Brave New World', 'Fahrenheit 451', 'The Handmaid’s Tale'],
    synopsis:
      'Winston Smith, a quiet clerk tasked with rewriting historical records for the Ministry of Truth, risks everything by keeping a forbidden diary and falling in love.',
    curatorNote:
      'Essential dystopian reading on how control of language and memory reshapes reality.',
    excerpt: [
      'In a bleak London ruled by ubiquitous telescreens, Winston finds a blind corner in his apartment where he can open a cream-laid notebook out of sight.',
      'Every small act of private memory—a glass paperweight, a half-remembered rhyme—becomes an act of rebellion.',
    ],
  },

  // 3. Fantasy & Mythology
  {
    id: 'the-hobbit',
    title: 'The Hobbit',
    subtitle: 'There and Back Again',
    author: 'J.R.R. Tolkien',
    authorDates: '1892–1973',
    year: 1937,
    collection: 'Fantasy & Mythology',
    callNumber: 'PR 6039 .O32',
    pages: 310,
    readingMinutes: 48,
    isbn: '978-0-54792-822-7',
    publisher: 'Mariner Books',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 4,
    totalCopies: 5,
    coverImage: '/src/assets/covers/the-hobbit.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL27482W',
    coverPalette: { bg: '#1C4532', ink: '#F6F3EC', accent: '#D4A359' },
    coverMotif: 'lantern',
    subjects: ['Classic Fantasy', 'Quest Narrative', 'Folklore'],
    moods: ['Adventurous', 'Warm', 'Whimsical'],
    pacing: 'Fast-paced',
    similarTo: ['The Fellowship of the Ring', 'A Wizard of Earthsea', 'The Princess Bride'],
    synopsis:
      'Comfort-loving Bilbo Baggins is swept from his hillside home by Gandalf and thirteen dwarves on a perilous quest to reclaim a mountain treasure guarded by the dragon Smaug.',
    curatorNote:
      'Warm, brisk, and richly inventive—the ideal starting point for classic quest fantasy.',
    excerpt: [
      'An unexpected tea party in Bag End turns Bilbo’s orderly pantry upside down and sets a company of travelers marching east toward the Misty Mountains.',
      'Along the road, riddles in the dark and enchanted forests test whether a quiet hobbit possesses unsuspected courage.',
    ],
    featured: true,
  },
  {
    id: 'circe',
    title: 'Circe',
    subtitle: 'Myth Reimagined from the Island of Aiaia',
    author: 'Madeline Miller',
    authorDates: 'b. 1978',
    year: 2018,
    collection: 'Fantasy & Mythology',
    callNumber: 'PS 3613 .I54',
    pages: 393,
    readingMinutes: 58,
    isbn: '978-0-31655-634-7',
    publisher: 'Little, Brown and Company',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 4,
    coverImage: '/src/assets/covers/circe.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL18012166W',
    coverPalette: { bg: '#3B2838', ink: '#FAF3E8', accent: '#D8A657' },
    coverMotif: 'moon',
    subjects: ['Mythological Retelling', 'Greek Mythology', 'Self-Discovery'],
    moods: ['Lyrical', 'Atmospheric', 'Empowering'],
    pacing: 'Measured',
    similarTo: ['The Song of Achilles', 'Ariadne', 'The Silence of the Girls'],
    synopsis:
      'Banished to a solitary island by Zeus, the Titan-born witch Circe hones her craft with herbs and spells, crossing paths with Odysseus, Daedalus, and the Minotaur.',
    curatorNote:
      'A luminous feminist retelling that transforms a brief Homeric episode into an intimate meditation on mortality.',
    excerpt: [
      'Raised in the indifferent halls of Helios, Circe discovers that her voice sounds mortal and her true gift lies in transforming wild plants rather than commanding thunder.',
      'Exiled to Aiaia, she tames lions, brews pharmaka, and learns what it means to defend a home of her own making.',
    ],
  },
  {
    id: 'a-wizard-of-earthsea',
    title: 'A Wizard of Earthsea',
    subtitle: 'True Names Across the Archipelago',
    author: 'Ursula K. Le Guin',
    authorDates: '1929–2018',
    year: 1968,
    collection: 'Fantasy & Mythology',
    callNumber: 'PS 3562 .E42',
    pages: 205,
    readingMinutes: 35,
    isbn: '978-0-54777-374-2',
    publisher: 'Houghton Mifflin Harcourt',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 3,
    coverImage: '/src/assets/covers/a-wizard-of-earthsea.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL59798W',
    coverPalette: { bg: '#143642', ink: '#F4F7F8', accent: '#E0A96D' },
    coverMotif: 'waves',
    subjects: ['High Fantasy', 'Coming of Age', 'Taoist Philosophy'],
    moods: ['Mythic', 'Contemplative', 'Adventurous'],
    pacing: 'Fast-paced',
    similarTo: ['The Name of the Wind', 'The Hobbit', 'The Last Unicorn'],
    synopsis:
      'Gifted young mage Ged unleashes a shadow creature in a moment of pride on Roke Island and must sail the farthest seas of Earthsea to confront what he summoned.',
    curatorNote:
      'Concise and poetic; its magic system built on true names shaped generations of fantasy.',
    excerpt: [
      'In the mountain villages of Gont, a goatherd’s nephew learns his first charms from an aunt before catching the eye of a traveling archmage.',
      'At the School for Wizards on Roke, Ged discovers that every spell carries an invisible weight in the balance of the world.',
    ],
  },
  {
    id: 'the-name-of-the-wind',
    title: 'The Name of the Wind',
    subtitle: 'The Kingkiller Chronicle: Day One',
    author: 'Patrick Rothfuss',
    authorDates: 'b. 1973',
    year: 2007,
    collection: 'Fantasy & Mythology',
    callNumber: 'PS 3618 .O84',
    pages: 662,
    readingMinutes: 90,
    isbn: '978-0-75640-474-1',
    publisher: 'DAW Books',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 2,
    totalCopies: 3,
    coverImage: '/src/assets/covers/the-name-of-the-wind.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL8479867W',
    coverPalette: { bg: '#3E1F27', ink: '#FAF2EB', accent: '#D6A461' },
    coverMotif: 'prism',
    subjects: ['Epic Fantasy', 'Music & Magic', 'Storytelling'],
    moods: ['Lyrical', 'Immersive', 'Adventurous'],
    pacing: 'Measured',
    similarTo: ['The Lies of Locke Lamora', 'A Wizard of Earthsea', 'Mistborn'],
    synopsis:
      'Hiding as an unassuming innkeeper, the legendary arcanist and musician Kvothe agrees to tell a chronicler the true story of his youth, his years at the University, and his search for the Chandrian.',
    curatorNote:
      'Prized for its musical prose, sympathetic magic rules, and layered frame narrative.',
    excerpt: [
      'In the quiet Waystone Inn, a traveling scribe persuades the red-haired innkeeper to dictate three days of his real history before myth overtakes memory.',
      'The first day opens among traveling troupe wagons, where a boy learns both lute strings and the rigorous discipline of sympathy.',
    ],
  },

  // 4. Mystery, Thriller & Crime
  {
    id: 'and-then-there-were-none',
    title: 'And Then There Were None',
    subtitle: 'Ten Strangers on Soldier Island',
    author: 'Agatha Christie',
    authorDates: '1890–1976',
    year: 1939,
    collection: 'Mystery, Thriller & Crime',
    callNumber: 'PR 6005 .H66',
    pages: 272,
    readingMinutes: 42,
    isbn: '978-0-06207-348-8',
    publisher: 'William Morrow',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 4,
    totalCopies: 5,
    coverImage: '/src/assets/covers/and-then-there-were-none.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL471565W',
    coverPalette: { bg: '#1F242B', ink: '#F3F2EE', accent: '#C45B4B' },
    coverMotif: 'key',
    subjects: ['Locked-Room Mystery', 'Crime Fiction', 'Suspense'],
    moods: ['Suspenseful', 'Claustrophobic', 'Clever'],
    pacing: 'Fast-paced',
    similarTo: ['Murder on the Orient Express', 'The Guest List', 'The 7½ Deaths of Evelyn Hardcastle'],
    synopsis:
      'Eight guests and two servants are lured to a storm-cut island off the Devon coast, where a recorded voice accuses each of an unpunished crime—and guests begin dying one by one.',
    curatorNote:
      'The gold standard of fair-play locked-room mystery plotting, brisk and relentlessly tense.',
    excerpt: [
      'Aboard the motor launch to Soldier Island, strangers exchange polite small talk about an eccentric host none of them has ever met in person.',
      'By dinner’s end, a framed nursery rhyme above the mantel turns from quaint decoration into a chilling countdown.',
    ],
    featured: true,
  },
  {
    id: 'hound-of-the-baskervilles',
    title: 'The Hound of the Baskervilles',
    subtitle: 'Sherlock Holmes on the Devonshire Moors',
    author: 'Arthur Conan Doyle',
    authorDates: '1859–1930',
    year: 1902,
    collection: 'Mystery, Thriller & Crime',
    callNumber: 'PR 4622 .H6',
    pages: 256,
    readingMinutes: 40,
    isbn: '978-0-14043-786-7',
    publisher: 'Penguin Classics',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 4,
    hasFullText: true,
    coverImage: '/src/assets/covers/hound-of-the-baskervilles.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL262454W',
    coverPalette: { bg: '#222E27', ink: '#F4F1EA', accent: '#C8A35A' },
    coverMotif: 'lantern',
    subjects: ['Detective Fiction', 'Gothic Mystery', 'Victorian Crime'],
    moods: ['Gothic', 'Atmospheric', 'Clever'],
    pacing: 'Fast-paced',
    similarTo: ['The Moonstone', 'The Woman in White', 'Rebecca'],
    synopsis:
      'When Sir Charles Baskerville dies near a fog-draped mire, Sherlock Holmes and Dr. Watson investigate an ancient family curse and a spectral hound stalking the new heir.',
    curatorNote:
      'Blends deductive puzzle-solving with misty moorland Gothic atmosphere.',
    excerpt: [
      'In Baker Street, a visitor’s walking stick and a weathered eighteenth-century manuscript launch Holmes into a case wrapped in local superstition.',
      'Soon Watson is dispatched to Baskerville Hall, where signal lamps flicker across Dartmoor’s bleak granite tors.',
    ],
  },
  {
    id: 'the-secret-history',
    title: 'The Secret History',
    subtitle: 'Obsession and Consequence at Hampden College',
    author: 'Donna Tartt',
    authorDates: 'b. 1963',
    year: 1992,
    collection: 'Mystery, Thriller & Crime',
    callNumber: 'PS 3570 .A657',
    pages: 559,
    readingMinutes: 82,
    isbn: '978-1-40003-170-2',
    publisher: 'Vintage Contemporaries',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 2,
    totalCopies: 3,
    coverImage: '/src/assets/covers/the-secret-history.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL4321141W',
    coverPalette: { bg: '#2C221E', ink: '#F5EFE6', accent: '#B8894B' },
    coverMotif: 'columns',
    subjects: ['Dark Academia', 'Psychological Thriller', 'Literary Mystery'],
    moods: ['Dark', 'Atmospheric', 'Psychological'],
    pacing: 'Measured',
    similarTo: ['If We Were Villains', 'Babel', 'The Talented Mr. Ripley'],
    synopsis:
      'Rather than asking whodunit, this inverted detective story reveals the crime on page one and traces how a tight-knit clique of classics students at a Vermont college spirals into guilt.',
    curatorNote:
      'The defining novel of dark academia—rich in winter campus atmosphere and moral unraveling.',
    excerpt: [
      'Arriving from California, Richard Papen is drawn to an aloof circle of five Greek scholars studying under an enigmatic professor.',
      'What begins as seduction by beauty and privilege turns into a claustrophobic pact that none of them can outrun.',
    ],
  },
  {
    id: 'gone-girl',
    title: 'Gone Girl',
    subtitle: 'A Marriage Under the Microscope',
    author: 'Gillian Flynn',
    authorDates: 'b. 1971',
    year: 2012,
    collection: 'Mystery, Thriller & Crime',
    callNumber: 'PS 3606 .L96',
    pages: 419,
    readingMinutes: 58,
    isbn: '978-0-30758-837-1',
    publisher: 'Broadway Books',
    language: 'English',
    availability: 'Digital Edition',
    copiesAvailable: 3,
    totalCopies: 3,
    coverImage: '/src/assets/covers/gone-girl.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL16239762W',
    coverPalette: { bg: '#1D2939', ink: '#F4F6F8', accent: '#D97757' },
    coverMotif: 'prism',
    subjects: ['Psychological Thriller', 'Unreliable Narrator', 'Domestic Suspense'],
    moods: ['Twist-Heavy', 'Dark', 'Suspenseful'],
    pacing: 'Fast-paced',
    similarTo: ['The Girl on the Train', 'Sharp Objects', 'The Silent Patient'],
    synopsis:
      'On his fifth wedding anniversary in Missouri, Nick Dunne returns home to find his wife Amy vanished—and as police and media close in, alternating diary entries reveal a razor-sharp battle of wits.',
    curatorNote:
      'Praised for its structural mid-book turn and biting commentary on media narratives.',
    excerpt: [
      'Alternating between Nick’s tense present and Amy’s retrospective journal, the narrative exposes how two people can inhabit completely different versions of the same marriage.',
      'Every clue left behind for an anniversary treasure hunt doubles as a trap.',
    ],
  },

  // 5. Historical Fiction
  {
    id: 'all-the-light-we-cannot-see',
    title: 'All the Light We Cannot See',
    subtitle: 'A Blind French Girl and a German Boy in Occupied France',
    author: 'Anthony Doerr',
    authorDates: 'b. 1973',
    year: 2014,
    collection: 'Historical Fiction',
    callNumber: 'PS 3604 .O36',
    pages: 531,
    readingMinutes: 75,
    isbn: '978-1-50117-321-9',
    publisher: 'Scribner',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 4,
    coverImage: '/src/assets/covers/all-the-light-we-cannot-see.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL16821606W',
    coverPalette: { bg: '#1B3A4B', ink: '#F6F3EC', accent: '#D8B46E' },
    coverMotif: 'waves',
    subjects: ['World War II', 'Radio & Science', 'Wartime France'],
    moods: ['Poignant', 'Atmospheric', 'Hopeful'],
    pacing: 'Measured',
    similarTo: ['The Nightingale', 'The Book Thief', 'Atonement'],
    synopsis:
      'In the walled seaside town of Saint-Malo, the paths of Marie-Laure—who navigates Paris and Brittany by touch and radio broadcasts—and young German technician Werner Pfennig converge amid siege.',
    curatorNote:
      'Short, luminous chapters intercut between pre-war curiosity and wartime resilience.',
    excerpt: [
      'Before the occupation, Marie-Laure’s father carves a miniature wooden scale model of their neighborhood so her fingers can memorize every corner and curb.',
      'Hundreds of miles away, Werner repairs a battered shortwave radio and hears a French voice speaking about the wonders of light and science.',
    ],
    featured: true,
  },
  {
    id: 'pachinko',
    title: 'Pachinko',
    subtitle: 'Four Generations Between Korea and Japan',
    author: 'Min Jin Lee',
    authorDates: 'b. 1968',
    year: 2017,
    collection: 'Historical Fiction',
    callNumber: 'PS 3612 .E354',
    pages: 490,
    readingMinutes: 72,
    isbn: '978-1-45556-392-0',
    publisher: 'Grand Central Publishing',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 4,
    coverImage: '/src/assets/covers/pachinko.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL17762217W',
    coverPalette: { bg: '#4A2535', ink: '#FAF5F0', accent: '#E0BA73' },
    coverMotif: 'folio',
    subjects: ['Family Saga', 'Twentieth-Century Asia', 'Immigration'],
    moods: ['Emotional', 'Sweeping', 'Character-Driven'],
    pacing: 'Measured',
    similarTo: ['Homegoing', 'The Joy Luck Club', 'The Island of Sea Women'],
    synopsis:
      'Beginning in early twentieth-century Busan, Sunja’s fateful decision carries her family to Osaka, where four generations endure prejudice, war, and quiet triumphs of dignity.',
    curatorNote:
      'A deeply absorbing multi-generational portrait of survival and belonging.',
    excerpt: [
      'In a modest boardinghouse on Yeongdo Island, Sunja’s parents shelter fishermen and travelers while raising their daughter with quiet steadiness.',
      'A single walk to the market changes the trajectory of her household for nearly a century.',
    ],
  },
  {
    id: 'wolf-hall',
    title: 'Wolf Hall',
    subtitle: 'Thomas Cromwell in the Tudor Court',
    author: 'Hilary Mantel',
    authorDates: '1952–2022',
    year: 2009,
    collection: 'Historical Fiction',
    callNumber: 'PR 6063 .A425',
    pages: 604,
    readingMinutes: 88,
    isbn: '978-0-31242-998-0',
    publisher: 'Picador',
    language: 'English',
    availability: 'Reading Room Only',
    copiesAvailable: 2,
    totalCopies: 2,
    coverImage: '/src/assets/covers/wolf-hall.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL464512W',
    coverPalette: { bg: '#3B1C1A', ink: '#F7F1E8', accent: '#C8A35A' },
    coverMotif: 'quill',
    subjects: ['Tudor England', 'Political History', 'Biographical Fiction'],
    moods: ['Cerebral', 'Political', 'Witty'],
    pacing: 'Measured',
    similarTo: ['Bring Up the Bodies', 'I, Claudius', 'A Gentleman in Moscow'],
    synopsis:
      'Told in taut present tense through the eyes of blacksmith’s son Thomas Cromwell, Mantel charts his rise as Henry VIII’s indispensable fixer during the annulment crisis.',
    curatorNote:
      'Booker Prize winner celebrated for making sixteenth-century court intrigue feel immediate and razor-sharp.',
    excerpt: [
      'From bruised beginnings in Putney to quiet candlelit ledgers in Austin Friars, Cromwell learns to read debts, alliances, and unspoken fears.',
      'Even at Cardinal Wolsey’s side, he keeps his counsel behind an expression no rival courtier can quite decipher.',
    ],
  },
  {
    id: 'a-gentleman-in-moscow',
    title: 'A Gentleman in Moscow',
    subtitle: 'Thirty Years Inside the Hotel Metropol',
    author: 'Amor Towles',
    authorDates: 'b. 1964',
    year: 2016,
    collection: 'Historical Fiction',
    callNumber: 'PS 3620 .O95',
    pages: 462,
    readingMinutes: 66,
    isbn: '978-0-14311-043-9',
    publisher: 'Penguin Books',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 4,
    totalCopies: 4,
    coverImage: '/src/assets/covers/a-gentleman-in-moscow.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL17797130W',
    coverPalette: { bg: '#5C2224', ink: '#FAF6EE', accent: '#E4C178' },
    coverMotif: 'key',
    subjects: ['Russian History', 'Hospitality', 'Resilience'],
    moods: ['Warm', 'Witty', 'Charming'],
    pacing: 'Measured',
    similarTo: ['The Remains of the Day', 'The Shadow of the Wind', 'Rules of Civility'],
    synopsis:
      'Sentenced by a Bolshevik tribunal in 1922 to spend the rest of his life inside Moscow’s grand Hotel Metropol, Count Alexander Rostov builds an extraordinary world within four walls.',
    curatorNote:
      'A favorite at the Reference Desk for readers seeking wit, grace, and enduring friendship.',
    excerpt: [
      'Moved from a grand suite to a cramped attic room, the Count salvages a handful of books, an ambassadorial desk, and his unshakeable manners.',
      'Through lobbies, dining rooms, and secret stairwells, history sweeps past the revolving doors while the Count tends the lives inside.',
    ],
  },

  // 6. Science, Astronomy & Nature
  {
    id: 'cosmos',
    title: 'Cosmos',
    subtitle: 'A Personal Voyage Through Space and Time',
    author: 'Carl Sagan',
    authorDates: '1934–1996',
    year: 1980,
    collection: 'Science, Astronomy & Nature',
    callNumber: 'QB 44.2 .S23',
    pages: 365,
    readingMinutes: 55,
    isbn: '978-0-34553-943-4',
    publisher: 'Ballantine Books',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 4,
    totalCopies: 5,
    coverImage: '/src/assets/covers/cosmos.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL15829966W',
    coverPalette: { bg: '#13294B', ink: '#F5F2EB', accent: '#E0BA73' },
    coverMotif: 'astrolabe',
    subjects: ['Astronomy', 'History of Science', 'Planetary Exploration'],
    moods: ['Awe-Inspiring', 'Poetic', 'Accessible'],
    pacing: 'Measured',
    similarTo: ['A Brief History of Time', 'Astrophysics for People in a Hurry', 'The Demon-Haunted World'],
    synopsis:
      'Weaving together ancient Alexandria, Kepler’s planetary laws, and Voyager’s grand tour, Carl Sagan invites general readers to see science as a joyful human quest.',
    curatorNote:
      'Pairs wonder with historical storytelling—equally welcoming to newcomers and lifelong stargazers.',
    excerpt: [
      'From the shores of the cosmic ocean, Sagan traces how curious observers used shadows, lenses, and mathematics to measure the Earth and chart distant galaxies.',
      'Every chapter connects the chemistry of stars to the fragile biosphere beneath our feet.',
    ],
    featured: true,
  },
  {
    id: 'a-brief-history-of-time',
    title: 'A Brief History of Time',
    subtitle: 'From the Big Bang to Black Holes',
    author: 'Stephen Hawking',
    authorDates: '1942–2018',
    year: 1988,
    collection: 'Science, Astronomy & Nature',
    callNumber: 'QB 981 .H377',
    pages: 212,
    readingMinutes: 38,
    isbn: '978-0-55338-016-3',
    publisher: 'Bantam Books',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 4,
    coverImage: '/src/assets/covers/a-brief-history-of-time.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL1892617W',
    coverPalette: { bg: '#181C2E', ink: '#F5F5F7', accent: '#8FAADC' },
    coverMotif: 'prism',
    subjects: ['Theoretical Physics', 'Cosmology', 'Black Holes'],
    moods: ['Mind-Expanding', 'Cerebral', 'Concise'],
    pacing: 'Measured',
    similarTo: ['Cosmos', 'Seven Brief Lessons on Physics', 'The Order of Time'],
    synopsis:
      'Without relying on heavy equations, Stephen Hawking unpacks curved spacetime, quantum uncertainty, black hole radiation, and the arrow of time.',
    curatorNote:
      'A compact classic of popular physics that rewards unhurried, curious reading.',
    excerpt: [
      'Opening with everyday questions about where the universe came from and whether time has a boundary, Hawking builds a bridge from Aristotle to relativity.',
      'Even at the edge of an event horizon, he shows how thermodynamics and quantum theory intersect in surprising ways.',
    ],
  },
  {
    id: 'braiding-sweetgrass',
    title: 'Braiding Sweetgrass',
    subtitle: 'Indigenous Wisdom, Scientific Knowledge, and the Teachings of Plants',
    author: 'Robin Wall Kimmerer',
    authorDates: 'b. 1953',
    year: 2013,
    collection: 'Science, Astronomy & Nature',
    callNumber: 'QK 47 .K56',
    pages: 391,
    readingMinutes: 58,
    isbn: '978-1-57131-356-0',
    publisher: 'Milkweed Editions',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 3,
    coverImage: '/src/assets/covers/braiding-sweetgrass.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL16819897W',
    coverPalette: { bg: '#1C4532', ink: '#F6F3EC', accent: '#B4844C' },
    coverMotif: 'botanical',
    subjects: ['Botany', 'Ecology', 'Indigenous Knowledge'],
    moods: ['Warm', 'Contemplative', 'Restorative'],
    pacing: 'Contemplative',
    similarTo: ['Entangled Life', 'The Overstory', 'Pilgrim at Tinker Creek'],
    synopsis:
      'Botanist and Citizen Potawatomi Nation member Robin Wall Kimmerer reflects on reciprocity with the living world—from wild strawberries and maple sap to ecological restoration.',
    curatorNote:
      'Ideal for readers seeking gentle, lyrical nature writing grounded in field science.',
    excerpt: [
      'Through essays that move from university laboratories to mossy forest floors, Kimmerer asks what happens when we treat land not as property, but as a gift.',
      'Even a goldenrod meadow becomes a lesson in mutual flourishing between pollinators and light.',
    ],
  },
  {
    id: 'entangled-life',
    title: 'Entangled Life',
    subtitle: 'How Fungi Make Our Worlds, Change Our Minds & Shape Our Futures',
    author: 'Merlin Sheldrake',
    authorDates: 'b. 1987',
    year: 2020,
    collection: 'Science, Astronomy & Nature',
    callNumber: 'QK 603 .S48',
    pages: 352,
    readingMinutes: 52,
    isbn: '978-0-52551-031-4',
    publisher: 'Random House',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 2,
    totalCopies: 3,
    coverImage: '/src/assets/covers/entangled-life.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL20758206W',
    coverPalette: { bg: '#2B3A2C', ink: '#F5F3EC', accent: '#C49A6C' },
    coverMotif: 'botanical',
    subjects: ['Mycology', 'Natural History', 'Biology'],
    moods: ['Curious', 'Playful', 'Mind-Expanding'],
    pacing: 'Fast-paced',
    similarTo: ['Braiding Sweetgrass', 'I Contain Multitudes', 'An Immense World'],
    synopsis:
      'Mycologist Merlin Sheldrake dives underground into the Wood Wide Web—exploring how mycelial networks connect forests, ferment bread, and challenge our ideas of individuality.',
    curatorNote:
      'Playful, vivid science writing full of memorable field experiments.',
    excerpt: [
      'Tracing root tips beneath ancient woodlands, Sheldrake reveals subterranean highways where trees trade carbon and chemical warnings through fungal partners.',
      'He even grows a copy of his own book’s pages into oyster mushrooms to test how fungi digest words.',
    ],
  },

  // 7. Philosophy, History & Essays
  {
    id: 'meditations',
    title: 'Meditations',
    subtitle: 'Private Notebooks of a Stoic Emperor',
    author: 'Marcus Aurelius',
    authorDates: '121–180 CE',
    year: 180,
    collection: 'Philosophy, History & Essays',
    callNumber: 'B 580 .A2',
    pages: 254,
    readingMinutes: 35,
    isbn: '978-0-81296-825-5',
    publisher: 'Modern Library (Gregory Hays tr.)',
    language: 'Ancient Greek (Translated to English)',
    availability: 'Available',
    copiesAvailable: 5,
    totalCopies: 6,
    hasFullText: true,
    coverImage: '/src/assets/covers/meditations.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL1317211W',
    coverPalette: { bg: '#2D2A26', ink: '#F5F1E8', accent: '#C6A15B' },
    coverMotif: 'columns',
    subjects: ['Stoicism', 'Ancient Philosophy', 'Self-Reflection'],
    moods: ['Calm', 'Philosophical', 'Grounding'],
    pacing: 'Contemplative',
    similarTo: ['Letters from a Stoic', 'Man’s Search for Meaning', 'The Enchiridion'],
    synopsis:
      'Never intended for publication, these twelve books of personal reminders were written by Roman Emperor Marcus Aurelius on military campaign to practice patience, duty, and perspective.',
    curatorNote:
      'Best read a few aphorisms at a time; timeless for anyone seeking steadiness under pressure.',
    excerpt: [
      'Written by lamplight near the Danube frontier, the notebooks open with gratitude—listing every teacher and relative who shaped the emperor’s character.',
      'Subsequent entries return to a single discipline: separating what lies within our control from the passing turbulence of fortune.',
    ],
    featured: true,
  },
  {
    id: 'sapiens',
    title: 'Sapiens: A Brief History of Humankind',
    subtitle: 'From Cognitive Revolution to the Modern Age',
    author: 'Yuval Noah Harari',
    authorDates: 'b. 1976',
    year: 2011,
    collection: 'Philosophy, History & Essays',
    callNumber: 'CB 113 .H4',
    pages: 443,
    readingMinutes: 64,
    isbn: '978-0-06231-611-0',
    publisher: 'Harper',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 4,
    totalCopies: 5,
    coverImage: '/src/assets/covers/sapiens.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL17075811W',
    coverPalette: { bg: '#3A2E28', ink: '#FAF6F0', accent: '#D98A4E' },
    coverMotif: 'compass',
    subjects: ['World History', 'Anthropology', 'Big History'],
    moods: ['Thought-Provoking', 'Sweeping', 'Accessible'],
    pacing: 'Fast-paced',
    similarTo: ['Guns, Germs, and Steel', 'The Dawn of Everything', 'Homo Deus'],
    synopsis:
      'An expansive synthesis of human history examining how shared fictions—money, empires, religions, and corporations—enabled Homo sapiens to cooperate at massive scale.',
    curatorNote:
      'A brisk, provocative overview that sparks lively debate across anthropology and economics.',
    excerpt: [
      'Seventy thousand years ago, one unremarkable primate species began weaving shared myths that allowed thousands of strangers to coordinate toward common goals.',
      'From the agricultural transition to the rise of scientific inquiry, Harari asks whether greater collective power has made us happier.',
    ],
  },
  {
    id: 'mans-search-for-meaning',
    title: "Man's Search for Meaning",
    subtitle: 'Logotherapy and Resilience in Extremis',
    author: 'Viktor E. Frankl',
    authorDates: '1905–1997',
    year: 1946,
    collection: 'Philosophy, History & Essays',
    callNumber: 'D 805 .A8',
    pages: 165,
    readingMinutes: 30,
    isbn: '978-0-80701-427-1',
    publisher: 'Beacon Press',
    language: 'German (Translated to English)',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 4,
    coverImage: '/src/assets/covers/mans-search-for-meaning.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL24557376W',
    coverPalette: { bg: '#253237', ink: '#F5F6F4', accent: '#9DB4C0' },
    coverMotif: 'lantern',
    subjects: ['Psychology', 'Holocaust Memoir', 'Existential Philosophy'],
    moods: ['Profound', 'Inspiring', 'Somber'],
    pacing: 'Measured',
    similarTo: ['Meditations', 'Night', 'When Breath Becomes Air'],
    synopsis:
      'Psychiatrist Viktor Frankl recounts his survival in Nazi concentration camps and introduces logotherapy—arguing that our deepest human drive is the search for purpose.',
    curatorNote:
      'Short, deeply humane, and frequently requested by readers navigating major life transitions.',
    excerpt: [
      'In the first half, Frankl observes with clinical clarity and compassion how prisoners endured daily deprivation when anchored by love, unfinished work, or inner freedom.',
      'In the second, he distills those lessons into a practical philosophy of choosing one’s attitude even in the darkest circumstances.',
    ],
  },
  {
    id: 'the-art-of-war',
    title: 'The Art of War',
    subtitle: 'Classical Treatise on Strategy and Foresight',
    author: 'Sun Tzu',
    authorDates: 'c. 544–496 BCE',
    year: -500,
    collection: 'Philosophy, History & Essays',
    callNumber: 'U 101 .S95',
    pages: 140,
    readingMinutes: 25,
    isbn: '978-1-59030-225-5',
    publisher: 'Shambhala',
    language: 'Classical Chinese (Translated to English)',
    availability: 'Digital Edition',
    copiesAvailable: 4,
    totalCopies: 4,
    hasFullText: true,
    coverImage: '/src/assets/covers/the-art-of-war.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL244537W',
    coverPalette: { bg: '#3B231E', ink: '#F7F1E5', accent: '#D4A359' },
    coverMotif: 'folio',
    subjects: ['Strategy', 'Classical Philosophy', 'Leadership'],
    moods: ['Concise', 'Strategic', 'Analytical'],
    pacing: 'Fast-paced',
    similarTo: ['The Prince', 'The Book of Five Rings', 'Meditations'],
    synopsis:
      'Thirteen concise chapters on preparation, adaptability, terrain, and winning without unnecessary conflict—widely read across history, diplomacy, and modern leadership.',
    curatorNote:
      'Readily finished in an evening, yet endlessly quotable for strategic thinking.',
    excerpt: [
      'Opening with five fundamental factors—moral alignment, weather, terrain, command, and discipline—the treatise frames conflict as a matter of careful calculation rather than impulse.',
      'Its highest ideal is achieving resolution through foresight so that force need scarcely be drawn.',
    ],
  },

  // 8. Biography, Memoir & Psychology
  {
    id: 'educated',
    title: 'Educated',
    subtitle: 'A Memoir of Family, Isolation, and Self-Invention',
    author: 'Tara Westover',
    authorDates: 'b. 1986',
    year: 2018,
    collection: 'Biography, Memoir & Psychology',
    callNumber: 'CT 275 .W394',
    pages: 334,
    readingMinutes: 50,
    isbn: '978-0-39959-050-4',
    publisher: 'Random House',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 4,
    coverImage: '/src/assets/covers/educated.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL18139176W',
    coverPalette: { bg: '#2B3E42', ink: '#FAF7F2', accent: '#D88C51' },
    coverMotif: 'quill',
    subjects: ['Memoir', 'Education', 'Family Dynamics'],
    moods: ['Gripping', 'Emotional', 'Inspiring'],
    pacing: 'Fast-paced',
    similarTo: ['The Glass Castle', 'Born a Crime', 'Crying in H Mart'],
    synopsis:
      'Born to survivalists in the mountains of Idaho, Tara Westover did not set foot in a classroom until age seventeen—yet went on to earn a PhD from Cambridge University.',
    curatorNote:
      'Reads with the momentum of a novel while wrestling honestly with loyalty and selfhood.',
    excerpt: [
      'Spending her childhood salvaging scrap metal and preparing for the end of days beneath Buck’s Peak, Tara teaches herself enough algebra and grammar to sit an entrance exam.',
      'Each new library shelf at Brigham Young and Cambridge widens the gulf between the world she enters and the mountain she loves.',
    ],
    featured: true,
  },
  {
    id: 'thinking-fast-and-slow',
    title: 'Thinking, Fast and Slow',
    subtitle: 'The Two Systems That Drive Human Judgment',
    author: 'Daniel Kahneman',
    authorDates: '1934–2024',
    year: 2011,
    collection: 'Biography, Memoir & Psychology',
    callNumber: 'BF 441 .K238',
    pages: 499,
    readingMinutes: 75,
    isbn: '978-0-37453-355-7',
    publisher: 'Farrar, Straus and Giroux',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 4,
    coverImage: '/src/assets/covers/thinking-fast-and-slow.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL15992072W',
    coverPalette: { bg: '#1F3245', ink: '#F5F6F8', accent: '#E09F3E' },
    coverMotif: 'prism',
    subjects: ['Behavioral Economics', 'Cognitive Psychology', 'Decision Making'],
    moods: ['Analytical', 'Illuminating', 'Cerebral'],
    pacing: 'Measured',
    similarTo: ['Predictably Irrational', 'Noise', 'Nudge'],
    synopsis:
      'Nobel laureate Daniel Kahneman contrasts fast, intuitive "System 1" thinking with slow, deliberative "System 2" reasoning—revealing the cognitive biases behind our everyday choices.',
    curatorNote:
      'A foundational guide to behavioral psychology packed with clever thought experiments.',
    excerpt: [
      'Through puzzles like the bat-and-ball problem and framing tests, Kahneman shows how effortlessly our minds jump to coherent stories even when data is sparse.',
      'Understanding those shortcuts helps readers spot overconfidence in finance, medicine, and daily judgment.',
    ],
  },
  {
    id: 'atomic-habits',
    title: 'Atomic Habits',
    subtitle: 'Tiny Changes, Remarkable Results',
    author: 'James Clear',
    authorDates: 'b. 1986',
    year: 2018,
    collection: 'Biography, Memoir & Psychology',
    callNumber: 'BF 335 .C54',
    pages: 320,
    readingMinutes: 42,
    isbn: '978-0-73521-129-2',
    publisher: 'Avery',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 4,
    totalCopies: 5,
    coverImage: '/src/assets/covers/atomic-habits.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL17930368W',
    coverPalette: { bg: '#2C3333', ink: '#F5F5F0', accent: '#E5B869' },
    coverMotif: 'compass',
    subjects: ['Habit Formation', 'Personal Growth', 'Behavioral Science'],
    moods: ['Practical', 'Motivating', 'Clear'],
    pacing: 'Fast-paced',
    similarTo: ['The Power of Habit', 'Deep Work', 'Four Thousand Weeks'],
    synopsis:
      'A practical framework for building lasting routines and breaking unhelpful patterns through compounding one-percent improvements and environment design.',
    curatorNote:
      'Crisp, actionable, and easy to dip into whenever you want to reshape daily workflows.',
    excerpt: [
      'Rather than fixating on lofty finish lines, Clear focuses on systems—the cue, craving, response, and reward loops that quietly steer each day.',
      'By making good habits obvious and friction-free, small actions compound into durable identity change.',
    ],
  },
  {
    id: 'when-breath-becomes-air',
    title: 'When Breath Becomes Air',
    subtitle: 'A Neurosurgeon’s Reflections on Mortality and Meaning',
    author: 'Paul Kalanithi',
    authorDates: '1977–2015',
    year: 2016,
    collection: 'Biography, Memoir & Psychology',
    callNumber: 'RD 592.9 .K35',
    pages: 228,
    readingMinutes: 35,
    isbn: '978-0-81298-840-6',
    publisher: 'Random House',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 2,
    totalCopies: 3,
    coverImage: '/src/assets/covers/when-breath-becomes-air.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL17356252W',
    coverPalette: { bg: '#1E3440', ink: '#F6F4EF', accent: '#B8C4CC' },
    coverMotif: 'waves',
    subjects: ['Medical Memoir', 'Philosophy of Life', 'Literature & Medicine'],
    moods: ['Poignant', 'Reflective', 'Humane'],
    pacing: 'Measured',
    similarTo: ['Man’s Search for Meaning', 'Being Mortal', 'Crying in H Mart'],
    synopsis:
      'Facing stage IV lung cancer at thirty-six just as his neurosurgery residency nears completion, Paul Kalanithi asks what makes life worth living when time is suddenly finite.',
    curatorNote:
      'Brief, tender, and unforgettable—written by a physician who first trained in literature.',
    excerpt: [
      'Turning from reviewing patient scans as a doctor to seeing his own lungs on the lightbox, Kalanithi confronts the sudden reversal of healer and patient.',
      'His pages balance surgical precision with quiet literary grace as he and his family welcome a newborn daughter.',
    ],
  },

  // 9. Architecture, Design & Art
  {
    id: 'ways-of-seeing',
    title: 'Ways of Seeing',
    subtitle: 'Visual Culture, Painting, and Publicity',
    author: 'John Berger',
    authorDates: '1926–2017',
    year: 1972,
    collection: 'Architecture, Design & Art',
    callNumber: 'N 7430.5 .B4',
    pages: 166,
    readingMinutes: 28,
    isbn: '978-0-14013-515-2',
    publisher: 'Penguin Books',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 4,
    coverImage: '/src/assets/covers/ways-of-seeing.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL1980231W',
    coverPalette: { bg: '#222222', ink: '#FAF8F5', accent: '#D4A359' },
    coverMotif: 'prism',
    subjects: ['Art Criticism', 'Visual Culture', 'Media Studies'],
    moods: ['Incisive', 'Provocative', 'Eye-Opening'],
    pacing: 'Fast-paced',
    similarTo: ['Understanding Comics', 'On Photography', 'The Story of Art'],
    synopsis:
      'Adapted from a landmark BBC series, John Berger examines how photography, oil painting, and modern advertising quietly shape how we look at art, wealth, and one another.',
    curatorNote:
      'Short, punchy, and transformative—forever changes how you walk through a museum.',
    excerpt: [
      'Berger begins with a simple observation: seeing comes before words, yet every image we view is filtered through history, ownership, and mechanical reproduction.',
      'Comparing Renaissance oil canvases with modern magazine spreads, he uncovers a shared grammar of desire and status.',
    ],
    featured: true,
  },
  {
    id: 'design-of-everyday-things',
    title: 'The Design of Everyday Things',
    subtitle: 'Affordances, Signifiers, and Human-Centered Design',
    author: 'Don Norman',
    authorDates: 'b. 1935',
    year: 1988,
    collection: 'Architecture, Design & Art',
    callNumber: 'TS 171.4 .N67',
    pages: 347,
    readingMinutes: 48,
    isbn: '978-0-46505-065-9',
    publisher: 'Basic Books',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 3,
    coverImage: '/src/assets/covers/design-of-everyday-things.jpg',
    coverPalette: { bg: '#1B3B6F', ink: '#F6F4EE', accent: '#E07A5F' },
    coverMotif: 'arch',
    subjects: ['Industrial Design', 'Usability', 'Cognitive Ergonomics'],
    moods: ['Witty', 'Practical', 'Illuminating'],
    pacing: 'Measured',
    similarTo: ['Thinking, Fast and Slow', 'Steal Like an Artist', 'The Elements of Typographic Style'],
    synopsis:
      'Why do we push doors meant to be pulled? Don Norman explains the psychology of everyday objects, introducing affordances, constraints, and error-tolerant design.',
    curatorNote:
      'Essential reading for designers, engineers, and anyone amused by baffling light switches.',
    excerpt: [
      'When a user struggles with a stove dial or an unfamiliar door, Norman argues the fault almost never lies with human stupidity—it lies with missing visual cues.',
      'Each chapter turns ordinary frustrations into clear principles for intuitive craftsmanship.',
    ],
  },
  {
    id: 'architecture-of-happiness',
    title: 'The Architecture of Happiness',
    subtitle: 'The Secret Art of Furnishing Your Life',
    author: 'Alain de Botton',
    authorDates: 'b. 1969',
    year: 2006,
    collection: 'Architecture, Design & Art',
    callNumber: 'NA 2500 .D43',
    pages: 280,
    readingMinutes: 44,
    isbn: '978-0-30727-724-4',
    publisher: 'Vintage International',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 2,
    totalCopies: 3,
    coverImage: '/src/assets/covers/architecture-of-happiness.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL107927W',
    coverPalette: { bg: '#3E3A35', ink: '#FAF7F0', accent: '#C6A15B' },
    coverMotif: 'columns',
    subjects: ['Architecture', 'Aesthetics', 'Everyday Philosophy'],
    moods: ['Contemplative', 'Warm', 'Lyrical'],
    pacing: 'Contemplative',
    similarTo: ['The Poetics of Space', 'In Praise of Shadows', 'Ways of Seeing'],
    synopsis:
      'Blending philosophy and architectural history, Alain de Botton asks why certain rooms make us feel calm or hopeful while others leave us restless.',
    curatorNote:
      'A gentle, deeply observant companion for anyone interested in how spaces shape mood.',
    excerpt: [
      'From Palladian villas to glass modernist pavilions, buildings speak a quiet psychological language through proportion, light, and material honesty.',
      'To love a room is to recognize an inner state—serenity, order, or warmth—made visible in brick and timber.',
    ],
  },

  // 10. Poetry, Drama & Letters
  {
    id: 'letters-to-a-young-poet',
    title: 'Letters to a Young Poet',
    subtitle: 'Ten Letters on Solitude, Patience, and Vocation',
    author: 'Rainer Maria Rilke',
    authorDates: '1875–1926',
    year: 1929,
    collection: 'Poetry, Drama & Letters',
    callNumber: 'PT 2635 .I65',
    pages: 112,
    readingMinutes: 22,
    isbn: '978-0-39331-039-9',
    publisher: 'W. W. Norton',
    language: 'German (Translated to English)',
    availability: 'Available',
    copiesAvailable: 4,
    totalCopies: 5,
    coverImage: '/src/assets/covers/letters-to-a-young-poet.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL3800761W',
    coverPalette: { bg: '#2C3E50', ink: '#FAF7F2', accent: '#D4A373' },
    coverMotif: 'quill',
    subjects: ['Epistolary Literature', 'Creativity', 'Solitude'],
    moods: ['Contemplative', 'Encouraging', 'Lyrical'],
    pacing: 'Contemplative',
    similarTo: ['Meditations', 'Devotions', 'Big Magic'],
    synopsis:
      'Written between 1903 and 1908 to a nineteen-year-old military cadet seeking literary advice, Rilke’s ten letters offer timeless counsel on living with unanswered questions.',
    curatorNote:
      'Brief enough to read in a single sitting, yet revisited for a lifetime by artists and thinkers.',
    excerpt: [
      'Answering a young officer who sent him early verses, Rilke gently turns his correspondent away from seeking outside praise and inward toward quiet necessity.',
      'Across Paris, Rome, and Sweden, the letters counsel patience with uncertainty and reverence for everyday solitude.',
    ],
    featured: true,
  },
  {
    id: 'the-odyssey',
    title: 'The Odyssey',
    subtitle: 'The Ten-Year Voyage Home to Ithaca',
    author: 'Homer',
    authorDates: 'c. 8th Century BCE',
    year: -700,
    collection: 'Poetry, Drama & Letters',
    callNumber: 'PA 4025 .A5',
    pages: 541,
    readingMinutes: 80,
    isbn: '978-0-39335-625-0',
    publisher: 'W. W. Norton (Emily Wilson tr.)',
    language: 'Ancient Greek (Translated to English)',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 4,
    hasFullText: true,
    coverImage: '/src/assets/covers/the-odyssey.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL26446888W',
    coverPalette: { bg: '#16384A', ink: '#F5F9FA', accent: '#E0BA73' },
    coverMotif: 'waves',
    subjects: ['Epic Poetry', 'Greek Mythology', 'Maritime Adventure'],
    moods: ['Epic', 'Adventurous', 'Mythic'],
    pacing: 'Measured',
    similarTo: ['The Iliad', 'Circe', 'The Song of Achilles'],
    synopsis:
      'After the fall of Troy, resourceful Odysseus braves cyclopes, sirens, and storm-tossed seas over ten years to reunite with Penelope and Telemachus on Ithaca.',
    curatorNote:
      'Vibrant, fast-moving verse translation that pairs naturally with Madeline Miller’s Circe.',
    excerpt: [
      'While suitors feast in his hall on Ithaca, Odysseus sits stranded on Calypso’s shore, longing for the sight of smoke rising from his own hearth.',
      'Once he builds a raft and sets sail, every island tests his cunning, endurance, and longing for home.',
    ],
  },
  {
    id: 'devotions',
    title: 'Devotions',
    subtitle: 'The Selected Poems of Mary Oliver',
    author: 'Mary Oliver',
    authorDates: '1935–2019',
    year: 2017,
    collection: 'Poetry, Drama & Letters',
    callNumber: 'PS 3565 .L5',
    pages: 458,
    readingMinutes: 55,
    isbn: '978-0-39956-324-9',
    publisher: 'Penguin Press',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 3,
    coverImage: '/src/assets/covers/devotions.jpg',
    openLibraryUrl: 'https://openlibrary.org/works/OL19720501W',
    coverPalette: { bg: '#1E4631', ink: '#F7F5EE', accent: '#C6A15B' },
    coverMotif: 'botanical',
    subjects: ['Nature Poetry', 'Attention & Wonder', 'American Verse'],
    moods: ['Serene', 'Restorative', 'Lyrical'],
    pacing: 'Contemplative',
    similarTo: ['Braiding Sweetgrass', 'Letters to a Young Poet', 'A Field Guide to Getting Lost'],
    synopsis:
      'Spanning five decades of work, this curated collection gathers over two hundred of Mary Oliver’s lucid poems on salt marshes, wild geese, morning walks, and quiet joy.',
    curatorNote:
      'An ideal bedside volume—open to any page for a moment of stillness and sharp natural observation.',
    excerpt: [
      'Walking through Cape Cod woods and tidal flats at dawn, Oliver turns encounters with herons, owls, and wildflowers into luminous meditations on paying attention.',
      'Her spare, musical lines invite readers to notice the sacred inside ordinary mornings.',
    ],
  },
];

export function searchCatalogBooks(params: {
  query?: string;
  collection?: string;
  availability?: string;
  mood?: string;
  pacing?: string;
  limit?: number;
}): LibraryBook[] {
  const { query = '', collection, availability, mood, pacing, limit = 8 } = params;
  const normalizedQuery = query.trim().toLowerCase();
  const normalizedMood = mood?.trim().toLowerCase() ?? '';
  const normalizedPacing = pacing?.trim().toLowerCase() ?? '';

  let results = LIBRARY_CATALOG.filter((book) => {
    if (collection && collection !== 'All' && book.collection !== collection) {
      return false;
    }
    if (availability && availability !== 'All' && book.availability !== availability) {
      return false;
    }
    if (normalizedPacing && book.pacing.toLowerCase() !== normalizedPacing) {
      return false;
    }
    if (
      normalizedMood &&
      !book.moods.some((m) => m.toLowerCase().includes(normalizedMood))
    ) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    const haystack = [
      book.title,
      book.subtitle,
      book.author,
      book.collection,
      book.callNumber,
      book.pacing,
      book.synopsis,
      ...book.subjects,
      ...book.moods,
      ...(book.similarTo ?? []),
    ]
      .join(' ')
      .toLowerCase();

    const terms = normalizedQuery.split(/\s+/).filter(Boolean);
    return terms.every((term) => haystack.includes(term));
  });

  // Fallback partial match if strict AND match yields nothing
  if (results.length === 0 && (normalizedQuery || normalizedMood)) {
    const terms = [
      ...normalizedQuery.split(/\s+/).filter((t) => t.length > 2),
      ...(normalizedMood ? [normalizedMood] : []),
    ];
    if (terms.length > 0) {
      results = LIBRARY_CATALOG.filter((book) => {
        if (collection && collection !== 'All' && book.collection !== collection) {
          return false;
        }
        const haystack = [
          book.title,
          book.subtitle,
          book.author,
          book.collection,
          book.pacing,
          book.synopsis,
          ...book.subjects,
          ...book.moods,
          ...(book.similarTo ?? []),
        ]
          .join(' ')
          .toLowerCase();
        return terms.some((term) => haystack.includes(term));
      });
    }
  }

  return results.slice(0, limit);
}

export function getBookById(bookId: string): LibraryBook | undefined {
  return LIBRARY_CATALOG.find((b) => b.id === bookId);
}
