import { afterEach, beforeEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { clearRatingCache } from "../lib/data.js";

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  clearRatingCache();
  window.scrollTo = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
