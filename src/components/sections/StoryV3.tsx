import { useEffect, useRef, useState } from "react";
import { isLite } from "@/lib/perf";
import { BadgeCheck, Handshake, Receipt, Truck } from "lucide-react";
import { services } from "@/data/siteContent";
import { onScrollFrame } from "@/lib/smoothScroll";

/**
 * Services scroll story, frame by frame:
 *  1. The reach stacker drives in from the left to the stack and locks onto the grey container
 *  2. It lifts it and turns to face us                                    (119 video frames)
 *  3. The empty truck slides in, the container is lowered onto it, the spreader lifts away
 *  4. The truck pulls out: the frame zooms out, a black panel rises with the services
 *  5. The camera rises over the truck to top-down; the road slides in under it (119 frames)
 *  6. The truck drives the road through a junction and down between the services
 *  7. Fog rolls over, then the ship sails on, held for a while with "Why AGS Trade"
 *  8. Clouds and a huge plane sweep across into the next section
 *
 * Scenes 1-6 are drawn on one 2D canvas in "stage" units (the 1280 x 720 video frame).
 * The ship pull-back is drawn on the same canvas; sky and text are DOM layers on top.
 */

const V = (n: string) => `/story/v3/${n}`;
const FRAMES = 119;

const VALUES = [
  {
    title: "Verified suppliers",
    text: "Every maker is checked before we place your order.",
    icon: BadgeCheck,
  },
  {
    title: "One point of contact",
    text: "A named manager from enquiry to delivery.",
    icon: Handshake,
  },
  {
    title: "Clear, honest quotes",
    text: "Product, packing and shipping in one price.",
    icon: Receipt,
  },
  {
    title: "Shipping handled",
    text: "Booked with trusted shipping and courier partners.",
    icon: Truck,
  },
];

// ---------- stage geometry ----------
const BG = "#ffffff"; // the clip's own white
const ROAD = "#141316"; // the clip's band
const GROUND1 = 679;
const TS = 1.125;
// the truck stands on the same ground line as the stacker (its wheels end at row 548 of the 720-high frames)
const TRUCK = { x: 90.25, y: GROUND1 - 548 * TS, w: 1280 * TS, h: 714 * TS };
const GROUND2 = TRUCK.y + 548 * TS;
const TRUCK_C = { x: TRUCK.x + 639.5 * TS, y: TRUCK.y + 360 * TS };
const RISE = { x: TRUCK.x, y: TRUCK.y, w: 1280 * TS, h: 720 * TS };
const SHIP = 63; // the wide shot of the whole ship sailing, every frame, played as you scroll (clouds roll in at the end)
const SHIP_CU = 1; // roughly where the pull-back is well under way
// the light grey container column the truck lines up with, as fractions of the ship frame's width
// the centre container of the deck (the truck lands on it) and the deck's full width, as fractions of the frame;
// full-size frames (1920 x 1080); phones use a 540-wide centre slice
const SHIP_COL = {
  d: { cx: 959.25 / 1920, w: 66 / 1920, deck: 960 / 1920, fw: 1440, fh: 810 },
  m: { cx: 269.25 / 540, w: 66 / 540, deck: 960 / 540, fw: 540, fh: 1080 },
};
// wheel centres in the 1280x720 truck frames (x, y), tyre radius 47: they are spun as the truck moves
const WHEELS = [
  [180, 501],
  [286, 500],
  [391, 501],
  [777, 502],
  [1090, 501],
] as const;
// wheel centre (x, y) and how round it still is (1 = side-on) in each camera-rise frame, for spinning
const RISE_WHEELS: number[][] = [
  [180, 501, 1.0, 286, 500, 1.0, 391, 501, 1.0, 777, 502, 1.0, 1090, 501, 1.0],
  [180, 501, 1.0, 286, 500, 1.0, 391, 501, 1.0, 777, 502, 1.0, 1090, 501, 1.0],
  [180, 501, 1.0, 286, 500, 1.0, 391, 501, 1.0, 777, 502, 1.0, 1090, 501, 1.0],
  [180, 501, 1.0, 286, 500, 1.0, 391, 501, 1.0, 777, 502, 1.0, 1090, 501, 1.0],
  [180, 501, 1.0, 286, 500, 1.0, 391, 501, 1.0, 777, 502, 1.0, 1090, 501, 1.0],
  [180, 502, 1.0, 286, 501, 1.0, 391, 502, 1.0, 777, 503, 1.0, 1090, 502, 1.0],
  [180, 502, 1.0, 286, 501, 1.0, 391, 502, 1.0, 777, 503, 1.0, 1090, 502, 1.0],
  [180, 502, 1.0, 286, 501, 1.0, 391, 502, 1.0, 777, 503, 1.0, 1090, 502, 1.0],
  [180, 503, 1.0, 286, 502, 1.0, 391, 503, 1.0, 777, 504, 1.0, 1090, 503, 1.0],
  [180, 503, 1.0, 286, 502, 1.0, 391, 503, 1.0, 777, 504, 1.0, 1090, 503, 1.0],
  [180, 504, 1.0, 286, 503, 1.0, 391, 504, 1.0, 777, 505, 1.0, 1090, 504, 1.0],
  [180, 505, 1.0, 286, 504, 1.0, 391, 505, 1.0, 777, 506, 1.0, 1090, 505, 1.0],
  [180, 505, 1.0, 286, 504, 1.0, 391, 505, 1.0, 777, 506, 1.0, 1090, 505, 1.0],
  [180, 506, 1.0, 286, 505, 1.0, 391, 506, 1.0, 777, 507, 1.0, 1090, 506, 1.0],
  [180, 507, 1.0, 286, 506, 1.0, 391, 507, 1.0, 777, 508, 1.0, 1090, 507, 1.0],
  [180, 508, 1.0, 286, 507, 1.0, 391, 508, 1.0, 777, 509, 1.0, 1090, 508, 1.0],
  [180, 509, 1.0, 286, 508, 1.0, 391, 509, 1.0, 777, 510, 1.0, 1090, 509, 1.0],
  [180, 510, 1.0, 286, 509, 1.0, 391, 510, 1.0, 777, 511, 1.0, 1090, 510, 1.0],
  [180, 511, 1.0, 286, 510, 1.0, 391, 511, 1.0, 777, 512, 1.0, 1090, 511, 1.0],
  [180, 512, 1.0, 286, 511, 1.0, 391, 512, 1.0, 777, 514, 1.0, 1090, 513, 1.0],
  [180, 514, 1.0, 286, 513, 1.0, 391, 514, 1.0, 777, 515, 1.0, 1090, 514, 1.0],
  [179, 515, 1.0, 286, 514, 1.0, 391, 515, 1.0, 777, 516, 1.0, 1090, 515, 1.0],
  [179, 516, 1.0, 286, 515, 1.0, 391, 516, 1.0, 777, 518, 1.0, 1091, 517, 1.0],
  [179, 518, 1.0, 286, 517, 1.0, 391, 518, 1.0, 777, 519, 1.0, 1091, 518, 1.0],
  [179, 519, 1.0, 286, 518, 1.0, 391, 520, 1.0, 777, 521, 1.0, 1091, 520, 1.0],
  [179, 521, 1.0, 285, 520, 1.0, 391, 521, 1.0, 777, 523, 1.0, 1091, 522, 1.0],
  [179, 523, 1.0, 285, 522, 1.0, 391, 523, 1.0, 777, 524, 1.0, 1091, 523, 1.0],
  [179, 524, 1.0, 285, 523, 1.0, 391, 524, 1.0, 777, 526, 1.0, 1091, 525, 1.0],
  [179, 526, 1.0, 285, 525, 1.0, 391, 526, 1.0, 777, 527, 1.0, 1091, 526, 1.0],
  [179, 527, 1.0, 285, 526, 1.0, 391, 527, 1.0, 777, 529, 1.0, 1091, 528, 1.0],
  [179, 529, 1.0, 285, 528, 0.99, 391, 529, 1.0, 777, 531, 1.0, 1091, 530, 1.0],
  [179, 531, 1.0, 285, 529, 0.99, 391, 531, 1.0, 777, 532, 1.0, 1091, 531, 1.0],
  [179, 532, 1.0, 285, 531, 0.98, 391, 532, 1.0, 777, 534, 1.0, 1091, 533, 1.0],
  [
    179, 534, 0.99, 285, 533, 0.97, 391, 534, 1.0, 777, 536, 1.0, 1091, 535,
    1.0,
  ],
  [
    179, 536, 0.99, 285, 535, 0.96, 391, 536, 1.0, 777, 538, 1.0, 1091, 537,
    1.0,
  ],
  [
    179, 538, 0.99, 285, 537, 0.96, 391, 539, 1.0, 777, 540, 1.0, 1091, 539,
    0.99,
  ],
  [
    179, 540, 0.98, 285, 539, 0.95, 391, 541, 1.0, 777, 542, 1.0, 1091, 541,
    0.99,
  ],
  [
    179, 543, 0.97, 285, 542, 0.95, 391, 543, 0.99, 777, 545, 1.0, 1091, 543,
    0.99,
  ],
  [
    180, 545, 0.96, 286, 544, 0.95, 391, 546, 0.99, 777, 547, 1.0, 1091, 546,
    0.99,
  ],
  [
    180, 548, 0.96, 286, 547, 0.95, 391, 548, 0.98, 777, 549, 0.99, 1090, 548,
    0.98,
  ],
  [
    180, 550, 0.96, 286, 549, 0.95, 391, 550, 0.97, 777, 552, 0.99, 1090, 550,
    0.97,
  ],
  [
    180, 552, 0.96, 286, 551, 0.95, 391, 552, 0.96, 777, 553, 0.98, 1090, 552,
    0.96,
  ],
  [
    180, 553, 0.95, 286, 552, 0.95, 391, 554, 0.96, 777, 555, 0.97, 1090, 554,
    0.96,
  ],
  [
    180, 554, 0.95, 286, 554, 0.95, 391, 555, 0.95, 777, 556, 0.96, 1090, 554,
    0.96,
  ],
  [
    180, 555, 0.95, 286, 554, 0.95, 391, 555, 0.95, 777, 556, 0.96, 1090, 555,
    0.95,
  ],
  [
    181, 555, 0.95, 286, 554, 0.95, 391, 556, 0.95, 777, 556, 0.95, 1090, 555,
    0.95,
  ],
  [
    181, 555, 0.95, 287, 554, 0.94, 391, 555, 0.95, 777, 556, 0.95, 1089, 555,
    0.95,
  ],
  [
    181, 554, 0.94, 287, 554, 0.94, 392, 555, 0.95, 777, 556, 0.95, 1089, 554,
    0.94,
  ],
  [
    182, 554, 0.94, 287, 554, 0.93, 392, 554, 0.94, 777, 555, 0.95, 1089, 554,
    0.94,
  ],
  [
    182, 554, 0.93, 287, 553, 0.92, 392, 554, 0.94, 777, 555, 0.95, 1089, 554,
    0.93,
  ],
  [
    182, 554, 0.92, 288, 553, 0.91, 392, 554, 0.93, 777, 555, 0.94, 1089, 553,
    0.92,
  ],
  [
    182, 554, 0.91, 288, 553, 0.91, 392, 554, 0.92, 776, 555, 0.94, 1088, 553,
    0.91,
  ],
  [
    183, 553, 0.91, 288, 553, 0.89, 392, 554, 0.91, 776, 555, 0.93, 1088, 553,
    0.91,
  ],
  [
    183, 554, 0.9, 288, 553, 0.89, 392, 554, 0.9, 776, 555, 0.92, 1088, 553,
    0.89,
  ],
  [
    183, 553, 0.91, 288, 553, 0.88, 393, 554, 0.89, 776, 555, 0.91, 1087, 553,
    0.89,
  ],
  [
    184, 553, 0.92, 289, 553, 0.87, 393, 554, 0.88, 776, 555, 0.89, 1087, 553,
    0.88,
  ],
  [
    184, 552, 0.93, 289, 552, 0.88, 393, 554, 0.87, 776, 555, 0.88, 1087, 553,
    0.87,
  ],
  [
    184, 551, 0.94, 289, 552, 0.89, 393, 554, 0.88, 776, 555, 0.87, 1086, 553,
    0.86,
  ],
  [
    185, 551, 0.94, 289, 551, 0.89, 393, 553, 0.89, 776, 555, 0.88, 1086, 553,
    0.86,
  ],
  [
    185, 551, 0.94, 289, 551, 0.91, 393, 553, 0.89, 776, 554, 0.89, 1086, 553,
    0.84,
  ],
  [
    185, 550, 0.96, 289, 550, 0.92, 394, 552, 0.91, 776, 554, 0.89, 1086, 553,
    0.84,
  ],
  [
    186, 550, 0.95, 290, 549, 0.94, 394, 552, 0.92, 776, 553, 0.91, 1085, 554,
    0.83,
  ],
  [
    186, 550, 0.95, 290, 548, 0.95, 394, 551, 0.94, 776, 552, 0.92, 1085, 554,
    0.82,
  ],
  [
    186, 549, 0.95, 290, 548, 0.95, 394, 550, 0.95, 776, 551, 0.94, 1084, 554,
    0.81,
  ],
  [
    187, 549, 0.95, 290, 548, 0.95, 394, 550, 0.95, 776, 550, 0.95, 1084, 554,
    0.8,
  ],
  [
    187, 549, 0.95, 291, 548, 0.95, 395, 549, 0.95, 776, 550, 0.95, 1084, 554,
    0.79,
  ],
  [
    187, 549, 0.94, 291, 547, 0.94, 395, 549, 0.95, 776, 550, 0.95, 1083, 553,
    0.78,
  ],
  [
    188, 548, 0.94, 291, 547, 0.94, 395, 549, 0.94, 776, 549, 0.95, 1083, 553,
    0.77,
  ],
  [
    188, 548, 0.93, 291, 547, 0.93, 395, 549, 0.94, 776, 549, 0.94, 1083, 553,
    0.76,
  ],
  [
    188, 548, 0.92, 292, 547, 0.92, 395, 548, 0.93, 776, 549, 0.94, 1082, 553,
    0.74,
  ],
  [
    189, 548, 0.91, 292, 546, 0.91, 395, 548, 0.92, 775, 548, 0.93, 1082, 553,
    0.73,
  ],
  [
    189, 548, 0.89, 292, 546, 0.89, 396, 548, 0.91, 775, 548, 0.92, 1082, 553,
    0.72,
  ],
  [
    189, 548, 0.88, 293, 546, 0.88, 396, 547, 0.89, 775, 548, 0.91, 1081, 552,
    0.71,
  ],
  [
    190, 547, 0.86, 293, 546, 0.86, 396, 547, 0.88, 775, 548, 0.89, 1081, 552,
    0.7,
  ],
  [
    190, 547, 0.85, 293, 546, 0.85, 396, 547, 0.86, 775, 547, 0.88, 1081, 552,
    0.69,
  ],
  [
    190, 547, 0.84, 293, 545, 0.84, 396, 546, 0.85, 775, 547, 0.86, 1080, 552,
    0.68,
  ],
  [
    191, 546, 0.82, 293, 545, 0.82, 396, 546, 0.84, 774, 547, 0.85, 1080, 551,
    0.67,
  ],
  [
    191, 546, 0.81, 294, 545, 0.81, 397, 546, 0.82, 774, 546, 0.84, 1080, 551,
    0.66,
  ],
  [
    191, 546, 0.79, 294, 544, 0.79, 397, 545, 0.81, 774, 546, 0.82, 1079, 550,
    0.64,
  ],
  [
    192, 545, 0.78, 294, 544, 0.78, 397, 545, 0.79, 774, 545, 0.81, 1079, 550,
    0.63,
  ],
  [
    192, 544, 0.77, 294, 543, 0.76, 397, 544, 0.78, 774, 545, 0.79, 1078, 549,
    0.61,
  ],
  [
    192, 544, 0.76, 295, 543, 0.75, 397, 544, 0.76, 774, 544, 0.78, 1078, 549,
    0.6,
  ],
  [
    193, 543, 0.74, 295, 542, 0.74, 398, 543, 0.75, 774, 544, 0.77, 1078, 548,
    0.59,
  ],
  [
    193, 543, 0.73, 295, 542, 0.72, 398, 543, 0.74, 774, 543, 0.76, 1077, 548,
    0.57,
  ],
  [
    193, 542, 0.72, 295, 542, 0.71, 398, 542, 0.72, 774, 543, 0.76, 1077, 547,
    0.56,
  ],
];
// ---------- the handling clip (scrubbed, frame by frame) ----------
// one continuous shot: the stacker loads the container onto the truck, then the camera pulls back onto the band
const KV = 133;
const KV_W = 1920;
const KV_H = 1080;
const KV_EDGE = 0.4481; // the band's top edge (fraction of the frame height) once the camera has pulled back
const KV_TRUCK = { x0: 314, x1: 1269, y0: 290, y1: 482 }; // the loaded truck in the last frame (1920 x 1080)
// its wheel centres in the last frame (x), their height and the tyre radius, for spinning them
const KV_WHEELS = [490, 565, 640, 972.5, 1187.5];
const KV_WHEEL_Y = 459;
const KV_WHEEL_R = 23;
// where the truck is in every clip frame (found by matching its wheels): the left edge and top of its rear
// axle group, and its scale against the last frame (0 = not in shot yet), and how far its wheels have
// turned by then (radians: negative while it backs in, then still while it is loaded)
const KV_TRACK: (number[] | 0)[] = [
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  [-1005.71, 809.8, 1.3],
  [-869.44, 809.8, 1.3],
  [-741.11, 809.8, 1.3],
  [-620.63, 809.8, 1.3],
  [-507.92, 809.8, 1.3],
  [-402.89, 809.8, 1.3],
  [-305.46, 809.8, 1.3],
  [-215.52, 809.8, 1.3],
  [-132.97, 809.8, 1.3],
  [-57.7, 809.8, 1.3],
  [10.4, 809.8, 1.3],
  [71.46, 809.8, 1.3],
  [125.61, 809.8, 1.3],
  [173.0, 809.8, 1.3],
  [213.78, 809.8, 1.3],
  [248.12, 809.8, 1.3],
  [276.24, 809.8, 1.3],
  [298.33, 809.8, 1.3],
  [314.68, 809.8, 1.3],
  [325.61, 809.8, 1.3],
  [331.55, 809.8, 1.3],
  [333.2, 809.8, 1.3],
  [333.2, 809.8, 1.3],
  [333.2, 809.8, 1.3],
  [333.2, 809.8, 1.3],
  [333.2, 809.8, 1.3],
  [333.2, 809.8, 1.3],
  [333.2, 809.8, 1.3],
  [333.2, 809.8, 1.3],
  [333.2, 809.8, 1.3],
  [333.2, 809.8, 1.3],
  [333.2, 809.8, 1.3],
  [333.2, 809.8, 1.3],
  [333.2, 809.8, 1.3],
  [333.2, 809.8, 1.3],
  [333.2, 809.8, 1.3],
  [333.2, 809.8, 1.3],
  [333.2, 809.8, 1.3],
  [333.2, 809.8, 1.3],
  [333.2, 809.8, 1.3],
  [333.2, 809.8, 1.3],
  [333.2, 809.8, 1.3],
  [333.2, 809.8, 1.3],
  [333.3, 809.6, 1.3],
  [333.7, 808.3, 1.3],
  [334.8, 804.6, 1.3],
  [337.1, 797.6, 1.29],
  [340.8, 785.9, 1.28],
  [346.4, 768.6, 1.27],
  [354.1, 744.3, 1.25],
  [364.4, 712.1, 1.22],
  [377.6, 670.6, 1.19],
  [394.1, 618.9, 1.15],
  [410.6, 567.2, 1.11],
  [423.8, 525.7, 1.08],
  [434.1, 493.5, 1.05],
  [441.8, 469.2, 1.03],
  [447.4, 451.9, 1.02],
  [451.1, 440.2, 1.01],
  [453.4, 433.2, 1.0],
  [454.5, 429.5, 1.0],
  [454.9, 428.2, 1.0],
  [455.0, 428.0, 1.0],
];
const KV_ANG = [
  0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
  0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
  0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
  0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
  0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 4.8257, 9.3833, 13.6754,
  17.7048, 21.4743, 24.9868, 28.2454, 31.2535, 34.0143, 36.5317, 38.8094,
  40.8515, 42.6626, 44.2474, 45.6113, 46.76, 47.7002, 48.4393, 48.9861, 49.3516,
  49.5501, 49.6054, 49.6054, 49.6054, 49.6054, 49.6054, 49.6054, 49.6054,
  49.6054, 49.6054, 49.6054, 49.6054, 49.6054, 49.6054, 49.6054, 49.6054,
  49.6054, 49.6054, 49.6054, 49.6054, 49.6054, 49.6054, 49.6054, 49.6054,
  49.6054, 49.6054, 49.6054, 49.6054, 49.6054, 49.6054, 49.6054, 49.6054,
  49.6054, 49.6054, 49.6054, 49.6054, 49.6054, 49.6054, 49.6054, 49.6054,
  49.6054, 49.6054, 49.6054,
];
// the cut-out truck (kv-truck.webp) is this box of the last frame; wheel turns are slowed to read clearly
const KV_CUT = { x0: 300, y0: 270, x1: 1290, y1: 484 };
const WHEEL_K = 0.35;
const NO_LINES = false;
const LINE = "rgba(255,255,255,0.16)"; // one dark-grey centre line, under the middle of the truck
const STRIP_TURN = 46; // radians the wheels turn while the services strip slides past
const RISE_TRUCK = { x0: 57, x1: 1217, y0: 188, y1: 548 }; // our truck in the first camera-rise frame (1280 x 720)

