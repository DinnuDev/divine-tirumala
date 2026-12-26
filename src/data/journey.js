// Chapters, choreography and the places where a story can be opened.
import { groundH, pathX, pathY, YP, HILLS } from '../core/layout.js';

const on = (x, z, h) => [x, groundH(x, z) + h, z];
const walk = (z, h = 1.75, dx = 0) => [pathX(z) + dx, pathY(z) + h, z];
const F = YP + 0.38;

export const CHAPTERS = [
  { id: 'foothills', n: 1, title: 'The Sacred Foothills', te: 'పాదం', place: 'Tirupati, below the Seshachalam hills', start: { p: [1, 790], look: [0, 30, 300] }, z: 1000 },
  { id: 'alipiri', n: 2, title: 'Alipiri and the Sacred Steps', te: 'అలిపిరి', place: 'The pilgrim stair', start: { p: [3, 522], look: [-6, 8, 470] }, z: 530 },
  { id: 'hills', n: 3, title: 'The Seven Sacred Hills', te: 'ఏడు కొండలు', place: 'The overlook of the seven hills', start: { p: [pathX(62) - 10, 60], look: [-200, 120, 90] }, z: 184 },
  { id: 'forest', n: 4, title: 'The Sacred Landscape', te: 'తిరుమల', place: 'The upper forest', start: { p: [pathX(-125), -125], look: [pathX(-150), YP + 2, -160] }, z: -98 },
  { id: 'temple', n: 5, title: 'The Great Temple', te: 'ఆలయం', place: 'Before the Mahadwaram', start: { p: [1.5, -448], look: [0, YP + 9, -484] }, z: -424 },
  { id: 'sanctum', n: 6, title: 'The Divine Sanctum', te: 'గర్భగృహం', place: 'Bangaru Vakili', start: { p: [0, -531], look: [0, YP + 2, -560] }, z: -523.4 },
];

const stair = []; for (let z = 424; z > 214; z -= 21) stair.push({ t: 4.6, p: walk(z, 1.8, Math.sin(z) * 0.5), l: [pathX(z - 15), pathY(z - 15) + 1.9, z - 15], fov: 50 });

