"use client";
import { Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { adminAuthService } from "@/services/modules/admin-auth.service";

type View = "credentials" | "code" | "setup" | "recovery";

/** Real admin sign-in: email + password, then a 6-digit authenticator code (set up on first sign-in). */
export default function AdminLoginPage() {
  const router = useRouter();
  const [view, setView] = useState<View>("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState("");
  const [useRecovery, setUseRecovery] = useState(false);
  const [challenge, setChallenge] = useState("");
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Already signed in? Go straight to the dashboard.
  useEffect(() => { adminAuthService.me().then(() => router.replace("/admin")).catch(() => undefined); }, [router]);

  const run = async (fn: () => Promise<void>) => {
    setError(""); setBusy(true);
    try { await fn(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };

  const submitCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      const r = await adminAuthService.login(email.trim(), password);
      if (r.step === "done") return router.replace("/admin");
      setChallenge(r.challenge);
      if (r.step === "mfa_setup") {
        const s = await adminAuthService.mfaSetup(r.challenge);
        setSetup({ secret: s.secret, qr: await QRCode.toDataURL(s.otpauthUrl, { margin: 1, width: 220 }) });
        setView("setup");
      } else setView("code");
      setCode("");
    });
  };

  const submitCode = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      if (view === "setup") {
        const r = await adminAuthService.mfaEnable(challenge, code.trim());
        setRecoveryCodes(r.recoveryCodes); setView("recovery");
      } else {
        await adminAuthService.verifyMfa(challenge, useRecovery ? { recoveryCode: code.trim() } : { code: code.trim() });
        router.replace("/admin");
      }
    });
  };

  const codeInput = (
    <div>
      <label className="label" htmlFor="code">{useRecovery ? "Recovery code" : "6-digit code"}</label>
      <input id="code" className="input tracking-widest" inputMode={useRecovery ? "text" : "numeric"} autoComplete="one-time-code" maxLength={useRecovery ? 12 : 6}
        value={code} onChange={(e) => setCode(e.target.value)} autoFocus />
    </div>
  );

  return (
    <div className="grid min-h-screen place-items-center bg-secondary px-4">
      <div className="card w-full max-w-sm space-y-4 p-7 shadow-sm">
        {view === "credentials" && (
          <form onSubmit={submitCredentials} className="space-y-4" noValidate>
            <div><h1 className="text-2xl font-extrabold">Admin sign in</h1><p className="mt-1 text-sm text-muted">Sign in to manage your store.</p></div>
            <div><label className="label" htmlFor="email">Email</label>
              <input id="email" name="username" type="email" autoComplete="username" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus /></div>
            <div><label className="label" htmlFor="password">Password</label>
              <div className="relative">
                <input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" className="input pr-11" value={password} onChange={(e) => setPassword(e.target.value)} />
                <button type="button" onClick={() => setShowPassword((s) => !s)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}
                  className="absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-muted hover:text-foreground">
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div></div>
            {error && <p className="field-error" role="alert">{error}</p>}
            <button className="btn-primary w-full" disabled={busy || !email || !password}>{busy ? "Signing in…" : "Sign in"}</button>
          </form>
        )}

        {view === "code" && (
          <form onSubmit={submitCode} className="space-y-4" noValidate>
            <div><h1 className="text-2xl font-extrabold">Two-step check</h1>
              <p className="mt-1 text-sm text-muted">{useRecovery ? "Enter one of your saved recovery codes." : "Open your authenticator app and enter the 6-digit code."}</p></div>
            {codeInput}
            {error && <p className="field-error" role="alert">{error}</p>}
            <button className="btn-primary w-full" disabled={busy || !code}>{busy ? "Checking…" : "Verify"}</button>
            <button type="button" className="text-sm underline" onClick={() => { setUseRecovery((r) => !r); setCode(""); setError(""); }}>
              {useRecovery ? "Use my authenticator app instead" : "I lost my phone: use a recovery code"}
            </button>
          </form>
        )}

        {view === "setup" && setup && (
          <form onSubmit={submitCode} className="space-y-4" noValidate>
            <div><h1 className="text-2xl font-extrabold">Set up 2-step sign in</h1>
              <p className="mt-1 text-sm text-muted">Scan this with an authenticator app (Google Authenticator, Authy, 1Password), then enter the 6-digit code it shows.</p></div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={setup.qr} alt="QR code for your authenticator app" width={220} height={220} className="mx-auto rounded-lg border border-border" />
            <p className="break-all rounded-lg bg-secondary px-3 py-2 text-center text-xs">Can’t scan? Type this key: <b className="select-all">{setup.secret}</b></p>
            {codeInput}
            {error && <p className="field-error" role="alert">{error}</p>}
            <button className="btn-primary w-full" disabled={busy || code.length !== 6}>{busy ? "Checking…" : "Turn on and sign in"}</button>
          </form>
        )}

        {view === "recovery" && (
          <div className="space-y-4">
            <div><h1 className="text-2xl font-extrabold">Save your recovery codes</h1>
              <p className="mt-1 text-sm text-muted">Each code works once if you lose your phone. They are shown <b>only now</b>. Save them in a password manager or print them.</p></div>
            <ul className="grid grid-cols-2 gap-2 rounded-lg bg-secondary p-3 font-mono text-sm">{recoveryCodes.map((c) => <li key={c} className="select-all">{c}</li>)}</ul>
            <button type="button" className="btn-outline w-full" onClick={() => navigator.clipboard?.writeText(recoveryCodes.join("\n"))}>Copy all</button>
            <button type="button" className="btn-primary w-full" onClick={() => router.replace("/admin")}>I saved them: continue</button>
          </div>
        )}
      </div>
    </div>
  );
}