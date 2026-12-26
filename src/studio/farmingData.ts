import { EngineToneProfile } from './explorerAudio';

export interface TractorSpec {
  id: string;
  name: string;
  brand: string;
  country: string;
  flag: string;
  hp: number;
  torqueNm: number;
  liftingKg: number;
  mileageScore: number; // out of 100 efficiency score
  fuelLph: number; // liters/hr typical heavy work
  cylinders: number;
  transmission: string;
  priceRange: string;
  highlight: string;
  hornPitch: number;
  engineProfile: EngineToneProfile;
  accentGradient: string;
}

export const TRACTORS: TractorSpec[] = [
  {
    id: 'swaraj-855',
    name: 'Swaraj 855 FE',
    brand: 'Swaraj',
    country: 'India',
    flag: '🇮🇳',
    hp: 52,
    torqueNm: 205,
    liftingKg: 1700,
    mileageScore: 91,
    fuelLph: 3.4,
    cylinders: 3,
    transmission: '8F + 2R Constant Mesh',
    priceRange: '₹8.2 – 9.1 Lakh',
    highlight: 'Iconic heavy-duty Punjab workhorse with effortless rotavator torque.',
    hornPitch: 0.95,
    engineProfile: { baseHz: 44, chugRate: 5.5, filterHz: 260 },
    accentGradient: 'from-sky-500/25 via-emerald-500/15 to-amber-500/10',
  },
  {
    id: 'mahindra-605',
    name: 'Mahindra Arjun Novo 605',
    brand: 'Mahindra',
    country: 'India',
    flag: '🇮🇳',
    hp: 57,
    torqueNm: 245,
    liftingKg: 2200,
    mileageScore: 87,
    fuelLph: 3.9,
    cylinders: 4,
    transmission: '15F + 3R Synchromesh',
    priceRange: '₹9.4 – 10.6 Lakh',
    highlight: 'High backup torque built for laser levelers, harvesters & deep tillage.',
    hornPitch: 1.02,
    engineProfile: { baseHz: 48, chugRate: 6.2, filterHz: 290 },
    accentGradient: 'from-rose-500/22 via-amber-500/12 to-transparent',
  },
  {
    id: 'john-deere-5310',
    name: 'John Deere 5310 GearPro',
    brand: 'John Deere',
    country: 'USA',
    flag: '🇺🇸',
    hp: 55,
    torqueNm: 230,
    liftingKg: 2000,
    mileageScore: 89,
    fuelLph: 3.6,
    cylinders: 3,
    transmission: '12F + 4R Collarshift',
    priceRange: '₹9.8 – 11.9 Lakh',
    highlight: 'Turbocharged PowerTech diesel with dual-stage clutch & quiet cabin.',
    hornPitch: 0.88,
    engineProfile: { baseHz: 52, chugRate: 6.8, filterHz: 320 },
    accentGradient: 'from-emerald-500/28 via-yellow-400/16 to-transparent',
  },
  {
    id: 'fendt-728',
    name: 'Fendt 728 Vario',
    brand: 'Fendt',
    country: 'Germany',
    flag: '🇩🇪',
    hp: 283,
    torqueNm: 1450,
    liftingKg: 10900,
    mileageScore: 95,
    fuelLph: 14.5,
    cylinders: 6,
    transmission: 'VarioDrive Stepless CVT',
    priceRange: '€245K – 290K',
    highlight: 'Precision German flagship with stepless CVT & automated headland turns.',
    hornPitch: 0.78,
    engineProfile: { baseHz: 38, chugRate: 7.4, filterHz: 340 },
    accentGradient: 'from-lime-500/25 via-emerald-500/15 to-amber-500/10',
  },
  {
    id: 'kubota-mu5501',
    name: 'Kubota MU5501',
    brand: 'Kubota',
    country: 'Japan',
    flag: '🇯🇵',
    hp: 55,
    torqueNm: 215,
    liftingKg: 2100,
    mileageScore: 93,
    fuelLph: 3.3,
    cylinders: 4,
    transmission: '8F + 4R Synchromesh',
    priceRange: '₹9.3 – 11.2 Lakh',
    highlight: 'Ultra-smooth Japanese balancer engine engineered for wet paddy puddling.',
    hornPitch: 1.12,
    engineProfile: { baseHz: 58, chugRate: 7.8, filterHz: 350 },
    accentGradient: 'from-orange-500/25 via-amber-400/15 to-transparent',
  },
];

export type CropCategory = 'crop' | 'mushroom';
export type FarmSeason = 'Kharif' | 'Rabi' | 'Zaid' | 'Year-Round';

export interface CropProfile {
  id: string;
  name: string;
  emoji: string;
  category: CropCategory;
  bestSeason: FarmSeason;
  durationDays: number;
  yieldPerAcreKg: number;
  costPerAcreInr: number;
  pricePerKgInr: number;
  waterNeed: string;
  fertilizerNote: string;
  soilTemp: string;
  stages: [string, string, string, string];
  bedColor: string;
  plantColor: string;
}