// t = seconds from the previous key. cap = line shown on arrival at that key. ui: 'hide' clears the interface.
export const INTRO = [
  { t: 0, p: [-70, 62, 1010], l: [-40, 92, 200], fov: 30 },
  { t: 18, p: [-42, 50, 890], l: [-20, 94, 200], fov: 29 },
  { t: 20, p: [-14, 42, 772], l: [-3, 88, 200], fov: 27 },
];
export const SHOTS = {
  foothills: [
    { t: 0, p: [-14, 42, 772], l: [-3, 88, 200], fov: 27, cap: 'Where the mountains touch the heavens\u2026' },
    { t: 9, p: [0, 26, 735], l: [-4, 72, 200], fov: 34, cap: 'Begins the sacred journey to Tirumala.' },
    { t: 9, p: [4, 10, 672], l: [-3, 46, 200], fov: 40 },
    { t: 8, p: [1, 5, 620], l: [-4, 20, 380], fov: 44, cap: 'Those who set out look first to the hills, and fold their hands.' },
    { t: 8, p: [2, 4.4, 545], l: [-9, 9, 480], fov: 46 },
  ],
  alipiri: [
    { t: 0, p: [2, 4.4, 545], l: [-9, 9, 480], fov: 46, cap: 'Alipiri. Garuda kneels where the climb begins.' },
    { t: 7, p: [-5.5, 3.6, 517], l: [-13, 10.2, 500], fov: 48 },
    { t: 6, p: [-2.5, 3.7, 505], l: [-12, 10.4, 498], fov: 46 },
    { t: 7, p: [0.5, 4.0, 474], l: [0, 10.5, 449], fov: 50 },
    { t: 6, p: [0, 3.8, 452], l: [0, 6.5, 430], fov: 52, cap: 'On every step, turmeric and kumkum: a vow made with the hands.' },
    ...stair.map((s, i) => (i === 4 ? { ...s, cap: 'The hills are held to be the body of Adisesha. Many walk them barefoot.' } : s)),
    { t: 5, p: walk(209, 2.2, 1.5), l: [pathX(192), pathY(192) + 9, 192], fov: 50, cap: 'Gali Gopuram, the tower of the winds.' },
  ],
  hills: [
    { t: 0, p: walk(209, 2.2, 1.5), l: [pathX(192), pathY(192) + 9, 192], fov: 50 },
    { t: 7, p: [-34, 122, 262], l: [-150, 128, 190], fov: 46, ui: 'hide' },
    { t: 9, p: [-58, 214, 420], l: [-250, 158, 320], fov: 44, hill: 'seshadri' },
    { t: 9, p: [-170, 262, 372], l: [-440, 172, 200], fov: 44, hill: 'neeladri' },
    { t: 9, p: [-235, 286, 205], l: [-555, 198, 20], fov: 44, hill: 'garudadri' },
    { t: 9, p: [-205, 296, 50], l: [-440, 212, -170], fov: 44, hill: 'anjanadri' },
    { t: 9, p: [-110, 262, 52], l: [-262, 168, -110], fov: 44, hill: 'vrishabhadri' },
    { t: 9, p: [-52, 250, -120], l: [-240, 206, -385], fov: 42, hill: 'narayanadri' },
    { t: 9, p: [44, 214, -250], l: [-24, 170, -720], fov: 42, hill: 'venkatadri' },
    { t: 8, p: [60, 172, -150], l: [0, 124, -420], fov: 46 },
    { t: 8, p: [pathX(-104) + 1, YP + 6, -92], l: [pathX(-140), YP + 3, -140], fov: 50 },
  ],
  forest: [
    { t: 0, p: [pathX(-104) + 1, YP + 6, -92], l: [pathX(-140), YP + 3, -140], fov: 50, cap: 'The upper forest. Bells carry through the mist.' },
    { t: 6, p: walk(-122, 1.8), l: [pathX(-150) - 1, YP + 2.4, -150], fov: 50 },
    { t: 7, p: walk(-164, 1.8), l: [-30, YP + 1, -184], fov: 50 },
    { t: 6, p: [-42, YP - 1.2, -183.5], l: [-82, YP + 1.5, -185], fov: 48, cap: 'Akasa Ganga, the Ganga of the sky.' },
    { t: 8, p: [-60, YP - 3.0, -182], l: [-83, YP + 3.6, -185.5], fov: 48 },
    { t: 7, p: [-46, YP + 0.2, -188], l: [-20, YP + 1.8, -205], fov: 50 },
    { t: 7, p: walk(-226, 1.9), l: [pathX(-256), YP + 2, -258], fov: 50 },
    { t: 7, p: walk(-272, 1.9, 2), l: [60, YP - 1, -285], fov: 50 },
    { t: 7, p: [64, YP - 1.6, -276], l: [82, YP - 1.4, -287], fov: 48, cap: 'Papavinasanam, where faults are washed away.' },
    { t: 7, p: [68, YP + 3, -294], l: [82, YP - 1, -284], fov: 48 },
    { t: 9, p: [42, YP + 34, -345], l: [50, YP + 4, -470], fov: 46, cap: 'And then, through the trees, the temple.' },
    { t: 9, p: [54, YP + 6, -417], l: [80, YP + 1.5, -462], fov: 46, cap: 'Swami Pushkarini, the Lord\u2019s own tank.' },
    { t: 8, p: [57, YP + 1.9, -436], l: [79, YP + 3, -460], fov: 44 },
    { t: 8, p: [59, YP + 2.0, -482], l: [71, YP + 6.5, -506], fov: 50, cap: 'Varaha gave Srinivasa a home here. Pilgrims greet him first.' },
    { t: 6, p: [55.5, YP + 2.2, -486], l: [51, YP + 2.6, -498], fov: 48, cap: 'Vakula Devi, who loved him as a mother.' },
  ],
  temple: [
    { t: 0, p: [55.5, YP + 2.2, -486], l: [51, YP + 2.6, -498], fov: 48 },
    { t: 7, p: [36, YP + 6, -450], l: [2, YP + 10, -486], fov: 46, ui: 'hide' },
    { t: 8, p: [6, YP + 2.2, -441], l: [0, YP + 10, -484], fov: 46, cap: 'The temple of Sri Venkateswara.' },
    { t: 8, p: [0.6, YP + 1.5, -463], l: [0, YP + 12.5, -484], fov: 52 },
    { t: 7, p: [4.8, YP + 10.5, -469.5], l: [0.5, YP + 11.5, -480], fov: 40, ui: 'hide' },
    { t: 7, p: [0, YP + 2, -474], l: [0, YP + 2.6, -492], fov: 50 },
    { t: 6, p: [0.4, YP + 1.8, -488], l: [0, YP + 5.5, -505], fov: 52, cap: 'The gilded flagstaff, where pride is set down.' },
    { t: 6, p: [2.9, YP + 2.6, -497.5], l: [0, YP + 9, -506], fov: 54 },
    { t: 8, p: [12.5, YP + 15, -506], l: [2, YP + 13, -540], fov: 46, ui: 'hide' },
    { t: 8, p: [17, YP + 17.5, -533], l: [0, YP + 13.2, -566], fov: 44, cap: 'Ananda Nilayam, the abode of bliss.', ui: 'hide' },
    { t: 10, p: [19.5, YP + 14, -563], l: [0, YP + 13.6, -566], fov: 42, ui: 'hide' },
    { t: 8, p: [9.8, YP + 16.6, -553], l: [1.2, YP + 15.4, -565.5], fov: 36, ui: 'hide' },
    { t: 9, p: [1.5, YP + 19, -540], l: [0, YP + 14.5, -566], fov: 42, ui: 'hide' },
    { t: 8, p: [10, YP + 9.5, -521.6], l: [2, YP + 5, -534], fov: 48 },
    { t: 7, p: [1.2, YP + 2.3, -521.4], l: [0, YP + 2.4, -536], fov: 50, cap: 'The golden door.' },
  ],
  sanctum: [
    { t: 0, p: [1.2, YP + 2.3, -521.4], l: [0, YP + 2.4, -536], fov: 50 },
    { t: 7, p: [0, F + 1.7, -531], l: [0, F + 2, -545], fov: 50, ui: 'hide' },
    { t: 8, p: [0, F + 1.68, -541], l: [0, F + 1.95, -556], fov: 48, ui: 'hide' },
    { t: 8, p: [0, F + 1.68, -550.5], l: [0, F + 2.0, -566], fov: 44, ui: 'hide' },
    { t: 9, p: [0, F + 1.7, -558.2], l: [0, F + 2.0, -567], fov: 38, ui: 'hide' },
    { t: 9, p: [0, F + 1.95, -561.9], l: [0, F + 2.04, -567.2], fov: 38, ui: 'hide' },
    { t: 10, p: [0.3, F + 2.5, -563.6], l: [0, F + 2.62, -567.2], fov: 24, ui: 'hide' },
    { t: 9, p: [-0.28, F + 2.15, -562.9], l: [0, F + 2.1, -567.2], fov: 30, ui: 'hide' },
    { t: 9, p: [0, F + 1.98, -561.9], l: [0, F + 2.04, -567.2], fov: 38, cap: 'Om Namo Venkatesaya', final: true, ui: 'hide' },
  ],
};

