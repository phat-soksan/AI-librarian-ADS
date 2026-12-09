export type CollectionName =
  | 'Novels & Fiction'
  | 'Astronomy & Science'
  | 'Botany & Natural History'
  | 'Architecture & Design'
  | 'Literature & Letters'
  | 'Philosophy & History'
  | 'Music & Aesthetics';

export type AvailabilityStatus = 'Available' | 'Digital Edition' | 'Reading Room Only';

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
  coverPalette: {
    bg: string;
    ink: string;
    accent: string;
  };
  coverMotif: CoverMotif;
  subjects: string[];
  synopsis: string;
  curatorNote: string;
  excerpt: string[];
  featured?: boolean;
}

export const COLLECTIONS: CollectionName[] = [
  'Novels & Fiction',
  'Literature & Letters',
  'Astronomy & Science',
  'Botany & Natural History',
  'Architecture & Design',
  'Philosophy & History',
  'Music & Aesthetics',
];

export const HERO_READING_ROOM_IMAGE = '/src/assets/images/hero_reading_room_1796782748416.jpg';
export const LIBRARIAN_AVATAR_IMAGE = '/src/assets/images/librarian_avatar_1796782750164.jpg';

export const LIBRARY_CATALOG: LibraryBook[] = [
  {
    id: 'celestial-cartography-1680',
    title: 'Harmonia Macrocosmica: Atlas of the Celestial Spheres',
    subtitle: 'A Comparative Study of Ptolemaic, Copernican, and Tychonic Planispheres',
    author: 'Andreas Cellarius',
    authorDates: '1596–1665',
    year: 1660,
    collection: 'Astronomy & Science',
    callNumber: 'QB 41 .C45',
    pages: 248,
    readingMinutes: 45,
    isbn: '978-0-98412-104-5',
    publisher: 'Athenaeum Archival Press',
    language: 'Latin & English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 4,
    coverImage: '/src/assets/images/cover_celestial_atlas_1796782749069.jpg',
    coverPalette: { bg: '#1B3B6F', ink: '#F5EFE6', accent: '#C6A15B' },
    coverMotif: 'astrolabe',
    subjects: ['Celestial Cartography', 'Early Modern Cosmology', 'Copperplate Engraving'],
    synopsis:
      'Compiled during the Dutch Golden Age of cartography, Cellarius brings together twenty-nine double-folio star maps illustrating competing seventeenth-century models of planetary motion alongside detailed zodiacal projections.',
    curatorNote:
      'Digitized from the library’s uncut 1661 second impression; copperplate horizon rings remain crisp with original hand-tinted lapis washes.',
    excerpt: [
      'Before the telescope settled the long contest between epicycle and ellipse, astronomers drew the sky as an act of architecture. Every sphere demanded proportion, symmetry, and a visible geometry capable of reconciling the wandering stars with terrestrial reason.',
      'In these plates, the heavens are neither distant nor silent. The ecliptic belt curves across northern constellations like an engraved brass instrument, inviting the reader to trace conjunctions across centuries of patient observation.',
    ],
    featured: true,
  },
  {
    id: 'mediterranean-botanical-folio',
    title: 'Flora Maritima: Herbarium of the Limestone Coast',
    subtitle: 'Field Drawings, Soil Taxonomies, and Pressings from 1842–1868',
    author: 'Elena Marchetti',
    authorDates: '1814–1889',
    year: 1871,
    collection: 'Botany & Natural History',
    callNumber: 'QK 316 .M37',
    pages: 312,
    readingMinutes: 55,
    isbn: '978-0-98412-218-9',
    publisher: 'Folio Botanica',
    language: 'Italian & English',
    availability: 'Available',
    copiesAvailable: 2,
    totalCopies: 3,
    coverImage: '/src/assets/images/cover_botanical_folio_1796782748992.jpg',
    coverPalette: { bg: '#1C4532', ink: '#F6F3EC', accent: '#B4844C' },
    coverMotif: 'botanical',
    subjects: ['Coastal Flora', 'Scientific Illustration', 'Mediterranean Ecology'],
    synopsis:
      'Over twenty-six summers along Ligurian headlands and Aegean terraces, Elena Marchetti cataloged drought-hardy olive cultivars, wild myrtle, and cliff-dwelling aromatics with watercolor precision.',
    curatorNote:
      'Includes fold-out germination calendars and cross-referenced pharmaceutical notes compiled for nineteenth-century botanical gardens.',
    excerpt: [
      'A specimen gathered after rain reveals an entirely different venation than one pressed in August drought. The olive leaf turns its silver underside toward noon glare not out of ornament, but as a quiet shield against salt wind.',
      'To draw a plant accurately is to sit beside it until the changing slant of afternoon light exposes each serrated margin and woody node.',
    ],
    featured: true,
  },
  {
    id: 'courtyards-of-stone-and-shadow',
    title: 'The Grammar of Travertine: Civic Light in Modern Stone',
    subtitle: 'Monograph on Proportion, Colonnades, and Thermal Mass',
    author: 'Henrik Lindqvist',
    authorDates: '1928–2004',
    year: 1978,
    collection: 'Architecture & Design',
    callNumber: 'NA 2542 .L56',
    pages: 196,
    readingMinutes: 35,
    isbn: '978-0-98412-309-4',
    publisher: 'Nordic Architectural Editions',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 4,
    totalCopies: 5,
    coverImage: '/src/assets/images/cover_stone_geometry_1796782750079.jpg',
    coverPalette: { bg: '#2B2927', ink: '#F5F2EB', accent: '#A8A29E' },
    coverMotif: 'arch',
    subjects: ['Architectural Theory', 'Stone Masonry', 'Daylight Design'],
    synopsis:
      'A measured investigation into how thick limestone walls, recessed porticoes, and unglazed cloisters choreograph solar angles across seasons without mechanical ornament.',
    curatorNote:
      'Features large-format silver-gelatin architectural plates shot at solar noon and winter solstice.',
    excerpt: [
      'Light cannot be perceived in empty space; it requires an obstacle willing to arrest it. A colonnade does not merely support an entablature—it measures the passing hour across paved stone like a silent sundial.',
      'When travertine is honed rather than polished, its open pores hold the warmth of late afternoon long after the courtyard falls into shadow.',
    ],
    featured: true,
  },
  {
    id: 'letters-from-northern-headland',
    title: 'Letters from the Northern Headland',
    subtitle: 'Collected Epistles on Solitude, Sea Crossings, and Winter Reading',
    author: 'Haruki Morimoto',
    authorDates: '1935–2011',
    year: 1984,
    collection: 'Literature & Letters',
    callNumber: 'PL 856 .O75',
    pages: 224,
    readingMinutes: 40,
    isbn: '978-0-98412-412-1',
    publisher: 'Kuroshio Fine Press',
    language: 'Japanese & English',
    availability: 'Digital Edition',
    copiesAvailable: 6,
    totalCopies: 6,
    coverImage: '/src/assets/images/cover_coastal_letters_1796782749005.jpg',
    coverPalette: { bg: '#334155', ink: '#F8FAFC', accent: '#D6B98C' },
    coverMotif: 'waves',
    subjects: ['Epistolary Literature', 'Maritime Essays', 'Japanese Translation'],
    synopsis:
      'Written between a coastal lighthouse station and a Kyoto bookbinder over seven winters, these fifty-two letters meditate on paper grain, foghorns, and the endurance of small libraries.',
    curatorNote:
      'First complete English translation annotated with woodblock marginalia from the 1984 slipcase edition.',
    excerpt: [
      'The parcel arrived with the mail boat before the squall broke over the breakwater. Even through oiled linen wrapping, I could smell cedar shavings and fresh paste from your bindery.',
      'Up here above the tide line, a book is never an escape from weather; its pages absorb the dampness of the sea air and carry the salt back to town whenever they return.',
    ],
    featured: true,
  },
  {
    id: 'treatise-on-clockwork-navigation',
    title: 'Of Pendulums & Longitude: Maritime Chronometry 1714–1790',
    subtitle: 'Technical Memoirs of Sea Trials, Escapements, and Naval Tables',
    author: 'Thomas H. Mercer',
    authorDates: '1740–1812',
    year: 1794,
    collection: 'Astronomy & Science',
    callNumber: 'VK 573 .M47',
    pages: 276,
    readingMinutes: 50,
    isbn: '978-0-98412-119-9',
    publisher: 'Greenwich Maritime Society',
    language: 'English',
    availability: 'Reading Room Only',
    copiesAvailable: 1,
    totalCopies: 1,
    coverPalette: { bg: '#1E293B', ink: '#F1F5F9', accent: '#C8A96A' },
    coverMotif: 'compass',
    subjects: ['Horology', 'Navigation History', 'Scientific Instruments'],
    synopsis:
      'A firsthand mechanical account of bimetallic balance springs, thermal compensation, and transatlantic trials that solved the eighteenth century’s greatest navigational crisis.',
    curatorNote:
      'Rare archival folio; available for digital excerpt reading and supervised Reading Room consultation.',
    excerpt: [
      'A ship pitching through forty-degree swells defeats every pendulum ever hung. Only a balanced wheel freed from gravity, yet disciplined against tropic heat and northern frost, can keep London noon intact beneath unfamiliar stars.',
    ],
  },
  {
    id: 'quiet-craft-of-typography',
    title: 'Margins & Measure: Essays on Book Architecture',
    subtitle: 'Proportional Grids, Lead Types, and the Eye’s Endurance',
    author: 'Beatrice Warde-Keller',
    authorDates: '1900–1969',
    year: 1956,
    collection: 'Architecture & Design',
    callNumber: 'Z 246 .W37',
    pages: 180,
    readingMinutes: 30,
    isbn: '978-0-98412-331-5',
    publisher: 'Monotype Monograph Series',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 3,
    coverPalette: { bg: '#3F2E26', ink: '#FBF7F2', accent: '#D4B483' },
    coverMotif: 'folio',
    subjects: ['Typography', 'Book Design', 'Editorial Craft'],
    synopsis:
      'A foundational collection of lectures arguing that the finest typography acts like a crystal goblet—revealing the author’s thought without drawing vanity to the vessel itself.',
    curatorNote:
      'Essential reading for designers and editors exploring classical page proportions and comfortable reading measure.',
    excerpt: [
      'Printing demands a humility rarely asked of other visual arts. Type is well set only when the reader forgets the ink and paper altogether and steps directly into the voice waiting on the page.',
    ],
  },
  {
    id: 'republic-of-memory',
    title: 'The Architecture of Memory: Palaces, Commonplace Books & Indexes',
    subtitle: 'How Scholars Organized Knowledge from Alexandria to the Enlightenment',
    author: 'Miriam Halevi',
    authorDates: '1951–present',
    year: 2014,
    collection: 'Philosophy & History',
    callNumber: 'AZ 221 .H35',
    pages: 384,
    readingMinutes: 65,
    isbn: '978-0-98412-504-3',
    publisher: 'Athenaeum University Press',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 5,
    totalCopies: 5,
    coverPalette: { bg: '#2F3E34', ink: '#F7F5F0', accent: '#C4A77D' },
    coverMotif: 'columns',
    subjects: ['History of Knowledge', 'Libraries', 'Information Organization'],
    synopsis:
      'Traces the lineage of paper slips, marginal indices, pigeonhole cabinets, and architectural memory theatres that preceded modern digital catalogs.',
    curatorNote:
      'Frequently cited alongside our Reference Desk’s archival indexing seminars.',
    excerpt: [
      'Long before alphabetical indices became customary, scholars walked mentally through imagined colonnades, placing an argument beneath a marble bust and a verse beside an arch so nothing read in youth would drift away in age.',
    ],
  },
  {
    id: 'counterpoint-and-acoustics',
    title: 'Resonance in Timber & Stone: Acoustics of Early Concert Halls',
    subtitle: 'Reverberation, Polyphony, and Architectural Listening',
    author: 'Lukas von Webern',
    authorDates: '1942–2019',
    year: 1998,
    collection: 'Music & Aesthetics',
    callNumber: 'ML 3805 .W43',
    pages: 268,
    readingMinutes: 48,
    isbn: '978-0-98412-607-1',
    publisher: 'Vienna Acoustic Press',
    language: 'German & English',
    availability: 'Available',
    copiesAvailable: 2,
    totalCopies: 3,
    coverPalette: { bg: '#3B2838', ink: '#FAF6F8', accent: '#D8B4A0' },
    coverMotif: 'prism',
    subjects: ['Acoustics', 'Music History', 'Sacred Architecture'],
    synopsis:
      'Examines how Baroque composers tailored harmonic pacing and counterpoint intervals specifically to the reverberation decay times of European stone chapels and oak chamber halls.',
    curatorNote:
      'Includes acoustic impulse diagrams for twelve historic European rooms.',
    excerpt: [
      'A cadence written for a dry parlor sounds breathless inside a vaulted nave; conversely, slow choral suspensions flower into luminous chords only when stone walls sustain the preceding vowel for three full seconds.',
    ],
  },
  {
    id: 'ethics-of-attention',
    title: 'Notes on Slow Attention',
    subtitle: 'Twelve Philosophical Essays on Reading, Silence, and Public Space',
    author: 'Simone Delacroix',
    authorDates: '1964–present',
    year: 2021,
    collection: 'Philosophy & History',
    callNumber: 'B 2430 .D45',
    pages: 164,
    readingMinutes: 28,
    isbn: '978-0-98412-522-7',
    publisher: 'Éditions du Nord',
    language: 'French & English',
    availability: 'Digital Edition',
    copiesAvailable: 8,
    totalCopies: 8,
    coverPalette: { bg: '#1D3557', ink: '#F1FAEE', accent: '#A8DADC' },
    coverMotif: 'arch',
    subjects: ['Contemporary Philosophy', 'Civic Institutions', 'Reading Culture'],
    synopsis:
      'An incisive defense of unhurried reading rooms and non-commercial civic spaces as indispensable infrastructure for independent thought.',
    curatorNote:
      'Winner of the 2022 European Civic Essay Prize; digital edition available for instant checkout.',
    excerpt: [
      'Attention is neither a commodity nor a private reflex; it is a capacity cultivated by rooms that refuse to hurry us. When a library offers a wooden table and a clear lamp without asking for anything in return, it affirms that thinking takes time.',
    ],
  },
  {
    id: 'alpine-lichens-and-glaciers',
    title: 'Chronicles of Lichen & Ice: High-Altitude Naturalists',
    subtitle: 'Botanical and Geological Surveys of the Bernese Oberland',
    author: 'Kaspar Vogt',
    authorDates: '1855–1931',
    year: 1912,
    collection: 'Botany & Natural History',
    callNumber: 'QH 175 .V64',
    pages: 290,
    readingMinutes: 52,
    isbn: '978-0-98412-241-7',
    publisher: 'Alpine Monograph House',
    language: 'German & English',
    availability: 'Available',
    copiesAvailable: 2,
    totalCopies: 2,
    coverPalette: { bg: '#2C3E4C', ink: '#F4F7F8', accent: '#9DB4C0' },
    coverMotif: 'botanical',
    subjects: ['Alpine Ecology', 'Glaciology', 'Natural History'],
    synopsis:
      'Pairs early twentieth-century moraine measurements with meticulous sketches of crustose lichens colonizing newly exposed granite ridges above 3,000 meters.',
    curatorNote:
      'Restored lithographic plates include hand-drawn elevation transects.',
    excerpt: [
      'Where the glacier retreats by a single span each summer, orange map-lichen arrives within the decade—measuring geological time in millimeters of silent growth across bare gneiss.',
    ],
  },
  {
    id: 'nocturnes-for-solo-cello',
    title: 'The Solitary Voice: Six Centuries of Unaccompanied Strings',
    subtitle: 'From Medieval Viols to Contemporary Minimalist Suites',
    author: 'Clara Rostropov',
    authorDates: '1958–present',
    year: 2018,
    collection: 'Music & Aesthetics',
    callNumber: 'ML 910 .R67',
    pages: 242,
    readingMinutes: 42,
    isbn: '978-0-98412-634-7',
    publisher: 'Conservatory Press',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 4,
    totalCopies: 4,
    coverPalette: { bg: '#4A2525', ink: '#FAF5F5', accent: '#D9B382' },
    coverMotif: 'waves',
    subjects: ['String Literature', 'Performance Practice', 'Musical Form'],
    synopsis:
      'Explores how a single bowed instrument creates the illusion of polyphony, pedal resonance, and orchestral breadth through implied harmony and bow-weight phrasing.',
    curatorNote:
      'Includes annotated score excerpts showing scordatura tunings and bowings.',
    excerpt: [
      'Without accompaniment, a cellist becomes both soloist and room: the open C string supplies the cathedral floor while a high harmonic floats overhead like clerestory glass.',
    ],
  },
  {
    id: 'translation-as-hospitality',
    title: 'The Second Tongue: Essays on Literary Translation',
    subtitle: 'Rhythm, Idiom, and Fidelity Across Twelve Languages',
    author: 'Nadia Al-Mansoor',
    authorDates: '1970–present',
    year: 2023,
    collection: 'Literature & Letters',
    callNumber: 'PN 241 .A46',
    pages: 208,
    readingMinutes: 36,
    isbn: '978-0-98412-458-9',
    publisher: 'Meridian Literary Press',
    language: 'Arabic, French & English',
    availability: 'Digital Edition',
    copiesAvailable: 7,
    totalCopies: 7,
    coverPalette: { bg: '#264653', ink: '#F8F9FA', accent: '#E9C46A' },
    coverMotif: 'folio',
    subjects: ['Translation Theory', 'Comparative Literature', 'World Poetry'],
    synopsis:
      'Draws on two decades of translating classical Andalusian verse and contemporary Mediterranean prose to frame translation not as erasure of difference, but as architectural hospitality.',
    curatorNote:
      'Features bilingual facing-page commentary on meter and cadence.',
    excerpt: [
      'A good translation never pretends the original was written in English; instead, it shifts the furniture of the host language slightly so a foreign cadence can enter without stumbling at the threshold.',
    ],
  },
  {
    id: 'optics-and-glassmaking',
    title: 'Crown & Flint: The Quest for Chromatic Clarity in Lenses',
    subtitle: 'From Venetian Glasshouses to Nineteenth-Century Observatories',
    author: 'Arthur Pendelton',
    authorDates: '1932–2008',
    year: 1991,
    collection: 'Astronomy & Science',
    callNumber: 'QC 371 .P46',
    pages: 256,
    readingMinutes: 46,
    isbn: '978-0-98412-165-6',
    publisher: 'Royal Optical Archive',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 3,
    coverPalette: { bg: '#163042', ink: '#F0F4F8', accent: '#94B8D0' },
    coverMotif: 'prism',
    subjects: ['Optics', 'Glassmaking', 'History of Astronomy'],
    synopsis:
      'Chronicles the secretive craft of lead-glass smelting, bubble-free annealing, and achromatic doublet grinding that turned blurry brass tubes into precision instruments.',
    curatorNote:
      'Pairs nineteenth-century furnace notebooks with modern interferometry charts.',
    excerpt: [
      'Every great telescope began in clay crucibles glowing orange for forty hours straight. A single stray air bubble smaller than a mustard seed could scatter starlight into ghosts across an entire photographic plate.',
    ],
  },
  {
    id: 'civic-gardens-of-kyoto',
    title: 'Borrowed Scenery: Shakkei and Spatial Depth in Courtyard Gardens',
    subtitle: 'Framing Distant Mountains Within Intimate Walls',
    author: 'Kenji Takahashi',
    authorDates: '1948–present',
    year: 2009,
    collection: 'Architecture & Design',
    callNumber: 'SB 458 .T34',
    pages: 218,
    readingMinutes: 38,
    isbn: '978-0-98412-377-3',
    publisher: 'Kyoto Landscape Monograph',
    language: 'Japanese & English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 4,
    coverPalette: { bg: '#2B3A2E', ink: '#F5F6F2', accent: '#A3B18A' },
    coverMotif: 'columns',
    subjects: ['Landscape Architecture', 'Japanese Gardens', 'Spatial Perception'],
    synopsis:
      'Analyzes how temple garden masters used clipped hedges, moss borders, and earthen walls to stitch distant mountain silhouettes seamlessly into a thirty-foot courtyard.',
    curatorNote:
      'Includes measured plan-and-section sightline drawings.',
    excerpt: [
      'A garden wall does not end the composition; properly pitched in height and plaster tone, it edits out the street below so the distant ridge appears to rest directly atop the trimmed camellia.',
    ],
  },
  {
    id: 'novel-the-glassmakers-daughter',
    title: 'The Glassmaker of Murano',
    subtitle: 'A Novel of Guild Secrets, Tidal Canals, and Winter Furnaces',
    author: 'Chiara Bellini',
    authorDates: '1962–present',
    year: 2016,
    collection: 'Novels & Fiction',
    callNumber: 'PQ 4862 .E45',
    pages: 342,
    readingMinutes: 60,
    isbn: '978-0-98412-701-1',
    publisher: 'Lagoon Literary Press',
    language: 'Italian & English',
    availability: 'Available',
    copiesAvailable: 4,
    totalCopies: 5,
    coverPalette: { bg: '#1D3557', ink: '#F8F9FA', accent: '#E0C097' },
    coverMotif: 'lantern',
    subjects: ['Historical Novel', 'Venetian Guilds', 'Family Craft'],
    synopsis:
      'Set in seventeenth-century Venice, young apprentice Orsola Barovier secretly masters mirror-silvering under moonlight while the Republic forbids women from approaching the master kilns.',
    curatorNote:
      'Celebrated for its sensory recreation of lagoon fog and Renaissance glassworks.',
    excerpt: [
      'At the fourth hour before dawn, when the ferries still slept against the pilings, the furnace breathed a low amber pulse across the brick floor.',
      'Orsola held the iron blowpipe steady at hip level; inside the molten gather, a single trapped speck of cobalt turned like an eye opening in dark water.',
    ],
    featured: true,
  },
  {
    id: 'novel-winter-at-kestrel-point',
    title: 'Winter at Kestrel Point',
    subtitle: 'A Coastal Mystery of Missing Logbooks and Salt Marsh Tides',
    author: 'Alistair Finch',
    authorDates: '1954–present',
    year: 2019,
    collection: 'Novels & Fiction',
    callNumber: 'PR 6106 .I53',
    pages: 298,
    readingMinutes: 52,
    isbn: '978-0-98412-702-8',
    publisher: 'Northumberland House',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 4,
    coverPalette: { bg: '#2B3A42', ink: '#F4F6F7', accent: '#B8C5CC' },
    coverMotif: 'waves',
    subjects: ['Literary Mystery', 'Coastal Fiction', 'British Isles'],
    synopsis:
      'When a retired archivist arrives on a windswept Norfolk headland to catalog a shipwrecked captain’s papers, she uncovers thirty years of forged harbor ledgers.',
    curatorNote:
      'A favorite among readers seeking quiet, puzzle-driven maritime suspense.',
    excerpt: [
      'The tide table pinned behind the boathouse door had been corrected in two different inks—one fading brown from 1987, the other sharp violet from the previous Tuesday.',
      'Outside, curlews lifted from the mudflats as the fog bell tolled across an empty channel.',
    ],
  },
  {
    id: 'novel-the-cartographers-apprentice',
    title: 'The Cartographer’s Apprentice',
    subtitle: 'An Expedition Novel Across Unmapped River Basins',
    author: 'Mateo Valdivia',
    authorDates: '1971–present',
    year: 2020,
    collection: 'Novels & Fiction',
    callNumber: 'PQ 8098 .V35',
    pages: 376,
    readingMinutes: 66,
    isbn: '978-0-98412-703-5',
    publisher: 'Andean Meridian Press',
    language: 'Spanish & English',
    availability: 'Digital Edition',
    copiesAvailable: 6,
    totalCopies: 6,
    coverPalette: { bg: '#264027', ink: '#F7F6F1', accent: '#D4B475' },
    coverMotif: 'compass',
    subjects: ['Adventure Fiction', 'Cartography', 'South America'],
    synopsis:
      'In 1893, a young draftsman joins a boundary survey along mist-shrouded tributaries only to discover that the villages he is ordered to erase from the map have stood for centuries.',
    curatorNote:
      'Includes frontispiece river-bend sketches drawn for the first Spanish edition.',
    excerpt: [
      'Every morning began with boiling brass instruments dry over charcoal before the humidity clouding the theodolite glass dissolved the mountain ridge into white paper.',
      'To draw a border on vellum takes half an hour; to explain it to a ferryman who has crossed both banks all his life takes far longer.',
    ],
  },
  {
    id: 'novel-silver-orchard',
    title: 'The Silver Orchard',
    subtitle: 'Four Generations Beneath the Cider Trees of Normandy',
    author: 'Claire Beaumont',
    authorDates: '1949–present',
    year: 2008,
    collection: 'Novels & Fiction',
    callNumber: 'PQ 2662 .E28',
    pages: 318,
    readingMinutes: 56,
    isbn: '978-0-98412-704-2',
    publisher: 'Rouen Editions',
    language: 'French & English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 3,
    coverPalette: { bg: '#3B4232', ink: '#F9F8F3', accent: '#C8B98E' },
    coverMotif: 'botanical',
    subjects: ['Family Saga', 'Pastoral Fiction', 'Rural France'],
    synopsis:
      'Anchored by a ledger kept inside a limestone cider press from 1910 to 1995, four sisters piece together the letters, harvests, and unspoken reconciliations of their grandmother’s estate.',
    curatorNote:
      'Widely praised for its lyrical attention to seasonal labor and heirloom apples.',
    excerpt: [
      'In October the orchard smelled first of wet limestone, then of crushed russet skins warming under straw.',
      'Nothing on the farm was ever thrown away quickly; broken ladders became bean trellises, and torn linen shirts returned as tree ties in April.',
    ],
  },
  {
    id: 'novel-clockwork-at-prague',
    title: 'The Night Watchmaker of Malá Strana',
    subtitle: 'A Novel of Astronomical Clocks, Alchemy, and Winter Streets',
    author: 'Tomáš Novotný',
    authorDates: '1958–present',
    year: 2012,
    collection: 'Novels & Fiction',
    callNumber: 'PG 5039 .N68',
    pages: 334,
    readingMinutes: 58,
    isbn: '978-0-98412-705-9',
    publisher: 'Vltava Press',
    language: 'Czech & English',
    availability: 'Available',
    copiesAvailable: 2,
    totalCopies: 3,
    coverPalette: { bg: '#2B2330', ink: '#F8F5FA', accent: '#D6B26D' },
    coverMotif: 'astrolabe',
    subjects: ['Central European Fiction', 'Horology', 'Historical Mystery'],
    synopsis:
      'Tasked with repairing an obscure planetary timepiece hidden inside a Prague bell tower, a quiet horologist discovers a coded diary tucked behind the lunar gear train.',
    curatorNote:
      'Pairs finely observed Prague winter landscapes with mechanical intrigue.',
    excerpt: [
      'Snow softened the cobbles along Nerudova Street until only the ticking of pocket watches inside wool coats measured the climb toward the castle gate.',
      'Beneath the brass dial plate, someone had scratched three latitudes and a date ninety years in the future.',
    ],
  },
  {
    id: 'novel-the-paper-conservator',
    title: 'The Paper Conservator’s Room',
    subtitle: 'A Novel of Restored Manuscripts and Quiet Obsessions',
    author: 'Miriam Vance-Hollis',
    authorDates: '1967–present',
    year: 2022,
    collection: 'Novels & Fiction',
    callNumber: 'PS 3622 .A54',
    pages: 264,
    readingMinutes: 46,
    isbn: '978-0-98412-706-6',
    publisher: 'Aldine Modern Fiction',
    language: 'English',
    availability: 'Digital Edition',
    copiesAvailable: 7,
    totalCopies: 7,
    coverPalette: { bg: '#3E2F28', ink: '#FBF8F3', accent: '#D7B996' },
    coverMotif: 'folio',
    subjects: ['Literary Fiction', 'Bookbinding', 'Libraries'],
    synopsis:
      'While lifting water-stained endpapers from an eighteenth-century travelogue, museum conservator Hannah Cho uncovers an unrecorded correspondence between two estranged sisters.',
    curatorNote:
      'A quintessential novel for patrons fascinated by archives and book restoration.',
    excerpt: [
      'Wheat starch paste cools fastest along the rim of a porcelain bowl. Hannah tested a drop between thumb and forefinger, listening to rain needle the skylight above her drying racks.',
      'Every damaged spine remembers the hands that broke it—and the urgency with which someone once turned straight to page ninety-four.',
    ],
  },
  {
    id: 'novel-a-house-of-two-courtyards',
    title: 'A House of Two Courtyards',
    subtitle: 'A Novel of Friendship and Memory in Postwar Lisbon',
    author: 'Inês Ferreira',
    authorDates: '1965–present',
    year: 2015,
    collection: 'Novels & Fiction',
    callNumber: 'PQ 9268 .E77',
    pages: 310,
    readingMinutes: 54,
    isbn: '978-0-98412-707-3',
    publisher: 'Tejo Literary House',
    language: 'Portuguese & English',
    availability: 'Available',
    copiesAvailable: 4,
    totalCopies: 4,
    coverPalette: { bg: '#22414E', ink: '#F5F9FA', accent: '#E4C580' },
    coverMotif: 'arch',
    subjects: ['Lusophone Fiction', 'Urban Memory', 'Twentieth Century'],
    synopsis:
      'Two families sharing a tiled Alfama townhouse navigate shifting political tides, maritime departures, and Sunday afternoon fado drifting from upstairs balconies.',
    curatorNote:
      'Translated with lyrical fidelity to Lisbon’s street idioms and Atlantic light.',
    excerpt: [
      'From the upper terrace you could tell the hour by the angle of laundry shadows sliding across the blue azulejos and the sound of tram bells climbing around the corner.',
    ],
  },
  {
    id: 'novel-the-observatory-on-hill-nine',
    title: 'The Observatory on Hill Nine',
    subtitle: 'A Speculative Novel of Signal Towers and Forgotten Stars',
    author: 'Kenjiro Sato',
    authorDates: '1974–present',
    year: 2021,
    collection: 'Novels & Fiction',
    callNumber: 'PL 861 .A86',
    pages: 288,
    readingMinutes: 50,
    isbn: '978-0-98412-708-0',
    publisher: 'Kyushu Modern Press',
    language: 'Japanese & English',
    availability: 'Digital Edition',
    copiesAvailable: 5,
    totalCopies: 5,
    coverPalette: { bg: '#16243B', ink: '#F2F5FA', accent: '#9BB7D4' },
    coverMotif: 'moon',
    subjects: ['Speculative Fiction', 'Astronomy', 'Japanese Novel'],
    synopsis:
      'In a quiet mountain town where an abandoned radio dish still turns softly in high wind, a young acoustic engineer begins logging rhythmic pulses that align with no charted constellation.',
    curatorNote:
      'Blends gentle science-fictional wonder with small-town human portraiture.',
    excerpt: [
      'The dish had not received an official grant since 1998, yet every clear Tuesday night Ren oiled its azimuth gears and brewed mugwort tea in the control shack.',
    ],
  },
  {
    id: 'novel-the-violin-mender-of-cremona',
    title: 'Varnish & Spruce',
    subtitle: 'A Novel of Luthiers, Forest Timber, and Acoustic Patience',
    author: 'Lorenzo Conti',
    authorDates: '1951–present',
    year: 2011,
    collection: 'Novels & Fiction',
    callNumber: 'PQ 4863 .O58',
    pages: 304,
    readingMinutes: 53,
    isbn: '978-0-98412-709-7',
    publisher: 'Lombardy Fine Fiction',
    language: 'Italian & English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 3,
    coverPalette: { bg: '#5C2C1D', ink: '#FCF7F2', accent: '#E2BA82' },
    coverMotif: 'prism',
    subjects: ['Musical Fiction', 'Craftsmanship', 'Northern Italy'],
    synopsis:
      'Spanning forty years between a Dolomite spruce forest and a Cremona workshop, master luthier Giacomo Rinaldi searches for a vanished cello whose tone haunted his youth.',
    curatorNote:
      'Often paired by patrons with our Music & Aesthetics acoustic monographs.',
    excerpt: [
      'Good tonewood must rest in dry mountain rafters for fifteen winters before a plane ever touches its grain; impatience leaves a shadow inside the soundbox that every violinist hears.',
    ],
  },
  {
    id: 'novel-the-bookshop-beneath-the-viaduct',
    title: 'The Bookshop Beneath the Viaduct',
    subtitle: 'A Novel of Rainy Evenings, Stray Marginalia, and Second Chances',
    author: 'Eleanor Blythe',
    authorDates: '1969–present',
    year: 2017,
    collection: 'Novels & Fiction',
    callNumber: 'PR 6102 .L98',
    pages: 274,
    readingMinutes: 48,
    isbn: '978-0-98412-710-3',
    publisher: 'Edinburgh Arch Books',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 4,
    totalCopies: 5,
    coverPalette: { bg: '#2F3E46', ink: '#F7F9F9', accent: '#CAD2C5' },
    coverMotif: 'key',
    subjects: ['Contemporary Fiction', 'Bookshops', 'Scotland'],
    synopsis:
      'Inside a stone railway arch in Edinburgh, two rival secondhand booksellers inherit half a shop each—along with a locked cabinet of annotated editions awaiting their rightful owners.',
    curatorNote:
      'Warm-hearted literary fiction filled with bibliographic wit.',
    excerpt: [
      'Whenever an express train rumbled overhead across the viaduct, the Dickens shelf trembled just enough to nudge Oliver Twist an inch closer to Bleak House.',
    ],
  },
  {
    id: 'novel-salt-and-ambergris',
    title: 'The Southern Passage',
    subtitle: 'A Maritime Novel of Cape Horn, Barometers, and Mutiny',
    author: 'Henrik Solberg',
    authorDates: '1947–2020',
    year: 1999,
    collection: 'Novels & Fiction',
    callNumber: 'PT 8951 .O43',
    pages: 412,
    readingMinutes: 74,
    isbn: '978-0-98412-711-0',
    publisher: 'Bergen Sea Press',
    language: 'Norwegian & English',
    availability: 'Available',
    copiesAvailable: 2,
    totalCopies: 3,
    coverPalette: { bg: '#1B2E3C', ink: '#F3F6F8', accent: '#B6C9D6' },
    coverMotif: 'compass',
    subjects: ['Sea Fiction', 'Nineteenth Century', 'Nordic Literature'],
    synopsis:
      'A gripping account of a timber-laden brigantine rounding Cape Horn in 1878, told through the intersecting journals of the ship’s boy, the surgeon, and the Norwegian first mate.',
    curatorNote:
      'Praised for razor-sharp meteorological realism and taut moral drama.',
    excerpt: [
      'When the mercury dropped four lines in an hour without a cloud yet visible on the western horizon, every man aloft knew the rigging would sing before midnight.',
    ],
  },
  {
    id: 'novel-letters-from-a-botanical-garden',
    title: 'The Glasshouse Keeper',
    subtitle: 'A Victorian Novel of Rare Orchids and Rival Collectors',
    author: 'Beatrice Ashworth',
    authorDates: '1961–present',
    year: 2014,
    collection: 'Novels & Fiction',
    callNumber: 'PR 6101 .S48',
    pages: 356,
    readingMinutes: 62,
    isbn: '978-0-98412-712-7',
    publisher: 'Kew & Meridian',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 4,
    coverPalette: { bg: '#1D4231', ink: '#F5F7F2', accent: '#C5B37E' },
    coverMotif: 'botanical',
    subjects: ['Victorian Novel', 'Botany', 'Historical Fiction'],
    synopsis:
      'Beneath the steamed iron ribs of an 1864 conservatory, head gardener Clara Pennant guards an unbloomed highland orchid coveted by ruthless London collectors.',
    curatorNote:
      'Features vivid descriptions of Victorian Wardian cases and coal-heated palm houses.',
    excerpt: [
      'Inside the stove house at six in the morning, condensation hung like silver beads along the cast-iron ribs while outside the gravel walks lay frozen hard as slate.',
    ],
  },
  {
    id: 'novel-the-translator-of-trieste',
    title: 'The Translator of Trieste',
    subtitle: 'A Novel of Border Cafés, Ciphered Diaries, and Lost Passports',
    author: 'Miloš Kovač',
    authorDates: '1956–present',
    year: 2018,
    collection: 'Novels & Fiction',
    callNumber: 'PG 1919 .K68',
    pages: 326,
    readingMinutes: 57,
    isbn: '978-0-98412-713-4',
    publisher: 'Adriatic Literary House',
    language: 'English',
    availability: 'Digital Edition',
    copiesAvailable: 6,
    totalCopies: 6,
    coverPalette: { bg: '#32303B', ink: '#F8F7FA', accent: '#D8BD8A' },
    coverMotif: 'quill',
    subjects: ['Espionage & Literary', 'Adriatic Europe', 'Translation'],
    synopsis:
      'In 1953 Trieste, a court translator hired to render mundane shipping manifests into three languages notices coded initials repeating between cargo columns.',
    curatorNote:
      'Atmospheric Cold War literary noir steeped in café culture.',
    excerpt: [
      'A bora wind off the Karst plateau flips a newspaper across Piazza Unità before you can fold it to the shipping notices; in Trieste, even weather insists on secrecy.',
    ],
  },
  {
    id: 'novel-shadows-of-cordoba',
    title: 'The Parchment Bridge of Córdoba',
    subtitle: 'A Historical Novel of Tenth-Century Scholars and Libraries',
    author: 'Tariq Ibn-Zayd',
    authorDates: '1963–present',
    year: 2013,
    collection: 'Novels & Fiction',
    callNumber: 'PJ 7838 .B59',
    pages: 392,
    readingMinutes: 68,
    isbn: '978-0-98412-714-1',
    publisher: 'Andalusian Press',
    language: 'Arabic & English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 3,
    coverPalette: { bg: '#4E2A1E', ink: '#FBF6EF', accent: '#DCB578' },
    coverMotif: 'columns',
    subjects: ['Historical Novel', 'Medieval Libraries', 'Al-Andalus'],
    synopsis:
      'Follows a young copyist and an astronomer’s daughter racing to preserve four hundred medical and astronomical codices during political upheaval in medieval Córdoba.',
    curatorNote:
      'Richly researched portrait of tenth-century scriptoria and waterwheels.',
    excerpt: [
      'Ink compounded from oak galls and gum arabic never surrenders its blackness to sunlight; long after the scribe’s hand grows still, the stroke endures on calfskin.',
    ],
  },
  {
    id: 'novel-the-bellfounder-of-antwerp',
    title: 'Bronze & Resonance',
    subtitle: 'A Novel of Carillon Towers, Guilds, and Civic Time',
    author: 'Pieter Vermeulen',
    authorDates: '1948–present',
    year: 2006,
    collection: 'Novels & Fiction',
    callNumber: 'PT 6466 .V47',
    pages: 348,
    readingMinutes: 61,
    isbn: '978-0-98412-715-8',
    publisher: 'Flanders Literary Press',
    language: 'Dutch & English',
    availability: 'Available',
    copiesAvailable: 2,
    totalCopies: 3,
    coverPalette: { bg: '#3A3224', ink: '#FAF7F0', accent: '#C8A55F' },
    coverMotif: 'lantern',
    subjects: ['Historical Fiction', 'Flanders', 'Bell Founding'],
    synopsis:
      'A seventeenth-century Flemish bellfounder battles rival workshops and acoustic dissonance to cast a forty-bell carillon tuned true to the half-tone.',
    curatorNote:
      'Celebrated for its gripping foundry casting scenes and civic detail.',
    excerpt: [
      'Bronze remembers every impurity in the tin; one careless shovelful of cold slag and a three-ton bell will answer the clapper with a cracked groan instead of a clear fifth.',
    ],
  },
  {
    id: 'novel-the-lake-at-end-of-summer',
    title: 'August on Lake Constance',
    subtitle: 'A Novel of Returning Friends, Sailboats, and Unspoken Letters',
    author: 'Katrin Weber',
    authorDates: '1973–present',
    year: 2023,
    collection: 'Novels & Fiction',
    callNumber: 'PT 2685 .E24',
    pages: 248,
    readingMinutes: 43,
    isbn: '978-0-98412-716-5',
    publisher: 'Zurich Literary Folio',
    language: 'German & English',
    availability: 'Digital Edition',
    copiesAvailable: 7,
    totalCopies: 7,
    coverPalette: { bg: '#214559', ink: '#F5F9FB', accent: '#A8D0E6' },
    coverMotif: 'waves',
    subjects: ['Contemporary Fiction', 'Coming of Age', 'Central Europe'],
    synopsis:
      'Three childhood friends reunite after twelve years to empty an architect’s boathouse before demolition, uncovering letters never mailed across a dividing decade.',
    curatorNote:
      'Intimate, luminous prose ideal for a single weekend’s reading.',
    excerpt: [
      'By noon the wind off the Swiss shore always drops to a mirror calm, leaving wooden hulls drifting beside their own inverted reflections.',
    ],
  },
  {
    id: 'novel-the-lighthouse-inspectors-notebook',
    title: 'Fresnel’s Beam',
    subtitle: 'A Novel of Island Lightkeepers and Rotating Lenses',
    author: 'Callum MacLeod',
    authorDates: '1959–present',
    year: 2015,
    collection: 'Novels & Fiction',
    callNumber: 'PR 6113 .A34',
    pages: 282,
    readingMinutes: 49,
    isbn: '978-0-98412-717-2',
    publisher: 'Hebridean Press',
    language: 'English',
    availability: 'Available',
    copiesAvailable: 4,
    totalCopies: 4,
    coverPalette: { bg: '#1F303D', ink: '#F6F8F9', accent: '#E5C67E' },
    coverMotif: 'prism',
    subjects: ['Maritime Fiction', 'Hebrides', 'Nineteenth Century'],
    synopsis:
      'In 1882, an apprentice engineer sails between isolated Hebridean skerries calibrating stepped glass Fresnel lenses and listening to keepers’ solitary tales.',
    curatorNote:
      'Combines technical fascination with deeply humane storytelling.',
    excerpt: [
      'A first-order catadioptric lens weighs five tons yet floats in a trough of mercury so smoothly a child’s little finger can start its rotation.',
    ],
  },
  {
    id: 'novel-the-shadow-theater-of-kyoto',
    title: 'Lanterns of the Kamogawa',
    subtitle: 'A Novel of Puppetmakers, Riverbanks, and Autumn Festivals',
    author: 'Haruka Nishimura',
    authorDates: '1976–present',
    year: 2020,
    collection: 'Novels & Fiction',
    callNumber: 'PL 857 .I84',
    pages: 296,
    readingMinutes: 51,
    isbn: '978-0-98412-718-9',
    publisher: 'Kamogawa Editions',
    language: 'Japanese & English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 4,
    coverPalette: { bg: '#47282D', ink: '#FAF5F5', accent: '#E0B484' },
    coverMotif: 'lantern',
    subjects: ['Japanese Fiction', 'Theatre Arts', 'Kyoto'],
    synopsis:
      'A young woodcarver returns to her grandfather’s riverfront studio to restore a troupe of eighteenth-century shadow puppets ahead of Kyoto’s autumn lantern procession.',
    curatorNote:
      'Celebrated for delicate dialogue and luminous nocturnal scenes.',
    excerpt: [
      'Mulberry paper oiled with persimmon tannin glows like warm amber when a candle passes behind it, turning carved cypress silhouettes into breathing figures.',
    ],
  },
  {
    id: 'novel-the-chess-player-of-vienna',
    title: 'The Café Central Endgame',
    subtitle: 'A Novel of Quiet Rivalries, Blitz Clocks, and Memory',
    author: 'Stefan Adler',
    authorDates: '1945–2017',
    year: 2004,
    collection: 'Novels & Fiction',
    callNumber: 'PT 2661 .D54',
    pages: 238,
    readingMinutes: 41,
    isbn: '978-0-98412-719-6',
    publisher: 'Danube Modern Library',
    language: 'German & English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 3,
    coverPalette: { bg: '#262626', ink: '#F5F5F4', accent: '#C8B89A' },
    coverMotif: 'key',
    subjects: ['Psychological Novel', 'Vienna', 'Chess Literature'],
    synopsis:
      'Every Thursday afternoon for twenty years, an aging violinist and an unnamed retired diplomat meet beneath vaulted Viennese arches to replay a single adjourned 1962 match.',
    curatorNote:
      'Compact, razor-sharp novella-length work in the Central European tradition.',
    excerpt: [
      'A knight on f5 is neither a piece of carved boxwood nor an abstraction; it is a quiet question posed across four squares at once.',
    ],
  },
  {
    id: 'novel-the-winter-beekeeper',
    title: 'The Winter Beekeeper',
    subtitle: 'A Novel of Mountain Apiaries, Silence, and Renewal',
    author: 'Oskar Lindholm',
    authorDates: '1966–present',
    year: 2022,
    collection: 'Novels & Fiction',
    callNumber: 'PT 9876 .L56',
    pages: 268,
    readingMinutes: 47,
    isbn: '978-0-98412-720-2',
    publisher: 'Uppsala Fiction Press',
    language: 'Swedish & English',
    availability: 'Digital Edition',
    copiesAvailable: 6,
    totalCopies: 6,
    coverPalette: { bg: '#4B3A21', ink: '#FCF9F2', accent: '#E0BA68' },
    coverMotif: 'moon',
    subjects: ['Nordic Fiction', 'Nature Writing', 'Solitude'],
    synopsis:
      'After leaving an orchestral career in Stockholm, a cellist spends a solitary year tending heather hives along a frozen Baltic inlet and rebuilding an abandoned wooden boathouse.',
    curatorNote:
      'Quietly restorative prose praised for its stillness and precision.',
    excerpt: [
      'Press an ear against a cedar hive in January and you hear no silence at all—only a steady, velvety hum like distant surf keeping forty thousand wings warm until April.',
    ],
  },
  {
    id: 'novel-the-lithographers-studio',
    title: 'Stone & Proof',
    subtitle: 'A Novel of Parisian Printmakers, Posters, and Revolution',
    author: 'Lucie Marchand',
    authorDates: '1960–present',
    year: 2010,
    collection: 'Novels & Fiction',
    callNumber: 'PQ 2673 .A72',
    pages: 330,
    readingMinutes: 58,
    isbn: '978-0-98412-721-9',
    publisher: 'Montmartre Press',
    language: 'French & English',
    availability: 'Available',
    copiesAvailable: 3,
    totalCopies: 4,
    coverPalette: { bg: '#3B2828', ink: '#FAF6F5', accent: '#D9A790' },
    coverMotif: 'quill',
    subjects: ['Historical Novel', 'Paris', 'Printmaking'],
    synopsis:
      'In 1889 Paris, a stone-grinder’s daughter teaches herself four-color lithography at night, transforming theatrical broadsides into vivid civic art.',
    curatorNote:
      'Celebrated for tactile workshop scenes of Solnhofen limestone and linseed inks.',
    excerpt: [
      'Limestone drinks grease the way dry earth takes summer rain; once drawn with tusche, the image sits inside the stone itself waiting for the damp roller.',
    ],
  },
  {
    id: 'novel-the-star-atlas-of-samarkand',
    title: 'The Meridian of Samarkand',
    subtitle: 'A Novel of Silk Road Observatories and Brass Sextants',
    author: 'Farida Rahimi',
    authorDates: '1968–present',
    year: 2024,
    collection: 'Novels & Fiction',
    callNumber: 'PK 6561 .R34',
    pages: 364,
    readingMinutes: 64,
    isbn: '978-0-98412-722-6',
    publisher: 'Silk Road Literary Press',
    language: 'Persian & English',
    availability: 'Available',
    copiesAvailable: 4,
    totalCopies: 4,
    coverPalette: { bg: '#16384A', ink: '#F5F9FA', accent: '#E0BA73' },
    coverMotif: 'astrolabe',
    subjects: ['Historical Novel', 'Central Asia', 'Astronomy'],
    synopsis:
      'Set around Ulugh Beg’s fifteenth-century observatory, young mathematician Layla helps calibrate a colossal marble sextant while caravans carry star tables from Herat to Istanbul.',
    curatorNote:
      'Recommended alongside Andreas Cellarius’s celestial atlas in our Astronomy wing.',
    excerpt: [
      'Deep beneath the courtyard floor, the twin marble rails plunged into cool shadow so a beam of midday sun falling through the roof aperture could mark the solstice within a hair’s breadth.',
    ],
    featured: true,
  },
];

export function searchCatalogBooks(params: {
  query?: string;
  collection?: string;
  availability?: string;
  limit?: number;
}): LibraryBook[] {
  const { query = '', collection, availability, limit = 8 } = params;
  const normalizedQuery = query.trim().toLowerCase();

  let results = LIBRARY_CATALOG.filter((book) => {
    if (collection && collection !== 'All' && book.collection !== collection) {
      return false;
    }
    if (availability && availability !== 'All' && book.availability !== availability) {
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
      book.synopsis,
      ...book.subjects,
    ]
      .join(' ')
      .toLowerCase();

    const terms = normalizedQuery.split(/\s+/).filter(Boolean);
    return terms.every((term) => haystack.includes(term));
  });

  // Fallback partial match if strict AND match yields nothing
  if (results.length === 0 && normalizedQuery) {
    const terms = normalizedQuery.split(/\s+/).filter((t) => t.length > 2);
    if (terms.length > 0) {
      results = LIBRARY_CATALOG.filter((book) => {
        const haystack = [
          book.title,
          book.subtitle,
          book.author,
          book.collection,
          book.synopsis,
          ...book.subjects,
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
