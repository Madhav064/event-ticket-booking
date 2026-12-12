import type { Credentials } from '../api/types';
import { Button } from '../components/Button';

/** The public accounts that the backend's seed creates. */
const DEMO_LOGINS = [
  { label: 'Try as user', email: 'asha@matinee.example', password: 'matinee-demo' },
  { label: 'Try as admin', email: 'admin@matinee.example', password: 'matinee-admin' },
];

interface DemoLoginsProps {
  disabled: boolean;
  onChoose: (credentials: Credentials) => void;
}

/** Lets visitors of the live demo look around without an account. */
export function DemoLogins({ disabled, onChoose }: DemoLoginsProps) {
  return (
    <section
      aria-labelledby="demo-title"
      className="mt-5 grid gap-3 border-t-2 border-dashed border-ink/40 pt-4"
    >
      <h2 id="demo-title" className="font-bold">
        Just looking around?
      </h2>
      <div className="grid grid-cols-2 gap-3">
        {DEMO_LOGINS.map(({ label, email, password }) => (
          <Button
            key={email}
            look="secondary"
            disabled={disabled}
            onClick={() => onChoose({ email, password })}
          >
            {label}
          </Button>
        ))}
      </div>
    </section>
  );
}
