// Five short scenes of divine grace, one after each of the first five chapters. Every one is a traditional
// account told in plain words, with its source named. Nothing here is a quotation.
import { terrainH, YP, HAMLET } from '../core/layout.js';

export const POND = { x: 38, z: 760, y: terrainH(38, 760) + 0.35 }, AK = { x: -72, y: YP - 5, z: -185 }, HUT = HAMLET, F = YP + 0.38;
// the path Garuda flies: position at second t
export const flight = (t) => { const u = t / 21; return [-150 + 172 * u, 252 + 10 * Math.sin(u * 3.1), -30 + 160 * u]; };
const rel = (o) => (dx, dy, dz) => [o.x + dx, o.y + dy, o.z + dz], P = rel(POND), A = rel(AK), H = rel(HUT), S = (x, y, z) => [x, F + y, z], near = (t, dx, dy, dz) => { const b = flight(t); return [b[0] + dx, b[1] + dy, b[2] + dz]; };

// parts: camera keys, as in journey.js. A new part begins after a breath of darkness.
export const GRACE = [
  { id: 'gajendra', title: 'Gajendra and the crocodile', src: 'Gajendra Moksha, from the Bhagavata Purana, Book 8', parts: [[
    { t: 0, p: P(13, 4, 18), l: P(-5, 1.0, -3), fov: 34, cap: 'An elephant king came to a lake to drink, and a crocodile took hold of him.' },
    { t: 7, p: P(3.4, 1.9, 6.4), l: P(-5, 0.9, -3), fov: 40, cap: 'When all his strength was gone, he lifted a lotus and called on the Lord.' },
    { t: 6, p: P(0.4, 1.4, 5.4), l: P(-5.4, 1.1, -2.6), fov: 46, cap: 'The discus came before the call had ended.' },
    { t: 5, p: P(0.6, 1.5, 6.2), l: P(-5.4, 1.7, -2.6), fov: 48 },
    { t: 7, p: P(8, 3.2, 14), l: P(-5, 3.0, -3), fov: 46 }]] },
  { id: 'garuda', title: 'The hill that was carried here', src: 'Venkatachala Mahatmya, as retold in temple tradition', parts: [[
    { t: 0, p: near(0, 84, 4, 58), l: near(0, 0, 15, 0), fov: 42, cap: 'Vishnu wished to dwell on earth, and sent Garuda for his pleasure hill.' },
    { t: 7, p: near(7, 62, 8, 34), l: near(7, 0, 14, 0), fov: 46, cap: 'Garuda bore Kridachala down from Vaikuntha.' },
    { t: 6, p: near(13, 42, 14, 60), l: near(13, 0, 12, 0), fov: 48, cap: 'So the hill beneath the pilgrim\u2019s feet is itself held to be a gift.' },
    { t: 8, p: near(17, 62, 30, 96), l: near(21, -10, 6, -20), fov: 44 }]] },
  { id: 'nambi', title: 'Tirumalai Nambi and the hunter', src: 'Sri Vaishnava tradition of Akasa Ganga', parts: [[
    { t: 0, p: A(17, 2.8, 9.5), l: A(5.6, 0.1, 2.8), fov: 40, cap: 'Each day the aged Tirumalai Nambi carried water a long way for the Lord.' },
    { t: 6.5, p: A(10.6, 1.8, 6.4), l: A(4, 0.7, 1.6), fov: 40, cap: 'A young hunter asked for it, and drank the pot dry.' },
    { t: 5, p: A(12.5, 2.2, 4), l: A(-9, 3.4, 0), fov: 54, cap: 'Then he shot an arrow into the hill, and a spring answered.' },
    { t: 6, p: A(11.5, 2.6, 2.6), l: A(-10, 5.6, 0), fov: 58 },
    { t: 6, p: A(16, 3.0, 5), l: A(-6, 4.6, 0), fov: 46, cap: 'Nambi understood then who had been thirsty.' },
    { t: 4, p: A(17.5, 3.2, 5.6), l: A(-6, 4.6, 0), fov: 45 }]] },
  { id: 'bhima', title: 'The potter\u2019s flowers', src: 'Venkatachala Mahatmya, the story of Bhima and King Tondaman', parts: [[
    { t: 0, p: H(12, 3.0, 9), l: H(0, 1.3, -2), fov: 40, cap: 'Bhima the potter had no hour free for the temple. At home he offered flowers of clay.' },
    { t: 7, p: H(4.4, 1.7, 3.4), l: H(1.4, 0.8, -1.6), fov: 40 },
    { t: 6, p: H(3.4, 1.5, 1.3), l: H(1.4, 1.35, -2.0), fov: 40 }], [
    { t: 0, p: S(1.05, 1.62, -561.0), l: S(-0.1, 0.18, -566.4), fov: 32, sound: 'bell', cap: 'King Tondaman, who gave gold, found flowers of clay at the Lord\u2019s feet.' },
    { t: 7, p: S(0.45, 1.42, -563.2), l: S(0, 0.1, -566.4), fov: 30, cap: 'What was given with love had arrived.' },
    { t: 6, p: S(0.3, 1.36, -563.6), l: S(0, 0.12, -566.4), fov: 28 }]] },
  { id: 'kulasekhara', title: 'To be a step at this door', src: 'After the Perumal Tirumozhi of Kulasekhara Alvar, in paraphrase', parts: [[
    { t: 0, p: S(1.3, 1.75, -547.2), l: S(0, 1.3, -558.3), fov: 44, cap: 'Kulasekhara was a king. He asked for no throne here.' },
    { t: 7, p: S(0.85, 1.25, -552.0), l: S(-0.1, 0.7, -558.4), fov: 42, cap: 'He wished to be a step at this door, and so always see the Lord.' },
    { t: 7, p: S(0.8, 0.85, -554.2), l: S(-0.05, 0.3, -558.4), fov: 42, cap: 'The threshold still bears his name: Kulasekhara padi.' },
    { t: 7, p: S(0.1, 1.35, -553.2), l: S(0, 1.2, -558.6), fov: 50 }]] },
];
export const partId = (k, i) => 'grace' + k + '-' + i;
