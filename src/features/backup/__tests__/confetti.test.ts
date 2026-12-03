import { describe, expect, test } from '@jest/globals';
import { makePieces, pieceAt } from '../confetti';

// Deterministic "random": always the middle of every range.
const half = () => 0.5;

describe('confetti', () => {
  test('80 pieces: 50 strokes then 30 dots, colours from the theme weights', () => {
    const pieces = makePieces(half, 'dark');
    expect(pieces).toHaveLength(80);
    expect(pieces.filter((p) => p.stroke)).toHaveLength(50);
    // 0.5 falls in the second band of the dark weights (accent .35, data .30).
    expect(pieces[0].color).toBe('#5EEAD4');
  });

  test('starts at its spawn offset, fully opaque', () => {
    const [p] = makePieces(half, 'dark');
    const s = pieceAt(p, 0);
    expect(s.x).toBeCloseTo(p.x0);
    expect(s.y).toBeCloseTo(p.y0);
    expect(s.opacity).toBe(1);
  });

  test('falls at the terminal speed g/k = 400 dp/s once drag has taken over', () => {
    const [p] = makePieces(half, 'dark');
    const a = pieceAt(p, 2000);
    const b = pieceAt(p, 2100);
    const speed = (b.y - a.y) / 0.1;
    expect(speed).toBeGreaterThan(395);
    expect(speed).toBeLessThan(400);
  });

  test('fades over the last 500 ms of its life and is gone after it', () => {
    const [p] = makePieces(half, 'dark'); // life 2400 ms
    expect(pieceAt(p, 1900).opacity).toBe(1);
    expect(pieceAt(p, 2150).opacity).toBeCloseTo(0.5);
    expect(pieceAt(p, 2400).opacity).toBe(0);
  });
});
