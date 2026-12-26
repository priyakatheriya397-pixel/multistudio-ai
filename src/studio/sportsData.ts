import { BatZoneId } from './explorerAudio';

export interface BatBrandSpec {
  id: string;
  name: string;
  country: string;
  flag: string;
  willow: string;
  sweetSpot: string;
  weightRange: string;
  bestForStyles: string[];
  bestForPitches: string[];
  signaturePlayers: string;
  priceRange: string;
  powerScore: number;
  balanceScore: number;
  pingScore: number;
  edgeProfile: string;
}

export const BAT_BRANDS: BatBrandSpec[] = [
  {
    id: 'ss-ton',
    name: 'SS Ton',
    country: 'India',
    flag: '🇮🇳',
    willow: 'Grade 1 English Willow',
    sweetSpot: 'Mid-to-Low',
    weightRange: '1150g – 1220g',
    bestForStyles: ['power-hitter', 't20'],
    bestForPitches: ['flat-deck', 'dry-spinner'],
    signaturePlayers: 'Suryakumar Yadav, Ravindra Jadeja',
    priceRange: '₹18,000 – ₹62,000',
    powerScore: 96,
    balanceScore: 90,
    pingScore: 95,
    edgeProfile: '39–40mm Super Thick Concaved Edges',
  },
  {
    id: 'sg',
    name: 'SG (Sanspareils Greenlands)',
    country: 'India',
    flag: '🇮🇳',
    willow: 'Player Grade English Willow',
    sweetSpot: 'Mid',
    weightRange: '1140g – 1200g',
    bestForStyles: ['classic-timer', 'all-rounder'],
    bestForPitches: ['dry-spinner', 'flat-deck'],
    signaturePlayers: 'Rishabh Pant, KL Rahul, Hardik Pandya',
    priceRange: '₹14,000 – ₹58,000',
    powerScore: 91,
    balanceScore: 95,
    pingScore: 93,
    edgeProfile: '38mm Balanced Spine for Indian Decks',
  },
  {
    id: 'mrf',
    name: 'MRF Genius Grand',
    country: 'India',
    flag: '🇮🇳',
    willow: 'Reserve English Willow',
    sweetSpot: 'Mid-to-High',
    weightRange: '1160g – 1230g',
    bestForStyles: ['classic-timer', 'power-hitter'],
    bestForPitches: ['bounce-turf', 'flat-deck'],
    signaturePlayers: 'Virat Kohli, Shubman Gill',
    priceRange: '₹22,000 – ₹78,000',
    powerScore: 95,
    balanceScore: 94,
    pingScore: 96,
    edgeProfile: '39mm Minimal Scallop, Huge Profile',
  },
  {
    id: 'kookaburra',
    name: 'Kookaburra Kahuna',
    country: 'Australia',
    flag: '🇦🇺',
    willow: 'Grade 1 Unbleached English',
    sweetSpot: 'Mid-to-High',
    weightRange: '1170g – 1240g',
    bestForStyles: ['power-hitter', 'all-rounder'],
    bestForPitches: ['bounce-turf', 'green-seamer'],
    signaturePlayers: 'Jos Buttler, Glenn Maxwell',
    priceRange: '₹24,000 – ₹68,000',
    powerScore: 94,
    balanceScore: 91,
    pingScore: 94,
    edgeProfile: '37–39mm Full Duckbill Spine',
  },
  {
    id: 'gray-nicolls',
    name: 'Gray-Nicolls Classic',
    country: 'England',
    flag: '🇬🇧',
    willow: 'Hand-Selected English Willow',
    sweetSpot: 'Mid-High',
    weightRange: '1145g – 1205g',
    bestForStyles: ['classic-timer', 'all-rounder'],
    bestForPitches: ['green-seamer', 'bounce-turf'],
    signaturePlayers: 'Kane Williamson, Babar Azam',
    priceRange: '₹21,000 – ₹72,000',
    powerScore: 89,
    balanceScore: 97,
    pingScore: 94,
    edgeProfile: '37mm Feather-Light Pickup',
  },
  {
    id: 'dsc',
    name: 'DSC Condor / Split',
    country: 'India',
    flag: '🇮🇳',
    willow: 'English & Select Kashmir',
    sweetSpot: 'Low-to-Mid',
    weightRange: '1130g – 1210g',
    bestForStyles: ['t20', 'all-rounder'],
    bestForPitches: ['flat-deck', 'dry-spinner'],
    signaturePlayers: 'David Warner, Usman Khawaja',
    priceRange: '₹11,000 – ₹48,000',
    powerScore: 93,
    balanceScore: 92,
    pingScore: 91,
    edgeProfile: '39mm Dynamic Extended Sweet Spot',
  },
];