// ---------- the turn clip: the camera swings over the truck from the side to straight down ----------
const TURN = 143;
// the road band's top and bottom rows at the left and at the right edge of every turn frame (1920 x 1080)
const TURN_BAND: number[][] = [
  [661, 1079, 661, 1079],
  [661, 1079, 661, 1079],
  [661, 1079, 661, 1079],
  [660, 1079, 660, 1079],
  [660, 1078, 660, 1078],
  [659, 1078, 659, 1078],
  [659, 1078, 659, 1078],
  [658, 1077, 658, 1077],
  [657, 1077, 657, 1077],
  [656, 1076, 656, 1076],
  [655, 1076, 655, 1076],
  [654, 1075, 654, 1075],
  [652, 1075, 652, 1075],
  [651, 1074, 651, 1074],
  [649, 1073, 649, 1073],
  [647, 1072, 647, 1072],
  [646, 1071, 646, 1071],
  [644, 1070, 644, 1070],
  [642, 1069, 642, 1069],
  [640, 1068, 640, 1068],
  [637, 1067, 637, 1067],
  [635, 1066, 635, 1066],
  [633, 1065, 633, 1065],
  [630, 1063, 630, 1063],
  [628, 1062, 628, 1062],
  [625, 1061, 625, 1061],
  [622, 1059, 622, 1059],
  [620, 1058, 620, 1058],
  [617, 1056, 617, 1056],
  [614, 1055, 614, 1055],
  [611, 1053, 611, 1053],
  [608, 1052, 608, 1052],
  [604, 1050, 604, 1050],
  [601, 1049, 601, 1049],
  [598, 1047, 598, 1047],
  [594, 1045, 594, 1045],
  [591, 1043, 591, 1043],
  [587, 1042, 587, 1042],
  [584, 1040, 584, 1040],
  [580, 1038, 580, 1038],
  [576, 1036, 576, 1036],
  [573, 1034, 573, 1034],
  [569, 1032, 569, 1032],
  [565, 1030, 565, 1030],
  [561, 1028, 561, 1028],
  [557, 1026, 557, 1026],
  [553, 1024, 553, 1024],
  [549, 1022, 549, 1022],
  [545, 1020, 545, 1020],
  [541, 1018, 541, 1018],
  [536, 1016, 536, 1016],
  [532, 1014, 532, 1014],
  [528, 1011, 528, 1011],
  [524, 1009, 524, 1009],
  [519, 1007, 519, 1007],
  [515, 1005, 515, 1005],
  [510, 1003, 510, 1003],
  [506, 1000, 506, 1000],
  [502, 998, 502, 998],
  [497, 996, 497, 996],
  [493, 993, 493, 993],
  [488, 991, 488, 991],
  [484, 989, 484, 989],
  [479, 987, 479, 987],
  [474, 984, 474, 984],
  [470, 982, 470, 982],
  [465, 980, 465, 980],
  [461, 977, 461, 977],
  [456, 975, 456, 975],
  [451, 973, 451, 973],
  [447, 970, 447, 970],
  [442, 968, 442, 968],
  [438, 965, 438, 965],
  [433, 963, 433, 963],
  [428, 961, 428, 961],
  [424, 958, 424, 958],
  [419, 956, 419, 956],
  [414, 954, 414, 954],
  [410, 951, 410, 951],
  [405, 949, 405, 949],
  [401, 947, 401, 947],
  [396, 945, 396, 945],
  [392, 942, 392, 942],
  [387, 940, 387, 940],
  [383, 938, 383, 938],
  [378, 935, 378, 935],
  [374, 933, 374, 933],
  [369, 931, 369, 931],
  [365, 929, 365, 929],
  [361, 926, 361, 926],
  [356, 924, 356, 924],
  [352, 922, 352, 922],
  [348, 920, 348, 920],
  [344, 918, 344, 918],
  [340, 916, 340, 916],
  [335, 914, 335, 914],
  [331, 912, 331, 912],
  [327, 909, 327, 909],
  [323, 907, 323, 907],
  [319, 905, 319, 905],
  [316, 904, 316, 904],
  [312, 902, 312, 902],
  [308, 900, 308, 900],
  [304, 898, 304, 898],
  [301, 896, 301, 896],
  [297, 894, 297, 894],
  [293, 892, 293, 892],
  [290, 891, 290, 891],
  [287, 889, 287, 889],
  [283, 887, 283, 887],
  [280, 885, 280, 885],
  [277, 884, 277, 884],
  [274, 882, 274, 882],
  [271, 881, 271, 881],
  [268, 879, 268, 879],
  [265, 878, 265, 878],
  [262, 876, 262, 876],
  [259, 875, 259, 875],
  [257, 874, 257, 874],
  [254, 872, 254, 872],
  [252, 871, 252, 871],
  [249, 870, 249, 870],
  [247, 869, 247, 869],
  [245, 868, 245, 868],
  [243, 866, 243, 866],
  [241, 865, 241, 865],
  [239, 864, 239, 864],
  [237, 864, 237, 864],
  [235, 863, 235, 863],
  [234, 862, 234, 862],
  [232, 861, 232, 861],
  [231, 860, 231, 860],
  [230, 860, 230, 860],
  [228, 859, 228, 859],
  [227, 859, 227, 859],
  [226, 858, 226, 858],
  [226, 858, 226, 858],
  [225, 857, 225, 857],
  [224, 857, 224, 857],
  [224, 857, 224, 857],
  [224, 857, 224, 857],
  [223, 857, 223, 857],
  [223, 857, 223, 857],
];
// the truck's middle (x, y) and length in every frame, so its size and place on screen can be steered smoothly
const TURN_TRACK: number[][] = [
  [957.1, 551.1, 1060.2],
  [957.2, 551.2, 1060.4],
  [957.3, 551.3, 1060.6],
  [957.4, 551.4, 1060.8],
  [957.4, 551.5, 1061.2],
  [957.3, 551.5, 1061.4],
  [957.2, 551.5, 1061.6],
  [957.1, 551.5, 1061.8],
  [957.0, 551.5, 1062.0],
  [957.0, 551.5, 1062.0],
  [957.0, 551.5, 1062.0],
  [957.0, 551.5, 1062.0],
  [957.0, 551.5, 1062.0],
  [957.0, 551.5, 1062.0],
  [957.0, 551.5, 1062.0],
  [957.0, 551.5, 1062.0],
  [957.0, 551.5, 1062.0],
  [957.0, 551.6, 1062.0],
  [957.0, 551.7, 1062.0],
  [957.0, 552.0, 1062.0],
  [957.0, 552.4, 1062.0],
  [957.0, 552.8, 1062.0],
  [957.0, 553.1, 1062.0],
  [957.0, 553.4, 1062.0],
  [957.0, 553.5, 1062.0],
  [957.0, 553.5, 1062.0],
  [957.0, 553.5, 1062.0],
  [957.0, 553.5, 1062.0],
  [957.0, 553.5, 1062.0],
  [957.1, 553.5, 1062.2],
  [957.2, 553.5, 1062.6],
  [957.3, 553.3, 1063.2],
  [957.4, 553.0, 1064.2],
  [957.4, 552.6, 1065.4],
  [957.3, 552.1, 1066.4],
  [957.2, 551.6, 1067.2],
  [957.1, 551.2, 1067.8],
  [957.0, 550.7, 1068.0],
  [957.0, 550.2, 1068.0],
  [957.0, 549.6, 1068.0],
  [957.0, 548.9, 1068.4],
  [957.0, 548.3, 1069.2],
  [957.0, 547.7, 1070.4],
  [957.0, 547.1, 1071.6],
  [957.0, 546.7, 1072.8],
  [957.0, 546.1, 1073.6],
  [957.0, 545.5, 1074.0],
  [957.0, 545.1, 1074.0],
  [956.9, 544.5, 1074.2],
  [956.8, 543.9, 1074.6],
  [956.7, 543.3, 1075.0],
  [956.6, 542.7, 1075.8],
  [956.5, 542.1, 1076.8],
  [956.6, 541.8, 1077.8],
  [956.7, 541.2, 1078.6],
  [956.8, 540.9, 1079.4],
  [956.9, 540.6, 1079.8],
  [957.0, 540.1, 1080.0],
  [957.0, 539.6, 1080.0],
  [957.0, 539.4, 1080.0],
  [957.0, 539.1, 1080.0],
  [957.0, 538.8, 1080.0],
  [957.0, 538.7, 1080.0],
  [957.0, 538.5, 1080.0],
  [957.0, 538.2, 1080.0],
  [957.0, 538.0, 1080.0],
  [957.0, 537.7, 1080.0],
  [957.0, 537.4, 1080.0],
  [957.0, 537.2, 1080.0],
  [957.0, 537.1, 1080.0],
  [957.0, 537.0, 1080.0],
  [957.0, 537.0, 1080.0],
  [957.0, 537.0, 1080.0],
  [957.0, 537.0, 1080.0],
  [957.0, 536.9, 1080.0],
  [957.0, 536.8, 1080.0],
  [957.0, 536.7, 1080.0],
  [957.0, 536.6, 1080.0],
  [957.0, 536.5, 1080.0],
  [957.0, 536.5, 1080.0],
  [957.1, 536.5, 1080.0],
  [957.2, 536.6, 1080.0],
  [957.4, 536.7, 1080.0],
  [957.6, 536.8, 1080.0],
  [957.8, 536.9, 1080.0],
  [957.9, 537.0, 1079.6],
  [958.0, 537.0, 1079.2],
  [958.0, 537.0, 1078.8],
  [958.0, 537.1, 1078.4],
  [958.1, 537.2, 1078.0],
  [958.2, 537.3, 1077.8],
  [958.3, 537.4, 1077.6],
  [958.4, 537.6, 1077.4],
  [958.5, 537.7, 1077.2],
  [958.5, 537.9, 1077.0],
  [958.5, 538.1, 1077.0],
  [958.5, 538.3, 1077.0],
  [958.5, 538.4, 1077.0],
  [958.5, 538.5, 1077.0],
  [958.5, 538.7, 1077.0],
  [958.5, 538.9, 1077.0],
  [958.5, 539.2, 1077.0],
  [958.5, 539.5, 1077.0],
  [958.6, 539.8, 1076.8],
  [958.7, 539.9, 1076.6],
  [958.8, 540.0, 1076.4],
  [958.9, 540.0, 1076.2],
  [959.0, 540.0, 1076.0],
  [959.0, 540.0, 1076.0],
  [959.2, 540.0, 1075.6],
  [959.4, 540.0, 1075.2],
  [959.6, 540.0, 1074.8],
  [959.8, 540.0, 1074.4],
  [960.0, 540.0, 1074.0],
  [960.0, 540.0, 1074.0],
  [960.0, 540.0, 1074.0],
  [960.0, 540.1, 1074.0],
  [960.0, 540.2, 1074.0],
  [960.0, 540.7, 1074.0],
  [960.0, 541.2, 1074.0],
  [960.0, 541.7, 1074.0],
  [960.0, 542.1, 1074.0],
  [960.0, 542.3, 1074.0],
  [960.0, 542.1, 1074.0],
  [960.0, 541.9, 1074.0],
  [960.0, 541.7, 1074.0],
  [960.0, 541.4, 1074.0],
  [960.0, 541.3, 1074.0],
  [960.0, 541.2, 1074.0],
  [960.0, 541.1, 1074.0],
  [960.0, 540.9, 1074.0],
  [960.0, 540.8, 1074.0],
  [960.0, 540.7, 1074.0],
  [960.0, 540.6, 1074.0],
  [960.0, 540.5, 1074.0],
  [960.0, 540.5, 1074.0],
  [960.0, 540.5, 1074.0],
  [960.0, 540.5, 1074.0],
  [960.0, 540.5, 1074.0],
  [960.0, 540.5, 1074.0],
  [960.0, 540.5, 1074.0],
  [960.0, 540.5, 1074.0],
  [960.0, 540.5, 1074.0],
];
// lane dashes baked into each frame (middle row, height, opacity) and their spacing in frame pixels, so the
// road beside the frame carries the very same dashes
const TURN_DASH: number[][] = [
  [664.0, 1.33, 0.0],
  [664.0, 1.33, 0.0],
  [663.9, 1.34, 0.0],
  [662.9, 1.34, 0.0],
  [662.7, 1.35, 0.0],
  [661.6, 1.36, 0.0],
  [661.4, 1.37, 0.0],
  [660.2, 1.39, 0.0],
  [659.0, 1.4, 0.0],
  [657.7, 1.42, 0.0],
  [656.5, 1.44, 0.0],
  [655.2, 1.46, 0.0],
  [652.9, 1.48, 0.0],
  [651.6, 1.51, 0.0],
  [649.2, 1.54, 0.0],
  [646.9, 1.57, 0.0],
  [645.5, 1.6, 0.0],
  [643.2, 1.63, 0.0],
  [640.9, 1.67, 0.0],
  [638.5, 1.7, 0.0],
  [635.3, 1.74, 0.0],
  [633.0, 1.78, 0.0],
  [630.7, 1.82, 0.0],
  [627.4, 1.86, 0.0],
  [625.1, 1.91, 0.0],
  [621.9, 1.95, 0.005],
  [618.7, 2.0, 0.021],
  [616.5, 2.05, 0.037],
  [613.3, 2.1, 0.053],
  [610.1, 2.15, 0.07],
  [607.0, 2.2, 0.088],
  [603.9, 2.25, 0.105],
  [600.1, 2.31, 0.124],
  [596.9, 2.37, 0.142],
  [593.9, 2.42, 0.161],
  [590.1, 2.48, 0.181],
  [587.2, 2.54, 0.201],
  [583.4, 2.6, 0.221],
  [580.6, 2.66, 0.241],
  [576.8, 2.73, 0.262],
  [573.2, 2.79, 0.283],
  [570.3, 2.86, 0.305],
  [566.9, 2.92, 0.327],
  [563.4, 2.99, 0.349],
  [560.2, 3.06, 0.371],
  [556.7, 3.13, 0.394],
  [553.5, 3.2, 0.417],
  [550.1, 3.27, 0.44],
  [547.1, 3.34, 0.464],
  [544.0, 3.41, 0.488],
  [540.3, 3.48, 0.512],
  [537.4, 3.55, 0.536],
  [534.3, 3.63, 0.56],
  [531.7, 3.7, 0.585],
  [528.5, 3.78, 0.61],
  [525.7, 3.85, 0.635],
  [522.5, 3.93, 0.66],
  [520.2, 4.0, 0.685],
  [517.9, 4.08, 0.711],
  [514.6, 4.16, 0.736],
  [512.4, 4.24, 0.762],
  [509.8, 4.31, 0.788],
  [507.9, 4.39, 0.814],
  [505.5, 4.47, 0.84],
  [503.2, 4.55, 0.866],
  [501.4, 4.63, 0.892],
  [498.9, 4.71, 0.918],
  [497.4, 4.79, 0.944],
  [495.5, 4.87, 0.971],
  [493.7, 4.95, 0.997],
  [492.8, 5.03, 1.0],
  [490.8, 5.11, 1.0],
  [490.0, 5.19, 1.0],
  [488.6, 5.27, 1.0],
  [487.1, 5.35, 1.0],
  [486.1, 5.42, 1.0],
  [484.7, 5.5, 1.0],
  [484.6, 5.58, 1.0],
  [484.1, 5.66, 1.0],
  [482.8, 5.74, 1.0],
  [482.5, 5.82, 1.0],
  [482.5, 5.9, 1.0],
  [482.4, 5.98, 1.0],
  [481.3, 6.05, 1.0],
  [481.4, 6.13, 1.0],
  [481.8, 6.21, 1.0],
  [482.0, 6.28, 1.0],
  [481.9, 6.36, 1.0],
  [482.3, 6.44, 1.0],
  [482.7, 6.51, 1.0],
  [483.6, 6.59, 1.0],
  [484.5, 6.66, 1.0],
  [484.1, 6.73, 1.0],
  [484.7, 6.8, 1.0],
  [486.6, 6.88, 1.0],
  [487.1, 6.95, 1.0],
  [486.9, 7.02, 1.0],
  [489.0, 7.09, 1.0],
  [489.9, 7.16, 1.0],
  [491.0, 7.22, 1.0],
  [493.0, 7.29, 1.0],
  [494.6, 7.36, 1.0],
  [495.3, 7.42, 1.0],
  [496.5, 7.49, 1.0],
  [498.3, 7.55, 1.0],
  [499.6, 7.61, 1.0],
  [502.2, 7.67, 1.0],
  [503.7, 7.73, 1.0],
  [504.7, 7.79, 1.0],
  [505.2, 7.85, 1.0],
  [506.7, 7.9, 1.0],
  [508.2, 7.96, 1.0],
  [509.7, 8.01, 1.0],
  [511.2, 8.06, 1.0],
  [512.7, 8.12, 1.0],
  [514.2, 8.17, 1.0],
  [515.7, 8.21, 1.0],
  [517.2, 8.26, 1.0],
  [519.2, 8.31, 1.0],
  [521.1, 8.35, 1.0],
  [523.0, 8.39, 1.0],
  [524.4, 8.43, 1.0],
  [525.8, 8.47, 1.0],
  [527.6, 8.51, 1.0],
  [528.0, 8.55, 1.0],
  [529.2, 8.58, 1.0],
  [530.5, 8.61, 1.0],
  [531.6, 8.65, 1.0],
  [533.2, 8.67, 1.0],
  [533.8, 8.7, 1.0],
  [534.3, 8.73, 1.0],
  [535.3, 8.75, 1.0],
  [536.1, 8.77, 1.0],
  [536.9, 8.79, 1.0],
  [537.7, 8.81, 1.0],
  [538.3, 8.83, 1.0],
  [538.9, 8.84, 1.0],
  [539.4, 8.85, 1.0],
  [539.8, 8.86, 1.0],
  [540.1, 8.87, 1.0],
  [540.3, 8.88, 1.0],
  [540.5, 8.88, 1.0],
  [540.5, 8.88, 1.0],
];
const TURN_DASH_X = { x0: 945.33, per: 164.926, w: 76.12 };
// truck-top-clip.webp: the last turn frame's truck (1074 px long, middle 105.5 px below its top), with a 12 px margin
const TOP_CLIP = { len: 1074, cy: 105.5, pad: 12 };
const TURN_P0 = [957.0, 551.0]; // the truck's middle in the first frame
const TURN_P1 = [960.0, 540.5]; // and in the last
const TURN_L0 = 1060; // the truck's length in the first frame
const TURN_F0 = { x0: 427, x1: 1487, y0: 441, y1: 660 }; // its box (wheels end at y1)
const TURN_END = { x0: 423, x1: 1497, cy: 540.5 }; // the truck (back of box to front of cab) in the last frame

