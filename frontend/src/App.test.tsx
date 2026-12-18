import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { ApiError, authApi, scoresApi } from './api/client';

vi.mock('./api/client', async () => {
  const actual = await vi.importActual<typeof import('./api/client')>('./api/client');
  return {
    ...actual,
    authApi: {
      ensureCsrf: vi.fn(),
      getMe: vi.fn(),
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    },
    scoresApi: {
      getLeaderboard: vi.fn(),
      submitScore: vi.fn(),
    },
  };
});

function renderApp() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>,
  );
}

describe('Minesweeper App UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(authApi.ensureCsrf).mockResolvedValue(undefined);
    vi.mocked(scoresApi.getLeaderboard).mockResolvedValue({
      easy: [{ rank: 1, username: 'alice', duration_ms: 5200, created_at: '2026-12-18T00:00:00Z' }],
      medium: [],
      hard: [],
    });
  });

  it('REQ-AUTH-04 & REQ-UI-03: shows only Login/Register card when unauthenticated and surfaces auth errors', async () => {
    vi.mocked(authApi.getMe).mockRejectedValue(new ApiError(401, 'Not authenticated'));
    vi.mocked(authApi.login).mockRejectedValue(new ApiError(401, 'Invalid username or password.'));

    renderApp();

    expect(await screen.findByRole('heading', { name: /minesweeper/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/username/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /minesweeper board/i })).not.toBeInTheDocument();

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/username/i), 'bob');
    await user.type(screen.getByLabelText(/password/i), 'wrongpass');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText(/invalid username or password/i)).toBeInTheDocument();
  });

  it('REQ-UI-02 & REQ-UI-03: authenticated user sees user bar, 5x5 board with right-click flagging, difficulty switch, and Top-5 leaderboard', async () => {
    vi.mocked(authApi.getMe).mockResolvedValue({ id: 1, username: 'piotr' });

    renderApp();

    // User bar & leaderboard visible
    expect(await screen.findByText('piotr')).toBeInTheDocument();
    expect(await screen.findByText('alice')).toBeInTheDocument();
    expect(screen.getByText('5.20s')).toBeInTheDocument();

    // Default Easy 5x5 = 25 cells, 3 mines
    const cells = screen.getAllByRole('button', { name: /row \d+, column \d+/i });
    expect(cells).toHaveLength(25);
    expect(screen.getByTestId('mine-counter')).toHaveTextContent('3');
    expect(screen.getByTestId('timer-display')).toHaveTextContent('000');

    // Right-click flags first cell and decrements mine counter
    fireEvent.contextMenu(cells[0]);
    expect(screen.getByTestId('mine-counter')).toHaveTextContent('2');
    expect(cells[0]).toHaveAttribute('aria-label', expect.stringContaining('flagged'));

    // Switch difficulty to Medium (10x10 = 100 cells, 16 mines)
    const user = userEvent.setup();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Difficulty' }), 'medium');
    expect(screen.getAllByRole('button', { name: /row \d+, column \d+/i })).toHaveLength(100);
    expect(screen.getByTestId('mine-counter')).toHaveTextContent('16');
  });

  it('REQ-UI-03 & REQ-UI-04: winning a game submits score and invalidates leaderboard query to refresh rankings', async () => {
    vi.mocked(authApi.getMe).mockResolvedValue({ id: 2, username: 'piotr' });
    vi.mocked(scoresApi.submitScore).mockResolvedValue({
      id: 99,
      difficulty: 'easy',
      duration_ms: 1200,
      created_at: '2026-12-18T00:10:00Z',
      is_personal_best: true,
    });
    vi.mocked(scoresApi.getLeaderboard)
      .mockResolvedValueOnce({
        easy: [{ rank: 1, username: 'alice', duration_ms: 5200, created_at: '2026-12-18T00:00:00Z' }],
        medium: [],
        hard: [],
      })
      .mockResolvedValueOnce({
        easy: [
          { rank: 1, username: 'piotr', duration_ms: 1200, created_at: '2026-12-18T00:10:00Z' },
          { rank: 2, username: 'alice', duration_ms: 5200, created_at: '2026-12-18T00:00:00Z' },
        ],
        medium: [],
        hard: [],
      });

    // Deterministic Math.random -> 0 puts all 3 mines on the first 3 non-safe cells: (0,1), (0,2), (0,3) when clicking (0,0)
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      renderApp();
      await screen.findByText('alice');

      // Click (0,0) -> mines placed at (0,1), (0,2), (0,3)
      fireEvent.click(screen.getByRole('button', { name: /row 1, column 1,/i }));
      // Click (4,4) -> flood-fills bottom 4 rows; then click remaining safe corner (0,4) -> WIN!
      fireEvent.click(screen.getByRole('button', { name: /row 5, column 5,/i }));
      fireEvent.click(screen.getByRole('button', { name: /row 1, column 5,/i }));

      expect(await screen.findByText(/you win/i)).toBeInTheDocument();
      expect(screen.getByText(/new personal best/i)).toBeInTheDocument();

      await waitFor(() => {
        expect(scoresApi.submitScore).toHaveBeenCalledWith('easy', expect.any(Number));
        expect(scoresApi.getLeaderboard).toHaveBeenCalledTimes(2);
      });
      expect(await screen.findByText('1.20s')).toBeInTheDocument();
    } finally {
      randomSpy.mockRestore();
    }
  });

  it('REQ-GAME-06: timer increments during play and resets to 000 when clicking New Game', async () => {
    vi.mocked(authApi.getMe).mockResolvedValue({ id: 2, username: 'piotr' });
    let fakeNow = 1000;
    const perfSpy = vi.spyOn(performance, 'now').mockImplementation(() => fakeNow);
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0);

    try {
      renderApp();
      await screen.findByText('alice');
      expect(screen.getByTestId('timer-display')).toHaveTextContent('000');

      // First click starts playing state at t = 1000ms
      fireEvent.click(screen.getByRole('button', { name: /row 1, column 1,/i }));
      fakeNow = 4200; // +3.2s elapsed

      await waitFor(() => {
        expect(screen.getByTestId('timer-display')).toHaveTextContent('003');
      });

      // Clicking New Game resets timer and board to idle / 000
      fireEvent.click(screen.getByRole('button', { name: /new game/i }));
      expect(screen.getByTestId('timer-display')).toHaveTextContent('000');
      expect(screen.getByRole('button', { name: /row 1, column 1, hidden/i })).toBeInTheDocument();
    } finally {
      perfSpy.mockRestore();
      randomSpy.mockRestore();
    }
  });
});
