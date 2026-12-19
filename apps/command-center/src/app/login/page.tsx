"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { browserClient } from "@/client/supabase";

export default function Login() {
  const router = useRouter();
  const [step, setStep] = useState<"password" | "totp">("password");
  const [err, setErr] = useState("");
  const [factorId, setFactorId] = useState("");
  async function password(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr("");
    const f = new FormData(e.currentTarget); const sb = browserClient();
    const { error } = await sb.auth.signInWithPassword({ email: String(f.get("email")), password: String(f.get("password")) });
    if (error) return setErr("Sign-in failed");
    const { data } = await sb.auth.mfa.listFactors();
    const totp = data?.totp?.find((x) => x.status === "verified");
    if (!totp) { await sb.auth.signOut(); return setErr("MFA is required for this account"); }
    setFactorId(totp.id); setStep("totp");
  }
  async function code(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr("");
    const sb = browserClient();
    const ch = await sb.auth.mfa.challenge({ factorId });
    if (ch.error) return setErr("Challenge failed");
    const v = await sb.auth.mfa.verify({ factorId, challengeId: ch.data.id, code: String(new FormData(e.currentTarget).get("code")).trim() });
    if (v.error) return setErr("Invalid code");
    router.replace("/");
  }
  return (
    <main className="login">
      <form onSubmit={step === "password" ? password : code} className="card stack">
        <h1>KAI RICHY Command Center</h1>
        {step === "password" ? (<>
          <label>Email<input name="email" type="email" autoComplete="username" required /></label>
          <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        </>) : (<label>Authenticator code<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required /></label>)}
        <button className="btn" type="submit">{step === "password" ? "Continue" : "Verify"}</button>
        {err && <small className="err">{err}</small>}
      </form>
    </main>
  );
}
