import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { X, Home, MapPin, ChevronRight, ArrowLeft, Star } from 'lucide-react';
import confetti from 'canvas-confetti';
import { RoughFilter, ScribbleUnderline } from './doodles';
import { AdminPage, ADMIN_PASSWORD } from './AdminPage';
import { GuestPicker, GuestWall, loadOwnFavourite, syncOwnFavourite, type Favourite, type WallItem } from './GuestWall';

interface Hotspot {
  id: string;
  x: number;
  y: number;
  title: string;
  description: string;
  acquired?: string;
  image?: string;
  customIcon?: string;
  iconWidth?: number;
  iconHeight?: number;
  zoomLevel?: number; // Zoom level in viewBox units (default is 100)
}

interface Room {
  id: string;
  name: string;
  path: string;
  description: string;
  hotspots: Hotspot[];
  labelX: number;
  labelY: number;
  bounds: { x: number; y: number; width: number; height: number };
}

const ROOMS: Room[] = [
  {
    id: 'master-bedroom',
    name: 'Master Bedroom',
    path: 'M 0 0 H 183 V 194 H 287 V 258 H 0 Z',
    description: 'the cool bay window was a huge reason why we picked this flat, but we haven\'t really found a use for that spot',
    labelX: 92,
    labelY: 120,
    bounds: { x: 0, y: 0, width: 287, height: 258 },
    hotspots: [
      {
        id: 'bunny',
        x: 30,
        y: 125,
        title: 'bunny',
        description: 'comes in a pair, really old',
        acquired: 'Arizona, 1999',
        zoomLevel: 250,
        image: '/hotspotsphotos/bunny.jpg',
        customIcon: '/hotspots/bunny.png',
        iconWidth: 45,
        iconHeight: 45,
        
      }
    ]
  },
  {
    id: 'study',
    name: 'Study',
    path: 'M 183 0 H 354 V 194 H 183 Z',
    description: 'most of bry\'s nerdy shit lives here',
    labelX: 268,
    labelY: 97,
    bounds: { x: 183, y: 0, width: 171, height: 194 },
    hotspots: [
      {
        id: 'keyboard',
        x: 305,
        y: 35,
        title: 'IBM Model M',
        description: 'the clickiest clicky spring bucklin\' keeberd ',
        acquired: 'ebay, 2022',
        image: '/hotspotsphotos/keyboard.jpg',
        customIcon: '/hotspots/keyboard.png',
        iconWidth: 45,
        iconHeight: 45,
        zoomLevel: 250
      },
      {
        id: 'ball',
        x: 200,
        y: 120,
        title: 'felt ball',
        description: 'bry made this ball out of felt to practice making a real leather ball, one day...',
        acquired: 'Singapore, 2025',
        image: '/hotspotsphotos/ball.jpg',
        customIcon: '/hotspots/ball.png',
        iconWidth: 25,
        iconHeight: 25,
        zoomLevel: 250
      }
    ]
  },
  {
    id: 'craft-room',
    name: 'Craft Room',
    path: 'M 354 0 H 529 V 194 H 354 Z',
    description: 'we like making things, and we plan to make this room to make things',
    labelX: 441,
    labelY: 97,
    bounds: { x: 354, y: 0, width: 175, height: 194 },
    hotspots: [
      {
        id: 'sexin-mice',
        x: 405,
        y: 95,
        title: 'sexin mice',
        description: '2 mice and their 2 child',
        acquired: 'Singapore, 2025',
        image: '/hotspotsphotos/sexinmice.jpg',
        customIcon: '/hotspots/sexinmice.png',
        iconWidth: 45,
        iconHeight: 45,
        zoomLevel: 250
      }
    ]
  },
  {
    id: 'living-room',
    name: 'Living Room',
    path: 'M 529 57 H 728 V 542 H 581 V 383 H 529 V 258 H 287 V 194 H 529 Z',
    description: 'we ended up spending the most of our free time watching tv here. who would\'ve thought',
    labelX: 650,
    labelY: 300,
    bounds: { x: 287, y: 57, width: 441, height: 485 },
    hotspots: [
      {
        id: 'sus',
        x: 500,
        y: 220,
        title: 'amongus',
        description: 'hanging in the vents, sus af',
        acquired: 'Korea, 2024',
        image: '/hotspotsphotos/amongus.jpg',
        customIcon: '/hotspots/amongus.png',
        iconWidth: 35,
        iconHeight: 35,
        zoomLevel: 250
      },
      {
        id: 'floor-mat',
        x: 575,
        y: 130,
        title: 'Mat, the floormat',
        description: 'designed by miyoshi rug, he lays around, occupies the living room not doing much really',
        acquired: 'Stacked Store, 2025',
        image: '/hotspotsphotos/mat.jpg',
        customIcon: '/hotspots/mat.png',
        iconWidth: 40,
        iconHeight: 70,
        zoomLevel: 250
      },
      {
        id: 'espresso machine',
        x: 560,
        y: 320,
        title: 'Lelit Mara X v2',
        description: 'the first big ticket purchase bryan made that charity approves',
        acquired: 'Cowpresso, 2023',
        image: '/hotspotsphotos/coffee.jpg',
        customIcon: '/hotspots/coffee.png',
        iconWidth: 40,
        iconHeight: 40,
        zoomLevel: 250
      },
      {
        id: 'basket',
        x: 700,
        y: 440,
        title: 'shopping basket of socks',
        description: 'charity wanted to steal baskets from shengsiong',
        acquired: 'Taobao, 2026',
        image: '/hotspotsphotos/basket.jpg',
        customIcon: '/hotspots/basket.png',
        iconWidth: 40,
        iconHeight: 40,
        zoomLevel: 250
      }
    ]
  },
  {
    id: 'master-toilet',
    name: 'Master Toilet',
    path: 'M 149 258 H 291 V 374 H 149 Z',
    description: 'its green and its clean ',
    labelX: 220,
    labelY: 316,
    bounds: { x: 149, y: 258, width: 142, height: 116 },
    hotspots: [
      {
        id: 'toothbrush',
        x: 240,
        y: 290,
        title: 'toothbrush',
        description: 'bry is afraid this toothbrush will give him receeding gums',
        acquired: 'Singapore, 2026',
        image: '/hotspotsphotos/toothbrush.jpg',
        customIcon: '/hotspots/toothbrush.png',
        iconWidth: 45,
        iconHeight: 45,
        zoomLevel: 250
      }
    ]
  },
  {
    id: 'common-toilet',
    name: 'Common Toilet',
    path: 'M 291 258 H 402 V 374 H 291 Z',
    description: 'its red, you can hear people pee from the service yard sometimes',
    labelX: 346,
    labelY: 316,
    bounds: { x: 291, y: 258, width: 111, height: 116 },
    hotspots: [
      {
        id: 'toilet-pp',
        x: 360,
        y: 330,
        title: 'dikku-san figurine',
        description: 'this small pp found its way in the common toilet',
        acquired: 'mightyjaxx, 2018',
        image: '/hotspotsphotos/pp.jpg',
        customIcon: '/hotspots/pp.png',
        iconWidth: 30,
        iconHeight: 30,
        zoomLevel: 250
      }
    ]
  },
  {
    id: 'store',
    name: 'Store',
    path: 'M 402 258 H 529 V 383 H 402 Z',
    description: 'look in here last',
    labelX: 465,
    labelY: 320,
    bounds: { x: 402, y: 258, width: 127, height: 125 },
    hotspots: [
      {
        id: 'standees',
        x: 458,
        y: 314,
        title: 'Standees',
        description: 'hey you found us good job',
        acquired: 'our wedding, 2023',
        image: '/hotspotsphotos/us.jpg',
        customIcon: '/hotspots/us.png',
        iconWidth: 45,
        iconHeight: 60,
        zoomLevel: 250
      }
    ]
  },
  {
    id: 'service-yard',
    name: 'Service Yard',
    path: 'M 313 374 H 392 V 542 H 313 Z',
    description: 'charity\'s plant home. and also where we do our laundry',
    labelX: 352,
    labelY: 458,
    bounds: { x: 313, y: 374, width: 79, height: 168 },
    hotspots: [
      {
        id: 'pink-dino',
        x: 350,
        y: 415,
        title: 'joguman magnet',
        description: 'he hangs around charity\'s plants ',
        acquired: 'Korea, 2023',
        image: '/hotspotsphotos/pinkdino.jpg',
        customIcon: '/hotspots/pinkdino.png',
        iconWidth: 25,
        iconHeight: 35,
        zoomLevel: 250
      }
    ]
  },
  {
    id: 'kitchen',
    name: 'Kitchen',
    path: 'M 392 374 H 402 V 383 H 581 V 542 H 392 Z',
    description: 'spot the misaligned backsplash. lowkey bothered but we don\'t stare at it all the time',
    labelX: 486,
    labelY: 462,
    bounds: { x: 392, y: 374, width: 189, height: 168 },
    hotspots: [
      {
        id: 'sushi',
        x: 410,
        y: 420,
        title: 'sushi LA figurine',
        description: 'cause sushi belongs in the fridge',
        acquired: 'Kuala Lumpur, 2025',
        image: '/hotspotsphotos/sushi.jpg',
        customIcon: '/hotspots/sushi.png',
        iconWidth: 30,
        iconHeight: 30,
        zoomLevel: 250
      },
      {
        id: 'troopers',
        x: 560,
        y: 460,
        title: 'tiny stormtroopers',
        description: 'they do be guardin the main door',
        acquired: 'Singapore, 2015',
        image: '/hotspotsphotos/troopers.jpg',
        customIcon: '/hotspots/troopers.png',
        iconWidth: 45,
        iconHeight: 45,
        zoomLevel: 250
      }
    ]
  }
];