export interface BatZoneInfo {
  id: BatZoneId;
  label: string;
  pingLabel: string;
  energyTransfer: number;
  vibration: string;
  description: string;
}

export const BAT_ZONES: Record<BatZoneId, BatZoneInfo> = {
  'sweet-spot': {
    id: 'sweet-spot',
    label: 'Sweet Spot (Middle)',
    pingLabel: 'Pure Resonant "PING!"',
    energyTransfer: 98,
    vibration: 'Zero Sting · Pure Power',
    description: 'Maximum willow mass & rebound zone. Sends cleanly timed drives and lofted shots 90m+ over the ropes.',
  },
  toe: {
    id: 'toe',
    label: 'Toe Guard Zone',
    pingLabel: 'Dense Low "THUD"',
    energyTransfer: 54,
    vibration: 'Firm Shock',
    description: 'Best for digging out deadly yorkers. Keep a rubber toe guard fitted to resist moisture and cracking.',
  },
  edge: {
    id: 'edge',
    label: 'Outside Edge',
    pingLabel: 'Sharp Thin "SNICK!"',
    energyTransfer: 38,
    vibration: 'Deflected Twist',
    description: 'Thick 38–40mm modern edges help mishits fly over slips, though angled edges risk catches behind.',
  },
  handle: {
    id: 'handle',
    label: 'Cane Handle & Grip',
    pingLabel: 'Hollow "BUZZ / STING"',
    energyTransfer: 14,
    vibration: 'High Hand Shock',
    description: 'Multi-piece Sarawak cane with rubber springs absorbs shock. Replace grip tape every 10–15 matches for tackiness.',
  },
};

export interface GearMatrixCategory {
  id: string;
  sportLabel: string;
  title: string;
  optionA: {
    name: string;
    subtitle: string;
    badge: string;
    stats: { label: string; value: number }[];
    notes: string;
  };
  optionB: {
    name: string;
    subtitle: string;
    badge: string;
    stats: { label: string; value: number }[];
    notes: string;
  };
}

