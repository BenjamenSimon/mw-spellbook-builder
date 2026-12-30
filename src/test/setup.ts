import "@testing-library/jest-dom/vitest";
import { beforeEach, vi } from "vitest";
import { stubMatchMedia } from "./stubMatchMedia";

// jsdom has no ResizeObserver; stub it so components that observe element size
// (e.g. the Build screen measuring its sticky header) render in tests.
if (!("ResizeObserver" in globalThis)) {
  globalThis.ResizeObserver = class {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  };
}

// jsdom's window is wide enough to count as desktop. Tests start from the phone
// layout, and one that needs the desktop stubs matchMedia itself.
beforeEach(() => {
  stubMatchMedia(false);
});
