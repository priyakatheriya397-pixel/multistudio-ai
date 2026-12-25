export type UniformMode = 'regular' | 'tracksuit';

export type HouseId = 'raman' | 'tagore' | 'ashoka' | 'shivaji';

export type CameraMode = 'third_person' | 'first_person';

export type TimeOfDay = 'morning' | 'noon' | 'golden' | 'night';

export type GamePhase = 'menu' | 'playing';

export type TaskId =
  | 'assembly'
  | 'maths_class'
  | 'atl_lab'
  | 'computer_lab'
  | 'library'
  | 'canteen'
  | 'auditorium'
  | 'sports';

export interface HouseInfo {
  id: HouseId;
  name: string;
  colorName: string;
  hex: string;
  numHex: number;
  darkHex: number;
}

export const HOUSES: Record<HouseId, HouseInfo> = {
  raman: { id: 'raman', name: 'Raman House', colorName: 'Red', hex: '#c82d32', numHex: 0xc82d32, darkHex: 0x8f1e22 },
  tagore: { id: 'tagore', name: 'Tagore House', colorName: 'Blue', hex: '#1d56b5', numHex: 0x1d56b5, darkHex: 0x133878 },
  ashoka: { id: 'ashoka', name: 'Ashoka House', colorName: 'Green', hex: '#1c7d48', numHex: 0x1c7d48, darkHex: 0x125430 },
  shivaji: { id: 'shivaji', name: 'Shivaji House', colorName: 'Gold', hex: '#d49a1a', numHex: 0xd49a1a, darkHex: 0x996d0f },
};

export const HOUSE_ORDER: HouseId[] = ['raman', 'tagore', 'ashoka', 'shivaji'];

export interface CampusZone {
  id: string;
  name: string;
  shortName: string;
  wing: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  interior: boolean;
  teleportX: number;
  teleportZ: number;
  teleportYaw: number;
  description: string;
}

