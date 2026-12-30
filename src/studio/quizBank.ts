import { safeJsonParse, sanitizeDisplayName } from './sanitize';

export type QuizCategory =
  | 'AI'
  | 'Technology'
  | 'Space'
  | 'Science'
  | 'Logic Puzzles'
  | 'Pattern Recognition'
  | 'General Knowledge';

export interface QuizQuestion {
  id: string;
  category: QuizCategory;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface HallOfFameEntry {
  id: string;
  name: string;
  score: number;
  total: number;
  date: string;
  createdAt: number;
}

const HALL_OF_FAME_KEY = 'ms_quiz_hall_of_fame_v1';

// 140 unique handcrafted MCQs & Logic Puzzles (20 per category across 7 categories)
const STATIC_QUESTION_BANK: QuizQuestion[] = [
  // ─── AI (20) ───
  { id: 'ai-01', category: 'AI', question: 'What does "LLM" stand for in modern artificial intelligence?', options: ['Large Language Model', 'Linear Logic Machine', 'Layered Learning Matrix', 'Low Latency Module'], correctIndex: 0, explanation: 'LLMs are neural networks trained on vast text datasets to understand and generate language.' },
  { id: 'ai-02', category: 'AI', question: 'Which neural network architecture powers most modern generative AI chatbots?', options: ['Transformer', 'Perceptron Only', 'Bubble Sort', 'Hash Tree'], correctIndex: 0, explanation: 'The Transformer uses self-attention to process context across long sequences efficiently.' },
  { id: 'ai-03', category: 'AI', question: 'Who proposed the famous test for machine intelligence in 1950?', options: ['Alan Turing', 'Isaac Newton', 'Ada Lovelace', 'Nikola Tesla'], correctIndex: 0, explanation: 'Alan Turing introduced the Imitation Game, now called the Turing Test.' },
  { id: 'ai-04', category: 'AI', question: 'What does "NLP" stand for in AI?', options: ['Natural Language Processing', 'Neural Link Protocol', 'Numeric Logic Path', 'Network Layer Parsing'], correctIndex: 0, explanation: 'NLP enables computers to read, interpret, and generate human language.' },
  { id: 'ai-05', category: 'AI', question: 'When an AI model memorizes training data and fails on new inputs, it is called:', options: ['Overfitting', 'Compiling', 'Tokenizing', 'Quantizing'], correctIndex: 0, explanation: 'Overfitting occurs when a model learns noise in training data instead of generalizing.' },
  { id: 'ai-06', category: 'AI', question: 'Which learning method trains an agent using rewards and penalties?', options: ['Reinforcement Learning', 'Static Indexing', 'Binary Searching', 'Manual Sorting'], correctIndex: 0, explanation: 'Reinforcement learning improves policies by maximizing cumulative rewards.' },
  { id: 'ai-07', category: 'AI', question: 'What is a "token" in a language model?', options: ['A chunk of text like a word or subword', 'A physical USB key', 'An image pixel only', 'A Wi-Fi channel'], correctIndex: 0, explanation: 'Models break text into numerical tokens before processing them.' },
  { id: 'ai-08', category: 'AI', question: 'Which technique lets an AI answer questions using retrieved external documents?', options: ['RAG (Retrieval-Augmented Generation)', 'JPEG Compression', 'Defragmentation', 'DNS Spoofing'], correctIndex: 0, explanation: 'RAG grounds model outputs in freshly fetched reference documents.' },
  { id: 'ai-09', category: 'AI', question: 'What term describes an AI confidently stating false facts?', options: ['Hallucination', 'Overclocking', 'Recursion', 'Buffering'], correctIndex: 0, explanation: 'AI hallucinations are fluent, plausible-sounding outputs that are factually wrong.' },
  { id: 'ai-10', category: 'AI', question: 'Which AI domain focuses on interpreting photos and video frames?', options: ['Computer Vision', 'Audio Mastering', 'Ledger Mining', 'Packet Routing'], correctIndex: 0, explanation: 'Computer vision extracts meaning from visual media like images and videos.' },
  { id: 'ai-11', category: 'AI', question: 'What does "GPU" stand for, widely used to accelerate AI training?', options: ['Graphics Processing Unit', 'Global Protocol Utility', 'General Packet Unit', 'Grid Power Upload'], correctIndex: 0, explanation: 'GPUs excel at the massive parallel matrix math required by deep learning.' },
  { id: 'ai-12', category: 'AI', question: 'In supervised learning, training data must include:', options: ['Input-output labeled pairs', 'Only unlabeled images', 'Random noise only', 'Audio captions only'], correctIndex: 0, explanation: 'Supervised learning maps inputs to known target labels.' },
  { id: 'ai-13', category: 'AI', question: 'Which concept adjusts how creative or deterministic an LLM output feels?', options: ['Temperature', 'Screen Gamma', 'Baud Rate', 'Subnet Mask'], correctIndex: 0, explanation: 'Lower temperature favors predictable tokens; higher temperature adds randomness.' },
  { id: 'ai-14', category: 'AI', question: 'What is "fine-tuning" in machine learning?', options: ['Adapting a pre-trained model on specialized data', 'Deleting all weights', 'Replacing the monitor', 'Formatting a hard drive'], correctIndex: 0, explanation: 'Fine-tuning specializes a general model for a narrow domain or style.' },
  { id: 'ai-15', category: 'AI', question: 'Which AI model type creates images from text by gradually removing noise?', options: ['Diffusion Model', 'Trie Tree', 'Bubble Filter', 'SMTP Relay'], correctIndex: 0, explanation: 'Diffusion models iteratively denoise random static guided by a text prompt.' },
  { id: 'ai-16', category: 'AI', question: 'What does the "attention" mechanism help a Transformer do?', options: ['Weigh relevance between words in a sequence', 'Cool down the CPU fan', 'Compress ZIP files', 'Encrypt browser cookies'], correctIndex: 0, explanation: 'Self-attention connects related words regardless of distance in the sentence.' },
  { id: 'ai-17', category: 'AI', question: 'What is a "multimodal" AI model capable of handling?', options: ['Multiple data types like text, image, and audio', 'Only integers', 'Only monochrome PDFs', 'Only email headers'], correctIndex: 0, explanation: 'Multimodal models process and relate text, images, audio, and video together.' },
  { id: 'ai-18', category: 'AI', question: 'Which algorithm is commonly used to optimize neural network weights?', options: ['Gradient Descent', 'Bubble Sort', 'Depth-First Search', 'Huffman Coding'], correctIndex: 0, explanation: 'Gradient descent steps weights downhill to minimize prediction loss.' },
  { id: 'ai-19', category: 'AI', question: 'What is the practice of crafting effective instructions for an AI called?', options: ['Prompt Engineering', 'Cable Crimping', 'Sector Mapping', 'Clock Gating'], correctIndex: 0, explanation: 'Prompt engineering shapes clarity, context, and constraints for reliable AI results.' },
  { id: 'ai-20', category: 'AI', question: 'What is "clustering" in unsupervised learning?', options: ['Grouping similar items without preset labels', 'Deleting duplicate folders', 'Drawing 3D shadows', 'Scheduling cron jobs'], correctIndex: 0, explanation: 'Clustering discovers natural groupings in unlabeled datasets.' },

  // ─── Technology (20) ───
  { id: 'tech-01', category: 'Technology', question: 'What does "HTML" stand for?', options: ['HyperText Markup Language', 'High Transfer Machine Link', 'Hybrid Text Media Layer', 'Host Terminal Meta Log'], correctIndex: 0, explanation: 'HTML defines the structure and elements of web pages.' },
  { id: 'tech-02', category: 'Technology', question: 'Which protocol secures web traffic with encryption?', options: ['HTTPS', 'HTTP', 'FTP', 'Telnet'], correctIndex: 0, explanation: 'HTTPS wraps HTTP in TLS encryption to protect data in transit.' },
  { id: 'tech-03', category: 'Technology', question: 'Which data structure follows the LIFO (Last In, First Out) principle?', options: ['Stack', 'Queue', 'Graph', 'Heap Map'], correctIndex: 0, explanation: 'A stack pushes and pops items from the same top end.' },
  { id: 'tech-04', category: 'Technology', question: 'What does "CSS" primarily control on a website?', options: ['Visual layout, colors, and styling', 'Database replication', 'DNS lookup routing', 'Kernel scheduling'], correctIndex: 0, explanation: 'Cascading Style Sheets control presentation and responsive design.' },
  { id: 'tech-05', category: 'Technology', question: 'How many bits are in one byte?', options: ['8', '4', '16', '32'], correctIndex: 0, explanation: 'One standard byte equals 8 binary bits.' },
  { id: 'tech-06', category: 'Technology', question: 'Which version control system is used by the vast majority of developers worldwide?', options: ['Git', 'Paint', 'CSV', 'PDF'], correctIndex: 0, explanation: 'Git tracks source code history and enables collaborative branching.' },
  { id: 'tech-07', category: 'Technology', question: 'What does "API" stand for?', options: ['Application Programming Interface', 'Automated Packet Index', 'Active Port Installer', 'Array Pointer Integration'], correctIndex: 0, explanation: 'APIs let different software systems communicate cleanly.' },
  { id: 'tech-08', category: 'Technology', question: 'Which HTTP status code means "Not Found"?', options: ['404', '200', '301', '500'], correctIndex: 0, explanation: 'Status 404 indicates the requested resource could not be located.' },
  { id: 'tech-09', category: 'Technology', question: 'What is "RAM" in a computer?', options: ['Fast temporary working memory', 'Long-term magnetic backup', 'Optical laser reader', 'Power surge protector'], correctIndex: 0, explanation: 'Random Access Memory holds active programs and data while powered on.' },
  { id: 'tech-10', category: 'Technology', question: 'Which language runs natively inside every modern web browser?', options: ['JavaScript', 'COBOL', 'Assembly', 'Fortran'], correctIndex: 0, explanation: 'JavaScript powers interactivity across all standard web browsers.' },
  { id: 'tech-11', category: 'Technology', question: 'What does "DNS" translate into IP addresses?', options: ['Human-readable domain names', 'JPEG dimensions', 'Battery percentages', 'Font weights'], correctIndex: 0, explanation: 'The Domain Name System resolves names like example.com to IP addresses.' },
  { id: 'tech-12', category: 'Technology', question: 'Which data structure follows the FIFO (First In, First Out) rule?', options: ['Queue', 'Stack', 'Binary Tree', 'Set'], correctIndex: 0, explanation: 'A queue serves the earliest-added element first, like a ticket line.' },
  { id: 'tech-13', category: 'Technology', question: 'What does "SQL" stand for?', options: ['Structured Query Language', 'Secure Quick Link', 'Simple Queue Logic', 'System Quality Log'], correctIndex: 0, explanation: 'SQL queries and manipulates relational databases.' },
  { id: 'tech-14', category: 'Technology', question: 'Which open-source OS kernel was created by Linus Torvalds in 1991?', options: ['Linux', 'Solaris', 'PalmOS', 'Symbian'], correctIndex: 0, explanation: 'Linux powers servers, Android devices, supercomputers, and cloud infrastructure.' },
  { id: 'tech-15', category: 'Technology', question: 'What does "PWA" stand for in web engineering?', options: ['Progressive Web App', 'Private Wire Access', 'Parallel Window Array', 'Public Web Archive'], correctIndex: 0, explanation: 'PWAs deliver app-like installability and offline support using web tech.' },
  { id: 'tech-16', category: 'Technology', question: 'Which image format supports lossless compression and transparency on the web?', options: ['PNG', 'JPEG', 'BMP', 'TIFF Raw Only'], correctIndex: 0, explanation: 'PNG preserves crisp edges and alpha-channel transparency.' },
  { id: 'tech-17', category: 'Technology', question: 'Which complexity represents binary search on a sorted array of size n?', options: ['O(log n)', 'O(n²)', 'O(n³)', 'O(2ⁿ)'], correctIndex: 0, explanation: 'Binary search halves the search range every step.' },
  { id: 'tech-18', category: 'Technology', question: 'What does "SSD" stand for?', options: ['Solid State Drive', 'Serial System Disk', 'Static Signal Driver', 'Smart Storage Daemon'], correctIndex: 0, explanation: 'SSDs store data on flash memory with no moving parts.' },
  { id: 'tech-19', category: 'Technology', question: 'Which status code signals a successful HTTP GET request?', options: ['200 OK', '401 Unauthorized', '403 Forbidden', '503 Unavailable'], correctIndex: 0, explanation: 'HTTP 200 means the server fulfilled the request cleanly.' },
  { id: 'tech-20', category: 'Technology', question: 'Which format is most widely used for lightweight web API data exchange?', options: ['JSON', 'WAV', 'EPS', 'RTF'], correctIndex: 0, explanation: 'JavaScript Object Notation is concise, structured, and universally supported.' },

  // ─── Space (20) ───
  { id: 'sp-01', category: 'Space', question: 'Which planet is known as the Red Planet?', options: ['Mars', 'Venus', 'Mercury', 'Jupiter'], correctIndex: 0, explanation: 'Iron oxide dust on Mars gives it a reddish appearance.' },
  { id: 'sp-02', category: 'Space', question: 'What is the largest planet in our Solar System?', options: ['Jupiter', 'Saturn', 'Neptune', 'Earth'], correctIndex: 0, explanation: 'Jupiter is a gas giant more massive than all other planets combined.' },
  { id: 'sp-03', category: 'Space', question: 'Which galaxy is home to Earth?', options: ['Milky Way', 'Andromeda', 'Whirlpool', 'Sombrero'], correctIndex: 0, explanation: 'Our Solar System orbits inside a spiral arm of the Milky Way.' },
  { id: 'sp-04', category: 'Space', question: 'Which telescope succeeded Hubble for deep infrared space imaging?', options: ['James Webb Space Telescope', 'Kepler-9', 'Galileo Tube', 'Apollo Scope'], correctIndex: 0, explanation: 'JWST observes distant early galaxies and exoplanet atmospheres in infrared.' },
  { id: 'sp-05', category: 'Space', question: 'Which planet has the hottest average surface temperature?', options: ['Venus', 'Mercury', 'Mars', 'Uranus'], correctIndex: 0, explanation: 'Venus traps heat through a runaway CO₂ greenhouse atmosphere.' },
  { id: 'sp-06', category: 'Space', question: 'Approximately how long does sunlight take to reach Earth?', options: ['8 minutes 20 seconds', '2 seconds', '45 minutes', '3 hours'], correctIndex: 0, explanation: 'Light travels 150 million km from the Sun to Earth in ~8.3 minutes.' },
  { id: 'sp-07', category: 'Space', question: 'Which moon of Saturn has a thick nitrogen atmosphere and liquid methane lakes?', options: ['Titan', 'Europa', 'Phobos', 'Triton'], correctIndex: 0, explanation: 'Titan is the only moon known to have a dense atmosphere.' },
  { id: 'sp-08', category: 'Space', question: 'Who was the first human to walk on the Moon?', options: ['Neil Armstrong', 'Yuri Gagarin', 'Buzz Aldrin', 'John Glenn'], correctIndex: 0, explanation: 'Neil Armstrong stepped onto the Moon on July 20, 1969.' },
  { id: 'sp-09', category: 'Space', question: 'What is the boundary around a black hole beyond which nothing can escape?', options: ['Event Horizon', 'Asteroid Belt', 'Corona Ring', 'Roche Limit'], correctIndex: 0, explanation: 'At the event horizon, escape velocity exceeds the speed of light.' },
  { id: 'sp-10', category: 'Space', question: 'Which space agency launched the Chandrayaan-3 lunar south-pole mission?', options: ['ISRO', 'ESA', 'JAXA', 'CNSA'], correctIndex: 0, explanation: 'India’s ISRO softly landed Vikram near the Moon’s south pole in 2023.' },
  { id: 'sp-11', category: 'Space', question: 'Which planet rotates nearly sideways on its axis (~98° tilt)?', options: ['Uranus', 'Saturn', 'Mars', 'Venus'], correctIndex: 0, explanation: 'Uranus practically rolls along its orbital path around the Sun.' },
  { id: 'sp-12', category: 'Space', question: 'What is the closest star system to our Sun?', options: ['Alpha Centauri', 'Betelgeuse', 'Sirius', 'Vega'], correctIndex: 0, explanation: 'Proxima Centauri in Alpha Centauri lies about 4.24 light-years away.' },
  { id: 'sp-13', category: 'Space', question: 'What is a "light-year" a measure of?', options: ['Distance', 'Time', 'Brightness', 'Mass'], correctIndex: 0, explanation: 'A light-year is the distance light travels in one Earth year.' },
  { id: 'sp-14', category: 'Space', question: 'Which planet displays the famous Great Red Spot storm?', options: ['Jupiter', 'Neptune', 'Venus', 'Mercury'], correctIndex: 0, explanation: 'Jupiter’s Great Red Spot is a giant anticyclonic storm larger than Earth.' },
  { id: 'sp-15', category: 'Space', question: 'What force primarily keeps planets in orbit around the Sun?', options: ['Gravity', 'Magnetism', 'Friction', 'Buoyancy'], correctIndex: 0, explanation: 'Mutual gravitational attraction bends planets into elliptical orbits.' },
  { id: 'sp-16', category: 'Space', question: 'Who was the first human to travel into outer space?', options: ['Yuri Gagarin', 'Neil Armstrong', 'Alan Shepard', 'Valentina Tereshkova'], correctIndex: 0, explanation: 'Yuri Gagarin orbited Earth aboard Vostok 1 in April 1961.' },
  { id: 'sp-17', category: 'Space', question: 'Which dwarf planet lies in the Kuiper Belt and has a heart-shaped nitrogen plain?', options: ['Pluto', 'Ceres', 'Ganymede', 'Io'], correctIndex: 0, explanation: 'Tombaugh Regio is Pluto’s iconic pale heart-shaped basin.' },
  { id: 'sp-18', category: 'Space', question: 'What powers the Sun’s immense energy output?', options: ['Nuclear fusion of hydrogen into helium', 'Burning coal', 'Tidal friction', 'Solar wind'], correctIndex: 0, explanation: 'Core fusion converts tiny amounts of mass into tremendous radiant energy.' },
  { id: 'sp-19', category: 'Space', question: 'Which icy moon of Jupiter is strongly suspected to harbor a global subsurface ocean?', options: ['Europa', 'Deimos', 'Charon', 'Mimas'], correctIndex: 0, explanation: 'Tidal heating keeps water liquid beneath Europa’s cracked ice shell.' },
  { id: 'sp-20', category: 'Space', question: 'Which mission sent the Voyager 1 probe beyond the heliosphere into interstellar space?', options: ['NASA Voyager Program', 'Apollo 11', 'Skylab', 'Gemini 4'], correctIndex: 0, explanation: 'Launched in 1977, Voyager 1 is the farthest human-made object from Earth.' },

  // ─── Science (20) ───
  { id: 'sci-01', category: 'Science', question: 'What is the chemical symbol for Gold?', options: ['Au', 'Ag', 'Gd', 'Go'], correctIndex: 0, explanation: 'Au comes from the Latin word "aurum" meaning shining dawn.' },
  { id: 'sci-02', category: 'Science', question: 'Which gas makes up roughly 78% of Earth’s atmosphere?', options: ['Nitrogen', 'Oxygen', 'Carbon Dioxide', 'Argon'], correctIndex: 0, explanation: 'Nitrogen accounts for ~78% while oxygen makes up ~21%.' },
  { id: 'sci-03', category: 'Science', question: 'What is the powerhouse organelle of a eukaryotic cell?', options: ['Mitochondria', 'Ribosome', 'Vacuole', 'Lysosome'], correctIndex: 0, explanation: 'Mitochondria generate ATP chemical energy for cellular processes.' },
  { id: 'sci-04', category: 'Science', question: 'What is the speed of light in a vacuum (approx.)?', options: ['300,000 km/s', '30,000 km/s', '3,000 km/s', '150,000 km/h'], correctIndex: 0, explanation: 'Exact value is 299,792,458 meters per second.' },
  { id: 'sci-05', category: 'Science', question: 'Which blood type is considered the universal red-cell donor?', options: ['O Negative', 'AB Positive', 'A Positive', 'B Negative'], correctIndex: 0, explanation: 'O negative lacks A, B, and Rh antigens.' },
  { id: 'sci-06', category: 'Science', question: 'What is the pH of pure water at 25°C?', options: ['7', '1', '10', '14'], correctIndex: 0, explanation: 'pH 7 is strictly neutral between acidic and alkaline.' },
  { id: 'sci-07', category: 'Science', question: 'Which scientist formulated the three laws of motion?', options: ['Isaac Newton', 'Albert Einstein', 'Niels Bohr', 'Michael Faraday'], correctIndex: 0, explanation: 'Newton published the laws of motion in Principia Mathematica (1687).' },
  { id: 'sci-08', category: 'Science', question: 'What molecule carries genetic instructions in living organisms?', options: ['DNA', 'ATP', 'NaCl', 'CO₂'], correctIndex: 0, explanation: 'Deoxyribonucleic acid encodes hereditary instructions.' },
  { id: 'sci-09', category: 'Science', question: 'Which element has atomic number 1?', options: ['Hydrogen', 'Helium', 'Carbon', 'Oxygen'], correctIndex: 0, explanation: 'Hydrogen contains a single proton in its nucleus.' },
  { id: 'sci-10', category: 'Science', question: 'Which phenomenon bends light when it passes from air into water?', options: ['Refraction', 'Diffraction Only', 'Sublimation', 'Conduction'], correctIndex: 0, explanation: 'Refraction happens because light changes speed across different media.' },
  { id: 'sci-11', category: 'Science', question: 'What is the hardest naturally occurring mineral on the Mohs scale?', options: ['Diamond', 'Quartz', 'Topaz', 'Granite'], correctIndex: 0, explanation: 'Diamond rates 10 on the Mohs mineral hardness scale.' },
  { id: 'sci-12', category: 'Science', question: 'Which organ in the human body produces insulin?', options: ['Pancreas', 'Liver', 'Kidney', 'Spleen'], correctIndex: 0, explanation: 'Beta cells in the pancreas regulate blood sugar with insulin.' },
  { id: 'sci-13', category: 'Science', question: 'What unit measures electrical resistance?', options: ['Ohm', 'Volt', 'Watt', 'Hertz'], correctIndex: 0, explanation: 'Resistance equals voltage divided by current (Ohms).' },
  { id: 'sci-14', category: 'Science', question: 'Plants absorb which gas during photosynthesis to produce glucose?', options: ['Carbon Dioxide', 'Helium', 'Nitrogen', 'Methane'], correctIndex: 0, explanation: 'Chlorophyll uses sunlight to turn CO₂ and water into sugar and oxygen.' },
  { id: 'sci-15', category: 'Science', question: 'Which part of the atom carries a negative electric charge?', options: ['Electron', 'Proton', 'Neutron', 'Positron'], correctIndex: 0, explanation: 'Electrons orbit the nucleus carrying negative elementary charge.' },
  { id: 'sci-16', category: 'Science', question: 'What is absolute zero approximately in Celsius?', options: ['-273.15 °C', '-100 °C', '-50 °C', '0 °C'], correctIndex: 0, explanation: 'Absolute zero (0 Kelvin) equals -273.15 °C.' },
  { id: 'sci-17', category: 'Science', question: 'Which metal is liquid at standard room temperature?', options: ['Mercury', 'Copper', 'Aluminum', 'Iron'], correctIndex: 0, explanation: 'Mercury melts at -38.8 °C, staying liquid at room temperature.' },
  { id: 'sci-18', category: 'Science', question: 'Which vitamin is synthesized in human skin using sunlight?', options: ['Vitamin D', 'Vitamin C', 'Vitamin B12', 'Vitamin K'], correctIndex: 0, explanation: 'UVB rays trigger Vitamin D3 synthesis in the skin.' },
  { id: 'sci-19', category: 'Science', question: 'Sound cannot travel through which medium?', options: ['A perfect vacuum', 'Water', 'Steel', 'Air'], correctIndex: 0, explanation: 'Sound requires particles to propagate pressure waves.' },
  { id: 'sci-20', category: 'Science', question: 'Which force opposes motion between two touching surfaces?', options: ['Friction', 'Gravity', 'Inertia', 'Lift'], correctIndex: 0, explanation: 'Friction resists sliding contact and converts motion into heat.' },

  // ─── Logic Puzzles (20) ───
  { id: 'log-01', category: 'Logic Puzzles', question: 'A bat and a ball cost $1.10 together. The bat costs $1.00 more than the ball. How much is the ball?', options: ['$0.05', '$0.10', '$0.15', '$0.50'], correctIndex: 0, explanation: 'Ball = $0.05, Bat = $1.05, Total = $1.10.' },
  { id: 'log-02', category: 'Logic Puzzles', question: 'If 5 machines take 5 minutes to make 5 widgets, how long do 100 machines take to make 100 widgets?', options: ['5 minutes', '100 minutes', '20 minutes', '50 minutes'], correctIndex: 0, explanation: 'Each machine makes 1 widget every 5 minutes in parallel.' },
  { id: 'log-03', category: 'Logic Puzzles', question: 'You pass the person in 2nd place during a race. What place are you in now?', options: ['2nd place', '1st place', '3rd place', 'Last place'], correctIndex: 0, explanation: 'Overtaking 2nd place puts you in their position: 2nd.' },
  { id: 'log-04', category: 'Logic Puzzles', question: 'All roses are flowers. Some flowers fade quickly. Therefore:', options: ['We cannot be certain any rose fades quickly', 'All roses fade quickly', 'No roses are flowers', 'Every flower is a rose'], correctIndex: 0, explanation: 'The fading flowers might be entirely non-rose flowers.' },
  { id: 'log-05', category: 'Logic Puzzles', question: 'Which month has 28 days?', options: ['All 12 months', 'Only February', 'Only January', 'Only leap years'], correctIndex: 0, explanation: 'Every calendar month has at least 28 days.' },
  { id: 'log-06', category: 'Logic Puzzles', question: 'A lily pad patch doubles in size every day. If it fills a lake in 48 days, when is it half full?', options: ['Day 47', 'Day 24', 'Day 46', 'Day 36'], correctIndex: 0, explanation: 'Doubling once from half full reaches full on Day 48, so half full is Day 47.' },
  { id: 'log-07', category: 'Logic Puzzles', question: 'A farmer has 17 sheep. All but 9 run away. How many sheep remain?', options: ['9', '8', '17', '0'], correctIndex: 0, explanation: '"All but 9" means 9 stayed.' },
  { id: 'log-08', category: 'Logic Puzzles', question: 'If today is Wednesday, what day will it be 10 days from now?', options: ['Saturday', 'Friday', 'Sunday', 'Monday'], correctIndex: 0, explanation: '10 mod 7 = 3 days after Wednesday → Saturday.' },
  { id: 'log-09', category: 'Logic Puzzles', question: 'What is the angle between clock hands at exactly 3:00?', options: ['90°', '60°', '120°', '45°'], correctIndex: 0, explanation: 'At 3:00, minute hand is at 12 and hour hand is at 3 → quarter circle (90°).' },
  { id: 'log-10', category: 'Logic Puzzles', question: 'Mary’s father has 5 daughters: Nana, Nene, Nini, Nono, and ___?', options: ['Mary', 'Nunu', 'Nina', 'Nora'], correctIndex: 0, explanation: 'The riddle opens with "Mary’s father".' },
  { id: 'log-11', category: 'Logic Puzzles', question: 'If A is taller than B, and B is taller than C, who is the shortest?', options: ['C', 'A', 'B', 'Cannot tell'], correctIndex: 0, explanation: 'Ordering is A > B > C, so C is shortest.' },
  { id: 'log-12', category: 'Logic Puzzles', question: 'Divide 30 by half (0.5) and add 10. What do you get?', options: ['70', '25', '40', '55'], correctIndex: 0, explanation: '30 ÷ 0.5 = 60, then 60 + 10 = 70.' },
  { id: 'log-13', category: 'Logic Puzzles', question: 'A rooster lays an egg on a slanted roof. Which way does it roll?', options: ['Roosters do not lay eggs', 'Left', 'Right', 'Straight down'], correctIndex: 0, explanation: 'Only hens lay eggs.' },
  { id: 'log-14', category: 'Logic Puzzles', question: 'Two coins add up to 30 cents, and one of them is NOT a nickel. What are the coins?', options: ['Quarter (25¢) and Nickel (5¢)', 'Two dimes and two nickels', 'Three dimes', 'Half dollar'], correctIndex: 0, explanation: 'One isn’t a nickel (the quarter); the OTHER one is a nickel.' },
  { id: 'log-15', category: 'Logic Puzzles', question: 'What comes once in a minute, twice in a moment, and never in a thousand years?', options: ['The letter M', 'A clock', 'Moonlight', 'Echo'], correctIndex: 0, explanation: 'Count the letter "M" in each phrase.' },
  { id: 'log-16', category: 'Logic Puzzles', question: 'If there are 3 apples and you take away 2, how many apples do YOU have?', options: ['2', '1', '3', '0'], correctIndex: 0, explanation: 'You took 2 apples, so you personally hold 2.' },
  { id: 'log-17', category: 'Logic Puzzles', question: 'What weighs more: a kilogram of steel or a kilogram of feathers?', options: ['Both weigh the same', 'Steel', 'Feathers', 'Depends on color'], correctIndex: 0, explanation: 'One kilogram equals one kilogram regardless of density.' },
  { id: 'log-18', category: 'Logic Puzzles', question: 'Before Mt. Everest was discovered, what was the tallest mountain on Earth?', options: ['Mt. Everest', 'K2', 'Kilimanjaro', 'Fuji'], correctIndex: 0, explanation: 'Everest was still the tallest even before humans charted it.' },
  { id: 'log-19', category: 'Logic Puzzles', question: 'A doctor gives you 3 pills and says take one every half hour. How long do they last?', options: ['1 hour', '1.5 hours', '3 hours', '30 minutes'], correctIndex: 0, explanation: 'Take at 0:00, 0:30, and 1:00 → 1 hour total.' },
  { id: 'log-20', category: 'Logic Puzzles', question: 'I have cities but no houses, mountains but no trees, and water but no fish. What am I?', options: ['A map', 'A mirage', 'A cloud', 'A shadow'], correctIndex: 0, explanation: 'A map symbolically shows geography without physical objects.' },

  // ─── Pattern Recognition (20) ───
  { id: 'pat-01', category: 'Pattern Recognition', question: 'Complete the sequence: 2, 4, 8, 16, ___', options: ['32', '24', '28', '30'], correctIndex: 0, explanation: 'Each term doubles the previous number.' },
  { id: 'pat-02', category: 'Pattern Recognition', question: 'Complete the Fibonacci sequence: 1, 1, 2, 3, 5, 8, ___', options: ['13', '11', '12', '14'], correctIndex: 0, explanation: 'Each number is the sum of the two before it (5 + 8 = 13).' },
  { id: 'pat-03', category: 'Pattern Recognition', question: 'What comes next: 1, 4, 9, 16, 25, ___', options: ['36', '30', '35', '49'], correctIndex: 0, explanation: 'Perfect squares: 1², 2², 3², 4², 5², 6² = 36.' },
  { id: 'pat-04', category: 'Pattern Recognition', question: 'Find the next letter: A, C, E, G, I, ___', options: ['K', 'J', 'L', 'M'], correctIndex: 0, explanation: 'Every second letter of the alphabet (+2 step).' },
  { id: 'pat-05', category: 'Pattern Recognition', question: 'Find the missing number: 3, 6, 12, 24, ___, 96', options: ['48', '36', '60', '72'], correctIndex: 0, explanation: 'Multiply by 2 each step: 24 × 2 = 48.' },
  { id: 'pat-06', category: 'Pattern Recognition', question: 'Complete the series: 100, 90, 81, 73, 66, ___', options: ['60', '59', '61', '58'], correctIndex: 0, explanation: 'Differences shrink: -10, -9, -8, -7, -6 → 60.' },
  { id: 'pat-07', category: 'Pattern Recognition', question: 'What number completes: 2, 3, 5, 7, 11, 13, ___', options: ['17', '15', '16', '19'], correctIndex: 0, explanation: 'Consecutive prime numbers.' },
  { id: 'pat-08', category: 'Pattern Recognition', question: 'Next in series: Z, X, V, T, R, ___', options: ['P', 'Q', 'O', 'S'], correctIndex: 0, explanation: 'Moves backward skipping one letter each time (-2).' },
  { id: 'pat-09', category: 'Pattern Recognition', question: 'Which number is the odd one out: 4, 9, 16, 20, 25?', options: ['20', '9', '16', '25'], correctIndex: 0, explanation: '20 is not a perfect square.' },
  { id: 'pat-10', category: 'Pattern Recognition', question: 'Complete the cube series: 1, 8, 27, 64, ___', options: ['125', '100', '96', '144'], correctIndex: 0, explanation: 'Cubes of integers: 1³, 2³, 3³, 4³, 5³ = 125.' },
  { id: 'pat-11', category: 'Pattern Recognition', question: 'If CAT = 3120 (position numbers), what does DOG equal?', options: ['4157', '4147', '4168', '3157'], correctIndex: 0, explanation: 'D=4, O=15, G=7 → 4157.' },
  { id: 'pat-12', category: 'Pattern Recognition', question: 'Next in pattern: J, F, M, A, M, J, ___', options: ['J', 'A', 'S', 'O'], correctIndex: 0, explanation: 'First letters of calendar months: Jan through July (J).' },
  { id: 'pat-13', category: 'Pattern Recognition', question: 'Complete: 5, 10, 20, 35, 55, ___', options: ['80', '75', '85', '70'], correctIndex: 0, explanation: 'Differences grow by 5: +5, +10, +15, +20, +25 → 80.' },
  { id: 'pat-14', category: 'Pattern Recognition', question: 'Find the odd letter pair: AB, CD, EF, GH, IK', options: ['IK', 'AB', 'EF', 'GH'], correctIndex: 0, explanation: 'All others are consecutive letters; IK skips J.' },
  { id: 'pat-15', category: 'Pattern Recognition', question: 'Complete: 81, 27, 9, 3, ___', options: ['1', '0', '2', '1/3'], correctIndex: 0, explanation: 'Each term divides by 3.' },
  { id: 'pat-16', category: 'Pattern Recognition', question: 'Complete: O, T, T, F, F, S, S, ___', options: ['E', 'N', 'T', 'S'], correctIndex: 0, explanation: 'First letters of One, Two, Three, Four, Five, Six, Seven, Eight.' },
  { id: 'pat-17', category: 'Pattern Recognition', question: 'Next number: 1, 3, 6, 10, 15, ___', options: ['21', '20', '18', '24'], correctIndex: 0, explanation: 'Triangular numbers (+2, +3, +4, +5, +6).' },
  { id: 'pat-18', category: 'Pattern Recognition', question: 'Complete: 2, 6, 12, 20, 30, ___', options: ['42', '38', '40', '44'], correctIndex: 0, explanation: 'Formula n×(n+1): 6×7 = 42.' },
  { id: 'pat-19', category: 'Pattern Recognition', question: 'Find the missing value: 7, 14, 17, 34, 37, ___', options: ['74', '40', '71', '70'], correctIndex: 0, explanation: 'Alternates ×2, +3 → 37 × 2 = 74.' },
  { id: 'pat-20', category: 'Pattern Recognition', question: 'What is binary 1010 in decimal?', options: ['10', '8', '12', '6'], correctIndex: 0, explanation: '8 + 0 + 2 + 0 = 10.' },

  // ─── General Knowledge (20) ───
  { id: 'gk-01', category: 'General Knowledge', question: 'Which is the largest ocean on Earth?', options: ['Pacific Ocean', 'Atlantic Ocean', 'Indian Ocean', 'Arctic Ocean'], correctIndex: 0, explanation: 'The Pacific covers over 30% of Earth’s surface.' },
  { id: 'gk-02', category: 'General Knowledge', question: 'Which country is known as the Land of the Rising Sun?', options: ['Japan', 'Norway', 'Egypt', 'Peru'], correctIndex: 0, explanation: 'Japan’s name literally translates to "sun origin".' },
  { id: 'gk-03', category: 'General Knowledge', question: 'Who painted the Mona Lisa?', options: ['Leonardo da Vinci', 'Pablo Picasso', 'Vincent van Gogh', 'Michelangelo'], correctIndex: 0, explanation: 'Painted by Leonardo da Vinci in the early 16th century.' },
  { id: 'gk-04', category: 'General Knowledge', question: 'Which river is historically regarded as the longest in South America?', options: ['Amazon River', 'Danube', 'Volga', 'Thames'], correctIndex: 0, explanation: 'The Amazon also carries the largest water discharge of any river.' },
  { id: 'gk-05', category: 'General Knowledge', question: 'What is the capital city of Australia?', options: ['Canberra', 'Sydney', 'Melbourne', 'Brisbane'], correctIndex: 0, explanation: 'Canberra was purpose-built as Australia’s federal capital.' },
  { id: 'gk-06', category: 'General Knowledge', question: 'How many continents are there on Earth?', options: ['7', '5', '6', '8'], correctIndex: 0, explanation: 'Asia, Africa, North America, South America, Antarctica, Europe, Australia.' },
  { id: 'gk-07', category: 'General Knowledge', question: 'Which monument in Agra is one of the New 7 Wonders of the World?', options: ['Taj Mahal', 'Colosseum', 'Petra', 'Machu Picchu'], correctIndex: 0, explanation: 'The marble mausoleum stands on the Yamuna river bank.' },
  { id: 'gk-08', category: 'General Knowledge', question: 'Who wrote the classic play "Romeo and Juliet"?', options: ['William Shakespeare', 'Charles Dickens', 'Mark Twain', 'Jane Austen'], correctIndex: 0, explanation: 'William Shakespeare wrote it in the late 1590s.' },
  { id: 'gk-09', category: 'General Knowledge', question: 'What is the smallest independent country in the world by area?', options: ['Vatican City', 'Monaco', 'Malta', 'San Marino'], correctIndex: 0, explanation: 'Vatican City spans roughly 0.44 sq km inside Rome.' },
  { id: 'gk-10', category: 'General Knowledge', question: 'Which currency is used in the United Kingdom?', options: ['Pound Sterling', 'Euro', 'Dollar', 'Yen'], correctIndex: 0, explanation: 'The British Pound (£ / GBP) is the official UK currency.' },
  { id: 'gk-11', category: 'General Knowledge', question: 'Which ancient wonder stood in Giza, Egypt?', options: ['Great Pyramid of Giza', 'Hanging Gardens', 'Lighthouse of Rhodes', 'Colossus'], correctIndex: 0, explanation: 'It is the oldest and only surviving original wonder.' },
  { id: 'gk-12', category: 'General Knowledge', question: 'Which continent has zero permanent human settlements?', options: ['Antarctica', 'Europe', 'Africa', 'South America'], correctIndex: 0, explanation: 'Only rotating research stations operate in Antarctica.' },
  { id: 'gk-13', category: 'General Knowledge', question: 'What is the national animal of India?', options: ['Bengal Tiger', 'Asian Lion', 'Peacock', 'Snow Leopard'], correctIndex: 0, explanation: 'The Royal Bengal Tiger was adopted as the national animal in 1973.' },
  { id: 'gk-14', category: 'General Knowledge', question: 'Which instrument measures atmospheric pressure?', options: ['Barometer', 'Thermometer', 'Ammeter', 'Odometer'], correctIndex: 0, explanation: 'Barometers help meteorologists forecast storms and weather shifts.' },
  { id: 'gk-15', category: 'General Knowledge', question: 'Which desert is the largest hot desert in the world?', options: ['Sahara Desert', 'Gobi Desert', 'Thar Desert', 'Mojave Desert'], correctIndex: 0, explanation: 'The Sahara spans most of Northern Africa.' },
  { id: 'gk-16', category: 'General Knowledge', question: 'How many players are on a standard cricket team on the field?', options: ['11', '9', '10', '12'], correctIndex: 0, explanation: 'Each cricket side fields 11 players.' },
  { id: 'gk-17', category: 'General Knowledge', question: 'In which city is the Eiffel Tower located?', options: ['Paris', 'Rome', 'Berlin', 'Madrid'], correctIndex: 0, explanation: 'Built for the 1889 World’s Fair in Paris, France.' },
  { id: 'gk-18', category: 'General Knowledge', question: 'Which gas is essential for human respiration?', options: ['Oxygen', 'Nitrogen', 'Neon', 'Hydrogen'], correctIndex: 0, explanation: 'Our cells rely on oxygen to release energy from nutrients.' },
  { id: 'gk-19', category: 'General Knowledge', question: 'Who invented the telephone (patented 1876)?', options: ['Alexander Graham Bell', 'Thomas Edison', 'Guglielmo Marconi', 'James Watt'], correctIndex: 0, explanation: 'Bell received the first U.S. patent for the practical telephone.' },
  { id: 'gk-20', category: 'General Knowledge', question: 'How many degrees are inside any triangle on a flat plane?', options: ['180°', '90°', '270°', '360°'], correctIndex: 0, explanation: 'Interior angles of a Euclidean triangle always sum to 180°.' },
];

/** Deterministic seeded PRNG (Mulberry32) so daily quizzes refresh cleanly every calendar day. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffleWithRng<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Generates 24 fresh daily procedural logic & pattern puzzles seeded by calendar date. */
function generateDailyProceduralPuzzles(dateKey: string): QuizQuestion[] {
  const rng = mulberry32(hashString(`daily-puzzles-${dateKey}`));
  const generated: QuizQuestion[] = [];

  // 8 Arithmetic Progression Puzzles
  for (let i = 0; i < 8; i++) {
    const start = 2 + Math.floor(rng() * 14);
    const step = 3 + Math.floor(rng() * 9);
    const seq = [start, start + step, start + step * 2, start + step * 3];
    const ans = start + step * 4;
    const rawOpts = shuffleWithRng(
      [ans, ans + step, ans - 2, ans + 3].map(String),
      rng
    ) as [string, string, string, string];
    generated.push({
      id: `proc-ap-${dateKey}-${i}`,
      category: 'Pattern Recognition',
      question: `Daily Puzzle: What comes next in ${seq.join(', ')}, ___?`,
      options: rawOpts,
      correctIndex: rawOpts.indexOf(String(ans)),
      explanation: `Constant step of +${step}: ${seq[3]} + ${step} = ${ans}.`,
    });
  }

  // 8 Multiplication + Offset Logic Puzzles
  for (let i = 0; i < 8; i++) {
    const a = 2 + Math.floor(rng() * 6);
    const b = 3 + Math.floor(rng() * 7);
    const c = 4 + Math.floor(rng() * 5);
    const ans = a * b + c;
    const rawOpts = shuffleWithRng(
      [ans, ans + 4, ans - 3, a * (b + 1)].map(String),
      rng
    ) as [string, string, string, string];
    generated.push({
      id: `proc-math-${dateKey}-${i}`,
      category: 'Logic Puzzles',
      question: `Solve mentally: (${a} × ${b}) + ${c} = ?`,
      options: rawOpts,
      correctIndex: rawOpts.indexOf(String(ans)),
      explanation: `${a} × ${b} = ${a * b}, plus ${c} = ${ans}.`,
    });
  }

  // 8 Binary-to-Decimal Tech Puzzles
  for (let i = 0; i < 8; i++) {
    const val = 5 + Math.floor(rng() * 26);
    const bin = val.toString(2);
    const rawOpts = shuffleWithRng(
      [val, val + 2, val - 1, val + 4].map(String),
      rng
    ) as [string, string, string, string];
    generated.push({
      id: `proc-bin-${dateKey}-${i}`,
      category: 'Technology',
      question: `Convert the binary number ${bin}₂ to decimal:`,
      options: rawOpts,
      correctIndex: rawOpts.indexOf(String(val)),
      explanation: `Binary ${bin}₂ equals ${val} in base-10.`,
    });
  }

  return generated;
}

export function getTodayQuizDateKey(): string {
  return new Date().toDateString();
}

export function getFullDailyQuestionBank(): QuizQuestion[] {
  const dateKey = getTodayQuizDateKey();
  return [...STATIC_QUESTION_BANK, ...generateDailyProceduralPuzzles(dateKey)];
}

/**
 * Returns a fresh 40-question set, strictly avoiding any question IDs in `excludeIds`
 * so Retry NEVER repeats questions from a failed attempt (until <40 remain in the 164-question pool).
 */
export function buildFreshQuizSet(
  excludeIds: Set<string>,
  attemptNumber: number
): { questions: QuizQuestion[]; resetPool: boolean } {
  const fullBank = getFullDailyQuestionBank();
  const dateKey = getTodayQuizDateKey();
  const rng = mulberry32(hashString(`${dateKey}-attempt-${attemptNumber}-${Math.random()}`));

  let candidates = fullBank.filter((q) => !excludeIds.has(q.id));
  let resetPool = false;

  if (candidates.length < 40) {
    candidates = fullBank;
    resetPool = true;
  }

  const picked = shuffleWithRng(candidates, rng).slice(0, 40).map((q) => {
    const correctText = q.options[q.correctIndex];
    const shuffledOpts = shuffleWithRng([...q.options], rng) as [string, string, string, string];
    return {
      ...q,
      options: shuffledOpts,
      correctIndex: shuffledOpts.indexOf(correctText),
    };
  });

  return { questions: picked, resetPool };
}

export function loadHallOfFame(): HallOfFameEntry[] {
  try {
    const raw = localStorage.getItem(HALL_OF_FAME_KEY);
    const parsed = safeJsonParse<unknown>(raw, []);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is HallOfFameEntry =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as HallOfFameEntry).name === 'string' &&
          typeof (item as HallOfFameEntry).score === 'number'
      )
      .sort((a, b) => b.score - a.score || b.createdAt - a.createdAt)
      .slice(0, 20);
  } catch {
    return [];
  }
}

export function addHallOfFameWinner(name: string, score: number, total = 40): HallOfFameEntry[] {
  const cleanName = sanitizeDisplayName(name, 50) || 'Champion';
  const entry: HallOfFameEntry = {
    id: `hof_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    name: cleanName,
    score: Math.max(0, Math.min(total, Math.round(score))),
    total,
    date: new Date().toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }),
    createdAt: Date.now(),
  };

  const current = loadHallOfFame();
  const next = [entry, ...current]
    .sort((a, b) => b.score - a.score || b.createdAt - a.createdAt)
    .slice(0, 20);

  try {
    localStorage.setItem(HALL_OF_FAME_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }

  return next;
}
