import { useMutation } from '@tanstack/react-query';
import type { FormEvent } from 'react';
import { Link, useLocation } from 'react-router';
import { fieldErrorsOf, formErrorOf } from '../api/api-error';
import type { Registration } from '../api/types';
import { Button } from '../components/Button';
import { ErrorMessage } from '../components/ErrorMessage';
import { Field } from '../components/Field';
import { readForm } from '../lib/read-form';
import { AuthCard } from './AuthCard';
import { useAuth } from './auth-context';

export function RegisterPage() {
  const { api, logIn } = useAuth();
  const { state } = useLocation();
  const register = useMutation({ mutationFn: api.register, onSuccess: logIn });
  const errors = fieldErrorsOf(register.error);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { name, email, password } = readForm(event.currentTarget);
    register.mutate({ name, email, password } as Registration);
  };

  return (
    <AuthCard title="Create your account">
      <form onSubmit={submit} className="grid gap-4">
        <ErrorMessage error={formErrorOf(register.error)} />
        <Field label="Name" name="name" autoComplete="name" required errors={errors} />
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="username"
          required
          errors={errors}
        />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          hint="At least 8 characters"
          required
          errors={errors}
        />
        <Button type="submit" disabled={register.isPending}>
          Create account
        </Button>
        <p>
          Already registered?{' '}
          <Link to="/login" state={state} className="font-bold underline">
            Log in
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}