export const GEAR_XRAY_MATRIX: GearMatrixCategory[] = [
  {
    id: 'willow',
    sportLabel: '🏏 Cricket',
    title: 'English Willow vs Kashmir Willow',
    optionA: {
      name: 'English Willow (Salix alba caerulea)',
      subtitle: 'Lighter, softer fibers & explosive rebound',
      badge: 'Pro Match Choice',
      stats: [
        { label: 'Ping / Rebound', value: 96 },
        { label: 'Lightweight Pickup', value: 92 },
        { label: 'Moisture Durability', value: 74 },
        { label: 'Value for Money', value: 68 },
      ],
      notes: '6–12 straight grains; knock-in 4–6 hrs with linseed oil before facing leather balls.',
    },
    optionB: {
      name: 'Kashmir Willow',
      subtitle: 'Denser, heavier & rugged for concrete/practice',
      badge: 'Best Value',
      stats: [
        { label: 'Ping / Rebound', value: 72 },
        { label: 'Lightweight Pickup', value: 68 },
        { label: 'Moisture Durability', value: 94 },
        { label: 'Value for Money', value: 96 },
      ],
      notes: 'Ideal for tennis balls, wet turf, and academy nets at 1/4th the price of English Willow.',
    },
  },
  {
    id: 'studs',
    sportLabel: '⚽ Football',
    title: 'FG Molded Studs vs SG Metal Studs',
    optionA: {
      name: 'FG (Firm Ground Molded)',
      subtitle: 'TPU conical/bladed studs for dry natural grass',
      badge: 'All-Round Match',
      stats: [
        { label: 'Dry Turf Traction', value: 95 },
        { label: 'Sprint Weight', value: 93 },
        { label: 'Mud Grip', value: 64 },
        { label: 'Ankle Comfort', value: 90 },
      ],
      notes: 'Best on standard dry grass pitches (Nike Mercurial, Adidas Predator, Nivia Carbonite).',
    },
    optionB: {
      name: 'SG (Soft Ground Screw-In)',
      subtitle: '13–15mm aluminum studs for rain & deep mud',
      badge: 'Wet Pitch Specialist',
      stats: [
        { label: 'Dry Turf Traction', value: 62 },
        { label: 'Sprint Weight', value: 81 },
        { label: 'Mud Grip', value: 98 },
        { label: 'Ankle Comfort', value: 72 },
      ],
      notes: 'Unmatched braking in slippery rain; avoid using on hard ground or artificial turf.',
    },
  },
  {
    id: 'strings',
    sportLabel: '🏸 Badminton',
    title: 'High Tension (28–32 lbs) vs Power (22–25 lbs)',
    optionA: {
      name: 'High Tension (28–32 lbs)',
      subtitle: 'Crisp net control & pinpoint smash accuracy',
      badge: 'Pro / Advanced',
      stats: [
        { label: 'Shot Precision', value: 97 },
        { label: 'Repulsion Speed', value: 88 },
        { label: 'Sweet Spot Size', value: 58 },
        { label: 'String Longevity', value: 60 },
      ],
      notes: 'Popularized on Yonex BG80 / Li-Ning No.1; requires fast wrist snap and accurate timing.',
    },
    optionB: {
      name: 'Balanced / Power (22–25 lbs)',
      subtitle: 'Forgiving trampoline bounce & easy clears',
      badge: 'Club & Intermediate',
      stats: [
        { label: 'Shot Precision', value: 76 },
        { label: 'Repulsion Speed', value: 84 },
        { label: 'Sweet Spot Size', value: 95 },
        { label: 'String Longevity', value: 93 },
      ],
      notes: 'Easier on the shoulder with Yonex BG65 Ti; great durability for daily club rallies.',
    },
  },
  {
    id: 'shoes',
    sportLabel: '🏃 Running',
    title: 'Carbon Plate Racer vs Max Cushion Daily',
    optionA: {
      name: 'Carbon Fiber Race Shoe',
      subtitle: 'Super-foam PEBA + full-length curved carbon plate',
      badge: 'Race Day PB',
      stats: [
        { label: 'Energy Return', value: 98 },
        { label: 'Top Speed Propell', value: 97 },
        { label: 'Mileage Durability', value: 62 },
        { label: 'Ankle Stability', value: 70 },
      ],
      notes: '3–4% running economy gain at marathon pace; reserve mainly for tempo days and races.',
    },
    optionB: {
      name: 'Max Cushion Daily Trainer',
      subtitle: 'Plush dual-density EVA/Nitrogen midsole',
      badge: 'Everyday Miles',
      stats: [
        { label: 'Energy Return', value: 79 },
        { label: 'Top Speed Propell', value: 74 },
        { label: 'Mileage Durability', value: 96 },
        { label: 'Ankle Stability', value: 92 },
      ],
      notes: 'Absorbs repetitive impact across 600–800 km of training with forgiving arch support.',
    },
  },
];

export interface SportEncyclopediaEntry {
  id: string;
  emoji: string;
  category: 'cricket' | 'major' | 'combat' | 'indoor-athletics';
  name: string;
  tagline: string;
  dimensions: string;
  topBrands: string[];
  keyRules: string[];
  proTechniques: string[];
  microDetails: Array<{ label: string; detail: string }>;
}

