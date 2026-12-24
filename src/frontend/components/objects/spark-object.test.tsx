// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { kinds } from "@/lib/kinds";
import { samplePost } from "@/lib/testing/samples";
import { type ObjectSize, SparkObject } from "./spark-object";

const sizes: ObjectSize[] = ["small", "feed", "open", "hung"];

afterEach(cleanup);

it.each(kinds)("draws a $label at every size, with a picture and without", ({ kind }) => {
  for (const size of sizes) {
    const { container, rerender } = render(<SparkObject spark={samplePost({ kind, body: "Tide" })} size={size} />);
    expect(container.querySelector("img[src*='files']")).toBeNull();
    const imageUrl = "/files/images/1/tide.jpg";
    rerender(<SparkObject spark={samplePost({ kind, body: "Tide", imageUrl })} size={size} />);
    expect(container.querySelector("img[src*='files']")).not.toBeNull();
  }
});
