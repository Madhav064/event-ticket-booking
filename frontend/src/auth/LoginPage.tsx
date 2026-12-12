import { useMutation } from '@tanstack/react-query';
import type { FormEvent } from 'react';
import { Link, useLocation } from 'react-router';
import type { Credentials } from '../api/types';
import { Button } from '../components/Button';
import { ErrorMessage } from '../components/ErrorMessage';
import { Field } from '../components/Field';
import { readForm } from '../lib/read-form';
import { AuthCard } from './AuthCard';
import { useAuth } from './auth-context';
import { DemoLogins } from './DemoLogins';

export function LoginPage() {
  const { api, logIn, endedBy } = useAuth();
  const { state } = useLocation();
  const login = useMutation({ mutationFn: api.login, onSuccess: logIn });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { email, password } = readForm(event.currentTarget);
    login.mutate({ email, password } as Credentials);
  };

  return (
    <AuthCard title="Log in">
      <form onSubmit={submit} className="grid gap-4">
        {endedBy === 'server' && <p role="status">Your session has ended. Log in again.</p>}
        <ErrorMessage error={login.error} />
        <Field label="Email" name="email" type="email" autoComplete="username" required />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
        <Button type="submit" disabled={login.isPending}>
          Log in
        </Button>
        <p>
          New here?{' '}
          <Link to="/register" state={state} className="font-bold underline">
            Create an account
          </Link>
        </p>
      </form>
      {import.meta.env.VITE_DEMO_LOGINS === 'true' && (
        <DemoLogins disabled={login.isPending} onChoose={login.mutate} />
      )}
    </AuthCard>
  );
}