// ---------- world (top view) ----------
const TL = 1155 * TS;
const WR = 1000; // road width: about three trucks across, like the reference
const LANE = 0.28 * WR; // lane lines either side of the truck's lane
const A = 2600;
const R = 1100;
const B = 7000;
const ARC = (Math.PI / 2) * R;
const XS = A + R;
const S_END = A + ARC + B;
const BOX = {
  x: (56 - 639.5) * TS,
  y: (234 - 360) * TS,
  w: 856 * TS,
  h: 262 * TS,
};
// the clip's truck is longer than this drawing's: its 40ft box is ~4x the cab's length, so the top view
// is drawn this long (front of cab to back of box), which also matches its length/width from above
const TOP_LEN = 1505 * TS;

// ---------- timeline ----------
const T = {
  intro: [0, 0.0365],
  driveIn: [0.0036, 0.0911],
  turn: [0.0911, 0.2095],
  lift: [0.2095, 0.2232], // the stacker raises the container high enough for the truck
  truckIn: [0.2186, 0.2505],
  lower: [0.2505, 0.2706],
  swap: [0.2632, 0.2724],
  release: [0.2732, 0.2961],
  shrink: [0.2961, 0.3598],
  services: [0.3279, 0.4282],
  rise: [0.4282, 0.501],
  road: [0.501, 0.6285],
  hand: [0.6285, 0.6832],
  // the handling clip, then the services strip slides past, then the clip's truck becomes ours for the rise
  clip: [0.002, 0.16],
  strip: [0.165, 0.405],
  swapTruck: [0.405, 0.4282], // the truck reaches the bottom of the page, which slides up onto the ship
  ship: [0.6833, 0.8725], // the wide shot sails up the page, clouds roll in
  sky: [0.8725, 1],
} as const;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p: number, r: readonly [number, number]) =>
  clamp((p - r[0]) / (r[1] - r[0]));
const ease = (t: number) => t * t * (3 - 2 * t);
const easeIO = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const win = (p: number, a: number, b: number, edge = 0.25) => {
  const t = clamp((p - a) / (b - a));
  return ease(Math.min(clamp(t / edge), clamp((1 - t) / edge)));
};

/** Position and heading (radians, 0 = east, +PI/2 = south) along the road. */
function path(s: number): [number, number, number] {
  if (s <= A) return [s, 0, 0];
  if (s <= A + ARC) {
    const a = (s - A) / R;
    return [A + R * Math.sin(a), R - R * Math.cos(a), a];
  }
  return [XS, R + (s - A - ARC), Math.PI / 2];
}

const PAPER = "#ffffff";
const SIDE_MASK =
  "linear-gradient(to right, #000 0%, #000 55%, transparent 100%)";
const FADE_MASK =
  "linear-gradient(to bottom, transparent, #000 18%, #000 82%, transparent)";

// how far the camera has pulled back in each ship frame (1 = the deck close-up); the ship's hull is
// about half the frame wide at 1, so the moving-water effect leaves a band that wide (times this) alone
const SHIP_SCALE = [
  0.133, 0.1304, 0.1281, 0.126, 0.1241, 0.1223, 0.1207, 0.1193, 0.1179, 0.1166,
  0.1153, 0.1142, 0.1131, 0.1121, 0.1111, 0.1103, 0.1094, 0.1086, 0.1078,
  0.1071, 0.1065, 0.1059, 0.1053, 0.1049, 0.1044, 0.104, 0.1036, 0.1032, 0.1029,
  0.1026, 0.1024, 0.1021, 0.1019, 0.1017, 0.1015, 0.1014, 0.1012, 0.1011, 0.101,
  0.1009, 0.1008, 0.1007, 0.1005, 0.1004, 0.1003, 0.1002, 0.1001, 0.1, 0.0998,
  0.0998, 0.0996, 0.0996, 0.0994, 0.0994, 0.0993, 0.0992, 0.0991, 0.099, 0.0989,
  0.0988, 0.0987, 0.0987, 0.0987,
];

/**
 * The sea keeps moving while the page is still: the current ship frame is drawn through a tiny WebGL
 * shader that nudges the water by a pixel or two in slow, overlapping swells (the ship's band is left
 * alone). One texture upload when the frame changes, then a single cheap full-screen pass per tick.
 */
class SeaGL {
  gl: WebGLRenderingContext;
  canvas: HTMLCanvasElement;
  private u: Record<string, WebGLUniformLocation | null> = {};
  static create(canvas: HTMLCanvasElement) {
    try {
      const gl = canvas.getContext("webgl", {
        premultipliedAlpha: true,
        alpha: true,
        preserveDrawingBuffer: false,
        antialias: false,
      });
      return gl ? new SeaGL(canvas, gl) : null;
    } catch {
      return null;
    }
  }
  constructor(canvas: HTMLCanvasElement, gl: WebGLRenderingContext) {
    this.canvas = canvas;
    this.gl = gl;
    const vs = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
    const fs = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D texA,texB;uniform vec4 rectA,rectB;uniform vec2 res;uniform float edge,t,halfW,amp,mixB,veil,sc,glare;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*vn(p);p*=2.03;a*=.5;}return v;}
