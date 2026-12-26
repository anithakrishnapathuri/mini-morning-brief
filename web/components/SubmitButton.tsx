'use client';

import type { ReactNode } from 'react';
import { useFormStatus } from 'react-dom';

/** Disabled while its form is saving, so a double click cannot send the change twice. */
export function SubmitButton({ children, label }: { children: ReactNode; label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-label={label}>
      {children}
    </button>
  );
}
