import { expect, it } from "vitest";
import { mainColors } from "./cloths";

const pixels = (...colors: [count: number, color: number[]][]) =>
  new Uint8ClampedArray(
    colors.flatMap(([count, color]) => Array.from({ length: count }, () => [...color, 255]).flat()),
  );

it("names the commonest colours first", () => {
  expect(mainColors(pixels([2, [200, 30, 30]], [5, [20, 60, 40]]))).toEqual(["rgb(20 60 40)", "rgb(200 30 30)"]);
});

it("leaves out a colour too near one it has", () => {
  expect(mainColors(pixels([5, [20, 60, 40]], [4, [44, 70, 50]], [1, [230, 220, 200]]))).toEqual([
    "rgb(20 60 40)",
    "rgb(230 220 200)",
  ]);
});

it("stops at four", () => {
  const many = pixels([1, [0, 0, 0]], [1, [255, 0, 0]], [1, [0, 255, 0]], [1, [0, 0, 255]], [1, [255, 255, 255]]);
  expect(mainColors(many)).toHaveLength(4);
});
