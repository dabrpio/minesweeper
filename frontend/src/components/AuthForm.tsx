import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError } from '../api/client';
import { useLogin, useRegister } from '../hooks/useMinesweeperApi';
import { FlagIcon } from './Icons';
import styles from './AuthForm.module.css';

type AuthMode = 'login' | 'register';

export function AuthForm() {
  const [mode, setMode] = useState<AuthMode>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const loginMutation = useLogin();
  const registerMutation = useRegister();

  const activeMutation = mode === 'login' ? loginMutation : registerMutation;
  const apiError = activeMutation.error instanceof ApiError ? activeMutation.error : null;
  const errorMessage =
    apiError?.message ??
    (activeMutation.error ? 'Unable to reach the server. Please try again.' : null);

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    loginMutation.reset();
    registerMutation.reset();
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = username.trim();
    if (mode === 'login') {
      loginMutation.mutate({ username: trimmed, password });
    } else {
      registerMutation.mutate({ username: trimmed, password });
    }
  }

  return (
    <div className={styles.wrapper}>
      <section className={styles.card} aria-label="Authentication">
        <div className={styles.banner}>
          <FlagIcon className={styles.bannerIcon} />
          <div>
            <h1 className={styles.title}>Minesweeper</h1>
            <p className={styles.subtitle}>Sign in to play and compete for the Top 5</p>
          </div>
        </div>

        <div className={styles.tabs} role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`${styles.tab} ${mode === 'login' ? styles.tabActive : ''}`}
            onClick={() => switchMode('login')}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`${styles.tab} ${mode === 'register' ? styles.tabActive : ''}`}
            onClick={() => switchMode('register')}
          >
            Create Account
          </button>
        </div>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          {errorMessage && (
            <div className={styles.errorBanner} role="alert">
              {errorMessage}
            </div>
          )}

          <div className={styles.field}>
            <label htmlFor="auth-username" className={styles.label}>
              Username
            </label>
            <input
              id="auth-username"
              name="username"
              type="text"
              autoComplete="username"
              required
              minLength={3}
              maxLength={30}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className={styles.input}
              placeholder="e.g. minesweeper_pro"
            />
            {apiError?.fieldErrors.username && (
              <p className={styles.fieldError}>{apiError.fieldErrors.username[0]}</p>
            )}
          </div>

          <div className={styles.field}>
            <label htmlFor="auth-password" className={styles.label}>
              Password
            </label>
            <input
              id="auth-password"
              name="password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={styles.input}
              placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'}
            />
            {apiError?.fieldErrors.password && (
              <p className={styles.fieldError}>{apiError.fieldErrors.password[0]}</p>
            )}
          </div>

          <button
            type="submit"
            className={styles.submitButton}
            disabled={activeMutation.isPending}
          >
            {activeMutation.isPending
              ? mode === 'login'
                ? 'Signing in...'
                : 'Creating account...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>
      </section>
    </div>
  );
}
