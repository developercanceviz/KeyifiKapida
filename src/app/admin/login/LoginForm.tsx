"use client";

import { useFormState, useFormStatus } from "react-dom";
import { loginAction } from "../actions";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="mt-2 inline-flex min-h-[46px] w-full items-center justify-center rounded-lg bg-forest-900 font-semibold text-cream-50 hover:bg-forest-800 disabled:opacity-60">
      {pending ? "Giriş yapılıyor…" : "Giriş yap"}
    </button>
  );
}

export function LoginForm({ next }: { next: string }) {
  const [state, action] = useFormState(loginAction, {} as { error?: string });
  return (
    <form action={action} className="mt-6 flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-sm font-semibold">
          E-posta
        </label>
        <input id="email" name="email" type="email" autoComplete="username" required className="rounded-lg border border-line bg-white px-3 py-2.5 focus:border-forest-800 focus:outline-none focus:ring-2 focus:ring-forest-800/20" />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-sm font-semibold">
          Şifre
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="rounded-lg border border-line bg-white px-3 py-2.5 focus:border-forest-800 focus:outline-none focus:ring-2 focus:ring-forest-800/20" />
      </div>
      {state?.error && (
        <p role="alert" className="rounded-lg bg-error/10 px-3 py-2 text-sm font-medium text-error">
          {state.error}
        </p>
      )}
      <Submit />
    </form>
  );
}
