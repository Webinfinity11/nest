"use client";

import { useActionState } from "react";
import { login, type LoginState } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <main className="login"><div className="login-art" aria-hidden />
      <form action={action}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-ka-horizontal-blue.svg" alt="Nest Group" width={785} height={105} />
        <h1>ადმინ პანელი</h1>
        <label className="field">
          <span>მომხმარებელი</span>
          <input className="input" name="username" autoComplete="username" defaultValue="admin" required />
        </label>
        <label className="field">
          <span>პაროლი</span>
          <input className="input" name="password" type="password" autoComplete="current-password" required autoFocus />
        </label>
        {state.error && <p className="err" role="alert">{state.error}</p>}
        <button className="btn btn-lamp" disabled={pending}>{pending ? "შესვლა…" : "შესვლა"}</button>
      </form>
    </main>
  );
}
