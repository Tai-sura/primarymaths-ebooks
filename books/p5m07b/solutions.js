/**
 * Worked solutions for P5 Maths 07 Circles (B), following the teacher's ANS key.
 * Field reference: docs/02-book-format.md. House style: docs/03-authoring-style.md.
 *
 * The ANS key prints only the answers (and short working) inside red boxes; those
 * answers are reproduced here with the working one line per step, plus the extra
 * steps the maths-lead asked for where the key jumps.
 */

import { m, t, h, note, L, lk } from "../../engine/authoring.js";

const U = (s) => `\\underline{\\underline{${s}}}`;

export const SOLUTIONS = [
  {
    id: "q1",
    boxes: [{
      steps: [
        t("The longest line segment in a circle is a diameter: the chord that passes through the centre O."),
        t("CF passes through O, so CF is a diameter."),
        m(`= ${U("C")}`),
      ],
    }],
  },
  {
    id: "q2",
    boxes: [{
      steps: [
        t("A chord longer than the radius but shorter than the diameter is one that does not pass through O."),
        t("BD does not pass through O, so BD is such a chord."),
        m(`= ${U("A")}`),
      ],
    }],
  },
  {
    id: "q3",
    boxes: [{
      steps: [
        t("The diameter passes through the centre O and has both ends on the circle."),
        t("AB passes through O, so AB is the diameter."),
        m(`= ${U("D")}`),
      ],
    }],
  },
  {
    id: "q4",
    boxes: [{
      steps: [
        t("The circle fits inside the square, so its diameter equals the side of the square."),
        t("AB is that diameter."),
        m(`= ${U("B")}`),
      ],
    }],
  },
  {
    id: "q5",
    boxes: [{
      steps: [
        t("Measure the widest distance across the circle, through O."),
        m(`= ${U("6.5\\ \\text{cm}")}`),
      ],
    }],
  },
  {
    id: "q6",
    boxes: [{
      steps: [
        t("Half the diameter is a radius, so the segments that join O to the circle qualify."),
        m(`= ${U("OA,\\ OB,\\ OE")}`),
      ],
    }],
  },
  {
    id: "q7",
    boxes: [{
      steps: [
        t("A chord nearer the centre is longer. AD is nearer to O than AB or BC, so AD is the longest of the three."),
        m(`= ${U("AD")}`),
      ],
    }],
  },
  {
    id: "q8",
    boxes: [{
      steps: [
        t("OA and OB are both radii of the same circle, so OA = OB."),
        m(`= ${U("\\text{isosceles triangle}")}`),
      ],
    }],
  },
  {
    id: "q9",
    boxes: [{
      steps: [
        t("BE passes through O, so BE is a diameter; AD does not pass through O."),
        m(`= ${U("BE")}`),
      ],
    }],
  },
  {
    id: "q10",
    boxes: [{
      steps: [
        t("A chord further from the centre is shorter, so draw a chord parallel to BC that lies further from O."),
        m(`= ${U("\\text{a shorter chord parallel to } BC")}`),
        note("Draw it on the figure: both ends must touch the circumference."),
      ],
    }],
  },

  {
    id: "q11",
    boxes: [{
      steps: [
        h("(a)"),
        m(`\\text{smallest diameter} = 8\\ \\text{cm}`, "from the figure"),
        m(`\\text{radius} = 8 \\div 2 = ${U("4\\ \\text{cm}")}`),
        h("(b)"),
        m(`\\text{largest radius} = 2 \\times 8 = 16\\ \\text{cm}`, "twice the smallest diameter"),
        m(`\\text{largest diameter} = 16 \\times 2 = ${U("32\\ \\text{cm}")}`),
      ],
    }],
  },
  {
    id: "q12",
    boxes: [{
      steps: [
        t("MN passes through the centres of the 3 small circles, so it is made of 6 radii of 3 cm."),
        m(`= 3 \\times 6 = ${U("18\\ \\text{cm}")}`),
      ],
    }],
  },
  {
    id: "q13",
    boxes: [{
      steps: [
        t("The radius of the large circle is 17 cm."),
        m(`\\text{diameter} = 17 \\times 2 = ${U("34\\ \\text{cm}")}`),
        note("The key writes 340 for 17 x 2; 17 x 2 = 34."),
      ],
    }],
  },
  {
    id: "q14",
    boxes: [{
      steps: [
        t("WZ joins the centre of a small circle to the centre of a large circle."),
        m(`WZ = 13 + 17 = ${U("30\\ \\text{cm}")}`),
      ],
    }],
  },
  {
    id: "q15",
    boxes: [{
      steps: [
        m(`WX = 13 + 13 = 26\\ \\text{cm}`),
        m(`XY = 13 + 17 = 30\\ \\text{cm}`),
        m(`YZ = 17 + 17 = 34\\ \\text{cm}`),
        m(`ZW = 17 + 13 = 30\\ \\text{cm}`),
        m(`\\text{perimeter} = 26 + 30 + 34 + 30 = ${U("120\\ \\text{cm}")}`),
      ],
    }],
  },
  {
    id: "q16",
    boxes: [{
      steps: [
        t("Each of the four parts of the shaded boundary is as long as a radius, 8 cm."),
        m(`= 8 \\times 4 = ${U("32\\ \\text{cm}")}`),
      ],
    }],
  },
  {
    id: "q17",
    boxes: [{
      steps: [
        h("(a)"),
        t("The hexagon has 6 sides, each the side of the equilateral triangles."),
        m(`\\text{perimeter} = 24 \\times 6 = ${U("144\\ \\text{cm}")}`),
        h("(b)"),
        t("The diameter joins two opposite vertices of the hexagon, so it is 2 triangle sides."),
        m(`= 24 \\times 2 = ${U("48\\ \\text{cm}")}`),
      ],
    }],
  },
  {
    id: "q18",
    boxes: [{
      steps: [
        m(`RS = 30 - 36 \\div 2 = ${U("12\\ \\text{cm}")}`),
      ],
    }],
  },
  {
    id: "q19",
    boxes: [{
      steps: [
        m(`\\text{blue radius} = 48 \\div 2 = 24\\ \\text{cm}`),
        m(`FG = 16 + 8 = 24\\ \\text{cm}`),
        m(`GH = 8 + 24 = 32\\ \\text{cm}`),
        m(`FH = 16 + 24 = 40\\ \\text{cm}`),
        m(`\\text{perimeter} = 24 + 32 + 40 = ${U("96\\ \\text{cm}")}`),
        note("The question prints 'Ther perimeter'; it means 'The perimeter'."),
      ],
    }],
  },
  {
    id: "q20",
    boxes: [{
      steps: [
        m(`(14 + 14 \\div 2) \\times 14`),
        m(`= (14 + 7) \\times 14`),
        m(`= 21 \\times 14`),
        m(`= ${U("294\\ \\text{cm}^2")}`),
      ],
    }],
  },

  {
    id: "q21",
    boxes: [{
      steps: [
        m(`100 = 10 \\times 10`),
        t("So the side of the square is 10 cm, and each circle's diameter is half of it."),
        m(`10 \\div 2 = ${U("5\\ \\text{cm}")}`),
      ],
    }],
  },
  {
    id: "q22",
    boxes: [{
      steps: [
        m(`AC = 16 \\times 2 = 32\\ \\text{cm}`, "AC is a diameter"),
        t("BO is perpendicular to AC (right-angle mark), so the height of the triangle is BO = 16 cm."),
        m(`\\text{area} = 32 \\times 16 \\div 2 = ${U("256\\ \\text{cm}^2")}`),
        note("The question prints 'traingle'; it means 'triangle'."),
      ],
    }],
  },
  {
    id: "q23",
    boxes: [{
      steps: [
        m(`\\text{side of the rhombus} = 84 \\div 4 = 21\\ \\text{cm}`),
        m(`\\text{large radius} = 21 - 9 = ${U("12\\ \\text{cm}")}`),
      ],
    }],
  },
  {
    id: "q24",
    boxes: [{
      steps: [
        m(`XY = r_X + r_Y = 20\\ \\text{cm}`),
        m(`XZ + YZ = 60 - 20 = 40\\ \\text{cm}`),
        m(`XZ + YZ = (r_X + r_Y) + 2r_Z = 20 + 2r_Z`),
        m(`2r_Z = 40 - 20 = 20 \\Rightarrow r_Z = 10\\ \\text{cm}`),
        t("The side of the shaded square equals $r_Z$ = 10 cm."),
        m(`\\text{area} = 10 \\times 10 = ${U("100\\ \\text{cm}^2")}`),
      ],
    }],
  },
  {
    id: "q25",
    boxes: [{
      steps: [
        h("(a)"),
        t("M and P are both on the large circle, so OM and OP are radii of it."),
        m(`PO = OM = ${U("3.2\\ \\text{cm}")}`),
        h("(b)"),
        t("P and R are the two ends of the straight line POR through O, so PR is a diameter."),
        m(`PR = 3.2 \\times 2 = ${U("6.4\\ \\text{cm}")}`),
        note("PS = 4.5 cm is only a check: it is the diagonal 3.2 x 1.414 = 4.53, which rounds to 4.5."),
      ],
    }],
  },
  {
    id: "q26",
    boxes: [{
      steps: [
        t("The 2 large centres lie on one line and the 2 small centres on a parallel line, so one pair of sides is parallel; those two sides are unequal."),
        m(`= ${U("trapezium")}`),
      ],
    }],
  },
  {
    id: "q27",
    boxes: [{
      steps: [
        h("(a)"),
        t("Middle radius = 2 x smallest radius; largest radius = 3 x smallest radius."),
        m(`\\text{middle radius} = 20 \\div 2 = 10\\ \\text{cm}`),
        m(`\\text{smallest radius} = 10 \\div 2 = 5\\ \\text{cm}`),
        m(`\\text{largest diameter} = 5 \\times 3 \\times 2 = ${U("30\\ \\text{cm}")}`),
        h("(b)"),
        m(`\\text{largest radius} = 48 \\div 2 = 24\\ \\text{cm}`),
        m(`\\text{smallest radius} = 24 \\div 3 = 8\\ \\text{cm}`),
        m(`\\text{middle radius} = 8 \\times 2 = ${U("16\\ \\text{cm}")}`),
      ],
    }],
  },
  {
    id: "q28",
    boxes: [{
      steps: [
        h("(a)"),
        m(`AC = 10 + 10 = ${U("20\\ \\text{cm}")}`),
        h("(b)"),
        t("Small circle: diameter = gap between the two large centres = 10 cm."),
        m(`= ${U("10\\ \\text{cm}")}`),
        h("(c)"),
        m(`10 \\div 2 = ${U("5\\ \\text{cm}")}`),
      ],
    }],
  },
  {
    id: "q29",
    boxes: [{
      steps: [
        h("(a)"),
        t("A radius joins a centre to a point on its own circle. Check each segment:"),
        t("SV ✗ — S to V is a diagonal (51.3 pt), longer than the radius (36.3 pt)."),
        t("UV ✗ — it joins two corners, not a centre to its own circle."),
        t("XY ✓ — from centre X to a point on its circle."),
        t("WX ✓ — from centre X to a point on its circle."),
        t("WY ✗ — it does not join a centre to its own circle."),
        m(`= ${U("XY,\\ WX")}`),
        h("(b)"),
        t("The circle sits inside the square, so its radius is half the side of the square; XY is that radius."),
        m(`= ${U("A.\\ XY")}`),
        h("(c)"),
        t("The circle touches the four sides of the square, so its diameter equals the side of the square."),
        t("Perimeter of the square = 4 x side = 4 x diameter."),
        m(`\\text{circumference} \\approx 3.14 \\times \\text{diameter} < 4 \\times \\text{diameter}`),
        m(`= ${U("\\text{shorter}")}`),
        note("The key's model answer says the side length of the square is four times its diameter — that is wrong. The side equals the diameter, so the perimeter is 4 x diameter, and 3.14 x diameter is shorter."),
      ],
    }],
  },
];