void main(){
  vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);
  // where the page meets the sea: a ragged, moving line of foam and spray instead of a straight edge
  float d=1e4;float n=.5,n2=.5;
  if(edge>0.5){
    vec2 q=px/sc;
    n=fbm(vec2(q.x*.009,q.y*.014-t*.35));
    n2=fbm(vec2(q.x*.03+7.,q.y*.045+t*.8));
    d=(px.y-edge)/sc+(n-.5)*120.+(n2-.5)*46.;
    if(d<-190.){gl_FragColor=vec4(0.);return;}
  }
  vec2 uv=(px-rectA.xy)/rectA.zw;
  float w=smoothstep(halfW,halfW+0.03,abs(uv.x-0.4996));
  vec2 dd=vec2(sin(uv.y*34.+t*1.25)*.55+sin((uv.x+uv.y)*19.-t*.85)*.45,
              sin(uv.x*28.-t*1.)*.5+sin((uv.x-uv.y)*24.+t*.7)*.5)*amp*w;

  vec3 c=texture2D(texA,clamp((px+dd-rectA.xy)/rectA.zw,0.,1.)).rgb;
  if(mixB>0.001){vec3 cb=texture2D(texB,clamp((px+dd-rectB.xy)/rectB.zw,0.,1.)).rgb;c=mix(c,cb,mixB);}
  c*=1.+.06*w*sin(uv.x*50.+uv.y*43.+t*1.7)*sin(uv.y*30.-t*1.3);
  c=mix(c,vec3(.008,.04,.08),veil);
  // a subtle lens flare: a soft sun glow at the top right and a few faint rings along the line through the centre
  float asp=res.x/res.y;
  vec2 sp=vec2(px.x/res.x*asp,px.y/res.y);
  vec2 sun=vec2(.9*asp,.07);
  if(glare>0.){
    float sd=distance(sp,sun);
    c+=vec3(1.,.86,.64)*exp(-sd*2.6)*.2*glare;
    c+=vec3(1.,.9,.75)*exp(-sd*9.)*.14*glare;
    // a soft horizontal streak through the sun
    c+=vec3(.85,.9,1.)*exp(-abs(sp.y-sun.y)*55.)*exp(-abs(sp.x-sun.x)*1.6)*.09*glare;
    vec2 axis=vec2(.5*asp,.5)-sun;
    float g1=smoothstep(.08,.06,distance(sp,sun+axis*.55));
    float g2=smoothstep(.038,.028,distance(sp,sun+axis*.85));
    float g3=smoothstep(.14,.105,distance(sp,sun+axis*1.35))-smoothstep(.105,.07,distance(sp,sun+axis*1.35));
    float g4=smoothstep(.055,.04,distance(sp,sun+axis*1.75));
    float g5=smoothstep(.02,.012,distance(sp,sun+axis*1.1));
    c+=(vec3(1.,.8,.5)*g1*.07+vec3(.6,.85,1.)*g2*.09+vec3(.7,1.,.8)*g3*.05+vec3(1.,.7,.9)*g4*.07+vec3(1.)*g5*.08)*glare;
  }
  if(d>=1e3){gl_FragColor=vec4(c,1.);return;}
  float seaA=smoothstep(-8.,8.,d);
  float foam=clamp(smoothstep(95.,0.,abs(d-6.))*smoothstep(.36,.62,n2*.75+n*.55-abs(d)/220.),0.,1.);
  float mist=(1.-seaA)*smoothstep(-190.,-10.,d)*(.25+.55*n);
  vec3 white=vec3(.97,.98,1.);
  float a=clamp(seaA+(1.-seaA)*max(foam,mist),0.,1.);
  vec3 rgb=c*seaA*(1.-foam)+white*foam+white*mist*(1.-seaA)*(1.-foam);
  gl_FragColor=vec4(min(rgb,vec3(a)),a);
}`;
    const sh = (type: number, src: string) => {
      const o = gl.createShader(type)!;
      gl.shaderSource(o, src);
      gl.compileShader(o);
      return o;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const a = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const k of [
      "rectA",
      "rectB",
      "res",
      "edge",
      "t",
      "halfW",
      "amp",
      "mixB",
      "texA",
      "texB",
      "veil",
      "sc",
      "glare",
    ])
      this.u[k] = gl.getUniformLocation(prog, k);
    gl.uniform1i(this.u.texA, 0);
    gl.uniform1i(this.u.texB, 1);
  }
  get ok() {
    return !this.gl.isContextLost();
  }
  // recently used frames stay on the graphics card, so scrolling back and forth never sends them again
  private cache = new Map<HTMLImageElement, WebGLTexture>();
  private texFor(img: HTMLImageElement) {
    const gl = this.gl;
    let tx = this.cache.get(img);
    if (tx) {
      this.cache.delete(img);
      this.cache.set(img, tx);
      return tx;
    }
    if (this.cache.size >= 14) {
      const [oldImg, oldTx] = this.cache.entries().next().value as [
        HTMLImageElement,
        WebGLTexture,
      ];
      this.cache.delete(oldImg);
      tx = oldTx;
    } else tx = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    this.cache.set(img, tx);
    return tx;
  }
  /** rects and edge in CSS pixels; scale = the canvas's pixels per CSS pixel */
  draw(
    a: ShipLayer,
    b: ShipLayer | null,
    mixB: number,
    edge: number,
    halfW: number,
    t: number,
    amp: number,
    scale: number,
    veil: number,
    glare = 1,
  ) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texFor(a.img));
    if (b && mixB > 0.001) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.texFor(b.img));
    }
    gl.uniform1i(this.u.texA, 0);
    gl.uniform1i(this.u.texB, 1);
    const rb = b ?? a;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform4f(
      this.u.rectA,
      a.rect[0] * scale,
      a.rect[1] * scale,
      a.rect[2] * scale,
      a.rect[3] * scale,
    );
    gl.uniform4f(
      this.u.rectB,
      rb.rect[0] * scale,
      rb.rect[1] * scale,
      rb.rect[2] * scale,
      rb.rect[3] * scale,
    );
    gl.uniform2f(this.u.res, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.u.edge, edge * scale);
    gl.uniform1f(this.u.t, t);
    gl.uniform1f(this.u.halfW, halfW);
    gl.uniform1f(this.u.amp, amp * scale);
    gl.uniform1f(this.u.mixB, b ? mixB : 0);
    gl.uniform1f(this.u.veil, veil);
    gl.uniform1f(this.u.sc, scale);
    gl.uniform1f(this.u.glare, glare);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}

type ShipLayer = {
  img: HTMLImageElement;
  rect: [number, number, number, number];
};

export default function StoryV3() {
  const [reduce] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  return reduce ? <StoryStatic /> : <StoryFilm />;
}

function StoryFilm() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const skyRef = useRef<HTMLCanvasElement>(null);
  const seaRef = useRef<HTMLCanvasElement>(null);
  const q = useRef<Record<string, HTMLElement | null>>({});
  const r = (k: string) => (el: HTMLElement | null) => {
    q.current[k] = el;
  };
  const cardRefs = useRef<(HTMLLIElement | null)[]>([]);
  const roadRefs = useRef<(HTMLLIElement | null)[]>([]);
  const valueRefs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    const skyCv = skyRef.current;
    const sg = skyCv?.getContext("2d") ?? null;
    let sdpr = 1;
    let nextInner: HTMLElement | null = null;
    // moving water (WebGL); skipped for reduced motion, and the plain frames are used if it's unavailable
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let sea =
      !reduceMotion && seaRef.current ? SeaGL.create(seaRef.current) : null;
    // if a machine can't keep up, the water layer drops resolution, and as a last resort turns itself off
    let seaRes = 1;
    let slowFrames = 0;
    let lastTick = 0;
    let gdpr = 1;
    const seaState = {
      on: false,
      target: 0,
      posS: -1,
      lastT: 0,
      rect: [0, 0, 0, 0] as [number, number, number, number],
      edge: 0,
    };
    const skyState = {
      on: false,
      u: 0,
      img: null as HTMLImageElement | null,
      rect: [0, 0, 0, 0] as [number, number, number, number],
    };
    let seaRaf = 0;
    let lastRender = 0;
    const renderSea = (now: number) => {
      if (!sea || !seaState.on || (mobile && skyState.on)) return false;
      if (now - lastRender < 4) return true; // already drawn this refresh
      lastRender = now;
      // the ship glides toward where the scroll is, every screen refresh, instead of jumping with each scroll event
      const dt = Math.min(0.1, Math.max(0, (now - seaState.lastT) / 1000));
      seaState.lastT = now;
      if (seaState.posS < 0 || Math.abs(seaState.target - seaState.posS) > 12)
        seaState.posS = seaState.target;
      else
        seaState.posS +=
          (seaState.target - seaState.posS) * (1 - Math.exp(-dt * 14));
      const v = shipView(seaState.posS, ...seaState.rect);
      if (!v) return true;
      const veil = skyState.on
        ? 0.4 * (1 - easeIO(clamp(skyState.u / 0.5)))
        : 0.4;
      sea.draw(
        v.a,
        v.b,
        v.mixB,
        seaState.edge,
        v.halfW,
        now / 1000,
        mobile ? 1.6 : 3.6,
        gdpr,
        veil,
        mobile ? 0.6 : 1,
      );
      return true;
    };
    // the fixed sky layer shows the same (moving) sea until the plane wipes it away
    const paintSky = () => {
      if (!sg || !skyState.on) return;
      sg.setTransform(sdpr, 0, 0, sdpr, 0, 0);
      if (sea && seaState.on && !mobile)
        sg.drawImage(sea.canvas, 0, 0, vw, vh); // already has the veil
      else {
        sg.fillStyle = "#0b2a45";
        sg.fillRect(0, 0, vw, vh);
        if (skyState.img) sg.drawImage(skyState.img, ...skyState.rect);
        // the same dark veil as over the ship scene, lifting as the clouds roll in so they stay bright
        sg.fillStyle = `rgba(2,10,20,${(0.4 * (1 - easeIO(clamp(skyState.u / 0.5)))).toFixed(3)})`;
        sg.fillRect(0, 0, vw, vh);
      }
    };
    const seaTick = (now: number) => {
      seaRaf = 0;
      if (sea && lastTick) {
        const dt = now - lastTick;
        slowFrames =
          dt > 21 && dt < 250 ? slowFrames + 1 : Math.max(0, slowFrames - 2);
        if (slowFrames > 14) {
          slowFrames = 0;
          if (seaRes > 0.55) {
            seaRes *= 0.75;
            size();
          } else {
            // too slow even at low resolution: back to plain frames (still smooth, no ripple)
            set(sea.canvas, { display: "none" });
            sea = null;
            seaState.on = false;
            set($("shipTint"), { opacity: "1" });
            lastTick = 0;
            update();
            return;
          }
        }
      }
      lastTick = now;
      if (!renderSea(now)) return;
      paintSky();
      seaRaf = requestAnimationFrame(seaTick);
    };
    const g = canvas?.getContext("2d");
    if (!section || !canvas || !g) return;
    const $ = (k: string) => q.current[k] ?? null;
    const set = (el: HTMLElement | null, css: Partial<CSSStyleDeclaration>) => {
      if (el) Object.assign(el.style, css);
    };
    const show = (
      k: string,
      v: number,
      extra: Partial<CSSStyleDeclaration> = {},
    ) =>
      set($(k), {
        opacity: v.toFixed(3),
        visibility: v < 0.01 ? "hidden" : "visible",
        ...extra,
      });

    let vw = 1440;
    let vh = 900;
    let dpr = 1;
    let mobile = false;
    let p = 0;
    let raf = 0;
    // where the handling clip sits on screen: cover on wide screens; on phones and portrait screens it is
    // framed wider than the screen so the truck stays big, with the final band edge at 36% of the height
    let kvRect: [number, number, number, number] = [0, 0, 1440, 810];
    let phoneFrame = false;
    let stripW = 0;
    let lettersW = 0;
    let cardX: number[] = [];
    let lastY = window.scrollY;
    let lastT = performance.now();
    let speedS = 0;
    let bandFill = ROAD;

    // ---------- images ----------
    const img = (src: string) => {
      const im = new Image();
      im.decoding = "async";
      im.onload = () => {
        onScroll();
        im.decode?.().catch(() => {});
      };
      im.src = src;
      return im;
    };
    const ready = (im?: HTMLImageElement | null) =>
      !!im && im.complete && im.naturalWidth > 0;
    const one: Record<string, HTMLImageElement> = {};
    const kvF: (HTMLImageElement | null)[] = new Array(KV).fill(null);
    const riseCut: (HTMLImageElement | null)[] = new Array(FRAMES).fill(null);
    const turnF: (HTMLImageElement | null)[] = new Array(TURN).fill(null);
    const ship: (HTMLImageElement | null)[] = new Array(SHIP).fill(null);
    let loading = false;
    // Only the frames for the scene on screen and the next one stay in memory: the four sets together are
    // well over a gigabyte once decoded, which can crash a tab. A set loads as you approach its scene and is
    // dropped again once you've scrolled well past it (or back above it).
    const pad = (i: number) => String(i).padStart(3, "0");
    const dir = () => (mobile ? "-m" : "");
    type Group = {
      arr: (HTMLImageElement | null)[];
      n: number;
      path: (i: number) => string;
      r: readonly [number, number];
      on: boolean;
      timers: number[];
      keep0?: boolean;
      delay: number;
    };
    const groups: Group[] = [
      {
        arr: kvF,
        n: KV,
        path: (i) => `kv2${dir()}/${pad(i)}.webp`,
        r: [0, T.rise[0]],
        on: false,
        timers: [],
        keep0: true,
        delay: 0,
      },
      {
        arr: turnF,
        n: TURN,
        path: (i) => `turn${dir()}/${pad(i)}.webp`,
        r: [T.swapTruck[0], T.road[0]],
        on: false,
        timers: [],
        delay: 900,
      },
      {
        arr: ship,
        n: SHIP,
        path: (i) => `ship7${dir()}/${pad(i)}.webp`,
        r: [T.hand[0], 1],
        on: false,
        timers: [],
        delay: 300,
      },
    ];
    const coarseToFine = (n: number) => {
      const o: number[] = [];
      for (let st = 4; st >= 1; st = st >> 1)
        for (let i = 0; i < n; i += st) if (!o.includes(i)) o.push(i);
      return o;
    };
    const loadGroup = (gr: Group) => {
      gr.on = true;
      coarseToFine(gr.n).forEach((i, k) => {
        if (gr.arr[i]) return;
        gr.timers.push(
          window.setTimeout(
            () => (gr.arr[i] = img(V(gr.path(i)))),
            gr.delay + k * 10,
          ),
        );
      });
    };
    const dropGroup = (gr: Group) => {
      gr.on = false;
      gr.timers.forEach(clearTimeout);
      gr.timers = [];
      for (let i = 0; i < gr.n; i++) {
        if (gr.keep0 && i === 0) continue;
        const im = gr.arr[i];
        if (im) {
          im.onload = null;
          im.src = "";
        }
        gr.arr[i] = null;
      }
    };
    const manageFrames = () => {
      if (!loading) return;
      for (const gr of groups) {
        const lead = gr.arr === turnF ? 1 : 0.1; // the turn's frames load with the film, long before the turn
        const tail = gr.arr === turnF ? 0.2 : 0.04;
        const want = gr.r[1] >= p - tail && gr.r[0] <= p + lead;
        if (want && !gr.on) loadGroup(gr);
        else if (!want && gr.on) dropGroup(gr);
      }
    };
    const startLoading = () => {
      if (loading) return;
      loading = true;
      one["truck-top-cab"] = img(V("truck-top-cab.webp"));
      one["kv-truck"] = img(V("kv-truck.webp"));
      one["truck-top-clip"] = img(V("truck-top-clip.webp"));
      one["truck-top-box"] = img(V("truck-top-box-s.webp")); // silver, like the clip's container
      kvF[0] = img(V(`kv2${dir()}/000.webp`)); // the first frame first, so the scene never opens empty
      // the band below the clip is filled in the clip's own (decoded) black, so no seam shows on phones
      kvF[0].addEventListener("load", () => {
        try {
          const t = document.createElement("canvas");
          t.width = 1;
          t.height = 1;
          const tg = t.getContext("2d");
          const im0 = kvF[0]!;
          tg?.drawImage(
            im0,
            0,
            im0.naturalHeight * 0.95,
            im0.naturalWidth,
            im0.naturalHeight * 0.04,
            0,
            0,
            1,
            1,
          );
          const d = tg?.getImageData(0, 0, 1, 1).data;
          if (d) bandFill = `rgb(${d[0]},${d[1]},${d[2]})`;
          onScroll();
        } catch {
          /* keep the default */
        }
      });
      kvF[KV - 1] = img(V(`kv2${dir()}/${pad(KV - 1)}.webp`));
      manageFrames();
    };
    const frame = (
      arr: (HTMLImageElement | null)[],
      i: number,
      lo = 0,
      hi = FRAMES - 1,
    ) => {
      for (let d = 0; d < Math.max(FRAMES, KV); d++) {
        const a = i - d >= lo ? arr[i - d] : null;
        if (ready(a)) return a;
        const b = i + d <= hi ? arr[i + d] : null;
        if (ready(b)) return b;
      }
      return null;
    };

    /** The nearest loaded frame to i and its index (so what is drawn around it matches the frame actually shown). */
    const frameAt = (
      arr: (HTMLImageElement | null)[],
      i: number,
      n: number,
    ): [HTMLImageElement | null, number] => {
      for (let d = 0; d < n; d++) {
        if (i - d >= 0 && ready(arr[i - d])) return [arr[i - d], i - d];
        if (i + d < n && ready(arr[i + d])) return [arr[i + d], i + d];
      }
      return [null, i];
    };

    // between two frames the next one is enlarged to exactly where the camera would be, so the pull-back moves
    // continuously however slowly you scroll; at the start of each step the previous frame (lined up with it)
    // fades out quickly, so there's no jump and no doubled image
    const shipScale = (k: number) =>
      SHIP_SCALE[Math.max(0, Math.min(SHIP_SCALE.length - 1, k))];
    const shipView = (
      posF: number,
      rx: number,
      ry: number,
      rw: number,
      rh: number,
    ) => {
      const at = (im: HTMLImageElement, k: number): ShipLayer => {
        const w = rw * k;
        const h = rh * k;
        return { img: im, rect: [rx + (rw - w) / 2, ry + (rh - h) / 2, w, h] };
      };
      const i = Math.max(0, Math.min(SHIP - 1, Math.floor(posF)));
      const f = posF - i;
      const A = i + 1 < SHIP && ready(ship[i + 1]) ? ship[i + 1] : null;
      const B = ready(ship[i]) ? ship[i] : null;
      if (!A || f < 1e-4) {
        const im = B ?? frame(ship, i, 0, SHIP - 1);
        return im
          ? {
              a: at(im, 1),
              b: null,
              mixB: 0,
              halfW: 0.265 * shipScale(i) * (mobile ? 1920 / 540 : 1),
            }
          : null;
      }
      const sNow = Math.exp(
        lerp(Math.log(shipScale(i)), Math.log(shipScale(i + 1)), f),
      );
      const fo = clamp(f / 0.35);
      const mixB = B ? 1 - fo * fo * (3 - 2 * fo) : 0;
      return {
        a: at(A, sNow / shipScale(i + 1)),
        b: B ? at(B, sNow / shipScale(i)) : null,
        mixB,
        halfW: 0.265 * shipScale(i + 1) * (mobile ? 1920 / 540 : 1),
      };
    };

    const size = () => {
      vw = window.innerWidth;
      // the stage is the full (toolbar-hidden) screen height on phones, so it never leaves a strip at the bottom
      vh = canvas.parentElement?.clientHeight || window.innerHeight;
      mobile = vw < 768;
      // render a little under the screen's full sharpness: far less to draw each frame, barely visible
      dpr = Math.min(window.devicePixelRatio || 1, isLite() ? 1 : 1.25);
      // only reallocate a canvas when its size really changes (phone toolbars fire resize while scrolling)
      const fit = (cv: HTMLCanvasElement, k: number) => {
        const w = Math.round(vw * k);
        const h = Math.round(vh * k);
        if (cv.width !== w) cv.width = w;
        if (cv.height !== h) cv.height = h;
      };
      fit(canvas, dpr);
      phoneFrame = vw < 768 || vw <= vh;
      if (phoneFrame) {
        const w = vw * 1.55;
        const h = (w * KV_H) / KV_W;
        kvRect = [vw / 2 - 0.4 * w, 0.36 * vh - KV_EDGE * h, w, h];
      } else {
        const k = Math.max(vw / KV_W, vh / KV_H);
        kvRect = [(vw - KV_W * k) / 2, (vh - KV_H * k) / 2, KV_W * k, KV_H * k];
      }
      // the strip's sizes come from one unit, so it scales with the screen
      const u = phoneFrame
        ? Math.min(vw / 430, 1.4)
        : Math.min(vw / 1440, vh / 960);
      section!.style.setProperty("--u", `${u.toFixed(4)}px`);
      stripW = 0; // measured again the next time the strip is on screen (it can't be measured while hidden)
      if (sea) {
        gdpr =
          Math.min(
            window.devicePixelRatio || 1,
            isLite() ? 1 : mobile ? 1.35 : 1,
          ) * seaRes;
        fit(sea.canvas, gdpr);
      }
      if (skyCv) {
        sdpr = Math.min(
          window.devicePixelRatio || 1,
          isLite() ? 1 : mobile ? 1.25 : 1,
        );
        fit(skyCv, sdpr);
      }
      update();
    };

    // ---------- the live ship shot: plays on its own so the water keeps moving when you stop scrolling ----------
    let productOpen = false;
    const onProduct = (e: Event) => {
      productOpen = !!(e as CustomEvent<boolean>).detail;
      onScroll();
    };
    function drawImg(
      im: HTMLImageElement | null | undefined,
      x: number,
      y: number,
      w: number,
      h: number,
      alpha = 1,
    ) {
      if (!ready(im) || alpha <= 0.002) return;
      g!.globalAlpha = alpha;
      g!.drawImage(im!, x, y, w, h);
      g!.globalAlpha = 1;
    }
    /** The clip's truck seen from above (stage units, centred, facing east): a long silver 40ft box on a black
     *  cab, tyres peeking out at the sides with their tread rolling by `roll` (distance driven). */
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    function drawTopTruck(_roll: number) {
      // the turn clip's own top-view truck (cut from its last frame), so the truck never changes after the turn
      const front = (1217 - 639.5) * TS;
      const k = TOP_LEN / TOP_CLIP.len;
      const im = one["truck-top-clip"];
      if (ready(im))
        g!.drawImage(
          im!,
          front - TOP_LEN - TOP_CLIP.pad * k,
          -(TOP_CLIP.cy + TOP_CLIP.pad) * k,
          im!.naturalWidth * k,
          im!.naturalHeight * k,
        );
    }
    /** Spin the truck's wheels in a clip frame: each rim is lifted from the frame and turned in place.
     *  (x0, y0, sc) place the truck in that frame, relative to the last frame; [cx, cy, cw, ch] is the frame on screen. */
    function spinWheels(
      fr: HTMLImageElement,
      x0: number,
      y0: number,
      sc: number,
      ang: number,
      cx: number,
      cy: number,
      cw: number,
      ch: number,
    ) {
      const nk = fr.naturalWidth / KV_W;
      const sk = cw / KV_W;
      const rS = KV_WHEEL_R * sc; // radius in frame pixels
      for (const wx of KV_WHEELS) {
        const fx = x0 + (wx - 455) * sc;
        const fy = y0 + (KV_WHEEL_Y - 428) * sc;
        if (fx < -rS || fx > KV_W + rS) continue;
        const ox = cx + fx * sk;
        const oy = cy + fy * sk;
        const rr = rS * sk;
        g!.save();
        g!.beginPath();
        g!.arc(ox, oy, rr, 0, Math.PI * 2);
        g!.clip();
        g!.translate(ox, oy);
        g!.rotate(ang);
        g!.drawImage(
          fr,
          (fx - rS) * nk,
          (fy - rS) * nk,
          2 * rS * nk,
          2 * rS * nk,
          -rr,
          -rr,
          2 * rr,
          2 * rr,
        );
        g!.restore();
      }
      void ch;
    }
    /** The truck's size everywhere after the clip: the clip's own truck length on screen / its top view's length. */
    function sideZ() {
      return (((KV_TRUCK.x1 - KV_TRUCK.x0) / KV_W) * kvRect[2]) / TOP_LEN;
    }
    function truckZ() {
      return Math.min(
        sideZ(),
        ((mobile ? 0.62 : 0.4) * vw) / TOP_LEN,
        (0.5 * vh) / TOP_LEN,
      );
    }
    /** Lane dashes running along a horizontal band, offset by distance travelled. */
    function dashes(
      y: number,
      scale: number,
      travelled: number,
      alpha: number,
    ) {
      if (NO_LINES || alpha <= 0.01) return;
      const dl = 120 * scale;
      const gap = 140 * scale;
      g!.fillStyle = `rgba(255,255,255,${(0.16 * alpha).toFixed(3)})`;
      const off = travelled % (dl + gap);
      for (let x = -off - (dl + gap); x < vw + dl; x += dl + gap)
        g!.fillRect(x, y - 7 * scale, dl, 14 * scale);
    }

    function update() {
      raf = 0;
      const rect = section!.getBoundingClientRect();
      const span = rect.height - vh;
      p = span > 0 ? clamp(-rect.top / span) : 0;
      if (rect.top < vh * 2.5) startLoading();
      manageFrames();

      g!.setTransform(dpr, 0, 0, dpr, 0, 0);
      g!.clearRect(0, 0, vw, vh);

      // camera for the stage scenes
      const K1 = mobile
        ? (vw * 1.3) / 1280
        : Math.min((vw * 0.74) / 1280, (vh * 0.63) / 720);
      const K3 = mobile ? (vw * 0.92) / 1302 : K1 * 0.55;
      const shrink = easeIO(seg(p, T.shrink));
      // drive-in: the camera holds still with the clip's left edge on the screen edge (slightly closer on
      // wide screens), so the stacker comes in from off-screen and the stack stays put on the right;
      // it eases to the normal framing during the turn
      const settle = ease(
        seg(p, [lerp(T.turn[0], T.turn[1], 0.52), T.turn[1]]),
      ); // after the stack has left the turn clip
      const Kd = K1;
      const K0 = lerp(Kd, K1, settle);
      const K = lerp(K0, K3, shrink);
      // the stack's right edge (stage x 1205) sits near the right of the screen, above the chat button
      // (the clip's widened left side is plain page white, so its edge never shows even when on screen)
      const stackX = 1205 - (vw / 2 - Math.max(150, vw * 0.09)) / Kd;
      const startX = mobile ? 640 : lerp(stackX, 640, settle);
      const sx0 = lerp(startX, TRUCK_C.x, shrink);
      const sy0 = lerp(GROUND1, TRUCK_C.y, shrink);
      const ay = lerp(
        vh * (mobile ? 0.66 : 0.73),
        vh * (mobile ? 0.2 : 0.25),
        shrink,
      );
      const OX = vw / 2 - sx0 * K;
      const OY = ay - sy0 * K;
      const toY = (y: number) => OY + y * K;
      const R_ = (b: { x: number; y: number; w: number; h: number }) =>
        [OX + b.x * K, OY + b.y * K, b.w * K, b.h * K] as const;
      const FULL = { x: 0, y: 0, w: 1280, h: 720 };

      const truckIn = easeOut(seg(p, T.truckIn));
      const groundStage = lerp(GROUND1, GROUND2, truckIn);
      const riseT = seg(p, T.rise);
      const riseI = Math.round(riseT * (FRAMES - 1));
      // the truck stays on the road while the camera rises: the band grows from under the wheels to the full road
      const toRoad = easeIO(clamp(riseT / 0.95));
      const travelled = (p - T.release[1]) * vw * 9.88;

      // ===================== the handling clip, the services strip, then the rise (1-5) =====================
      if (p < T.road[0] && p >= T.swapTruck[0]) {
        // 5. the camera closes in on the truck, swings up over it to straight down (the turn clip), and the
        //    clip's road becomes ours. The clip is placed by one smooth mapping the whole way: at its first
        //    frame its truck sits where the zoomed-in truck is, at its last exactly on the road scene's truck.
        const t = seg(p, [T.swapTruck[0], T.road[0]]);
        const [cx, cy, cw, ch] = kvRect;
        const sk = cw / KV_W;
        const z = truckZ();
        const ex = vw / 2;
        const ey = vh * (mobile ? 0.42 : 0.4);
        const front = (1217 - 639.5) * TS;
        const roll = (p - T.swapTruck[0]) * vw * 6;
        // end mapping: the last frame's truck on top of the drawn top view
        const s1 = (TOP_LEN * z) / (TURN_END.x1 - TURN_END.x0);
        const q1x =
          ex + (front - TOP_LEN) * z + (TURN_P1[0] - TURN_END.x0) * s1;
        const q1y = ey + (TURN_P1[1] - TURN_END.cy) * s1;
        // start mapping: the first frame's truck nearly the width of the screen, in the middle
        // start mapping: no zoom — the first frame's truck lands exactly on the truck as it already stands
        const s0 = ((KV_TRUCK.x1 - KV_TRUCK.x0) * sk) / TURN_L0;
        const q0x = cx + KV_TRUCK.x0 * sk + (TURN_P0[0] - TURN_F0.x0) * s0;
        const q0y =
          cy + KV_TRUCK.y1 * sk + (TURN_P0[1] - (TURN_F0.y1 + 1)) * s0;
        const trackAt = (f: number) => {
          const i0 = Math.max(0, Math.min(TURN - 1, Math.floor(f)));
          const i1 = Math.min(TURN - 1, i0 + 1);
          const k = clamp(f - i0);
          return [0, 1, 2].map((j) =>
            lerp(TURN_TRACK[i0][j], TURN_TRACK[i1][j], k),
          );
        };
        const tA = TURN_TRACK[0];
        const tB = TURN_TRACK[TURN - 1];
        // start and end: where the truck's middle lands and how long it is on screen
        const qa = [
          q0x + (tA[0] - TURN_P0[0]) * s0,
          q0y + (tA[1] - TURN_P0[1]) * s0,
          tA[2] * s0,
        ];
        const qb = [
          q1x + (tB[0] - TURN_P1[0]) * s1,
          q1y + (tB[1] - TURN_P1[1]) * s1,
          tB[2] * s1,
        ];
        /** The frame's place on screen at camera progress e, showing frame f: the truck glides and changes
         *  size smoothly from start to end, whatever the clip's own camera does. */
        const map = (e: number, f = e * (TURN - 1)) => {
          const [px, py, len] = trackAt(f);
          const s = lerp(qa[2], qb[2], e) / len;
          return [
            lerp(qa[0], qb[0], e) - px * s,
            lerp(qa[1], qb[1], e) - py * s,
            s,
          ] as const;
        };
        if (mobile) {
          // phones: a clean 2D flip of the cut-out trucks (no clip, so no white box around the truck):
          // the side view folds flat, the top view unfolds, while the ground band opens into the road
          // the road opens over the first third; the flip itself is quick, inside that
          const e = easeIO(clamp(t / 0.34));
          const fl = clamp((t - 0.08) / 0.16); // 0..1 across the flip
          const edge = cy + KV_EDGE * ch;
          const top = lerp(edge, ey - (WR / 2) * z, e);
          const bot = lerp(vh + 2, ey + (WR / 2) * z, e);
          g!.fillStyle = BG;
          g!.fillRect(0, 0, vw, vh);
          g!.fillStyle = ROAD;
          g!.fillRect(0, top, vw, bot - top);
          const la = NO_LINES ? 0 : ease(clamp((t - 0.22) / 0.2));
          if (la > 0.01) {
            g!.fillStyle = `rgba(255,255,255,${(0.16 * la).toFixed(3)})`;
            const per = 260 * z;
            const x0 = ex + ((((-14000 % 260) + 260) % 260) - 260) * z;
            const y = ey - 7 * z;
            for (let x = x0 - Math.ceil(x0 / per + 1) * per; x < vw; x += per)
              g!.fillRect(x, y, 120 * z, 14 * z);
          }
          const sideFront = cx + KV_TRUCK.x1 * sk;
          const sideMid = cy + ((KV_TRUCK.y0 + KV_TRUCK.y1) / 2) * sk;
          const Ls = (KV_TRUCK.x1 - KV_TRUCK.x0) * sk;
          const kEnd = (TOP_LEN * z) / Ls;
          const k = lerp(1, kEnd, e);
          const fx = lerp(sideFront, ex + front * z, e);
          const fy = lerp(sideMid, ey, e);
          // fold to a sliver (never to nothing), swap, unfold: a quick card turn
          const MIN = 0.12;
          if (fl < 0.5) {
            const f1 = lerp(1, MIN, easeIO(fl / 0.5));
            const cut = one["kv-truck"];
            if (ready(cut)) {
              g!.save();
              g!.translate(fx, fy);
              g!.scale(k, k * f1);
              g!.translate(-sideFront, -sideMid);
              g!.drawImage(
                cut!,
                cx + KV_CUT.x0 * sk,
                cy + KV_CUT.y0 * sk,
                (KV_CUT.x1 - KV_CUT.x0) * sk,
                (KV_CUT.y1 - KV_CUT.y0) * sk,
              );
              g!.restore();
            }
          } else {
            const f2 = lerp(MIN, 1, easeIO((fl - 0.5) / 0.5));
            const zz = (k * Ls) / TOP_LEN;
            g!.save();
            g!.translate(fx - front * zz, fy);
            g!.scale(zz, zz * f2);
            drawTopTruck(roll / zz);
            g!.restore();
          }
        } else {
          const tZoom = 0.001; // (no zoom: the clip takes over in place)
          const tC0 = 0.0; // the clip runs from here...
          const tC1 = 0.88; // ...to here, then its road settles into ours
          g!.fillStyle = BG;
          g!.fillRect(0, 0, vw, vh);

          // (a) the side view grows into the clip's first frame: same box, same ground line
          // while the turn's frames are still arriving (a slow phone connection), never show a frame from far
          // along the turn: hold the standing truck in the first half, the top-view truck on the road in the second
          const tcW = clamp((t - tC0) / (tC1 - tC0));
          const wantI = Math.round(tcW * (TURN - 1));
          const nearI = frameAt(turnF, wantI, TURN)[1];
          const missing = !ready(turnF[nearI]) || Math.abs(nearI - wantI) > 12;
          const aClip =
            missing && tcW < 0.5 ? 0 : ease(clamp((t - tC0) / 0.03));
          if (aClip < 1) {
            const a = easeIO(clamp(t / tZoom));
            const [X0, Y0, S0] = map(0);
            const c0x = cx + KV_TRUCK.x0 * sk;
            const c1x = cx + KV_TRUCK.x1 * sk;
            const c1y = cy + KV_TRUCK.y1 * sk;
            const kz = lerp(
              1,
              ((TURN_F0.x1 - TURN_F0.x0) * S0) / (c1x - c0x),
              a,
            );
            const ax = lerp(c0x, X0 + TURN_F0.x0 * S0, a);
            const ay = lerp(c1y, Y0 + (TURN_F0.y1 + 1) * S0, a);
            const edgeY = ay + (cy + KV_EDGE * ch - c1y) * kz;
            g!.fillStyle = bandFill;
            g!.fillRect(0, edgeY, vw, vh - edgeY + 2);
            const cut = one["kv-truck"];
            if (ready(cut)) {
              const rw = (KV_CUT.x1 - KV_CUT.x0) * sk;
              const rh = (KV_CUT.y1 - KV_CUT.y0) * sk;
              const rx = cx + KV_CUT.x0 * sk;
              const ry = cy + KV_CUT.y0 * sk;
              const nk = cut!.naturalWidth / (KV_CUT.x1 - KV_CUT.x0);
              g!.save();
              g!.translate(ax, ay);
              g!.scale(kz, kz);
              g!.translate(-c0x, -c1y);
              g!.drawImage(cut!, rx, ry, rw, rh);
              const rr = KV_WHEEL_R * sk;
              // the wheels roll on, slowing to a stop as the camera closes in (the clip's truck is still)
              const ang =
                KV_ANG[KV - 1] * WHEEL_K +
                STRIP_TURN +
                (vw *
                  6 *
                  (T.road[0] - T.swapTruck[0]) *
                  tZoom *
                  (1 - Math.pow(1 - clamp(t / tZoom), 2))) /
                  2 /
                  rr;
              for (const wx of KV_WHEELS) {
                const ox = cx + wx * sk;
                const oy = cy + KV_WHEEL_Y * sk;
                g!.save();
                g!.beginPath();
                g!.arc(ox, oy, rr, 0, Math.PI * 2);
                g!.clip();
                g!.translate(ox, oy);
                g!.rotate(ang);
                g!.drawImage(
                  cut!,
                  (wx - KV_WHEEL_R - KV_CUT.x0) * nk,
                  (KV_WHEEL_Y - KV_WHEEL_R - KV_CUT.y0) * nk,
                  2 * KV_WHEEL_R * nk,
                  2 * KV_WHEEL_R * nk,
                  -rr,
                  -rr,
                  2 * rr,
                  2 * rr,
                );
                g!.restore();
              }
              g!.restore();
            }
          }

          const u =
            missing && tcW >= 0.5 ? 1 : ease(clamp((t - tC1) / (1 - tC1))); // the clip's road settling into ours
          if (u > 0) {
            // (c, under the clip's last frame) our road, its edges easing from the clip's band to ours
            const [, Y1] = map(1);
            const top = lerp(
              Y1 + TURN_BAND[TURN - 1][0] * s1,
              ey - (WR / 2) * z,
              u,
            );
            const bot = lerp(
              Y1 + (TURN_BAND[TURN - 1][1] + 1) * s1,
              ey + (WR / 2) * z,
              u,
            );
            g!.fillStyle = BG;
            g!.fillRect(0, 0, vw, vh);
            g!.fillStyle = ROAD;
            g!.fillRect(0, top, vw, bot - top);
            const la = NO_LINES ? 0 : ease(clamp((u - 0.2) / 0.6));
            if (la > 0.01) {
              g!.fillStyle = `rgba(255,255,255,${(0.16 * la).toFixed(3)})`;
              const per = 260 * z;
              const x0 = ex + ((((-14000 % 260) + 260) % 260) - 260) * z;
              const y = ey - 7 * z;
              for (let x = x0 - Math.ceil(x0 / per + 1) * per; x < vw; x += per)
                g!.fillRect(x, y, 120 * z, 14 * z);
            }
            // the drawn top view sits exactly under the clip's last frame, which fades off it
            g!.save();
            g!.translate(ex, ey);
            g!.scale(z, z);
            drawTopTruck(roll / z);
            g!.restore();
          }
          // (b) the clip, scrubbed; around it the page and road carry on in its own colours
          const aFrame = missing ? 0 : aClip * (1 - u);
          if (aFrame > 0.002) {
            const tc = clamp((t - tC0) / (tC1 - tC0));
            const fWant = tc * (TURN - 1);
            // while frames are still arriving the nearest loaded one stands in, placed and banded by its own index
            const [fr, fi] = frameAt(turnF, Math.round(fWant), TURN);
            const fF = fr && fi !== Math.round(fWant) ? fi : fWant;
            const [X0f, Y0f, S] = map(easeIO(tc), fF);
            if (fr) {
              // page and road around the frame, never under it (so a part-faded frame shows no white under its road)
              // the frame's outer 3px are left off (resized frames can carry a lighter edge row)
              const IN = 3;
              const W = (1920 - 2 * IN) * S;
              const H = (1080 - 2 * IN) * S;
              const X = X0f + IN * S;
              const Y = Y0f + IN * S;
              // around the frame, its own edge pixels stretched out to the screen's edges: the page and the road
              // (whatever shade the clip gives them in this frame) carry on with no seam
              // the clip's truck stands a touch taller than ours: start it squeezed to our truck's height (from the
              // ground line up) and let it ease back to its own proportions as the camera starts to rise
              const k0 =
                ((KV_TRUCK.y1 - KV_TRUCK.y0) * sk) /
                ((TURN_F0.y1 - TURN_F0.y0) * s0);
              const ky = lerp(k0, 1, easeIO(clamp(tc / 0.3)));
              const gy = Y0f + TURN_BAND[fi][0] * S;
              g!.save();
              g!.translate(0, gy);
              g!.scale(1, ky);
              g!.translate(0, -gy);
              g!.globalAlpha = aFrame;
              const nk = fr.naturalWidth / 1920;
              const sx0 = IN * nk;
              const sx1 = (1920 - IN - 2) * nk;
              const sy0 = IN * nk;
              const sy1 = (1080 - IN - 2) * nk;
              const sw = (1920 - 2 * IN) * nk;
              const sh = (1080 - 2 * IN) * nk;
              const e2 = 2 * nk;
              const xl = Math.ceil(X) + 1;
              const xr = Math.floor(X + W) - 1;
              const yt = Math.ceil(Y) + 1;
              const yb = Math.floor(Y + H) - 1;
              const piece = (
                sx: number,
                sy: number,
                sW: number,
                sH: number,
                dx: number,
                dy: number,
                dW: number,
                dH: number,
              ) => {
                if (dW > 0 && dH > 0)
                  g!.drawImage(fr, sx, sy, sW, sH, dx, dy, dW, dH);
              };
              piece(sx0, sy0, e2, sh, -1, Y, xl + 1, H); // left
              piece(sx1, sy0, e2, sh, xr, Y, vw - xr + 1, H); // right
              piece(sx0, sy0, sw, e2, X, -1, W, yt + 1); // top
              piece(sx0, sy1, sw, e2, X, yb, W, vh - yb + 1); // bottom
              piece(sx0, sy0, e2, e2, -1, -1, xl + 1, yt + 1);
              piece(sx1, sy0, e2, e2, xr, -1, vw - xr + 1, yt + 1);
              piece(sx0, sy1, e2, e2, -1, yb, xl + 1, vh - yb + 1);
              piece(sx1, sy1, e2, e2, xr, yb, vw - xr + 1, vh - yb + 1);
              g!.drawImage(fr, sx0, sy0, sw, sh, X, Y, W, H);
              // the same lane dashes on the road beside the frame
              const [dyc, ddh, dla] = TURN_DASH[fi];
              if (dla > 0.01 && !NO_LINES) {
                g!.fillStyle = `rgba(255,255,255,${(0.16 * dla).toFixed(3)})`;
                const y = Y0f + (dyc - ddh / 2) * S;
                const hgt = Math.max(1, ddh * S);
                const per = TURN_DASH_X.per * S;
                let x = X0f + TURN_DASH_X.x0 * S;
                x -= Math.ceil((x + per) / per) * per;
                for (; x < vw; x += per) {
                  const a = x;
                  const b = x + TURN_DASH_X.w * S;
                  // only outside the frame (inside, the frame has its own)
                  const l1 = Math.min(b, xl);
                  if (l1 > a) g!.fillRect(a, y, l1 - a, hgt);
                  const r0 = Math.max(a, xr);
                  if (b > r0) g!.fillRect(r0, y, b - r0, hgt);
                }
              }
              g!.globalAlpha = 1;
              g!.restore();
            }
          }
        }
      } else if (p < T.rise[0]) {
        // 1-4. one scrubbed clip: the stacker loads the truck and the camera pulls back onto the band.
        //      The vehicles are never drawn or moved in code here: all their motion is in the frames.
        const [cx, cy, cw, ch] = kvRect;
        const fF = seg(p, T.clip) * (KV - 1);
        const fi = Math.round(fF);
        const fr = frame(kvF, fi, 0, KV - 1);
        // the clip's truck in the last frame, on screen, and ours at the start of the rise
        const [rx, ry, rw, rh] = R_(RISE);
        const o0x = rx + (RISE_TRUCK.x0 / 1280) * rw;
        const o1x = rx + (RISE_TRUCK.x1 / 1280) * rw;
        const o0y = ry + (RISE_TRUCK.y0 / 720) * rh;
        const o1y = ry + (RISE_TRUCK.y1 / 720) * rh;
        const c0x = cx + (KV_TRUCK.x0 / KV_W) * cw;
        const c1x = cx + (KV_TRUCK.x1 / KV_W) * cw;
        const c0y = cy + (KV_TRUCK.y0 / KV_H) * ch;
        const c1y = cy + (KV_TRUCK.y1 / KV_H) * ch;
        // the swap: the whole shot glides so its truck lands exactly where ours starts the rise (front and
        // wheels locked together), and the two trucks cross over half way, while both are moving
        const hs = seg(p, T.swapTruck);
        const he = easeIO(hs);
        const sx = lerp(1, (o1x - o0x) / (c1x - c0x), he);
        const sy = lerp(1, (o1y - o0y) / (c1y - c0y), he);
        const ax = lerp(c1x, o1x, he);
        const ay = lerp(c1y, o1y, he);
        const edgeY = cy + KV_EDGE * ch;
        const bandY = hs > 0 ? ay + (edgeY - c1y) * sy : cy + ch - 1;
        g!.fillStyle = BG;
        g!.fillRect(0, 0, vw, vh);
        // below the clip (phones) or under the moved shot: the band carries on
        g!.fillStyle = bandFill;
        g!.fillRect(0, Math.min(bandY, cy + ch - 1), vw, vh);
        if (fr) {
          const aClip = 1 - ease(clamp((hs - 0.42) / 0.3));
          if (aClip > 0.002) {
            g!.save();
            g!.globalAlpha = aClip;
            g!.translate(ax, ay);
            g!.scale(sx, sy);
            g!.translate(-c1x, -c1y);
            g!.drawImage(fr, cx, cy, cw, ch);
            // the truck's wheels roll as it backs in (and stop when it stops)
            const tr = KV_TRACK[fi];
            if (tr && fr.naturalWidth) {
              const i0 = Math.floor(fF);
              const ang =
                WHEEL_K *
                  lerp(
                    KV_ANG[i0] ?? 0,
                    KV_ANG[Math.min(KV - 1, i0 + 1)] ?? 0,
                    fF - i0,
                  ) +
                STRIP_TURN *
                  clamp((p - T.clip[1]) / (T.swapTruck[0] - T.clip[1]));
              spinWheels(fr, tr[0], tr[1], tr[2], ang, cx, cy, cw, ch);
            }
            g!.restore();
          }
        }
        const f0 = frame(riseCut, 0);
        const aOurs = ease(clamp((hs - 0.3) / 0.3));
        if (f0 && aOurs > 0.002) {
          const kx = ((c1x - c0x) * sx) / (o1x - o0x);
          const ky = ((c1y - c0y) * sy) / (o1y - o0y);
          g!.globalAlpha = aOurs;
          g!.drawImage(
            f0,
            ax - (o1x - rx) * kx,
            ay - (o1y - ry) * ky,
            rw * kx,
            rh * ky,
          );
          g!.globalAlpha = 1;
        }
      }

      // ===================== 6. the road, top-down =====================
      // where the ship's light grey container column sits on screen (the ship frame is drawn to cover)
      const sc = mobile ? SHIP_COL.m : SHIP_COL.d;
      const sCover = Math.max((vw * 1.06) / sc.fw, vh / sc.fh); // a little overscan so sliding it sideways never shows an edge
      const sDW = sc.fw * sCover;
      const sDH = sc.fh * sCover;
      const colX = (vw - sDW) / 2 + sc.cx * sDW;
      const colW = sc.w * sDW;
      const hT = seg(p, T.hand);
      const hA = easeIO(clamp(hT / 0.45)); // truck lines up with the column and drives to the bottom of the page
      const hB = easeIO(clamp((hT - 0.4) / 0.6)); // the page slides up, the ship comes up under it
      const edge = lerp(vh, 0, hB);

      if (p >= T.road[0] && p < T.hand[1]) {
        const sEnd = S_END * 0.97;
        const s = sEnd * ease(seg(p, T.road));
        const [px, py0, hd0] = path(s);
        let py = py0;
        let hd = hd0;
        const hx = OX + TRUCK_C.x * K;
        const hy = OY + TRUCK_C.y * K;
        const zRoad = truckZ();
        const zH = colW / BOX.h; // the truck's container as wide as a container on the ship
        const settle = easeIO(clamp(seg(p, T.road) / 0.22));
        void settle;
        void hx;
        void hy;
        let z = zRoad;
        const sxA = vw / 2;
        const syA = vh * (mobile ? 0.42 : 0.4);
        const cx = px;
        const cy = py0;
        if (hT > 0) {
          // camera holds; the truck drives on down until its cab reaches the bottom of the page
          z = lerp(zRoad, zH, hA);
          // drives on until the cab has gone past the bottom of the page (out of sight) and only the
          // container shows; then, as the page slides up, the container slides on into the ship's centre column
          const drive = (vh - syA) / zH - (BOX.x + BOX.w);
          py += hA * drive + hB * BOX.w;
          hd = Math.PI / 2;
        }

        g!.save();
        if (hT > 0) {
          g!.beginPath();
          // with the foam line (WebGL) the page runs on a little under it, so the ragged edge shows road and page, not a gap
          g!.rect(0, 0, vw, edge + (sea && sea.ok ? 160 : 0));
          g!.clip();
        }
        g!.translate(sxA, syA - (vh - edge));
        g!.scale(z, z);
        g!.translate(-cx, -cy);
        g!.fillStyle = BG;
        g!.fillRect(px - 40000, py - 40000, 80000, 80000);
        g!.strokeStyle = ROAD;
        g!.lineWidth = WR;
        g!.beginPath();
        g!.moveTo(-14000, 0);
        g!.lineTo(A + R + 9000, 0);
        g!.stroke();
        g!.beginPath();
        g!.moveTo(A - 2, 0);
        g!.arc(A, R, R, -Math.PI / 2, 0);
        g!.lineTo(XS, S_END + 6000);
        g!.stroke();
        g!.fillStyle = ROAD;
        g!.fillRect(XS - WR / 2, -WR / 2, WR, WR + 2);
        // one dashed centre line, straight then round the bend and down the road, right under the truck
        g!.strokeStyle = LINE;
        g!.lineWidth = 14;
        g!.setLineDash([120, 140]);
        g!.lineDashOffset = 0;
        g!.beginPath();
        g!.moveTo(-14000, 0);
        g!.lineTo(A, 0);
        g!.arc(A, R, R, -Math.PI / 2, 0);
        g!.lineTo(XS, S_END + 6000);
        // ...and the main road carries on past the junction, so its centre line does too
        g!.moveTo(XS + WR / 2 + 60, 0);
        g!.lineTo(A + R + 9000, 0);
        g!.stroke();
        g!.setLineDash([]);
        // the truck rides the page: it goes up and away with it as the ship comes in underneath
        g!.translate(px, py);
        g!.rotate(hd);
        drawTopTruck(s);
        g!.restore();
      }

      // ===================== 7. the ship: the page slides up onto the deck, then the camera pulls back =====================
      const shipOn = (hT > 0.4 || p >= T.ship[0]) && rect.bottom > 0;
      set($("shipScene"), {
        display: shipOn ? "" : "none",
        top: `${Math.max(0, edge).toFixed(1)}px`,
      });
      // the clip only moves when you scroll: it plays through the pull-back and on under the clouds until the plane
      const pos = Math.min(SHIP - 1, seg(p, [T.ship[0], 1]) * (SHIP - 1));
      if (shipOn) {
        if (!(sea && sea.ok)) {
          g!.fillStyle = "#0b2a45";
          g!.fillRect(0, edge, vw, vh - edge);
        }
        // the road stays put: the ship is slid sideways so its container column sits under the truck,
        // then drifts back to centre as the camera pulls back
        const dxS =
          (vw / 2 - colX) * (1 - easeIO(clamp(pos / (SHIP_CU * 0.35))));
        const x = (vw - sDW) / 2 + dxS;
        const y = edge + (vh - sDH) / 2;
        {
          // the ship only fills the screen below the page's edge (the frame is taller than the window on wide screens)
          g!.save();
          g!.beginPath();
          g!.rect(0, Math.max(0, edge), vw, vh);
          g!.clip();
          if (sea && sea.ok && ready(ship[0])) {
            // the WebGL layer draws it (water moving, smooth between frames); the plain canvas only keeps the sea colour
            seaState.on = true;
            seaState.target = pos;
            seaState.rect = [x, y, sDW, sDH];
            seaState.edge = Math.max(0, edge);
          } else {
            // no WebGL: the same in-between frames, drawn directly
            const v = shipView(pos, x, y, sDW, sDH);
            if (v) {
              g!.drawImage(v.a.img, ...v.a.rect);
              if (v.b && v.mixB > 0.001) {
                g!.globalAlpha = v.mixB;
                g!.drawImage(v.b.img, ...v.b.rect);
                g!.globalAlpha = 1;
              }
            }
          }
          g!.restore();
        }
      }
      if (!shipOn) {
        seaState.on = false;
        seaState.posS = -1;
      }
      if (sea) set(sea.canvas, { display: seaState.on ? "" : "none" });
      set($("shipTint"), { opacity: seaState.on ? "0" : "1" });
      // ===================== 8. sky: clouds and a plane =====================
      // the sea scene moves onto a fixed layer that sits over the next section; clouds drift in over part of
      // the sea, then the plane flies across and wipes the whole scene away right behind its wings, uncovering
      // the next section as it goes (like the reference: no white screen in between)
      const skyA = T.sky[0] * span;
      const skyB = span + vh * 0.95;
      const u = clamp((-rect.top - skyA) / (skyB - skyA));
      const skyOn = -rect.top > skyA - 10 && -rect.top < skyB;
      set($("sky"), { display: skyOn ? "" : "none" });
      if (!skyOn) set($("sky"), { opacity: "1" });
      if (!skyOn) skyState.on = false;
      if (!skyOn) {
        set($("shipScene"), { visibility: "" });
        if (sea) set(sea.canvas, { visibility: "" });
      }
      if (!nextInner)
        nextInner = document.querySelector<HTMLElement>(
          "#catalogue > .container-x",
        );
      if (!skyOn) set(nextInner, { opacity: "", transform: "" });
      set($("planeLayer"), { display: skyOn ? "" : "none" });
      if (!skyOn) set($("planeLayer"), { opacity: "1" });
      if (skyOn && sg) {
        // the same frame of the clip, full screen, on the fixed layer
        skyState.on = true;
        skyState.u = u;
        skyState.img = frame(ship, Math.round(pos), 0, SHIP - 1);
        skyState.rect = [(vw - sDW) / 2, (vh - sDH) / 2, sDW, sDH];
        // more cloud drifts in from the sides, leaving the middle of the sea open
        const drift = easeIO(clamp(u / 0.4));
        set($("cloudA"), {
          transform: `translate3d(${lerp(-100, mobile ? -30 : -42, drift).toFixed(2)}%,${(-3 * u).toFixed(2)}%,0) scale(1.3)`,
          opacity: (0.92 * Math.min(1, u * 6)).toFixed(3),
        });
        set($("cloudB"), {
          transform: `translate3d(${lerp(100, mobile ? 30 : 42, drift).toFixed(2)}%,${(3 * u).toFixed(2)}%,0) scale(1.3) scaleX(-1)`,
          opacity: (0.92 * Math.min(1, u * 6)).toFixed(3),
        });
        // the plane: big, nose first, lingering a little through the middle
        // timed so the wipe is 70% done just as the next section reaches the top of the screen,
        // which is when its content fades in (heading and all)
        const pwM = vw * 1.3 * (1369 / 1087);
        const pwD = vh * 1.55 * (1369 / 1087);
        const t70 = mobile
          ? (vh + pwM / 2 + 40 - 0.3 * vh + 0.04 * pwM) / (vh + pwM + 80)
          : (0.7 * vw - 0.46 * pwD + pwD + 40) / (vw + pwD + 80);
        const uTop = (span - skyA) / (skyB - skyA);
        const u0 = Math.max(0.15, (uTop - t70) / (1 - t70));
        const t = clamp((u - u0) / (1 - u0));
        const glide = t; // a steady pass, so the wipe moves at an even pace
        // the plane image carries its own soft shadow, with a margin round it (no live filters: they made it lag)
        const PK = (1370 + 220) / 1370;
        const PH = (1088 + 220) / 1370;
        let wipeOn: boolean;
        let wiped = 0;
        if (mobile) {
          // phones: the plane climbs up the screen nose first, wings past both sides, and wipes upwards
          const span2 = vw * 1.3; // wingspan
          const pw = span2 * (1369 / 1087); // nose to tail
          const cy = lerp(vh + pw / 2 + 40, -pw / 2 - 40, glide);
          set($("plane"), {
            width: `${(pw * PK).toFixed(0)}px`,
            top: "0px",
            transform: `translate3d(${(vw / 2 - (pw * PK) / 2).toFixed(1)}px,${(cy - (pw * PH) / 2).toFixed(1)}px,0) rotate(-90deg)`,
          });
          // everything behind the wings is already the next section: the cut follows the swept-back
          // trailing edges (a chevron), so it stays hidden under the wings all the way out
          const wipe = cy - pw * 0.03;
          const side = wipe + (vw / 2) * 0.42;
          wipeOn = Math.min(wipe, side) < vh + 10;
          wiped = 1 - wipe / vh;
          const cp = wipeOn
            ? `polygon(0 0, ${vw}px 0, ${vw}px ${side.toFixed(1)}px, ${(vw / 2).toFixed(1)}px ${wipe.toFixed(1)}px, 0 ${side.toFixed(1)}px)`
            : "none";
          set($("sky"), {
            clipPath: cp,
            WebkitClipPath: cp,
          } as Partial<CSSStyleDeclaration>);
        } else {
          const span2 = vh * 1.55; // wingspan
          const pw = span2 * (1369 / 1087);
          const px = lerp(-pw - 40, vw + 40, glide);
          set($("plane"), {
            width: `${(pw * PK).toFixed(0)}px`,
            top: "50%",
            transform: `translate3d(${(px - (pw * 110) / 1370).toFixed(1)}px,-50%,0)`,
          });
          // everything behind the wings is already the next section: the cut follows the swept-back
          // trailing edges (a chevron), so no sea shows between the wings and the uncovered page
          const wipe = px + pw * 0.53;
          const side = wipe - (vh / 2) * 0.42;
          wipeOn = Math.max(wipe, side) > -10;
          wiped = wipe / vw;
          const cp = wipeOn
            ? `polygon(${side.toFixed(1)}px 0, ${vw}px 0, ${vw}px ${vh}px, ${side.toFixed(1)}px ${vh}px, ${wipe.toFixed(1)}px ${(vh / 2).toFixed(1)}px)`
            : "none";
          set($("sky"), {
            clipPath: cp,
            WebkitClipPath: cp,
          } as Partial<CSSStyleDeclaration>);
        }
        // under the wiped part the page is plain paper until the next section's own background reaches the top
        // a bank of cloud rises from the bottom over the sea that's still showing beside the plane, so the
        // last of the sea is covered in cloud by the time the plane leaves
        const rise = ease(clamp((wiped - 0.25) / 0.65));
        set($("riseCloud"), {
          display: rise > 0 ? "" : "none",
          transform: `translate3d(0,${lerp(vh + 20, -0.75 * vh, rise).toFixed(1)}px,0)`,
        });
        // the next section's content waits until the plane has wiped about 70% of the way, then comes in
        // the next section's content comes in as the sky dissolves, so there's never a blank moment in between
        const nx = clamp((wiped - 0.3) / 0.3);
        // once the next section is mostly uncovered, the plane slowly fades away instead of lingering over it
        const fadeOut = 1 - ease(clamp((wiped - 0.32) / 0.36));
        set($("planeLayer"), {
          opacity: (productOpen ? 0 : fadeOut).toFixed(3),
        });
        // the clouds and sea the wings haven't reached yet dissolve with it, so no hard edge is left behind
        set($("sky"), { opacity: fadeOut.toFixed(3) });
        set($("riseCloud"), { opacity: fadeOut.toFixed(3) });
        set(nextInner, {
          opacity: nx.toFixed(3),
          transform: `translate3d(0,${((1 - nx) * 30).toFixed(1)}px,0)`,
        });
        if (wipeOn) {
          g!.fillStyle = PAPER;
          g!.fillRect(0, 0, vw, vh);
        }
        // and the ship's veil and moving-water layer stay out of the uncovered part
        set($("shipScene"), { visibility: wipeOn ? "hidden" : "" });
        if (sea) set(sea.canvas, { visibility: wipeOn ? "hidden" : "" });
      }
      // keep easing the blur back to sharp after the scrolling stops

      // draw the sea now (in step with the scroll), and keep it moving while it's on screen
      if (seaState.on) {
        renderSea(performance.now());
        if (!seaRaf) seaRaf = requestAnimationFrame(seaTick);
      }
      paintSky();

      // ===================== services strip =====================
      const qClip = seg(p, T.clip);
      const settled = qClip >= 0.94 && p < T.swapTruck[0] + 0.004;
      const edgeY = kvRect[1] + KV_EDGE * kvRect[3];
      const stripOn = p > T.clip[0] && p < T.swapTruck[0] + 0.004;
      set($("panel"), {
        top: `${edgeY.toFixed(1)}px`,
        display: stripOn ? "" : "none",
      });
      set($("letters"), {
        display: stripOn ? "" : "none",
        top: `${edgeY.toFixed(1)}px`,
      });
      section!.style.setProperty("--ph", settled ? "1" : "0");
      if (stripOn && !stripW) {
        const st = $("strip");
        const lt = $("letters");
        stripW = st ? st.scrollWidth : 0;
        lettersW = lt ? lt.scrollWidth : 0;
        cardX = cardRefs.current.map((li) => (li ? li.offsetLeft : 0));
      }
      const rS = seg(p, T.strip);
      const stripX = vw - rS * (stripW + vw); // all the way through, so the band is clear before the truck swap
      const strip = $("strip");
      if (strip)
        strip.style.transform = `translate3d(${stripX.toFixed(1)}px,0,0)`;
      const letters = $("letters");
      if (letters)
        letters.style.transform = `translate3d(${(vw - rS * (lettersW + vw)).toFixed(1)}px,-100%,0)`;
      // each card's words sweep in from blue to white as it travels in from the right
      cardRefs.current.forEach((li, i) => {
        if (!li) return;
        const left = stripX + (cardX[i] ?? 0);
        const sP = clamp((0.98 - left / vw) / 0.3, -0.4, 1.6) * 100;
        li.style.setProperty("--s1", `${(sP - 34).toFixed(1)}%`);
        li.style.setProperty("--s2", `${(sP - 6).toFixed(1)}%`);
        li.style.setProperty("--s3", `${(sP + 26).toFixed(1)}%`);
      });
      const roadT = seg(p, T.road);
      show(
        "copy1",
        win(roadT, 0.42, 1.06, 0.12) *
          (1 - ease(seg(p, [T.hand[0], T.hand[0] + 0.02]))),
      );
      roadRefs.current.forEach((li, i) => {
        if (!li) return;
        const t = ease(clamp((roadT - 0.46 - i * 0.06) / 0.08));
        li.style.opacity = String(t);
        li.style.transform = `translate3d(0,${((1 - t) * 20).toFixed(1)}px,0)`;
      });
      const c2 = lerp(T.ship[0], T.ship[1], 0.12);
      show("copy2", win(p, c2, lerp(T.ship[0], T.ship[1], 0.93), 0.12));
      valueRefs.current.forEach((li, i) => {
        if (!li) return;
        const t = ease(clamp((p - c2 - 0.012 - i * 0.005) / 0.008));
        li.style.opacity = String(t);
        li.style.transform = `translate3d(${((1 - t) * (i % 2 ? 24 : -24)).toFixed(1)}px,0,0)`;
      });

      // speed: how fast you scroll while the truck waits on the band, then the truck's own speed on the road
      const now = performance.now();
      const dt = Math.max(1, now - lastT);
      const inst = ((Math.abs(window.scrollY - lastY) / dt) * 1000) / 32;
      lastY = window.scrollY;
      lastT = now;
      speedS += (inst - speedS) * 0.1;
      let kmh = Math.min(99, speedS);
      if (p > T.road[0])
        kmh = 64 - 36 * Math.exp(-Math.pow((roadT - A / S_END) / 0.05, 2));
      const spd = $("kmh");
      if (spd)
        spd.textContent = String(Math.max(0, Math.round(kmh))).padStart(2, "0");
      if (settled && speedS > 0.5) onScroll(); // let the readout settle back down after you stop
      show(
        "speed",
        p < T.rise[0]
          ? settled
            ? 1
            : 0
          : win(p, T.rise[0] - 0.01, T.hand[0] + 0.03, 0.06),
      );
    }

    function onScroll() {
      if (!raf) raf = requestAnimationFrame(update);
    }

    size();
    const ro = new ResizeObserver(size);
    ro.observe(section);
    const offScroll = onScrollFrame(update); // runs inside Lenis's frame, locked to the page
    window.addEventListener("resize", size);
    window.addEventListener("ags:product-open", onProduct);
    let early = 0;
    // after the globe's opening animation (or straight away if you scroll down towards the story)
    const kick = () => (early = window.setTimeout(startLoading, 4800));
    if (document.readyState === "complete") kick();
    else window.addEventListener("load", kick, { once: true });
    return () => {
      clearTimeout(early);
      window.removeEventListener("ags:product-open", onProduct);
      window.removeEventListener("load", kick);
      cancelAnimationFrame(raf);
      cancelAnimationFrame(seaRaf);
      ro.disconnect();
      offScroll();
      window.removeEventListener("resize", size);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section
      ref={sectionRef}
      id="services"
      aria-label="Our services"
      className="relative h-[1695vh] scroll-mt-24 bg-white md:h-[2070vh]"
    >
      <div className="sticky top-0 h-[100lvh] overflow-hidden">
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 h-full w-full"
        />
        <canvas
          ref={seaRef}
          aria-hidden="true"
          data-nav-tone="dark"
          className="absolute inset-0 h-full w-full"
          style={{ display: "none" }}
        />

        {/* 7. the ship at sea */}
        <div
          ref={r("shipScene")}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 overflow-hidden"
          style={{ display: "none", top: "100%" }}
        >
          {/* darken the whole scene a little, plus a vignette */}
          <div ref={r("shipTint")} className="absolute inset-0">
            <div className="absolute inset-0 bg-[#020a14]/40" />
          </div>
        </div>

        {/* 3. giant letters behind the truck: darken blend, so they only show on the clip's white */}
        <div
          ref={r("letters")}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 z-[1] whitespace-nowrap font-display font-bold uppercase leading-[0.8] tracking-[-0.02em] text-[#e9e9e9] mix-blend-darken will-change-transform"
          style={{
            display: "none",
            fontSize: "calc(var(--u) * var(--lt, 330))",
          }}
        >
          Our services
        </div>

        {/* 4. the band under the truck: the services strip slides in from the right */}
        <div
          ref={r("panel")}
          className="absolute inset-x-0 bottom-0 z-[2] overflow-hidden text-white"
          style={{ top: "100%", display: "none" }}
        >
          <div
            ref={r("strip")}
            className="kv-strip absolute left-0 flex items-start will-change-transform"
          >
            <div className="kv-lead flex shrink-0">
              <h2 className="kv-head font-display font-semibold uppercase leading-[0.98] tracking-[-0.01em]">
                <span className="block whitespace-nowrap">
                  Everything you need,
                </span>
                <span className="block whitespace-nowrap">
                  sourced and shipped.
                </span>
                <span className="block whitespace-nowrap text-[#78a1e3]">
                  Under one team.
                </span>
              </h2>
              <div className="kv-paras space-y-[1em] text-white/60">
                <p>
                  From the first supplier search to the last mile, we handle
                  every step of your order.
                </p>
                <p>
                  One partner means one point of contact and a clear view of
                  your order from factory to door.
                </p>
              </div>
            </div>
            <ul className="flex shrink-0">
              {services.map((sv, i) => {
                const Icon = sv.icon;
                return (
                  <li
                    key={sv.title}
                    ref={(el) => {
                      cardRefs.current[i] = el;
                    }}
                    className={`kv-card shrink-0 ${i ? "border-l border-white/[0.12]" : ""}`}
                  >
                    <Icon
                      aria-hidden="true"
                      strokeWidth={1.4}
                      className="kv-icon text-white"
                    />
                    <h3 className="kv-sweep kv-title font-display font-semibold uppercase leading-[1.05]">
                      {sv.title}
                    </h3>
                    <p className="kv-sweep kv-body leading-[1.5]">
                      {sv.description}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>
          <span className="kv-pill absolute left-1/2 rounded-full border border-white/70 font-medium uppercase tracking-[0.1em]">
            Our services
          </span>
        </div>

        {/* 6. down the road: services with detail, either side */}
        <div
          ref={r("copy1")}
          className="container-x pointer-events-none absolute inset-0 z-[2] text-ink"
          style={{ opacity: 0, visibility: "hidden" }}
        >
          <ul className="grid h-full grid-cols-2 content-center gap-x-[44vw] gap-y-8 py-24 sm:gap-y-10 lg:gap-x-[32vw]">
            {services.map((sv, i) => (
              <li
                key={sv.title}
                ref={(el) => {
                  roadRefs.current[i] = el;
                }}
                className={`max-w-[300px] ${i % 2 ? "justify-self-start" : "justify-self-end text-right"}`}
                style={{ opacity: 0 }}
              >
                <p className="font-display text-[18px] font-medium leading-none text-accent sm:text-[20px]">
                  {String(i + 1).padStart(2, "0")}
                </p>
                <p className="mt-2 font-display text-[16px] leading-tight sm:text-[20px]">
                  {sv.title}
                </p>
                <p className="mt-1 hidden text-[13px] leading-[1.55] text-muted sm:block sm:text-[14px]">
                  {sv.description}
                </p>
              </li>
            ))}
          </ul>
        </div>

        {/* 7. at sea: Why AGS Trade */}
        <div
          ref={r("copy2")}
          className="container-x absolute inset-0 z-[2] text-white"
          style={{ opacity: 0, visibility: "hidden" }}
        >
          {/* phones: heading on top, points below; wider screens: text either side of the ship, like a spread */}
          <div className="flex h-full flex-col justify-between py-24 sm:grid sm:grid-cols-[1fr_minmax(220px,24vw)_1fr] sm:content-center sm:gap-y-14 sm:py-20">
            <div className="text-center sm:col-start-1 sm:row-start-1 sm:text-right">
              <p className="eyebrow eyebrow-light justify-center sm:justify-end">
                Why AGS Trade
              </p>
              <h3 className="mt-4 font-display text-[30px] font-medium leading-[1.04] [text-shadow:0_2px_24px_rgba(0,0,0,0.5)] sm:ml-auto sm:max-w-[420px] sm:text-[40px] lg:text-[46px]">
                Sourcing that works as hard as you do.
              </h3>
            </div>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-6 sm:contents">
              {VALUES.map((v, i) => {
                const Icon = v.icon;
                const left = i % 2 === 0;
                return (
                  <li
                    key={v.title}
                    ref={(el) => {
                      valueRefs.current[i] = el;
                    }}
                    className={`[text-shadow:0_1px_12px_rgba(0,0,0,0.55)] ${
                      left
                        ? "text-left sm:col-start-1 sm:ml-auto sm:max-w-[340px] sm:text-right"
                        : "text-left sm:col-start-3 sm:max-w-[340px]"
                    } ${i < 2 ? "sm:row-start-2" : "sm:row-start-3"}`}
                    style={{ opacity: 0 }}
                  >
                    <Icon
                      size={20}
                      strokeWidth={1.5}
                      aria-hidden="true"
                      className={`text-sky ${left ? "sm:ml-auto" : ""}`}
                    />
                    <p className="mt-2.5 font-display text-[16px] leading-tight sm:text-[20px]">
                      {v.title}
                    </p>
                    <p className="mt-1 text-[13px] leading-[1.55] text-white/80 sm:text-[14px]">
                      {v.text}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* speed */}
        <div
          ref={r("speed")}
          aria-hidden="true"
          className="container-x pointer-events-none absolute inset-x-0 top-0 z-[2] pt-20 text-ink lg:pt-24"
          style={{ opacity: 0, visibility: "hidden" }}
        >
          <span
            ref={r("kmh")}
            className="font-display text-[15px] font-medium tabular-nums"
          >
            00
          </span>
          <span className="ml-1 text-[11px] tracking-[0.14em] opacity-60">
            KM/H
          </span>
        </div>
      </div>
      {/* 8. sky: a fixed layer, so the clouds and plane carry on over the next section */}
      <div
        ref={r("sky")}
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[30] h-[100lvh] overflow-hidden"
        style={{ display: "none" }}
      >
        <canvas ref={skyRef} className="absolute inset-0 h-full w-full" />
        <img
          ref={r("cloudA")}
          src={V("cloud-1.webp")}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-0 will-change-transform"
          style={{ WebkitMaskImage: SIDE_MASK, maskImage: SIDE_MASK }}
        />
        <div
          ref={r("riseCloud")}
          className="absolute inset-x-0 top-0 h-[180%] will-change-transform"
          style={{
            display: "none",
            WebkitMaskImage:
              "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.35) 10%, #000 30%)",
            maskImage:
              "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.35) 10%, #000 30%)",
          }}
        >
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(240,244,249,0.55)_0%,#f2f5f9_28%,#ffffff_45%)]" />
          <img
            src={V("cloud-2.webp")}
            alt=""
            className="absolute inset-x-0 top-0 h-1/2 w-full object-cover opacity-90"
            style={{
              WebkitMaskImage:
                "linear-gradient(to bottom, #000 45%, transparent 95%)",
              maskImage:
                "linear-gradient(to bottom, #000 45%, transparent 95%)",
            }}
          />
          <img
            src={V("cloud-1.webp")}
            alt=""
            className="absolute inset-x-0 top-[8%] h-1/2 w-full -scale-x-100 object-cover opacity-70"
            style={{
              WebkitMaskImage:
                "linear-gradient(to bottom, #000 45%, transparent 95%)",
              maskImage:
                "linear-gradient(to bottom, #000 45%, transparent 95%)",
            }}
          />
        </div>
        <img
          ref={r("cloudB")}
          src={V("cloud-2.webp")}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-0 will-change-transform"
          style={{ WebkitMaskImage: SIDE_MASK, maskImage: SIDE_MASK }}
        />
      </div>
      {/* the plane flies over everything: the old scene and then the next section */}
      <div
        ref={r("planeLayer")}
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[31] h-[100lvh] overflow-hidden"
        style={{ display: "none" }}
      >
        <img
          ref={r("plane")}
          src={V("plane-sh.webp")}
          alt=""
          className="absolute left-0 top-1/2 max-w-none will-change-transform"
          style={{ transform: "translate3d(-200vw,-50%,0)" }}
        />
      </div>
    </section>
  );
}

/** Same content without motion, for visitors who prefer reduced motion. */
function StoryStatic() {
  return (
    <section id="services" aria-label="Our services" className="scroll-mt-24">
      <div className="bg-ink py-20 text-white">
        <div className="container-x">
          <p className="eyebrow eyebrow-light">Our services</p>
          <h2 className="mt-4 text-[32px] font-medium leading-none sm:text-[48px]">
            Every order, packed and on its way.
          </h2>
          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => (
              <article key={s.title} className="border-l border-white/15 pl-5">
                <h3 className="font-display text-[22px]">{s.title}</h3>
                <p className="mt-2 text-[16px] text-white/65 lg:text-[17px]">
                  {s.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </div>
      <div className="bg-accent py-20 text-white">
        <div className="container-x">
          <h2 className="text-[32px] font-medium leading-none sm:text-[48px]">
            Sourcing that works as hard as you do.
          </h2>
          <ul className="mt-10 grid gap-8 sm:grid-cols-2">
            {VALUES.map((v) => (
              <li key={v.title}>
                <p className="font-display text-[20px]">{v.title}</p>
                <p className="mt-1 text-white/75">{v.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
