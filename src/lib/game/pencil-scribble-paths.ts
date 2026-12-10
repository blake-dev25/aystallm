import type { AnswerPosition } from '../questions/question-types.ts';

type ScribblePoint = { x: number; y: number };

type HatchingLayer = { angleDegrees: number; rowSpacing: number };

export type PencilScribblePaths = { hatching: string; crossHatching: string };

export const PENCIL_FILL_OVAL = { centerX: 18, centerY: 11, radiusX: 16, radiusY: 9.4 } as const;

const MAIN_HATCHING: HatchingLayer = { angleDegrees: -20, rowSpacing: 1.3 };
const CROSS_HATCHING: HatchingLayer = { angleDegrees: 35, rowSpacing: 2.8 };
const ROW_SPACING_JITTER = 0.25;
const ROW_END_JITTER = 0.7;
const ROW_BOW_JITTER = 0.35;

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function randomBetween(random: () => number, low: number, high: number): number {
  return low + random() * (high - low);
}

function formatPoint(point: ScribblePoint): string {
  return `${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
}

function buildHatchingPath(layer: HatchingLayer, random: () => number): string {
  const { centerX, centerY, radiusX, radiusY } = PENCIL_FILL_OVAL;
  const angle = (layer.angleDegrees * Math.PI) / 180;
  const direction = { x: Math.cos(angle), y: Math.sin(angle) };
  const normal = { x: -direction.y, y: direction.x };
  const farthestRowOffset = Math.hypot(radiusX * normal.x, radiusY * normal.y);

  const pointOnRow = (rowOffset: number, alongRow: number): ScribblePoint => ({
    x: centerX + normal.x * rowOffset + direction.x * alongRow,
    y: centerY + normal.y * rowOffset + direction.y * alongRow
  });

  const quadraticA = (direction.x / radiusX) ** 2 + (direction.y / radiusY) ** 2;
  const segments: string[] = [];
  let drawsBackward = false;
  for (
    let rowOffset = -farthestRowOffset + layer.rowSpacing / 2;
    rowOffset < farthestRowOffset;
    rowOffset += layer.rowSpacing + randomBetween(random, -ROW_SPACING_JITTER, ROW_SPACING_JITTER)
  ) {
    const originX = normal.x * rowOffset;
    const originY = normal.y * rowOffset;
    const quadraticB =
      2 * ((originX * direction.x) / radiusX ** 2 + (originY * direction.y) / radiusY ** 2);
    const quadraticC = (originX / radiusX) ** 2 + (originY / radiusY) ** 2 - 1;
    const discriminant = quadraticB ** 2 - 4 * quadraticA * quadraticC;
    if (discriminant <= 0) {
      continue;
    }
    const rootSpread = Math.sqrt(discriminant);
    const nearEnd =
      (-quadraticB - rootSpread) / (2 * quadraticA) +
      randomBetween(random, -ROW_END_JITTER, ROW_END_JITTER);
    const farEnd =
      (-quadraticB + rootSpread) / (2 * quadraticA) +
      randomBetween(random, -ROW_END_JITTER, ROW_END_JITTER);
    const rowStart = pointOnRow(rowOffset, drawsBackward ? farEnd : nearEnd);
    const rowEnd = pointOnRow(rowOffset, drawsBackward ? nearEnd : farEnd);
    const bowControl = pointOnRow(
      rowOffset + randomBetween(random, -ROW_BOW_JITTER, ROW_BOW_JITTER),
      (nearEnd + farEnd) / 2
    );
    segments.push(
      `${segments.length === 0 ? 'M' : 'L'}${formatPoint(rowStart)}`,
      `Q${formatPoint(bowControl)} ${formatPoint(rowEnd)}`
    );
    drawsBackward = !drawsBackward;
  }
  return segments.join(' ');
}

function buildPencilScribblePaths(seed: number): PencilScribblePaths {
  const random = createSeededRandom(seed);
  return {
    hatching: buildHatchingPath(MAIN_HATCHING, random),
    crossHatching: buildHatchingPath(CROSS_HATCHING, random)
  };
}

export const PENCIL_SCRIBBLE_PATHS: Record<AnswerPosition, PencilScribblePaths> = {
  0: buildPencilScribblePaths(17),
  1: buildPencilScribblePaths(42),
  2: buildPencilScribblePaths(73),
  3: buildPencilScribblePaths(96)
};