export const CAMPUS_ZONES: CampusZone[] = [
  {
    id: 'gate',
    name: 'Main Entrance Gate',
    shortName: 'Main Gate',
    wing: 'Gangapur Road',
    minX: -12,
    maxX: 12,
    minZ: 42,
    maxZ: 60,
    interior: false,
    teleportX: 0,
    teleportZ: 47,
    teleportYaw: Math.PI,
    description: 'Grand JPS Rudrapur Entrance Arch along Gangapur Road',
  },
  {
    id: 'courtyard',
    name: 'Central Assembly Courtyard',
    shortName: 'Courtyard',
    wing: 'Campus Center',
    minX: -27,
    maxX: 27,
    minZ: 2,
    maxZ: 42,
    interior: false,
    teleportX: 0,
    teleportZ: 28,
    teleportYaw: Math.PI,
    description: 'Flag Mast, Assembly Stage & Interlock Plaza',
  },
  {
    id: 'corridor',
    name: 'Main Academic Corridor',
    shortName: 'Corridor',
    wing: 'Senior Wing',
    minX: -48,
    maxX: 48,
    minZ: -4,
    maxZ: 2,
    interior: true,
    teleportX: 0,
    teleportZ: -1,
    teleportYaw: Math.PI,
    description: 'Sunlit connecting corridor for Classes VIII–XII & Library',
  },
  {
    id: 'class_8a',
    name: 'Class VIII-A',
    shortName: 'VIII-A',
    wing: 'Senior Wing',
    minX: -44,
    maxX: -32,
    minZ: -16,
    maxZ: -4,
    interior: true,
    teleportX: -38,
    teleportZ: -5.8,
    teleportYaw: Math.PI,
    description: 'Mathematics & Homeroom — wooden dual benches and blackboard',
  },
  {
    id: 'class_8b',
    name: 'Class VIII-B',
    shortName: 'VIII-B',
    wing: 'Senior Wing',
    minX: -32,
    maxX: -20,
    minZ: -16,
    maxZ: -4,
    interior: true,
    teleportX: -26,
    teleportZ: -5.8,
    teleportYaw: Math.PI,
    description: 'English Literature & Grammar section',
  },
  {
    id: 'class_9a',
    name: 'Class IX-A',
    shortName: 'IX-A',
    wing: 'Senior Wing',
    minX: -20,
    maxX: -8,
    minZ: -16,
    maxZ: -4,
    interior: true,
    teleportX: -14,
    teleportZ: -5.8,
    teleportYaw: Math.PI,
    description: 'Foundation Science section',
  },
  {
    id: 'class_9b',
    name: 'Class IX-B',
    shortName: 'IX-B',
    wing: 'Senior Wing',
    minX: -8,
    maxX: 4,
    minZ: -16,
    maxZ: -4,
    interior: true,
    teleportX: -2,
    teleportZ: -5.8,
    teleportYaw: Math.PI,
    description: 'Social Studies & Geography section',
  },
  {
    id: 'class_10a',
    name: 'Class X-A',
    shortName: 'X-A',
    wing: 'Senior Wing',
    minX: 4,
    maxX: 16,
    minZ: -16,
    maxZ: -4,
    interior: true,
    teleportX: 10,
    teleportZ: -5.8,
    teleportYaw: Math.PI,
    description: 'Board Preparation & Trigonometry section',
  },
  {
    id: 'class_11_12',
    name: 'Class XI & XII',
    shortName: 'XI & XII',
    wing: 'Senior Wing',
    minX: 16,
    maxX: 30,
    minZ: -16,
    maxZ: -4,
    interior: true,
    teleportX: 23,
    teleportZ: -5.8,
    teleportYaw: Math.PI,
    description: 'Senior Secondary Science & Commerce wing',
  },
  {
    id: 'library',
    name: 'Central Library',
    shortName: 'Library',
    wing: 'Senior Wing',
    minX: 30,
    maxX: 46,
    minZ: -16,
    maxZ: -4,
    interior: true,
    teleportX: 38,
    teleportZ: -5.8,
    teleportYaw: Math.PI,
    description: 'Quiet study hall, encyclopedias & book issue counter',
  },
  {
    id: 'junior_1_3',
    name: 'Junior Wing — Class I–III',
    shortName: 'Junior I–III',
    wing: 'Junior Wing',
    minX: -44,
    maxX: -30,
    minZ: 2,
    maxZ: 14,
    interior: true,
    teleportX: -31.8,
    teleportZ: 8,
    teleportYaw: -Math.PI / 2,
    description: 'Foundational classrooms with vibrant wall charts',
  },
  {
    id: 'junior_4_5',
    name: 'Junior Wing — Class IV–V',
    shortName: 'Junior IV–V',
    wing: 'Junior Wing',
    minX: -44,
    maxX: -30,
    minZ: 14,
    maxZ: 26,
    interior: true,
    teleportX: -31.8,
    teleportZ: 20,
    teleportYaw: -Math.PI / 2,
    description: 'Upper primary wing facing the assembly courtyard',
  },
  {
    id: 'atl_lab',
    name: 'ATL / Robotics & Science Lab',
    shortName: 'ATL & Sci Lab',
    wing: 'Innovation Wing',
    minX: 30,
    maxX: 44,
    minZ: 2,
    maxZ: 14,
    interior: true,
    teleportX: 31.8,
    teleportZ: 8,
    teleportYaw: Math.PI / 2,
    description: 'Atal Tinkering Lab, robotics rover track & chemistry bench',
  },
  {
    id: 'computer_lab',
    name: 'Computer Lab',
    shortName: 'Computer Lab',
    wing: 'Innovation Wing',
    minX: 30,
    maxX: 44,
    minZ: 14,
    maxZ: 26,
    interior: true,
    teleportX: 31.8,
    teleportZ: 20,
    teleportYaw: Math.PI / 2,
    description: 'Workstations for Python, Web & IT practicals',
  },
  {
    id: 'auditorium',
    name: 'School Auditorium',
    shortName: 'Auditorium',
    wing: 'West Pavilion',
    minX: -64,
    maxX: -48,
    minZ: -16,
    maxZ: 6,
    interior: true,
    teleportX: -50.2,
    teleportZ: -5,
    teleportYaw: -Math.PI / 2,
    description: 'Stage with velvet curtains, podium & tiered hall seating',
  },
  {
    id: 'canteen',
    name: 'JPS School Canteen',
    shortName: 'Canteen',
    wing: 'East Lawn',
    minX: 29,
    maxX: 47,
    minZ: 29,
    maxZ: 45,
    interior: false,
    teleportX: 38,
    teleportZ: 43,
    teleportYaw: Math.PI,
    description: 'Snacks pavilion with outdoor student picnic benches',
  },
  {
    id: 'sports_ground',
    name: 'Sports Ground & Court',
    shortName: 'Sports Ground',
    wing: 'West Field',
    minX: -65,
    maxX: -28,
    minZ: 26,
    maxZ: 51,
    interior: false,
    teleportX: -39,
    teleportZ: 42,
    teleportYaw: -Math.PI / 2,
    description: 'Football lawn, cricket pitch & basketball half-court',
  },
];