// Doors traced from the architect's floor plan (1 unit ≈ 17mm).
// rooms[0] is the room the door swings into.
// hinge = pivot point, closed = tip of the leaf when shut (along the wall),
// open = tip of the leaf when swung open.
interface Door {
  id: string;
  rooms: string[];
  hinge: [number, number];
  closed: [number, number];
  open: [number, number];
}

const DOORS: Door[] = [
  { id: 'main-bedroom', rooms: ['master-bedroom', 'living-room'], hinge: [287, 196], closed: [287, 256], open: [227, 196] },
  { id: 'bedroom-2', rooms: ['study', 'living-room'], hinge: [350, 194], closed: [298, 194], open: [350, 142] },
  { id: 'bedroom-3', rooms: ['craft-room', 'living-room'], hinge: [358, 194], closed: [412, 194], open: [358, 140] },
  { id: 'bath-1', rooms: ['master-toilet', 'master-bedroom'], hinge: [215, 258], closed: [267, 258], open: [215, 310] },
  { id: 'bath-2', rooms: ['common-toilet', 'living-room'], hinge: [396, 258], closed: [342, 258], open: [396, 312] },
  { id: 'shelter', rooms: ['living-room', 'store'], hinge: [431, 258], closed: [475, 258], open: [431, 211] },
  { id: 'main-entrance', rooms: ['living-room'], hinge: [708, 542], closed: [641, 542], open: [708, 475] },
];

// Wall segments that are open-plan in the real flat (no wall drawn).
const OPENINGS: { rooms: string[]; d: string }[] = [
  { rooms: ['kitchen', 'service-yard'], d: 'M 392 377 V 539' },
  { rooms: ['kitchen', 'living-room'], d: 'M 581 380 V 539' },
  { rooms: ['kitchen', 'living-room'], d: 'M 532 383 H 584' },
];

const doorSwingPath = ({ hinge: [hx, hy], closed: [cx, cy], open: [ox, oy] }: Door) => {
  const r = Math.hypot(cx - hx, cy - hy);
  const cross = (ox - hx) * (cy - hy) - (oy - hy) * (cx - hx);
  return `M ${ox} ${oy} A ${r} ${r} 0 0 ${cross > 0 ? 1 : 0} ${cx} ${cy}`;
};

const MASK_AREA = { x: -2000, y: -2000, width: 5000, height: 5000 };

// Cuts door openings and open-plan gaps out of the wall strokes.
const WallMask = ({ id, roomId, width }: { id: string; roomId?: string; width: number }) => (
  <mask id={id} maskUnits="userSpaceOnUse" {...MASK_AREA}>
    <rect {...MASK_AREA} fill="#FFFFFF" />
    {OPENINGS.filter(o => !roomId || o.rooms.includes(roomId)).map((o, i) => (
      <path key={`opening-${i}`} d={o.d} stroke="#000000" strokeWidth={width} fill="none" />
    ))}
    {DOORS.filter(d => !roomId || d.rooms.includes(roomId)).map(door => (
      <line key={door.id} x1={door.hinge[0]} y1={door.hinge[1]} x2={door.closed[0]} y2={door.closed[1]} stroke="#000000" strokeWidth={width} />
    ))}
  </mask>
);

// Door leaves and swing arcs. In a single-room view only the doors that swing into that room are drawn.
const DoorSwings = ({ roomId }: { roomId?: string }) => (
  <g className="pointer-events-none">
    {DOORS.filter(d => !roomId || d.rooms[0] === roomId).map(door => (
      <g key={door.id}>
        <path d={doorSwingPath(door)} stroke="#000000" strokeWidth={1.5} fill="none" strokeDasharray="4 3" />
        <line x1={door.hinge[0]} y1={door.hinge[1]} x2={door.open[0]} y2={door.open[1]} stroke="#000000" strokeWidth={3} strokeLinecap="round" />
      </g>
    ))}
  </g>
);

