// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { ThemeProvider, useTheme } from "./theme";

afterEach(() => {
  cleanup();
  document.head.innerHTML = "";
});

function Choices() {
  const { setTheme } = useTheme();
  return (["system", "light", "dark"] as const).map((theme) => (
    <button key={theme} type="button" onClick={() => setTheme(theme)}>
      {theme}
    </button>
  ));
}

it("colours the browser's bar by the chosen theme", () => {
  document.head.innerHTML = `
    <meta name="theme-color" media="(prefers-color-scheme: light)" content="#f2f5fb">
    <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#070c16">`;
  const bar = () =>
    Array.from(document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'), (meta) => meta.content);
  render(
    <ThemeProvider initial="system">
      <Choices />
    </ThemeProvider>,
  );

  fireEvent.click(screen.getByText("dark"));
  expect(bar()).toEqual(["#070c16", "#070c16"]);
  fireEvent.click(screen.getByText("light"));
  expect(bar()).toEqual(["#f2f5fb", "#f2f5fb"]);
  fireEvent.click(screen.getByText("system"));
  expect(bar()).toEqual(["#f2f5fb", "#070c16"]);
});
