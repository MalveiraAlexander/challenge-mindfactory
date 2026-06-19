import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// Mock the Next.js navigation hooks used across client components.
const pushMock = vi.fn();
const replaceMock = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock,
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(''),
  useServerInsertedHTML: () => undefined,
}));

(globalThis as Record<string, unknown>).__nextRouterMocks = { pushMock, replaceMock };

// jsdom doesn't implement matchMedia (used by MUI). Provide a stub.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }),
});