export const SPORTS_ENCYCLOPEDIA: SportEncyclopediaEntry[] = [
  {
    id: 'cricket',
    emoji: '🏏',
    category: 'cricket',
    name: 'Cricket Master Guide',
    tagline: 'Bats, Willow Grades, Leather Balls, Pads & Pitch Rules',
    dimensions: 'Pitch 22 yards (20.12 m) · Popping crease 4 ft · Boundary 65–85 m',
    topBrands: ['SS Ton', 'SG', 'MRF', 'Kookaburra', 'Gray-Nicolls', 'DSC'],
    keyRules: [
      'Powerplay: Overs 1–6 (T20) or 1–10 (ODI) allow max 2 fielders outside the 30-yard circle.',
      'LBW Rule: Must pitch in line or outside off-stump, impact in line, and hit stumps.',
      'No-ball for front foot over the popping crease or waist-high full toss yields a Free Hit.',
    ],
    proTechniques: [
      'Head directly over the ball with high front elbow for textbook cover drives.',
      'Soft hands when defending swinging new balls to drop edges short of slips.',
      'Trigger press (back & across or forward) just as the bowler enters release stride.',
    ],
    microDetails: [
      { label: 'Bat Weight & Balance', detail: '1140–1220g SH; pick a bat that feels light at the pickup rather than just scale weight.' },
      { label: 'Grip Tape', detail: 'Chevron/Octopus 1.5–2.0mm rubber grips; double-grip adds thick feel for bottom-hand control.' },
      { label: 'Balls', detail: 'Red 156g 4-piece alum-tanned leather (Tests), White (ODI/T20), Pink (Day-Night Tests).' },
      { label: 'Pads & Gloves', detail: 'High-density foam + cane rods for 145+ km/h pace; Pittards leather palms prevent sweat slip.' },
    ],
  },
  {
    id: 'football',
    emoji: '⚽',
    category: 'major',
    name: 'Football (Soccer)',
    tagline: 'Pitch Geometry, Stud Science, Positions & FIFA Laws',
    dimensions: 'Length 100–110 m · Width 64–75 m · Goal 7.32 m × 2.44 m',
    topBrands: ['Nike', 'Adidas', 'Puma', 'Nivia', 'Mizuno'],
    keyRules: [
      'Offside: Attacking player cannot be nearer opponent goal line than second-last defender when ball is played.',
      'Match Duration: Two 45-minute halves + stoppage time; max 5 substitutions in 3 windows.',
      'Size 5 Ball: 68–70 cm circumference, 410–450 g weight, 0.6–1.1 bar pressure.',
    ],
    proTechniques: [
      'Scan shoulders every 2–3 seconds before receiving to anticipate pressing defenders.',
      'Trivela / outside-foot curl and low driven laces strikes for corner placement.',
      'Body feints + weight drop to unbalance fullbacks in 1v1 duels.',
    ],
    microDetails: [
      { label: 'Studs Guide', detail: 'FG (dry grass), SG (metal wet mud), AG (artificial turf), IC (flat indoor court).' },
      { label: 'Shin Guards', detail: 'Slip-in carbon shells secured with compression sleeves prevent tibia fractures.' },
      { label: 'Grip Socks', detail: 'Silicone-pad cotton soles lock heel inside boot to eliminate blisters during sharp cuts.' },
    ],
  },
  {
    id: 'badminton',
    emoji: '🏸',
    category: 'major',
    name: 'Badminton',
    tagline: 'Shuttlecock Feathers, String Tension & Smash Footwork',
    dimensions: 'Length 13.4 m · Width 6.1 m (doubles) / 5.18 m (singles) · Net 1.55 m posts',
    topBrands: ['Yonex', 'Li-Ning', 'Victor', 'Apacs'],
    keyRules: [
      'Rally scoring to 21 points (best of 3); win by 2 points, capped at 30.',
      'Serve must hit below 1.15 m height from court floor with continuous forward swing.',
      'Shuttlecock must land inside back service line on doubles serves.',
    ],
    proTechniques: [
      'Split-step landing right as opponent contacts shuttle for explosive directional push.',
      'Pronation snap on smash for steep angles above 350+ km/h.',
      'Tight spinning net tumblers forcing opponent to lift.',
    ],
    microDetails: [
      { label: 'Shuttlecock Types', detail: '16 Goose feathers (pro flight curve), Duck feathers (training), Nylon (durable Mavis 350).' },
      { label: 'String Tension', detail: '22–24 lbs (beginners/durability), 25–27 lbs (intermediate), 28–32 lbs (pro control).' },
      { label: 'Grip Tape', detail: 'Towel grips absorb heavy palm sweat; PU overgrips (AC102) stay tacky and cushioned.' },
    ],
  },
  {
    id: 'basketball',
    emoji: '🏀',
    category: 'major',
    name: 'Basketball',
    tagline: 'Court Spacing, Shot Mechanics & Referee Hand Signals',
    dimensions: '28 m × 15 m (FIBA) · Hoop height 3.05 m (10 ft) · 3-pt arc 6.75 m',
    topBrands: ['Spalding', 'Wilson', 'Nike', 'Molten', 'Jordan'],
    keyRules: [
      '24-second shot clock; 8 seconds to cross mid-court; 3 seconds max inside opponent paint.',
      'Traveling: Pivot foot cannot lift and return before releasing a dribble or shot.',
      'Size 7 ball (men), Size 6 (women/youth).',
    ],
    proTechniques: [
      'BEEF shooting form: Balance, Eyes on rim, Elbow tucked, Follow-through goose-neck.',
      'Pound dribble at hip height to read defender stance.',
      'Pick-and-roll hedging and drop coverage rotations.',
    ],
    microDetails: [
      { label: 'Traction Patterns', detail: 'Herringbone rubber outsoles deliver top hardwood dust bite for sudden euro-steps.' },
      { label: 'Referee Signals', detail: 'Rolling fists = Traveling · T-sign = Technical Foul · 3 fingers raised = Made 3-pointer.' },
    ],
  },
  {
    id: 'tennis',
    emoji: '🎾',
    category: 'major',
    name: 'Tennis',
    tagline: 'Surfaces, Racket Tension, Spin Physics & Grip Sizes',
    dimensions: '23.77 m × 10.97 m (doubles) / 8.23 m (singles) · Net center 0.914 m',
    topBrands: ['Wilson', 'Babolat', 'Head', 'Yonex', 'Tecnifibre'],
    keyRules: [
      'Game scoring: 15, 30, 40, Deuce (win by 2 points); Tiebreak at 6–6 to 7 points.',
      'Two serve attempts per point; ball clipping net & landing in box is a Let.',
      'Surface speeds: Grass (fastest, low skid) → Hard (balanced) → Clay (slow, high spin bounce).',
    ],
    proTechniques: [
      'Kinetic chain: Legs drive → Hips rotate → Shoulders coil → Wrist lag whips topspin.',
      'Continental grip for serves, slices, volleys & overheads.',
      'Semi-Western / Western forehand grip for heavy dipping topspin.',
    ],
    microDetails: [
      { label: 'Grip Size', detail: 'L2 (4¼") to L4 (4½"); leave one index-finger gap between fingertips and palm.' },
      { label: 'String Setup', detail: 'Polyester for spin snap-back; Multifilament / Natural Gut for arm comfort.' },
    ],
  },
  {
    id: 'kabaddi-wrestling',
    emoji: '🤼',
    category: 'combat',
    name: 'Kabaddi & Wrestling',
    tagline: 'Raid Clock, Mat Strategy, Super Tackles & Gear',
    dimensions: 'Kabaddi 13 m × 10 m · Wrestling circular mat 9 m combat zone',
    topBrands: ['Nivia', 'ASICS', 'Adidas', 'Shiv Naresh'],
    keyRules: [
      'Kabaddi: 30-second raid clock; continuous "Kabaddi" cant required; crossing Baulk line is mandatory.',
      'Super Tackle: Defending team with ≤3 players scores 2 points for pinning a raider.',
      'Wrestling: Takedown (2 pts), Exposure (2 pts), Grand Amplitude Throw (4–5 pts), Pinfall wins instantly.',
    ],
    proTechniques: [
      'Kabaddi: Running hand touch, toe touch, scorpion kick, dubki escape & ankle/thigh hold.',
      'Wrestling: Double-leg blast, single-leg sweep, sprawl defense & snap-down go-behinds.',
    ],
    microDetails: [
      { label: 'Wrestling Shoes', detail: 'High-top split-sole suede provides zero-slip mat torque with lateral ankle support.' },
      { label: 'Headgear & Tape', detail: 'Ear guards prevent cauliflower ear; zinc-oxide athletic tape stabilizes fingers.' },
    ],
  },
  {
    id: 'indoor-athletics',
    emoji: '🎯',
    category: 'indoor-athletics',
    name: 'Indoor, Athletics & Micro-Sports',
    tagline: 'Chess, Table Tennis, Boxing, Archery, Javelin, Swimming & Cycling',
    dimensions: 'Track 400 m · TT Table 2.74×1.525 m · Boxing Ring 6.1 m · Pool 50 m',
    topBrands: ['Butterfly', 'Stiga', 'Everlast', 'Speedo', 'Shimano', 'Hoyt'],
    keyRules: [
      'Table Tennis: 11-point sets (win by 2), service alternates every 2 points; toss ball ≥16 cm vertical.',
      'Boxing: 3-minute rounds, 10-point must scoring, clean knuckle hits above the belt line.',
      'Archery: 70 m Olympic target, 122 cm face, 10-ring bullseye scoring.',
      'Javelin: 800 g (men) / 600 g (women); tip must strike first inside 28.96° sector.',
    ],
    proTechniques: [
      'Chess: Control center squares, castle early, follow opening principles & calculate 3 plies deep.',
      'Table Tennis: Brush upward for heavy topspin loops; short push to prevent opponent attack.',
      'Swimming: High-elbow catch freestyle pull + rhythmic bilateral breathing.',
      'Cycling: Maintain 85–95 RPM cadence to spare leg muscles on long climbs.',
    ],
    microDetails: [
      { label: 'TT Paddle Rubbers', detail: 'Inverted tacky (spin), Short Pimples (block/hit), Long Pimples (spin reversal).' },
      { label: 'Boxing Hand Wraps', detail: '180-inch cotton-stretch wraps protect metacarpals & lock wrist alignment under 10–16 oz gloves.' },
      { label: 'Archery Fletching', detail: '3 plastic vanes stabilize yaw; finger tab ensures clean frictionless string release.' },
      { label: 'Swim Goggles & Caps', detail: 'Silicone drag-free caps & anti-fog mirrored lenses cut glare in outdoor 50 m lanes.' },
    ],
  },
];

export const SCOREBOARD_TICKER_ITEMS = [
  '🏏 SS TON · 96/100 POWER RATING',
  '⚡ SWEET SPOT PING · 98% ENERGY TRANSFER',
  '⚽ FG vs SG STUDS · DRY vs RAIN GRIP',
  '🏸 YONEX BG80 · 30 LBS PRO TENSION',
  '🎯 70M ARCHERY · 122CM TARGET FACE',
  '🤼 KABADDI · 30s RAID CLOCK ACTIVE',
  '🏃 CARBON PLATE · +3.8% ECONOMY BOOST',
  '💎 KASHMIR vs ENGLISH WILLOW X-RAY',
];

export function recommendBatBrand(style: string, pitch: string): BatBrandSpec {
  const match = BAT_BRANDS.find(
    (b) => b.bestForStyles.includes(style) && b.bestForPitches.includes(pitch)
  );
  if (match) return match;
  const styleMatch = BAT_BRANDS.find((b) => b.bestForStyles.includes(style));
  if (styleMatch) return styleMatch;
  return BAT_BRANDS[0];
}