// The whole route in one flight. The points only need to be roughly right: CameraController lifts them clear and evens out the speed.
const above = (z, h, dx = 0) => [pathX(z) + dx, pathY(z) + h, z];
export const FLIGHT = {
  time: 118, gaze: [0, YP + 13, -566],
  points: [[-34, 74, 1010], [-10, 42, 830], [12, 24, 690], [3, 16, 580], [0, 27, 500], [0, 30, 449], above(400, 15), above(340, 13, 1), above(280, 13), above(232, 19), above(192, 40), [-40, 146, 140], [-120, 178, 128], [-225, 192, 150], [-322, 190, 98], [-352, 196, -10], [-345, 208, -118], [-268, 226, -215], [-165, 196, -248], [-92, 152, -216], [-34, 128, -196], [14, 128, -238], [40, 130, -300], [58, 124, -372], [84, 118, -424], [104, 122, -470], [98, 134, -540], [52, 146, -612], [-18, 150, -640], [-62, 146, -590], [-58, 136, -510], [-30, 126, -446], [4, 122, -424], [9, 131, -446], [3, 146, -474], [0, 146, -506], [0.5, 137, -530]],
  caps: [{ t: 0 }, { t: 5, cap: 'The whole path, in one breath.' }, { t: 24, cap: 'The pilgrim stair.' }, { t: 46, cap: 'The valleys of the seven hills.' }, { t: 74, cap: 'The upper forest.' }, { t: 88, cap: 'Swami Pushkarini.' }, { t: 108, cap: 'Ananda Nilayam.' }, { t: 118 }],
};
const hill = Object.fromEntries(HILLS.map((h) => [h.id, h]));
// r = distance at which the marker appears; hills are read from the overlook and from the air
export const HOTSPOTS = [
  { id: 'garuda', p: [-13.5, 12.2, 500], r: 45, ch: 1 }, { id: 'alipiri', p: [0, 9.8, 455], r: 42, ch: 1 },
  { id: 'steps', p: [pathX(368) + 1, pathY(368) + 2.6, 368], r: 26, ch: 1 }, { id: 'gali', p: [pathX(192), pathY(192) + 11, 198], r: 60, ch: 1 },
  { id: 'descent', p: [pathX(62) - 13, pathY(62) + 2.4, 67.2], r: 24, ch: 2 },
  ...HILLS.map((h) => ({ id: h.id, p: [h.x, h.y + 14, h.z], r: h.id === 'venkatadri' ? 760 : 620, ch: 2, hill: true, band: [230, -330], label: hill[h.id].name })),
  { id: 'forest', p: [pathX(-118) + 6.4, YP + 3.6, -118], r: 22, ch: 3 }, { id: 'akasa', p: [-80, YP + 4, -185], r: 42, ch: 3 }, { id: 'papa', p: [82, YP - 0.2, -285], r: 40, ch: 3 },
  { id: 'pushkarini', p: [80, YP + 5.6, -455], r: 52, ch: 3 }, { id: 'varaha', p: [72, YP + 5.2, -498], r: 34, ch: 3 }, { id: 'vakula', p: [51, YP + 3.2, -495], r: 22, ch: 3 },
  { id: 'gopuram', p: [0, YP + 7.3, -478.6], r: 42, ch: 4 }, { id: 'dhwaja', p: [0, YP + 4.4, -505.5], r: 20, ch: 4, zone: [-486, -520] },
  { id: 'padmavati', p: [13.6, YP + 2.6, -532], r: 17, ch: 4, zone: [-517, -592] }, { id: 'ananda', p: [0, YP + 13.6, -561.5], r: 46, ch: 4, zone: [-486, -600], minY: YP + 1 },
  { id: 'bangaru', p: [0, F + 3.9, -535.6], r: 15, ch: 5, zone: [-519, -536] }, { id: 'kulasekhara', p: [0.95, F + 0.45, -558.0], r: 9.5, ch: 5, zone: [-537, -559] },
  { id: 'lord', p: [1.75, F + 1.7, -566], r: 9.5, ch: 5, zone: [-548, -567] },
];