export interface SchoolTask {
  id: TaskId;
  title: string;
  location: string;
  zoneId: string;
  hint: string;
  points: number;
  x: number;
  z: number;
  radius: number;
}

export const SCHOOL_TASKS: SchoolTask[] = [
  {
    id: 'assembly',
    title: 'Morning Assembly',
    location: 'Central Courtyard',
    zoneId: 'courtyard',
    hint: 'Salute the Tricolor at the flag mast podium',
    points: 20,
    x: 0,
    z: 19,
    radius: 3.6,
  },
  {
    id: 'maths_class',
    title: 'Maths Period',
    location: 'Class VIII-A',
    zoneId: 'class_8a',
    hint: 'Solve today’s board problem in Class VIII-A',
    points: 30,
    x: -38,
    z: -12.6,
    radius: 2.8,
  },
  {
    id: 'atl_lab',
    title: 'Robotics Calibration',
    location: 'ATL & Science Lab',
    zoneId: 'atl_lab',
    hint: 'Calibrate the line-following rover at the workbench',
    points: 35,
    x: 37.5,
    z: 8,
    radius: 3.0,
  },
  {
    id: 'computer_lab',
    title: 'Python Practical',
    location: 'Computer Lab',
    zoneId: 'computer_lab',
    hint: 'Debug the loop on the Computer Lab terminal',
    points: 30,
    x: 38.5,
    z: 20,
    radius: 3.0,
  },
  {
    id: 'library',
    title: 'Borrow Reference Book',
    location: 'Central Library',
    zoneId: 'library',
    hint: 'Check out a Science book at the Library counter',
    points: 25,
    x: 38,
    z: -11.5,
    radius: 3.0,
  },
  {
    id: 'canteen',
    title: 'Recess Snack Break',
    location: 'JPS Canteen',
    zoneId: 'canteen',
    hint: 'Order hot samosa & juice at the canteen counter',
    points: 20,
    x: 38,
    z: 36.2,
    radius: 3.2,
  },
  {
    id: 'auditorium',
    title: 'Annual Day Speech',
    location: 'School Auditorium',
    zoneId: 'auditorium',
    hint: 'Rehearse your speech at the auditorium stage mic',
    points: 30,
    x: -57.5,
    z: -5,
    radius: 3.2,
  },
  {
    id: 'sports',
    title: 'Score a Football Goal',
    location: 'Sports Ground',
    zoneId: 'sports_ground',
    hint: 'Kick the football on the West Sports Ground',
    points: 35,
    x: -44,
    z: 38,
    radius: 4.5,
  },
];

export interface ActiveChallenge {
  taskId: TaskId;
  title: string;
  prompt: string;
  options: { label: string; correct: boolean; feedback: string }[];
  isAction?: boolean;
  actionLabel?: string;
}

