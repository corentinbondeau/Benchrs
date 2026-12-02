/**
 * Fichier de setup Vitest — chargé avant chaque suite de tests
 *
 * 1. Étend les matchers Vitest avec @testing-library/jest-dom
 * 2. Mock next/image → <img> simple (pas de traitement d'image en test)
 * 3. Mock next/navigation → stubs contrôlables pour useRouter, usePathname, useSearchParams
 */

// ─── 1. Matchers jest-dom ────────────────────────────────────────────────────
import "@testing-library/jest-dom/vitest";

// ─── 4. Cache queryCache — Reset entre les tests ─────────────────────────────
// Nécessaire pour éviter que le cache de useDashboardData persiste entre les tests
// (ce qui causerait des faux loading:false dans les tests qui s'attendent à loading:true)
import { beforeEach as _beforeEach } from "vitest";
import { clearQueryCache } from "@/lib/queryCache";

class MemoryStorage {
  private readonly store = new Map<string, string>();

  get length() {
    return this.store.size;
  }

  clear() {
    this.store.clear();
  }

  getItem(key: string) {
    return this.store.get(key) ?? null;
  }

  key(index: number) {
    return Array.from(this.store.keys())[index] ?? null;
  }

  removeItem(key: string) {
    this.store.delete(key);
  }

  setItem(key: string, value: string) {
    this.store.set(key, String(value));
  }
}

function ensureStorage(name: "localStorage" | "sessionStorage"): Storage {
  const existing = (typeof window !== "undefined" ? window[name] : undefined) ?? globalThis[name];
  if (existing) {
    if (typeof window !== "undefined" && !window[name]) {
      Object.defineProperty(window, name, { value: existing, configurable: true, writable: true });
    }
    if (globalThis[name] !== existing) {
      Object.defineProperty(globalThis, name, { value: existing, configurable: true, writable: true });
    }
    return existing;
  }

  const storage = new MemoryStorage() as unknown as Storage;
  Object.defineProperty(globalThis, name, { value: storage, configurable: true, writable: true });
  if (typeof window !== "undefined") {
    Object.defineProperty(window, name, { value: storage, configurable: true, writable: true });
  }
  return storage;
}

ensureStorage("localStorage");
ensureStorage("sessionStorage");

_beforeEach(() => {
  clearQueryCache();
});

// ─── 2. Mock next/image ──────────────────────────────────────────────────────
import { vi } from "vitest";
import React from "react";

vi.mock("next/image", () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean; priority?: boolean }) => {
    const { fill: _fill, priority: _priority, ...rest } = props;
    return React.createElement("img", rest);
  },
}));

// ─── 3. Mock next/navigation ─────────────────────────────────────────────────
const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockBack = vi.fn();
const mockForward = vi.fn();
const mockRefresh = vi.fn();
const mockPrefetch = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: mockBack,
    forward: mockForward,
    refresh: mockRefresh,
    prefetch: mockPrefetch,
  }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({}),
  redirect: vi.fn(),
  notFound: vi.fn(),
}));