const ProgressPill = ({ found, total }: { found: number; total: number }) => (
  <div
    className="inline-flex items-center gap-3 rounded-full border-2 border-black bg-white/70 px-4 py-1.5"
    role="status"
    aria-label={`${found} of ${total} items found`}
  >
    <span className="font-bold text-base md:text-lg whitespace-nowrap">{found} / {total} found</span>
    <span className="w-16 md:w-24 h-2.5 rounded-full bg-black/10 overflow-hidden">
      <motion.span
        className="block h-full bg-black rounded-full"
        initial={false}
        animate={{ width: `${total ? (found / total) * 100 : 0}%` }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      />
    </span>
  </div>
);

// Shown instead of the progress pill once every item is found
const GuestWallButton = ({ picked, onClick }: { picked: boolean; onClick: () => void }) => (
  <motion.button
    onClick={onClick}
    whileTap={{ scale: 0.97 }}
    initial={{ scale: 0.9, opacity: 0 }}
    animate={{ scale: 1, opacity: 1 }}
    className="inline-flex items-center gap-2 rounded-full border-2 border-black bg-[#8CC63F] px-4 py-1.5 font-bold text-base md:text-lg shadow-[3px_3px_0_0_#000] hover:-translate-y-0.5 transition-transform"
  >
    <Star size={18} className="fill-black" aria-hidden="true" />
    {picked ? 'see the guest wall' : 'all found! pick your favourite'}
    <ChevronRight size={18} aria-hidden="true" />
  </motion.button>
);

const WALL_ITEMS: WallItem[] = ROOMS.flatMap(room => room.hotspots)
  .filter(spot => spot.customIcon)
  .map(spot => ({ id: spot.id, title: spot.title, icon: spot.customIcon! }));

const TitleLockup = ({ underlineId }: { underlineId: string }) => (
  <span className="inline-flex flex-col items-start leading-[0.82]">
    <span className="text-[0.4em] ml-[0.06em] mb-[0.08em]">the</span>
    <span className="relative whitespace-nowrap pb-[0.12em]">
      cb flat
      <ScribbleUnderline id={underlineId} className="absolute left-[-0.02em] right-[-0.04em] bottom-[-0.06em] h-[0.2em] w-[104%]" />
    </span>
  </span>
);

// Front door doodle for the lock screen; swings open on the right passcode
const FrontDoor = ({ open }: { open: boolean }) => (
  <svg viewBox="0 0 160 200" className="w-32 md:w-40 h-auto mx-auto overflow-visible" aria-hidden="true">
    <defs><RoughFilter id="door-rough" scale={3} /></defs>
    <g filter="url(#door-rough)">
      {/* warm light behind the door */}
      <rect x="40" y="25" width="80" height="165" fill="#FFD98A" />
      <motion.g
        style={{ originX: 0, originY: 0.5 }}
        initial={false}
        animate={{ scaleX: open ? 0.14 : 1 }}
        transition={{ duration: 0.6, ease: [0.65, 0, 0.35, 1] }}
      >
        <rect x="40" y="25" width="80" height="165" fill="#FFFFFF" stroke="#000000" strokeWidth="4" />
        <rect x="54" y="42" width="52" height="44" rx="5" fill="none" stroke="#000000" strokeWidth="2.5" />
        <rect x="54" y="102" width="52" height="70" rx="5" fill="none" stroke="#000000" strokeWidth="2.5" />
        <circle cx="109" cy="112" r="5" fill="#000000" />
      </motion.g>
      <path d="M 35 191 V 20 H 125 V 191" fill="none" stroke="#000000" strokeWidth="5" strokeLinejoin="round" />
      <path d="M 8 192 H 152" stroke="#000000" strokeWidth="4" strokeLinecap="round" />
      <rect x="48" y="194" width="64" height="7" rx="3.5" fill="#000000" />
    </g>
  </svg>
);

const IntroOverlay = ({ onDone }: { onDone: () => void; key?: React.Key }) => {
  const reduce = useReducedMotion();
  const letters = 'the cb flat'.split('');

  useEffect(() => {
    const t = setTimeout(onDone, reduce ? 1400 : 3200);
    const skip = () => onDone();
    window.addEventListener('keydown', skip);
    return () => { clearTimeout(t); window.removeEventListener('keydown', skip); };
  }, [onDone, reduce]);

  return (
    <motion.div
      className="fixed inset-0 z-[400] flex items-center justify-center cursor-pointer overflow-hidden"
      style={{ background: '#fff6e6', backgroundImage: 'linear-gradient(180deg, #fff6e6 0%, #ffe7ba 100%)' }}
      initial={{ opacity: 1 }}
      exit={reduce ? { opacity: 0 } : { y: '-100%' }}
      transition={{ duration: reduce ? 0.3 : 0.8, ease: [0.76, 0, 0.24, 1] }}
      onClick={onDone}
      role="dialog"
      aria-label="Welcome to the cb flat"
    >
      <div className="text-center px-6">
        <motion.p
          className="text-xl md:text-3xl text-stone-600 mb-3 md:mb-5"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.5 }}
        >
          welcome to
        </motion.p>
        <h2 className="font-display font-bold leading-none text-[clamp(3.75rem,19vw,11rem)] whitespace-nowrap" aria-hidden="true">
          {letters.map((ch, i) => (
            <motion.span
              key={i}
              className="inline-block"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 50, rotate: i % 2 ? 8 : -8 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={reduce ? { duration: 0.3 } : { delay: 0.45 + i * 0.06, type: 'spring', stiffness: 420, damping: 16 }}
            >
              {ch === ' ' ? ' ' : ch}
            </motion.span>
          ))}
        </h2>
        <ScribbleUnderline id="intro-scribble" draw={!reduce} delay={1.2} className="mx-auto mt-1 md:mt-2 h-5 md:h-8 w-[min(80vw,40rem)]" />
        <motion.p
          className="mt-6 md:mt-8 text-lg md:text-2xl text-stone-700"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: reduce ? 0.2 : 1.7, duration: 0.5 }}
        >
          charity &amp; bryan&apos;s house
        </motion.p>
      </div>
      <motion.p
        className="absolute bottom-8 inset-x-0 text-center text-sm text-stone-400"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
      >
        tap to skip
      </motion.p>
    </motion.div>
  );
};