export const TASK_CHALLENGES: Record<TaskId, ActiveChallenge> = {
  assembly: {
    taskId: 'assembly',
    title: 'Morning Assembly — Thought of the Day',
    prompt: 'The school bell rings across Gangapur Road campus. Stand at attention at the flag mast and deliver the pledge.',
    options: [],
    isAction: true,
    actionLabel: 'Salute Flag & Complete Pledge',
  },
  maths_class: {
    taskId: 'maths_class',
    title: 'Class VIII-A · Mathematics Quiz',
    prompt: 'Look at the green chalkboard: If 3x − 7 = 14, what is the value of x?',
    options: [
      { label: 'x = 5', correct: false, feedback: 'Check again: 3(5) − 7 = 8.' },
      { label: 'x = 7', correct: true, feedback: 'Spot on! 3(7) − 7 = 21 − 7 = 14.' },
      { label: 'x = 9', correct: false, feedback: 'Too high: 3(9) − 7 = 20.' },
    ],
  },
  atl_lab: {
    taskId: 'atl_lab',
    title: 'ATL / Robotics Lab · Sensor Check',
    prompt: 'Your autonomous line-following rover keeps drifting left on the black track. Which adjustment fixes it?',
    options: [
      { label: 'Calibrate IR threshold & trim left motor PWM', correct: true, feedback: 'Great engineering! The rover now hugs the center line smoothly.' },
      { label: 'Remove the ultrasonic sensor completely', correct: false, feedback: 'That disables obstacle avoidance instead of fixing steering.' },
      { label: 'Swap battery polarity on the controller', correct: false, feedback: 'Careful! Reversing polarity could damage the microcontroller.' },
    ],
  },
  computer_lab: {
    taskId: 'computer_lab',
    title: 'Computer Lab · Python Practical',
    prompt: 'What does `sum(range(1, 5))` output in Python?',
    options: [
      { label: '15', correct: false, feedback: 'Remember range(1, 5) stops before 5!' },
      { label: '10', correct: true, feedback: 'Correct! 1 + 2 + 3 + 4 = 10.' },
      { label: '14', correct: false, feedback: 'Double-check your mental addition of 1..4.' },
    ],
  },
  library: {
    taskId: 'library',
    title: 'Central Library · Book Issue',
    prompt: 'Select a book to issue for your JPS Rudrapur study log:',
    options: [
      { label: 'Concepts of Physics — H.C. Verma', correct: true, feedback: 'Issued! Return due next Friday at the counter.' },
      { label: 'Discovery of India — J. Nehru', correct: true, feedback: 'Issued! Great choice for your reading log.' },
      { label: 'Olympiad Mathematics Handbook', correct: true, feedback: 'Issued! Best of luck for the inter-school quiz.' },
    ],
  },
  canteen: {
    taskId: 'canteen',
    title: 'JPS Canteen · Recess Counter',
    prompt: 'Pick a snack to recharge your energy between periods:',
    options: [
      { label: 'Hot Samosa & Tamarind Chutney (₹15)', correct: true, feedback: 'Crisp and warm! Energy restored.' },
      { label: 'Chole Bhature Plate (₹40)', correct: true, feedback: 'Classic JPS recess favorite! Energy restored.' },
      { label: 'Grilled Sandwich & Mango Drink (₹45)', correct: true, feedback: 'Fresh and refreshing! Energy restored.' },
    ],
  },
  auditorium: {
    taskId: 'auditorium',
    title: 'School Auditorium · Annual Day Rehearsal',
    prompt: 'Step up to the podium microphone beneath the spotlights and practice your welcome address.',
    options: [],
    isAction: true,
    actionLabel: 'Deliver Welcome Address',
  },
  sports: {
    taskId: 'sports',
    title: 'Sports Period · West Field',
    prompt: 'Walk right up to the football in the center of the field and press E (or click below) to shoot toward the goal!',
    options: [],
    isAction: true,
    actionLabel: 'Kick Football Toward Goal',
  },
};

export interface SaveState {
  completedTasks: TaskId[];
  housePoints: number;
  goalsScored: number;
  uniformMode: UniformMode;
  houseId: HouseId;
  timeOfDay: TimeOfDay;
}

export interface HudSnapshot {
  phase: GamePhase;
  zoneId: string;
  zoneName: string;
  zoneWing: string;
  zoneInterior: boolean;
  clockLabel: string;
  completedTasks: TaskId[];
  totalTasks: number;
  housePoints: number;
  goalsScored: number;
  energy: number;
  uniformMode: UniformMode;
  houseId: HouseId;
  cameraMode: CameraMode;
  timeOfDay: TimeOfDay;
  muted: boolean;
  nearbyTask: SchoolTask | null;
  nearbyLabel: string | null;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  toast: string | null;
  allDone: boolean;
}

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}
