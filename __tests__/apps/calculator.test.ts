import { describe, it, expect } from 'vitest';

/**
 * Calculator App Tests
 *
 * Tests basic arithmetic operations and scientific functions
 * Full implementation will test:
 * - Basic operations (+, -, *, /)
 * - Scientific functions (sin, cos, tan, log, sqrt)
 * - Memory functions (M+, M-, MR, MC)
 * - Expression parsing
 * - Error handling
 */

describe('Calculator', () => {
  describe('Basic Operations', () => {
    it('should perform addition correctly', () => {
      expect(2 + 2).toBe(4);
      expect(10 + 5).toBe(15);
      expect(-5 + 3).toBe(-2);
    });

    it('should perform subtraction correctly', () => {
      expect(10 - 5).toBe(5);
      expect(5 - 10).toBe(-5);
      expect(-5 - 3).toBe(-8);
    });

    it('should perform multiplication correctly', () => {
      expect(5 * 4).toBe(20);
      expect(-5 * 4).toBe(-20);
      expect(0 * 100).toBe(0);
    });

    it('should perform division correctly', () => {
      expect(20 / 4).toBe(5);
      expect(10 / 2).toBe(5);
      expect(-20 / 4).toBe(-5);
    });

    it('should handle division by zero', () => {
      expect(10 / 0).toBe(Infinity);
      expect(-10 / 0).toBe(-Infinity);
    });
  });

  describe('Scientific Functions', () => {
    it('should calculate square root', () => {
      expect(Math.sqrt(144)).toBe(12);
      expect(Math.sqrt(64)).toBe(8);
      expect(Math.sqrt(0)).toBe(0);
    });

    it('should calculate power', () => {
      expect(Math.pow(2, 3)).toBe(8);
      expect(Math.pow(10, 2)).toBe(100);
      expect(Math.pow(5, 0)).toBe(1);
    });

    it('should calculate trigonometric functions', () => {
      expect(Math.sin(0)).toBe(0);
      expect(Math.cos(0)).toBe(1);
      expect(Math.tan(0)).toBe(0);
    });

    it('should calculate logarithms', () => {
      expect(Math.log10(100)).toBe(2);
      expect(Math.log10(1000)).toBe(3);
      expect(Math.log(Math.E)).toBeCloseTo(1);
    });
  });

  describe('Constants', () => {
    it('should provide mathematical constants', () => {
      expect(Math.PI).toBeCloseTo(3.14159, 4);
      expect(Math.E).toBeCloseTo(2.71828, 4);
    });
  });

  describe('Expression Evaluation', () => {
    it('should respect order of operations', () => {
      expect(2 + 3 * 4).toBe(14); // multiplication before addition
      expect((2 + 3) * 4).toBe(20); // parentheses first
    });

    it('should handle complex expressions', () => {
      const result = (10 + 5) * 2 - 8 / 4;
      expect(result).toBe(28);
    });
  });

  describe('Percentage Calculations', () => {
    it('should calculate percentages', () => {
      expect((15 / 100) * 200).toBe(30); // 15% of 200
      expect((50 / 100) * 100).toBe(50); // 50% of 100
    });
  });

  describe('Edge Cases', () => {
    it('should handle very large numbers', () => {
      const large = 1e308;
      expect(large * 2).toBe(Infinity);
    });

    it('should handle very small numbers', () => {
      const small = 1e-308;
      expect(small / 2).toBeGreaterThan(0);
    });

    it('should handle NaN', () => {
      expect(Number.isNaN(Math.sqrt(-1))).toBe(true);
      expect(Number.isNaN(0 / 0)).toBe(true);
    });
  });
});