export default function App() {
  const [isUnlocked, setIsUnlocked] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('cbflat_unlocked') === 'true';
    }
    return false;
  });
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState(false);
  const [showError, setShowError] = useState(false);
  const [doorOpening, setDoorOpening] = useState(false);
  const [showIntro, setShowIntro] = useState(false);
  // Set when the admin password is typed on the lock screen; kept in memory only
  const [adminPassword, setAdminPassword] = useState<string | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const endIntro = React.useCallback(() => setShowIntro(false), []);

  // Pre-load all hotspot images and icons for instant appearance
  useEffect(() => {
    const imagesToPreload = ROOMS.flatMap(room => 
      room.hotspots.flatMap(spot => [spot.image, spot.customIcon].filter(Boolean) as string[])
    );
    
    imagesToPreload.forEach(src => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  // Keyboard shortcut to lock the website (Cmd/Ctrl + U) or trigger congrats (Cmd/Ctrl + G)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd/Ctrl + U to lock
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'u') {
        e.preventDefault();
        handleReset();
      }
      
      // Cmd/Ctrl + G to trigger congrats
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        setShowCongrats(true);
        confetti({
          particleCount: 150,
          spread: 100,
          origin: { y: 0.6 },
          colors: ['#8CC63F', '#000000', '#FFFFFF'],
          zIndex: 205
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleUnlock = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (doorOpening) return;
    if (passcode.trim() === ADMIN_PASSWORD) {
      setAdminPassword(ADMIN_PASSWORD);
      setPasscode('');
      setShowError(false);
      return;
    }
    if (passcode.toLowerCase() === 'thecbflat') {
      setError(false);
      setShowError(false);
      setDoorOpening(true);
      setTimeout(() => {
        setIsUnlocked(true);
        localStorage.setItem('cbflat_unlocked', 'true');
        setShowIntro(true);
        setDoorOpening(false);
      }, prefersReducedMotion ? 100 : 750);
    } else {
      setError(true);
      setShowError(true);
      setPasscode('');
      // Shake animation trigger or just visual feedback
      setTimeout(() => setError(false), 500);
    }
  };

  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [activeHotspot, setActiveHotspot] = useState<Hotspot | null>(null);
  const [hoveredRoom, setHoveredRoom] = useState<Room | null>(null);
  const [discoveredHotspots, setDiscoveredHotspots] = useState<Set<string>>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('cbflat_discovered');
      if (saved) {
        try {
          return new Set(JSON.parse(saved));
        } catch (e) {
          console.error('Failed to parse discovered hotspots', e);
        }
      }
    }
    return new Set();
  });
  const [showCongrats, setShowCongrats] = useState(false);
  // Guest wall: unlocked once every item is found
  const [guestView, setGuestView] = useState<'pick' | 'wall' | null>(null);
  const [justPosted, setJustPosted] = useState<Favourite | null>(null);
  const [hasPicked, setHasPicked] = useState(() => typeof window !== 'undefined' && !!loadOwnFavourite());

  const totalHotspots = ROOMS.reduce((acc, room) => acc + room.hotspots.length, 0);
  const allFound = discoveredHotspots.size >= totalHotspots;

  // Once the wall is unlocked, ask the server whether this guest already has a pick,
  // so they're recognised even if this browser forgot (one pick per guest)
  useEffect(() => {
    if (!isUnlocked || !allFound) return;
    syncOwnFavourite().then(own => {
      if (own !== undefined) setHasPicked(!!own);
    });
  }, [isUnlocked, allFound]);

  const handleReset = () => {
    setIsUnlocked(false);
    localStorage.removeItem('cbflat_unlocked');
    localStorage.removeItem('cbflat_discovered');
    setPasscode('');
    setSelectedRoom(null);
    setActiveHotspot(null);
    setDiscoveredHotspots(new Set());
    setGuestView(null);
  };

  // Long press logic for title reset
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressInterval = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [longPressProgress, setLongPressProgress] = useState(0);
  const LONG_PRESS_DURATION = 5000;

  const startLongPress = () => {
    setLongPressProgress(0);
    const startTime = Date.now();
    
    // Update progress bar
    progressInterval.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min((elapsed / LONG_PRESS_DURATION) * 100, 100);
      setLongPressProgress(progress);
      if (progress >= 100 && progressInterval.current) {
        clearInterval(progressInterval.current);
      }
    }, 50);

    longPressTimer.current = setTimeout(() => {
      if (progressInterval.current) clearInterval(progressInterval.current);
      handleReset();
      setLongPressProgress(0);
    }, LONG_PRESS_DURATION);
  };

  const cancelLongPress = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
    if (progressInterval.current) {
      clearInterval(progressInterval.current);
      progressInterval.current = null;
    }
    setLongPressProgress(0);
  };

  // Calculate dynamic bounds for the floorplan to make it perfectly responsive
  const floorplanBounds = useMemo(() => {
    const minX = Math.min(...ROOMS.map(r => r.bounds.x));
    const minY = Math.min(...ROOMS.map(r => r.bounds.y));
    const maxX = Math.max(...ROOMS.map(r => r.bounds.x + r.bounds.width));
    const maxY = Math.max(...ROOMS.map(r => r.bounds.y + r.bounds.height));
    const padding = 60; // Consistent padding around the content
    return {
      x: minX - padding,
      y: minY - padding,
      width: maxX - minX + padding * 2,
      height: maxY - minY + padding * 2
    };
  }, []);

  const handleRoomClick = (room: Room) => {
    setHoveredRoom(null);
    setSelectedRoom(room);
    setActiveHotspot(null);
  };

  const handleHotspotClick = (spot: Hotspot, event?: React.MouseEvent) => {
    setActiveHotspot(spot);
    // Find room that contains this hotspot
    const room = ROOMS.find(r => r.hotspots.some(s => s.id === spot.id));
    if (room) {
      setSelectedRoom(room);
    }
    
    if (!discoveredHotspots.has(spot.id)) {
      let origin = { x: 0.5, y: 0.6 };

      // Try to get position from event first
      if (event) {
        origin = {
          x: event.clientX / window.innerWidth,
          y: event.clientY / window.innerHeight
        };
      } else {
        // Fallback: try to find the element by ID
        const element = document.getElementById(`hotspot-marker-${spot.id}`);
        if (element) {
          const rect = element.getBoundingClientRect();
          origin = {
            x: (rect.left + rect.width / 2) / window.innerWidth,
            y: (rect.top + rect.height / 2) / window.innerHeight
          };
        }
      }

      confetti({
        particleCount: 100,
        spread: 70,
        origin,
        colors: ['#8CC63F', '#000000', '#FFFFFF'],
        zIndex: 205
      });
      const newDiscovered = new Set(discoveredHotspots);
      newDiscovered.add(spot.id);
      setDiscoveredHotspots(newDiscovered);
      localStorage.setItem('cbflat_discovered', JSON.stringify(Array.from(newDiscovered)));
      
      if (newDiscovered.size === totalHotspots) {
        setTimeout(() => setShowCongrats(true), 800);
      }
    }
  };

  const closeZoom = () => {
    setSelectedRoom(null);
    setActiveHotspot(null);
  };

  return (
    <div 
      className="h-screen font-sans text-stone-900 selection:bg-pink-200 flex flex-col overflow-hidden relative"
      style={{ 
        // dvh = the visible screen on phones (excludes the browser's address bar); h-screen is the fallback
        height: '100dvh',
        background: '#fff6e6',
        backgroundImage: 'linear-gradient(180deg, #fff6e6 0%, #ffe7ba 100%)'
      }}
    >
      {/* Film Grain Filter Definition */}
      <svg style={{ display: 'none' }}>
        <filter id="film-grain">
          <feTurbulence 
            type="fractalNoise" 
            baseFrequency="0.8" 
            numOctaves="4" 
            stitchTiles="stitch" 
          />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncR type="linear" slope="2" intercept="-0.5" />
            <feFuncG type="linear" slope="2" intercept="-0.5" />
            <feFuncB type="linear" slope="2" intercept="-0.5" />
          </feComponentTransfer>
        </filter>
      </svg>
      
      {/* Film Grain Overlay */}
      <div 
        className="fixed inset-0 pointer-events-none z-[9999] opacity-[0.3]"
        style={{ filter: 'url(#film-grain)' }}
      />

      <AnimatePresence>
        {showIntro && <IntroOverlay key="intro" onDone={endIntro} />}
      </AnimatePresence>

      <AnimatePresence>
        {adminPassword && (
          <AdminPage key="admin" password={adminPassword} items={WALL_ITEMS} onExit={() => setAdminPassword(null)} />
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {!isUnlocked ? (
          <motion.div
            key="lock-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed inset-0 z-[300] flex items-center justify-center bg-[#fff6e6] p-6 overflow-hidden"
            style={{ 
              backgroundImage: 'linear-gradient(180deg, #fff6e6 0%, #ffe7ba 100%)'
            }}
          >
            {/* faint floor plan sketch in the background */}
            <svg
              viewBox="-40 -40 810 620"
              className="absolute pointer-events-none opacity-[0.07] w-[170%] md:w-[85%] -right-[45%] md:-right-[12%] -bottom-[8%] md:-bottom-[18%] rotate-[-8deg]"
              aria-hidden="true"
            >
              <g fill="none" stroke="#000000" strokeWidth={6} strokeLinejoin="round">
                {ROOMS.map(r => <path key={r.id} d={r.path} />)}
              </g>
            </svg>

            <div className="relative max-w-sm w-full text-center">
              <motion.div
                initial={{ y: 12, opacity: 0 }}
                animate={error ? { x: [-8, 8, -6, 6, 0], opacity: 1, y: 0 } : { y: 0, opacity: 1 }}
                transition={{ duration: 0.4 }}
              >
                <FrontDoor open={doorOpening} />
              </motion.div>

              <h1 className="mt-8 text-4xl md:text-5xl font-display font-bold leading-[1.05]">
                this page is locked
              </h1>
              <p className="mt-3 text-base md:text-lg text-stone-600 leading-snug">
                Ask for the passcode when you visit the cb flat.
              </p>

              <form onSubmit={handleUnlock} className="mt-8 space-y-3">
                <motion.div
                  animate={error ? { x: [-10, 10, -10, 10, 0] } : {}}
                  transition={{ duration: 0.4 }}
                >
                  <label htmlFor="passcode" className="sr-only">Passcode</label>
                  <input
                    id="passcode"
                    type="password"
                    value={passcode}
                    onChange={(e) => { setPasscode(e.target.value); setShowError(false); }}
                    placeholder="passcode"
                    autoFocus
                    autoComplete="off"
                    aria-invalid={showError}
                    aria-describedby="passcode-error"
                    className={`w-full bg-white border-[3px] rounded-2xl px-5 py-4 text-xl text-center placeholder:text-stone-300 focus:outline-none focus:ring-4 focus:ring-black/10 transition-colors ${
                      showError ? 'border-red-500' : 'border-black'
                    }`}
                  />
                </motion.div>

                <p id="passcode-error" aria-live="polite" className="min-h-[1.5rem] text-sm text-red-600">
                  {showError ? "hmm, that's not it. try again?" : ''}
                </p>

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={doorOpening}
                  className="w-full bg-black text-white py-4 rounded-2xl text-xl font-bold flex items-center justify-center gap-2 hover:bg-stone-800 transition-colors disabled:opacity-90"
                >
                  {doorOpening ? 'come on in' : 'Unlock'}
                  <ChevronRight size={22} />
                </motion.button>
              </form>

              <p className="mt-10 text-sm text-stone-400">
                Please don&apos;t share the passcode.
              </p>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="main-content"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative flex flex-col flex-1 min-h-0"
          >

      <main className="flex-1 flex flex-col lg:grid lg:grid-cols-12 gap-2 md:gap-8 lg:gap-12 w-full px-4 md:px-12 lg:px-16 xl:px-24 relative z-10 pt-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:py-12 lg:py-16 overflow-hidden lg:overflow-visible">
        {/* Title Section */}
        <div className="lg:col-span-5 flex flex-col justify-between lg:h-full order-1 flex-shrink-0">
          <div className="relative group">
            <motion.h1 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-[clamp(2.75rem,min(16vw,10vh),5.5rem)] md:text-[7.5rem] lg:text-[min(12vw,20vh,13rem)] font-display font-bold text-center lg:text-left cursor-help select-none"
              aria-label="the cb flat"
              onMouseDown={startLongPress}
              onMouseUp={cancelLongPress}
              onMouseLeave={cancelLongPress}
              onTouchStart={startLongPress}
              onTouchEnd={cancelLongPress}
            >
              <TitleLockup underlineId="title-scribble" />
            </motion.h1>
            
            {/* Progress Bar for Long Press */}
            <AnimatePresence>
              {longPressProgress > 0 && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute bottom-0 left-0 h-2 bg-black rounded-full overflow-hidden"
                  style={{ width: '100%' }}
                >
                  <motion.div 
                    className="h-full bg-pink-500"
                    initial={{ width: '0%' }}
                    animate={{ width: `${longPressProgress}%` }}
                    transition={{ ease: "linear", duration: 0.05 }}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
          {/* Desktop Description & Socials (Bottom Left) */}
          <div className="hidden lg:flex flex-col space-y-6 mt-auto pt-6">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="max-w-md space-y-5"
            >
              {allFound ? (
                <GuestWallButton picked={hasPicked} onClick={() => setGuestView(hasPicked ? 'wall' : 'pick')} />
              ) : (
                <ProgressPill found={discoveredHotspots.size} total={totalHotspots} />
              )}
              <p className="text-lg xl:text-xl 2xl:text-2xl font-medium leading-snug text-stone-800">
                WELCOME TO <span className="font-bold text-black uppercase">CHARITY and BRYAN'S</span> HOUSE.<br/>Tap into the floorplan to begin your expedition. Study and find all the hidden artifacts, and see if you can log all our favorite things
              </p>
            </motion.div>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="text-xl 2xl:text-2xl font-bold flex gap-4"
            >
              <a href="https://www.instagram.com/sourpoo" target="_blank" rel="noopener noreferrer" className="hover:underline">@sourpoo</a>
              <a href="https://www.instagram.com/bryanyuth" target="_blank" rel="noopener noreferrer" className="hover:underline">@bryanyuth</a>
            </motion.div>
          </div>
        </div>

        {/* Floorplan Section */}
        {/* The plan fills whatever space is left; the SVG scales to fit inside it */}
        <div className="lg:col-span-7 order-2 relative flex-1 min-h-[160px] lg:h-full">
          <div className="absolute inset-0 flex items-center justify-center">
            <svg 
              viewBox={`${floorplanBounds.x} ${floorplanBounds.y} ${floorplanBounds.width} ${floorplanBounds.height}`}
              className="w-full h-full max-h-full overflow-visible"
              preserveAspectRatio="xMidYMid meet"
            >
              <defs>
                <filter id="hand-drawn">
                  <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="3" result="noise" />
                  <feDisplacementMap in="SourceGraphic" in2="noise" scale="4" />
                </filter>
                <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
                <filter id="solid-grey">
                  <feColorMatrix type="matrix" values="0 0 0 0 0.376 0 0 0 0 0.376 0 0 0 0 0.376 0 0 0 1 0" />
                </filter>
              </defs>
              <WallMask id="plan-walls" width={10} />
              <g filter="url(#hand-drawn)">
                {ROOMS.map((room) => (
                  <path
                    key={room.id}
                    d={room.path}
                    role="button"
                    tabIndex={0}
                    aria-label={`Open ${room.name}`}
                    className={`cursor-pointer outline-none transition-colors duration-300 ${
                      selectedRoom?.id === room.id
                        ? 'fill-[#E5E5E5]'
                        : hoveredRoom?.id === room.id
                        ? 'fill-[#F2F2F2]'
                        : 'fill-[#FFFFFF]'
                    }`}
                    onMouseEnter={() => setHoveredRoom(room)}
                    onMouseLeave={() => setHoveredRoom(null)}
                    onFocus={() => setHoveredRoom(room)}
                    onBlur={() => setHoveredRoom(null)}
                    onClick={() => handleRoomClick(room)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleRoomClick(room);
                      }
                    }}
                  />
                ))}
                <g mask="url(#plan-walls)" className="pointer-events-none">
                  {ROOMS.map((room) => (
                    <path
                      key={`wall-${room.id}`}
                      d={room.path}
                      fill="none"
                      stroke="#000000"
                      strokeWidth={hoveredRoom?.id === room.id ? 6 : 4}
                      strokeLinejoin="round"
                      style={{ transition: 'stroke-width 0.2s ease' }}
                    />
                  ))}
                </g>
                <DoorSwings />
              </g>

              {/* Hotspots */}
              <AnimatePresence>
                {ROOMS.flatMap(room => room.hotspots).map((spot) => {
                  const isDiscovered = discoveredHotspots.has(spot.id);
                  return (
                    <motion.g
                      key={spot.id}
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0, opacity: 0 }}
                      className="pointer-events-none"
                    >
                      <g>
                        {spot.customIcon ? (
                          <>
                            <image
                              href={spot.customIcon}
                              x={spot.x - (spot.iconWidth ? spot.iconWidth * 1.2 : 30)}
                              y={spot.y - (spot.iconHeight ? spot.iconHeight * 1.2 : 30)}
                              width={spot.iconWidth ? spot.iconWidth * 2.4 : 60}
                              height={spot.iconHeight ? spot.iconHeight * 2.4 : 60}
                              preserveAspectRatio="xMidYMid meet"
                            />
                            <motion.image
                              href={spot.customIcon}
                              x={spot.x - (spot.iconWidth ? spot.iconWidth * 1.2 : 30)}
                              y={spot.y - (spot.iconHeight ? spot.iconHeight * 1.2 : 30)}
                              width={spot.iconWidth ? spot.iconWidth * 2.4 : 60}
                              height={spot.iconHeight ? spot.iconHeight * 2.4 : 60}
                              preserveAspectRatio="xMidYMid meet"
                              style={{ filter: 'url(#solid-grey)' }}
                              initial={false}
                              animate={{ opacity: isDiscovered ? 0 : 1 }}
                              transition={{ duration: 0.5 }}
                            />
                          </>
                        ) : (
                          <>
                            <g>
                              <circle
                                cx={spot.x}
                                cy={spot.y}
                                r="12"
                                className="fill-[#FFFFFF] stroke-black/20 stroke-1"
                              />
                              <path
                                d="M 0,-6 L 1.5,-2 L 6,-1.5 L 2.5,1.5 L 3.5,6 L 0,4 L -3.5,6 L -2.5,1.5 L -6,-1.5 L -1.5,-2 Z"
                                transform={`translate(${spot.x}, ${spot.y})`}
                                className="fill-black"
                              />
                            </g>
                            <motion.g
                              style={{ filter: 'url(#solid-grey)' }}
                              initial={false}
                              animate={{ opacity: isDiscovered ? 0 : 1 }}
                              transition={{ duration: 0.5 }}
                            >
                              <circle
                                cx={spot.x}
                                cy={spot.y}
                                r="12"
                                className="fill-[#FFFFFF] stroke-black/20 stroke-1"
                              />
                              <path
                                d="M 0,-6 L 1.5,-2 L 6,-1.5 L 2.5,1.5 L 3.5,6 L 0,4 L -3.5,6 L -2.5,1.5 L -6,-1.5 L -1.5,-2 Z"
                                transform={`translate(${spot.x}, ${spot.y})`}
                                className="fill-black"
                              />
                            </motion.g>
                          </>
                        )}
                      </g>
                    </motion.g>
                  );
                })}
              </AnimatePresence>

              {/* Room name on hover (desktop) / focus (keyboard) */}
              <AnimatePresence>
                {hoveredRoom && (
                  <motion.g
                    key={`label-${hoveredRoom.id}`}
                    className="pointer-events-none"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                  >
                    <rect
                      x={hoveredRoom.labelX - (hoveredRoom.name.length * 5.2 + 14)}
                      y={hoveredRoom.labelY - 15}
                      width={hoveredRoom.name.length * 10.4 + 28}
                      height={30}
                      rx={15}
                      fill="#000000"
                    />
                    <text
                      x={hoveredRoom.labelX}
                      y={hoveredRoom.labelY + 6}
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize={17}
                      className="font-display"
                    >
                      {hoveredRoom.name}
                    </text>
                  </motion.g>
                )}
              </AnimatePresence>
            </svg>
          </div>
        </div>

        {/* Mobile Description & Socials (Below Floorplan) */}
        <div className="lg:hidden flex flex-col items-center text-center gap-3 order-3 flex-shrink-0">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="max-w-md flex flex-col items-center gap-3"
          >
            {allFound ? (
                <GuestWallButton picked={hasPicked} onClick={() => setGuestView(hasPicked ? 'wall' : 'pick')} />
              ) : (
                <ProgressPill found={discoveredHotspots.size} total={totalHotspots} />
              )}
            <p className="text-sm min-[400px]:text-base md:text-lg font-medium leading-snug text-stone-800">
              WELCOME TO <span className="font-bold text-black uppercase">CHARITY and BRYAN'S</span> HOUSE.<br/>Tap into the floorplan to begin your expedition. Study and find all the hidden artifacts, and see if you can log all our favorite things
            </p>
          </motion.div>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-base md:text-lg font-bold flex gap-5"
          >
            <a href="https://www.instagram.com/sourpoo" target="_blank" rel="noopener noreferrer" className="hover:underline">@sourpoo</a>
            <a href="https://www.instagram.com/bryanyuth" target="_blank" rel="noopener noreferrer" className="hover:underline">@bryanyuth</a>
          </motion.div>
        </div>
      </main>

      {/* Modals - Rendered at the root level for maximum reliability */}
      <AnimatePresence mode="sync">
        {selectedRoom && (
          <ZoomModal 
            key="zoom-modal-wrapper"
            room={selectedRoom} 
            onClose={closeZoom} 
            onHotspotClick={handleHotspotClick}
            discoveredHotspots={discoveredHotspots}
            activeHotspot={activeHotspot}
            onActiveHotspotChange={setActiveHotspot}
          />
        )}
      </AnimatePresence>

      <AnimatePresence mode="sync">
        {showCongrats && (
          <CongratsModal 
            key="congrats-modal-wrapper"
            total={totalHotspots}
            onClose={() => setShowCongrats(false)} 
            picked={hasPicked}
            onPick={() => { setShowCongrats(false); setGuestView(hasPicked ? 'wall' : 'pick'); }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {guestView === 'pick' && (
          <GuestPicker
            key="guest-picker"
            items={WALL_ITEMS}
            onClose={() => setGuestView(hasPicked ? 'wall' : null)}
            onPosted={favourite => {
              setJustPosted(favourite);
              setHasPicked(true);
              setGuestView('wall');
            }}
          />
        )}
        {guestView === 'wall' && (
          <GuestWall
            key="guest-wall"
            items={WALL_ITEMS}
            justPosted={justPosted}
            onClose={() => setGuestView(null)}
            onChangePick={() => setGuestView('pick')}
          />
        )}
      </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Congrats Modal Component
const CONFETTI_COLORS = ['#8CC63F', '#000000', '#FFFFFF'];

const CongratsModal = ({ onClose, onPick, picked, total }: { onClose: () => void; onPick: () => void; picked: boolean; total: number; key?: React.Key }) => {
  const reduce = useReducedMotion();
  const doodles = useMemo(
    () => ROOMS.flatMap(room => room.hotspots).filter(spot => spot.customIcon),
    []
  );

  // Side cannons of confetti for a few seconds; it renders between the dimmed backdrop and the card
  useEffect(() => {
    if (reduce) return;
    const duration = 4000;
    const end = Date.now() + duration;
    const interval = setInterval(() => {
      const timeLeft = end - Date.now();
      if (timeLeft <= 0) return clearInterval(interval);
      const particleCount = Math.round(40 * (timeLeft / duration));
      const shared = { particleCount, startVelocity: 30, spread: 360, ticks: 70, zIndex: 205, colors: CONFETTI_COLORS };
      confetti({ ...shared, origin: { x: 0.1 + Math.random() * 0.2, y: Math.random() - 0.2 } });
      confetti({ ...shared, origin: { x: 0.7 + Math.random() * 0.2, y: Math.random() - 0.2 } });
    }, 250);
    return () => clearInterval(interval);
  }, [reduce]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <>
      <motion.div
        className="fixed inset-0 z-[200] bg-stone-950/70 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        className="fixed inset-0 z-[210] flex items-center justify-center p-5 pointer-events-none"
        initial={{ opacity: 0, scale: 0.9, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="congrats-title"
          className="pointer-events-auto w-full max-w-md rounded-[2.5rem] border-[3px] border-black p-7 md:p-10 text-center shadow-[10px_10px_0px_0px_rgba(0,0,0,1)]"
          style={{ background: '#fff6e6', backgroundImage: 'linear-gradient(180deg, #fff6e6 0%, #ffe7ba 100%)' }}
        >
          {/* Sticker sheet of everything they found */}
          <ul className="grid grid-cols-7 gap-1.5 md:gap-2 mb-6 md:mb-8" aria-label={`All ${total} items found`}>
            {doodles.map((spot, i) => (
              <motion.li
                key={spot.id}
                className="aspect-square rounded-xl bg-white border-2 border-black/10 flex items-center justify-center"
                initial={reduce ? false : { opacity: 0, scale: 0.4, rotate: i % 2 ? 12 : -12 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{ delay: 0.25 + i * 0.05, type: 'spring', stiffness: 420, damping: 15 }}
              >
                <img src={spot.customIcon} alt={spot.title} className="w-[78%] h-[78%] object-contain" />
              </motion.li>
            ))}
          </ul>

          <h2 id="congrats-title" className="text-4xl md:text-5xl font-display font-bold leading-[1.05]">
            you found everything!
          </h2>
          <ScribbleUnderline id="congrats-scribble" draw={!reduce} delay={0.9} className="mx-auto mt-2 h-4 md:h-5 w-48 md:w-64" />

          <p className="mt-5 text-base md:text-lg text-stone-800 leading-snug">
            All {total} hidden things in the cb flat, spotted.
            <br />
            You&apos;re a true CB!{!picked && ' Now pick your favourite for the guest wall.'}
          </p>

          <motion.button
            onClick={onPick}
            whileTap={{ scale: 0.97 }}
            autoFocus
            className="mt-7 md:mt-8 w-full py-4 md:py-5 bg-black text-white rounded-[2rem] text-lg md:text-xl font-bold hover:bg-stone-800 transition-colors"
          >
            {picked ? 'see the guest wall' : 'pick your favourite'}
          </motion.button>
          <button
            onClick={onClose}
            className="mt-3 w-full py-2 text-base md:text-lg font-bold text-stone-700 hover:text-black hover:underline"
          >
            keep exploring
          </button>
        </div>
      </motion.div>
    </>
  );
};



// Zoom Modal Component to handle isolated room view
const ZoomModal = ({ 
  room, 
  onClose, 
  onHotspotClick, 
  discoveredHotspots,
  activeHotspot,
  onActiveHotspotChange
}: { 
  room: Room, 
  onClose: () => void, 
  onHotspotClick: (spot: Hotspot, event?: React.MouseEvent) => void, 
  discoveredHotspots: Set<string>,
  activeHotspot: Hotspot | null,
  onActiveHotspotChange: (spot: Hotspot | null) => void,
  key?: React.Key 
}) => {
  const [isMobile, setIsMobile] = React.useState(false);
  const [scrollStatus, setScrollStatus] = React.useState({
    isAtTop: true,
    isAtBottom: false,
    isScrollable: false
  });
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [hoveredSpotId, setHoveredSpotId] = React.useState<string | null>(null);

  const foundInRoom = room.hotspots.filter(s => discoveredHotspots.has(s.id)).length;
  const activeIndex = activeHotspot ? room.hotspots.findIndex(s => s.id === activeHotspot.id) : -1;
  const nextHotspot = room.hotspots.length > 1 && activeIndex >= 0
    ? room.hotspots[(activeIndex + 1) % room.hotspots.length]
    : null;

  // Escape steps back: item -> room -> floor plan
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (activeHotspot) onActiveHotspotChange(null);
      else onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeHotspot, onActiveHotspotChange, onClose]);

  // Prevent background scroll when modal is open
  React.useEffect(() => {
    document.body.style.overflow = 'hidden';
    
    // Check screen size
    const mql = window.matchMedia('(max-width: 1023px)');
    setIsMobile(mql.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mql.addEventListener('change', handler);

    // Check initial scrollability
    if (scrollRef.current) {
      const { scrollHeight, clientHeight } = scrollRef.current;
      setScrollStatus(prev => ({
        ...prev,
        isScrollable: scrollHeight > clientHeight,
        isAtBottom: scrollHeight <= clientHeight
      }));
    }

    return () => { 
      document.body.style.overflow = 'unset';
      mql.removeEventListener('change', handler);
    };
  }, []);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    const isAtTop = scrollTop < 10;
    const isAtBottom = Math.abs(scrollHeight - clientHeight - scrollTop) < 10;
    const isScrollable = scrollHeight > clientHeight;
    
    setScrollStatus({ isAtTop, isAtBottom, isScrollable });
  };

  const getFadeClass = () => {
    if (!scrollStatus.isScrollable) return '';
    if (scrollStatus.isAtTop && !scrollStatus.isAtBottom) return 'scroll-fade-bottom';
    if (!scrollStatus.isAtTop && scrollStatus.isAtBottom) return 'scroll-fade-top';
    if (!scrollStatus.isAtTop && !scrollStatus.isAtBottom) return 'scroll-fade-both';
    return '';
  };

  const zoomViewBox = React.useMemo(() => {
    if (!activeHotspot) {
      return `${room.bounds.x - 40} ${room.bounds.y - 40} ${room.bounds.width + 80} ${room.bounds.height + 80}`;
    }

    // Base zoom size from hotspot or default
    // We use the zoomLevel as a target width
    const zoomW = activeHotspot.zoomLevel || 100;
    const zoomH = zoomW; // Keep it square for the viewBox base

    // Center on hotspot - No clamping to room bounds to ensure it's ALWAYS in the center
    const vx = activeHotspot.x - zoomW / 2;
    const vy = activeHotspot.y - zoomH / 2;

    return `${vx} ${vy} ${zoomW} ${zoomH}`;
  }, [activeHotspot, room]);

  return (
    <motion.div
      initial={{ opacity: 0, backdropFilter: 'blur(0px)' }}
      animate={{ opacity: 1, backdropFilter: isMobile ? 'blur(0px)' : 'blur(24px)' }}
      exit={{ opacity: 0, backdropFilter: 'blur(0px)', pointerEvents: 'none' }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-[80] flex items-center justify-center p-0 md:p-8 bg-stone-950/80"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="md:rounded-[4rem] w-full max-w-7xl overflow-hidden relative h-full md:h-[90vh] lg:h-[85vh] pointer-events-auto flex flex-col lg:flex-row"
        style={{ 
          background: '#fff6e6',
          backgroundImage: 'linear-gradient(180deg, #fff6e6 0%, #ffe7ba 100%)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Isolated Shape View - Zoomed */}
        <div className="relative h-[40vh] lg:h-full lg:flex-1 overflow-visible z-0">
          <motion.div
            className="w-full h-full"
          >
            <motion.svg 
              initial={{ viewBox: `${room.bounds.x - 40} ${room.bounds.y - 40} ${room.bounds.width + 80} ${room.bounds.height + 80}` }}
              animate={{ viewBox: zoomViewBox }}
              transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
              className="w-full h-full"
              preserveAspectRatio="xMidYMid meet"
            >
              <WallMask id="zoom-walls" roomId={room.id} width={14} />
              <g filter="url(#hand-drawn)" style={{ opacity: activeHotspot ? 0.3 : 1, transition: 'opacity 0.5s ease' }}>
                <path d={room.path} fill="#FFFFFF" />
                <path d={room.path} fill="none" stroke="#000000" strokeWidth={8} strokeLinejoin="round" mask="url(#zoom-walls)" />
                <DoorSwings roomId={room.id} />
              </g>
              
              {/* Hotspots in zoomed view */}
              {room.hotspots.map((spot) => {
                const isDiscovered = discoveredHotspots.has(spot.id);
                const isSelected = activeHotspot?.id === spot.id;
                
                return (
                  <motion.g
                    key={`zoom-spot-${spot.id}`}
                    id={`hotspot-marker-${spot.id}`}
                    className="cursor-pointer"
                    onClick={(e) => onHotspotClick(spot, e)}
                    animate={{ 
                      scale: isSelected ? 1.5 : hoveredSpotId === spot.id ? 1.2 : 1,
                      opacity: activeHotspot && !isSelected ? 0.2 : 1
                    }}
                    whileHover={{ scale: isSelected ? 1.6 : 1.25 }}
                    whileTap={{ scale: 0.9 }}
                  >
                    <g>
                      {spot.customIcon ? (
                        <>
                          <image
                            href={spot.customIcon}
                            x={spot.x - (spot.iconWidth ? spot.iconWidth * 1.2 : 30)}
                            y={spot.y - (spot.iconHeight ? spot.iconHeight * 1.2 : 30)}
                            width={spot.iconWidth ? spot.iconWidth * 2.4 : 60}
                            height={spot.iconHeight ? spot.iconHeight * 2.4 : 60}
                            preserveAspectRatio="xMidYMid meet"
                          />
                          <motion.image
                            href={spot.customIcon}
                            x={spot.x - (spot.iconWidth ? spot.iconWidth * 1.2 : 30)}
                            y={spot.y - (spot.iconHeight ? spot.iconHeight * 1.2 : 30)}
                            width={spot.iconWidth ? spot.iconWidth * 2.4 : 60}
                            height={spot.iconHeight ? spot.iconHeight * 2.4 : 60}
                            preserveAspectRatio="xMidYMid meet"
                            style={{ filter: 'url(#solid-grey)' }}
                            initial={false}
                            animate={{ opacity: isDiscovered ? 0 : 1 }}
                            transition={{ duration: 0.5 }}
                          />
                        </>
                      ) : (
                        <>
                          <g>
                            <circle
                              cx={spot.x}
                              cy={spot.y}
                              r="12"
                              className="fill-[#FFFFFF] stroke-black/20 stroke-1"
                            />
                            <path
                              d="M 0,-6 L 1.5,-2 L 6,-1.5 L 2.5,1.5 L 3.5,6 L 0,4 L -3.5,6 L -2.5,1.5 L -6,-1.5 L -1.5,-2 Z"
                              transform={`translate(${spot.x}, ${spot.y})`}
                              className="fill-black"
                            />
                          </g>
                          <motion.g
                            style={{ filter: 'url(#solid-grey)' }}
                            initial={false}
                            animate={{ opacity: isDiscovered ? 0 : 1 }}
                            transition={{ duration: 0.5 }}
                          >
                            <circle
                              cx={spot.x}
                              cy={spot.y}
                              r="12"
                              className="fill-[#FFFFFF] stroke-black/20 stroke-1"
                            />
                            <path
                              d="M 0,-6 L 1.5,-2 L 6,-1.5 L 2.5,1.5 L 3.5,6 L 0,4 L -3.5,6 L -2.5,1.5 L -6,-1.5 L -1.5,-2 Z"
                              transform={`translate(${spot.x}, ${spot.y})`}
                              className="fill-black"
                            />
                          </motion.g>
                        </>
                      )}
                    </g>
                  </motion.g>
                );
              })}
            </motion.svg>
          </motion.div>
        </div>

        {/* Close */}
        <button
          onClick={onClose}
          aria-label="Close room"
          className="absolute top-4 right-4 lg:top-6 lg:right-6 z-30 w-11 h-11 rounded-full bg-white border-2 border-black flex items-center justify-center hover:bg-stone-100 active:scale-95 transition"
        >
          <X size={20} />
        </button>

        {/* Details Panel */}
        <div className="flex-1 min-h-0 w-full lg:flex-none lg:w-[420px] xl:w-[500px] bg-white/40 lg:backdrop-blur-lg border-t lg:border-t-0 lg:border-l border-white/20 relative z-10 lg:h-full shadow-[-20px_0_50px_rgba(0,0,0,0.05)] flex flex-col overflow-hidden">
          <AnimatePresence mode="wait">
            {!activeHotspot ? (
              <motion.div
                key="room-details"
                initial={{ x: -60, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 60, opacity: 0 }}
                transition={{ duration: 0.35, ease: "easeInOut" }}
                className="flex-1 min-h-0 flex flex-col p-6 md:p-10 lg:p-12"
              >
                <div 
                  ref={scrollRef}
                  onScroll={handleScroll}
                  className={`overflow-y-auto pr-2 custom-scrollbar flex-1 min-h-0 ${getFadeClass()}`}
                >
                  <div className="mb-5 md:mb-8 pr-12 lg:pr-10">
                    <h2 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold leading-[0.95] mb-4">
                      {room.name}
                    </h2>
                    <div className="flex items-center gap-4">
                      <div className="h-2 w-16 bg-black rounded-full" />
                      {room.hotspots.length > 0 && (
                        <span className="text-sm md:text-base font-bold text-stone-600">
                          {foundInRoom} of {room.hotspots.length} found
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <p className="text-base md:text-xl text-stone-900 leading-snug mb-6 md:mb-10 font-medium">
                    {room.description}
                  </p>

                  {room.hotspots.length > 0 ? (
                    <>
                      <p className="text-sm text-stone-500 mb-3">
                        Tap a shape on the map, or pick one here.
                      </p>
                      <ul className="space-y-3">
                        {room.hotspots.map((spot) => {
                          const isDiscovered = discoveredHotspots.has(spot.id);
                          return (
                            <li key={`list-spot-${spot.id}`}>
                              <motion.button
                                onClick={(e) => onHotspotClick(spot, e)}
                                onMouseEnter={() => setHoveredSpotId(spot.id)}
                                onMouseLeave={() => setHoveredSpotId(null)}
                                onFocus={() => setHoveredSpotId(spot.id)}
                                onBlur={() => setHoveredSpotId(null)}
                                whileTap={{ scale: 0.98 }}
                                className={`w-full min-h-[76px] flex items-center gap-4 p-3 pr-4 rounded-[1.75rem] border-2 transition-colors text-left ${
                                  isDiscovered 
                                    ? 'border-black bg-white/60 hover:bg-white' 
                                    : 'border-dashed border-black/25 hover:border-black/60 hover:bg-white/40'
                                }`}
                              >
                                <span className="w-14 h-14 rounded-2xl bg-white border-2 border-black/10 flex items-center justify-center shrink-0 overflow-hidden">
                                  {spot.customIcon ? (
                                    <img
                                      src={spot.customIcon}
                                      alt=""
                                      className="w-11 h-11 object-contain"
                                      style={isDiscovered ? undefined : { filter: 'brightness(0)', opacity: 0.35 }}
                                    />
                                  ) : (
                                    <MapPin size={22} />
                                  )}
                                </span>
                                <span className="flex-1 min-w-0">
                                  <span className="block font-black text-stone-900 text-lg md:text-xl leading-tight">
                                    {isDiscovered ? spot.title : '???'}
                                  </span>
                                  <span className="block text-sm text-stone-500 font-medium truncate">
                                    {isDiscovered ? (spot.acquired ?? spot.description) : 'Tap to reveal'}
                                  </span>
                                </span>
                                <ChevronRight size={20} className="text-stone-400 shrink-0" />
                              </motion.button>
                            </li>
                          );
                        })}
                      </ul>
                    </>
                  ) : (
                    <div className="p-10 rounded-[2rem] border-2 border-dashed border-black/10 text-center">
                      <p className="text-stone-400 font-bold text-lg">Nothing hidden here yet.</p>
                    </div>
                  )}
                </div>

                <motion.button
                  onClick={onClose}
                  whileTap={{ scale: 0.98 }}
                  className="mt-5 md:mt-8 w-full py-4 md:py-5 bg-black text-white rounded-[2rem] text-base md:text-lg font-black hover:bg-stone-800 transition-colors flex items-center justify-center gap-3"
                >
                  <Home size={22} />
                  Back to floor plan
                </motion.button>
              </motion.div>
            ) : (
              <motion.div
                key={`hotspot-details-${activeHotspot.id}`}
                initial={{ x: -60, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 60, opacity: 0 }}
                transition={{ duration: 0.35, ease: "easeInOut" }}
                className="flex-1 min-h-0 flex flex-col p-6 md:p-10 lg:p-12 lg:pt-24"
              >
                <div className="flex-1 min-h-0 overflow-y-auto pr-2 custom-scrollbar">
                  <div className="w-full aspect-[4/3] max-h-[22vh] md:max-h-[30vh] lg:max-h-[42vh] rounded-[1.5rem] md:rounded-[2rem] overflow-hidden border-4 border-black bg-stone-100 flex items-center justify-center">
                    {activeHotspot.image ? (
                      <img 
                        src={activeHotspot.image} 
                        alt={activeHotspot.title}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <MapPin size={56} className="text-stone-300" />
                    )}
                  </div>

                  <div className="mt-5 md:mt-8 space-y-3">
                    <h3 className="text-3xl md:text-4xl lg:text-5xl font-display font-bold leading-none">
                      {activeHotspot.title}
                    </h3>
                    <div className="h-1.5 w-14 bg-black rounded-full" />
                    <p className="text-base md:text-lg lg:text-xl text-stone-800 leading-snug font-medium">
                      {activeHotspot.description}
                    </p>
                    {activeHotspot.acquired && (
                      <p className="pt-1 flex items-center gap-2 text-stone-500 text-sm md:text-base">
                        <MapPin size={16} className="shrink-0" />
                        {activeHotspot.acquired}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-5 md:mt-8 flex gap-3">
                  <motion.button
                    onClick={() => onActiveHotspotChange(null)}
                    whileTap={{ scale: 0.98 }}
                    className="flex-1 min-w-0 py-4 md:py-5 px-4 bg-white/70 text-black border-2 border-black rounded-[2rem] text-base md:text-lg font-black hover:bg-white transition-colors flex items-center justify-center gap-2"
                  >
                    <ArrowLeft size={20} className="shrink-0" />
                    <span className="truncate">{room.name}</span>
                  </motion.button>
                  {nextHotspot && (
                    <motion.button
                      onClick={(e) => onHotspotClick(nextHotspot, e)}
                      whileTap={{ scale: 0.98 }}
                      className="flex-1 min-w-0 py-4 md:py-5 px-4 bg-black text-white rounded-[2rem] text-base md:text-lg font-black hover:bg-stone-800 transition-colors flex items-center justify-center gap-2"
                    >
                      <span className="truncate">Next item</span>
                      <ChevronRight size={20} className="shrink-0" />
                    </motion.button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
};
