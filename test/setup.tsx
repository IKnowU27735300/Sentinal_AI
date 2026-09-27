import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock React Query
vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn(),
  useMutation: vi.fn(),
  useQueryClient: vi.fn(() => ({
    setQueryData: vi.fn(),
    removeQueries: vi.fn(),
    invalidateQueries: vi.fn(),
  })),
  QueryClient: vi.fn(),
  QueryClientProvider: ({ children }: { children: React.ReactNode }) => children,
}));

// Mock lucide-react icons
vi.mock('lucide-react', () => {
  const icons = [
    'Activity', 'AlertCircle', 'AlertTriangle', 'ArrowRight', 'Bell', 'Bot', 'Calendar',
    'CheckCircle', 'CheckCircle2', 'Clock', 'Cloud', 'Cpu', 'Database', 'Download',
    'Globe', 'Hexagon', 'Key', 'Layers', 'LayoutDashboard', 'Loader2', 'MessageSquare',
    'Move', 'Plus', 'RefreshCw', 'Save', 'Search', 'Send', 'Server', 'Settings',
    'ShieldAlert', 'ShieldCheck', 'Sparkles', 'Terminal', 'Triangle', 'User', 'X',
    'Zap', 'ZoomIn', 'ZoomOut', 'Maximize2'
  ];

  const mockComponents = {};
  for (const icon of icons) {
    mockComponents[icon] = ({ ...props }: React.SVGProps<SVGSVGElement>) => (
      <svg data-testid={`icon-${icon.toLowerCase()}`} {...props} />
    );
  }

  return mockComponents;
});

// Mock Recharts
vi.mock('recharts', () => ({
  LineChart: ({ children, ...props }: any) => <div data-testid="line-chart" {...props}>{children}</div>,
  Line: ({ ...props }: any) => <div data-testid="line" {...props} />,
  XAxis: ({ ...props }: any) => <div data-testid="x-axis" {...props} />,
  YAxis: ({ ...props }: any) => <div data-testid="y-axis" {...props} />,
  Tooltip: ({ ...props }: any) => <div data-testid="tooltip" {...props} />,
  ResponsiveContainer: ({ children, ...props }: any) => <div data-testid="responsive-container" {...props}>{children}</div>,
  CartesianGrid: ({ ...props }: any) => <div data-testid="cartesian-grid" {...props} />,
}));

// Mock fetch globally
global.fetch = vi.fn();

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// Mock ResizeObserver
global.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

// Suppress console.error in tests unless explicitly needed
const originalError = console.error;
beforeAll(() => {
  console.error = (...args) => {
    if (args[0]?.includes?.('Warning: ReactDOM.render is no longer supported')) return;
    if (args[0]?.includes?.('act(...)')) return;
    originalError.call(console, ...args);
  };
});

afterAll(() => {
  console.error = originalError;
});