// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { SparkKind } from "@/lib/api/types";
import { kinds } from "@/lib/kinds";
import { samplePost } from "@/lib/testing/samples";
import { groundOf, type Spark } from "./spark";
import { type ObjectSize, SparkObject } from "./spark-object";
import { TurningJoke } from "./turning-joke";

const spark = (kind: SparkKind, body: string, imageUrl: string | null = null): Spark =>
  samplePost({ kind, body, imageUrl });

afterEach(cleanup);

describe("SparkObject", () => {
  const sizes: ObjectSize[] = ["small", "feed", "open", "hung"];

  it.each(kinds)("makes a $label at every size, with a picture and without", ({ kind }) => {
    for (const size of sizes) {
      const { container, rerender } = render(<SparkObject spark={spark(kind, "Tide")} size={size} />);
      expect(container.querySelector("img[src*='files']")).toBeNull();
      rerender(<SparkObject spark={spark(kind, "Tide", "/files/images/1/tide.jpg")} size={size} />);
      expect(container.querySelector("img[src*='files']")).not.toBeNull();
    }
  });

  it("prints a film's title and whose idea it was", () => {
    render(<SparkObject spark={spark("movieScript", "Title: The Last Signal\n\nA keeper.")} size="feed" />);
    expect(screen.getByText("THE")).toBeTruthy();
    expect(screen.getByText(/^An idea by /)).toBeTruthy();
    expect(screen.queryByText("A keeper.")).toBeNull();
  });

  it("offers to turn a joke over only when there's something on its back", () => {
    const { rerender } = render(<SparkObject spark={spark("joke", "Setup.\n\nPunchline.")} size="feed" />);
    expect(screen.getByText("Turn it over")).toBeTruthy();
    rerender(<SparkObject spark={spark("joke", "Only a setup.")} size="feed" />);
    expect(screen.queryByText("Turn it over")).toBeNull();
  });
});

it("a joke shown where no one can open it still turns over and back", () => {
  render(<TurningJoke spark={spark("joke", "I asked for something strong.\n\nThe Wi-Fi password.")} size="hung" />);
  const joke = screen.getByRole("button", { name: /Turn it over/ });
  fireEvent.click(joke);
  expect(screen.getByRole("status").textContent).toBe("The Wi-Fi password.");
  fireEvent.click(joke);
  expect(screen.getByRole("status").textContent).toBe("");
});

describe("a haiku", () => {
  const sizeOf = (body: string) => {
    const { container } = render(<SparkObject spark={spark("haiku", body)} size="feed" />);
    return parseFloat(container.querySelector<HTMLElement>("[style*='--size']")!.style.getPropertyValue("--size"));
  };

  it("is set smaller the longer its longest line is, however short the others are", () => {
    const short = sizeOf("Low tide\nthe boats lean\non nothing");
    const long = sizeOf("Low tide\nthe lighthouse scene rewritten again tonight\non nothing");
    const longest = sizeOf("Low tide\nthe lighthouse scene rewritten again tonight by the same hand\non nothing");
    expect(short).toBeGreaterThan(long);
    expect(long).toBeGreaterThan(longest);
  });

  it("gives wide letters more room than narrow ones", () => {
    expect(sizeOf("WWWWWWWWWWWWWWWWWWWW\na\nb")).toBeLessThan(sizeOf("iiiiiiiiiiiiiiiiiiii\na\nb"));
  });
});

describe("groundOf", () => {
  it("gives the same spark the same ground every time", () => {
    const book = spark("bookPlot", "Title: Salt\n\nx");
    expect(groundOf(book)).toBe(groundOf({ ...book }));
    expect(groundOf(book)).not.toBe(groundOf(spark("bookPlot", "Title: Tides\n\nx")));
  });
});
