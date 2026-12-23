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
    <meta name="theme-color" media="(prefers-color-scheme: light)" content="#ffffff">
    <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0f1115">`;
  const bar = () =>
    Array.from(document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'), (meta) => meta.content);
  render(
    <ThemeProvider initial="system">
      <Choices />
    </ThemeProvider>,
  );

  fireEvent.click(screen.getByText("dark"));
  expect(bar()).toEqual(["#0f1115", "#0f1115"]);
  fireEvent.click(screen.getByText("light"));
  expect(bar()).toEqual(["#ffffff", "#ffffff"]);
  fireEvent.click(screen.getByText("system"));
  expect(bar()).toEqual(["#ffffff", "#0f1115"]);
});