export const CROPS_AND_MUSHROOMS: CropProfile[] = [
  {
    id: 'wheat',
    name: 'Wheat (HD-3086)',
    emoji: '🌾',
    category: 'crop',
    bestSeason: 'Rabi',
    durationDays: 135,
    yieldPerAcreKg: 2150,
    costPerAcreInr: 18500,
    pricePerKgInr: 24,
    waterNeed: '4–5 Irrigations (~450 mm)',
    fertilizerNote: 'NPK 120:60:40 + Zinc Sulphate at sowing',
    soilTemp: '16°C – 24°C',
    stages: ['Seed Drilling', 'Crown Root Sprout', 'Golden Heading', 'Combine Harvest'],
    bedColor: '#6b4423',
    plantColor: '#eab308',
  },
  {
    id: 'paddy',
    name: 'Basmati Rice',
    emoji: '🌱',
    category: 'crop',
    bestSeason: 'Kharif',
    durationDays: 140,
    yieldPerAcreKg: 1900,
    costPerAcreInr: 24000,
    pricePerKgInr: 36,
    waterNeed: 'High (Standing 4 cm)',
    fertilizerNote: 'Urea split 3 doses + DAP basal + Potash',
    soilTemp: '24°C – 32°C',
    stages: ['Puddled Nursery', 'Transplanting', 'Panicle Grain Fill', 'Dry Harvest'],
    bedColor: '#4c3824',
    plantColor: '#22c55e',
  },
  {
    id: 'potato',
    name: 'Potato (Kufri Jyoti)',
    emoji: '🥔',
    category: 'crop',
    bestSeason: 'Rabi',
    durationDays: 95,
    yieldPerAcreKg: 9800,
    costPerAcreInr: 42000,
    pricePerKgInr: 14,
    waterNeed: 'Moderate (Ridge Furrow)',
    fertilizerNote: 'High Potash 150:80:120 + FYM compost',
    soilTemp: '15°C – 22°C',
    stages: ['Tuber Planting', 'Earthing Up', 'Canopy Bulking', 'Skin Cure Dig'],
    bedColor: '#5b3a21',
    plantColor: '#4ade80',
  },
  {
    id: 'sugarcane',
    name: 'Sugarcane (Co-0238)',
    emoji: '🎋',
    category: 'crop',
    bestSeason: 'Year-Round',
    durationDays: 320,
    yieldPerAcreKg: 34000,
    costPerAcreInr: 58000,
    pricePerKgInr: 3.7,
    waterNeed: 'High (Drip saves 40%)',
    fertilizerNote: 'NPK 250:100:120 + Bio-Azotobacter',
    soilTemp: '26°C – 35°C',
    stages: ['Sett Furrowing', 'Tillering Phase', 'Grand Growth', 'Mill Crushing'],
    bedColor: '#5c3c22',
    plantColor: '#10b981',
  },
  {
    id: 'button-mushroom',
    name: 'Button Mushroom',
    emoji: '🍄',
    category: 'mushroom',
    bestSeason: 'Rabi',
    durationDays: 55,
    yieldPerAcreKg: 1400, // scaled for 1 compact commercial unit equivalent
    costPerAcreInr: 82000,
    pricePerKgInr: 145,
    waterNeed: 'Mist Humidity 85–90%',
    fertilizerNote: 'Pasteurized wheat-straw compost + Peat casing',
    soilTemp: '16°C – 22°C (AC)',
    stages: ['Spawn Run', 'Casing Layer', 'Pinhead Formation', 'Daily Flush Pick'],
    bedColor: '#2d241e',
    plantColor: '#f8fafc',
  },
  {
    id: 'oyster-mushroom',
    name: 'Oyster Mushroom',
    emoji: '🦪',
    category: 'mushroom',
    bestSeason: 'Year-Round',
    durationDays: 32,
    yieldPerAcreKg: 1650,
    costPerAcreInr: 54000,
    pricePerKgInr: 110,
    waterNeed: 'Fine Fogging 80–85%',
    fertilizerNote: 'Sterilized paddy/wheat straw poly bags',
    soilTemp: '20°C – 28°C',
    stages: ['Bag Spawning', 'White Mycelium', 'Cluster Pinning', '3-Flush Harvest'],
    bedColor: '#362e29',
    plantColor: '#fde68a',
  },
  {
    id: 'shiitake-mushroom',
    name: 'Shiitake Mushroom',
    emoji: '🪵',
    category: 'mushroom',
    bestSeason: 'Rabi',
    durationDays: 85,
    yieldPerAcreKg: 780,
    costPerAcreInr: 125000,
    pricePerKgInr: 420,
    waterNeed: 'Cold Shock Soak 80%',
    fertilizerNote: 'Hardwood sawdust blocks + Wheat bran',
    soilTemp: '14°C – 20°C',
    stages: ['Block Inoculation', 'Browning Phase', 'Cold Shock Flush', 'Gourmet Grade'],
    bedColor: '#3e2718',
    plantColor: '#d97706',
  },
];

// 1 Acre = 1.6 Bigha (standard northern benchmark)
export const BIGHA_PER_ACRE = 1.6;

export interface RadarTelemetry {
  label: string;
  value: string;
  percent: number;
  status: 'Optimal' | 'Monitor' | 'Ideal';
}

export const FIELD_RADAR_TELEMETRY: RadarTelemetry[] = [
  { label: 'Soil Moisture', value: '68%', percent: 68, status: 'Optimal' },
  { label: 'Soil pH Level', value: '6.8 pH', percent: 78, status: 'Ideal' },
  { label: 'Nitrogen (N)', value: '142 kg/ha', percent: 74, status: 'Optimal' },
  { label: 'Phosphorus (P)', value: '56 kg/ha', percent: 66, status: 'Monitor' },
  { label: 'Potassium (K)', value: '188 kg/ha', percent: 84, status: 'Ideal' },
  { label: 'Ambient Humidity', value: '61%', percent: 61, status: 'Optimal' },
];
