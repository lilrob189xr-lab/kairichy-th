"use client";

import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabaseBrowser } from "@/lib/supabase-browser";
import AdminApp from "./AdminApp";
import { box, field } from "./ui";

// Steps: sign in (or set a password from an invite / reset email link)
// -> enrol TOTP on first login -> verify the 6-digit code -> aal2 session.
// Admin rights come only from public.admin_users + aal2 (private.is_admin()).

type Step = "loading" | "signin" | "set-password" | "enroll" | "challenge" | "done";
type Enrollment = { factorId: string; qr: string; secret: string };

// Read before supabase-js consumes the URL hash: invite and recovery links
// sign the user in without a password, so ask for one first.
const linkType =
  typeof window === "undefined" ? null : new URLSearchParams(window.location.hash.slice(1)).get("type");

export default function AdminAuth() {
  const sb = supabaseBrowser();
  const [step, setStep] = useState<Step>("loading");
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [factorId, setFactorId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [needPassword, setNeedPassword] = useState(linkType === "invite" || linkType === "recovery");

  const route = useCallback(async (s: Session | null) => {
    setSession(s);
    setCode("");
    if (!s) return setStep("signin");
    if (needPassword) return setStep("set-password");
    const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.currentLevel === "aal2") {
      const { data } = await sb.from("admin_users").select("user_id").eq("user_id", s.user.id).maybeSingle();
      setIsAdmin(Boolean(data));
      return setStep("done");
    }
    const { data: factors } = await sb.auth.mfa.listFactors();
    const verified = factors?.totp?.find((f) => f.status === "verified");
    if (verified) {
      setFactorId(verified.id);
      return setStep("challenge");
    }
    setStep("enroll");
  }, [sb, needPassword]);

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => route(data.session));
    const { data: sub } = sb.auth.onAuthStateChange((event, s) => {
      if (event === "PASSWORD_RECOVERY") setNeedPassword(true);
      if (event === "SIGNED_OUT") route(null);
    });
    return () => sub.subscription.unsubscribe();
  }, [sb, route]);

  useEffect(() => {
    if (needPassword && session) setStep("set-password");
  }, [needPassword, session]);

  async function run(fn: () => Promise<string | void>) {
    setBusy(true);
    setMessage(null);
    try {
      const msg = await fn();
      if (msg) setMessage(msg);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  const signIn = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
      setPassword("");
      if (error) return "เข้าสู่ระบบไม่สำเร็จ: " + error.message;
      await route(data.session);
    });
  };

  // Passwordless sign-in: a one-time link to an existing account only
  // (shouldCreateUser: false; public sign-up is also off in Supabase).
  const sendMagicLink = () =>
    run(async () => {
      if (!email.trim()) return "กรอกอีเมลก่อน";
      const { error } = await sb.auth.signInWithOtp({
        email: email.trim(),
        options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/admin` },
      });
      if (error) return "ส่งลิงก์ไม่สำเร็จ: " + error.message;
      return "ส่งลิงก์เข้าสู่ระบบไปที่อีเมลแล้ว เปิดลิงก์จากอีเมลบนอุปกรณ์นี้";
    });

  const skipPassword = () =>
    run(async () => {
      setNeedPassword(false);
      window.history.replaceState(null, "", "/admin");
      const { data } = await sb.auth.getSession();
      await route(data.session);
    });

  const sendReset = () =>
    run(async () => {
      if (!email.trim()) return "กรอกอีเมลก่อน";
      const { error } = await sb.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/admin`,
      });
      if (error) return "ส่งอีเมลไม่สำเร็จ: " + error.message;
      return "ส่งลิงก์ตั้งรหัสผ่านไปที่อีเมลแล้ว เปิดลิงก์จากอีเมลบนอุปกรณ์นี้";
    });

  const setNewPassword = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      if (password.length < 12) return "รหัสผ่านต้องยาวอย่างน้อย 12 ตัวอักษร";
      const { error } = await sb.auth.updateUser({ password });
      setPassword("");
      if (error) return "ตั้งรหัสผ่านไม่สำเร็จ: " + error.message;
      setNeedPassword(false);
      window.history.replaceState(null, "", "/admin");
      const { data } = await sb.auth.getSession();
      await route(data.session);
      return "ตั้งรหัสผ่านแล้ว";
    });
  };

  const startEnroll = () =>
    run(async () => {
      // Remove unfinished enrolments so a new QR code can be issued.
      const { data: factors } = await sb.auth.mfa.listFactors();
      for (const f of factors?.all ?? []) {
        if (f.status === "unverified") await sb.auth.mfa.unenroll({ factorId: f.id });
      }
      const { data, error } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: "KAI RICHY Admin" });
      if (error) return "เริ่มตั้ง MFA ไม่สำเร็จ: " + error.message;
      setEnrollment({ factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
    });

  const verify = (e: React.FormEvent) => {
    e.preventDefault();
    const id = enrollment?.factorId ?? factorId;
    if (!id) return;
    run(async () => {
      const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: id, code: code.trim() });
      setCode("");
      if (error) return "รหัสไม่ถูกต้อง: " + error.message;
      setEnrollment(null);
      const { data } = await sb.auth.refreshSession();
      await route(data.session);
    });
  };

  const signOut = () => run(async () => { await sb.auth.signOut(); });

  const codeInput = (
    <input
      style={field} value={code} onChange={(e) => setCode(e.target.value)} required
      inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} placeholder="123456"
    />
  );

  return (
    <div style={step === "done" ? undefined : { maxWidth: 480 }}>
      {message && <p role="status" style={box}>{message}</p>}

      {step === "loading" && <p>กำลังโหลด…</p>}

      {step === "signin" && (
        <form onSubmit={signIn}>
          <label>อีเมล<input style={field} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          <p><button className="btn btn--primary" type="button" onClick={sendMagicLink} disabled={busy}>ส่งลิงก์เข้าสู่ระบบทางอีเมล (ไม่ต้องใช้รหัสผ่าน)</button></p>
          <p style={{ fontSize: 14 }}>หรือเข้าสู่ระบบด้วยรหัสผ่าน</p>
          <label>รหัสผ่าน<input style={field} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
          <button className="btn btn--secondary" type="submit" disabled={busy}>เข้าสู่ระบบ</button>{" "}
          <button className="btn btn--secondary" type="button" onClick={sendReset} disabled={busy}>ตั้งหรือลืมรหัสผ่าน</button>
        </form>
      )}

      {step === "set-password" && (
        <form onSubmit={setNewPassword}>
          <p>ตั้งรหัสผ่านใหม่สำหรับ {session?.user.email}</p>
          <label>รหัสผ่านใหม่ (อย่างน้อย 12 ตัวอักษร)<input style={field} type="password" autoComplete="new-password" minLength={12} value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
          <button className="btn btn--primary" type="submit" disabled={busy}>บันทึกรหัสผ่าน</button>{" "}
          <button className="btn btn--secondary" type="button" onClick={skipPassword} disabled={busy}>ข้าม (ใช้ลิงก์อีเมลเข้าสู่ระบบแทน)</button>
        </form>
      )}

      {step === "enroll" && (
        <div>
          <p>ขั้นต่อไป: เปิด MFA ด้วยแอป Authenticator (เช่น Google Authenticator, 1Password หรือแอป Passwords ของ iPhone)</p>
          {!enrollment ? (
            <button className="btn btn--primary" type="button" onClick={startEnroll} disabled={busy}>สร้าง QR สำหรับ MFA</button>
          ) : (
            <form onSubmit={verify}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={enrollment.qr} alt="QR code สำหรับแอป Authenticator" width={200} height={200} style={{ background: "#fff" }} />
              <p style={{ wordBreak: "break-all", fontSize: 14 }}>หรือกรอกรหัสในแอปเอง: <code>{enrollment.secret}</code></p>
              <label>รหัส 6 หลักจากแอป{codeInput}</label>
              <button className="btn btn--primary" type="submit" disabled={busy}>ยืนยันและเปิด MFA</button>
            </form>
          )}
          <p><button className="btn btn--secondary" type="button" onClick={signOut} disabled={busy}>ออกจากระบบ</button></p>
        </div>
      )}

      {step === "challenge" && (
        <form onSubmit={verify}>
          <label>รหัส 6 หลักจากแอป Authenticator{codeInput}</label>
          <button className="btn btn--primary" type="submit" disabled={busy}>ยืนยัน</button>{" "}
          <button className="btn btn--secondary" type="button" onClick={signOut} disabled={busy}>ออกจากระบบ</button>
        </form>
      )}

      {step === "done" && (
        <div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between" }}>
            <p style={{ margin: 0 }}>เข้าสู่ระบบแล้วด้วย MFA (aal2): {session?.user.email}</p>
            <button className="btn btn--secondary" type="button" onClick={signOut} disabled={busy}>ออกจากระบบ</button>
          </div>
          {isAdmin && session ? (
            <div style={{ marginTop: 24 }}><AdminApp userId={session.user.id} /></div>
          ) : (
            <div style={{ maxWidth: 480 }}>
              <p>User UID: <code>{session?.user.id}</code></p>
              <p>สิทธิ์ Admin: ยังไม่มี (เจ้าของต้องอนุมัติการเพิ่มใน admin_users)</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
