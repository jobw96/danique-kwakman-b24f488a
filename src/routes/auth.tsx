import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { hqHead } from "@/lib/hq";
import {
  Field,
  inputClass,
  buttonClass,
  Message,
} from "@/components/hq/Controls";
import { Link } from "@/lib/router-compat";
export const Route = createFileRoute("/auth")({
  head: () => hqHead("Inloggen"),
  component: Login,
});
function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [factor, setFactor] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(true);
    if (
      window.location.hash.includes("type=invite") ||
      window.location.hash.includes("type=recovery")
    )
      void navigate({
        to: "/reset-password",
        hash: window.location.hash.slice(1),
      });
  }, [navigate]);
  async function enter() {
    const aal = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal.error) {
      setMessage("Je toegang kon niet worden gecontroleerd. Probeer opnieuw.");
      return;
    }
    if (aal.data.nextLevel === "aal2" && aal.data.currentLevel !== "aal2") {
      const factors = await supabase.auth.mfa.listFactors();
      const verified = factors.data?.totp.find((f) => f.status === "verified");
      if (verified) {
        setFactor(verified.id);
        return;
      }
    }
    const access = await supabase.rpc("hq_has_access");
    if (access.error || !access.data) {
      await supabase.auth.signOut();
      setMessage("Dit account heeft geen toegang tot Danique HQ.");
      return;
    }
    await navigate({ to: "/admin", replace: true });
  }
  async function login(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      if (factor) {
        const result = await supabase.auth.mfa.challengeAndVerify({
          factorId: factor,
          code,
        });
        if (result.error) {
          setMessage("De verificatiecode klopt niet. Probeer opnieuw.");
          return;
        }
      } else {
        const result = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (result.error) {
          setMessage(
            "Inloggen lukt niet. Controleer je e-mailadres en wachtwoord.",
          );
          return;
        }
      }
      await enter();
    } catch {
      setMessage("Inloggen lukt nu niet. Probeer opnieuw.");
    } finally {
      setBusy(false);
    }
  }
  async function reset() {
    setBusy(true);
    setMessage("");
    try {
      const result = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      setMessage(
        result.error
          ? "De resetmail kon niet worden aangevraagd. Probeer opnieuw."
          : "Als dit adres een account heeft, ontvang je een e-mail om je wachtwoord te wijzigen.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="hq min-h-screen bg-background flex items-center justify-center p-5">
      <section className="w-full max-w-md border border-border bg-card p-7 sm:p-10 rounded-md">
        <p className="font-serif text-4xl text-olive mb-6">DK</p>
        <h1 className="font-serif text-3xl mb-3">Danique HQ</h1>
        <p className="text-sm mb-7">
          Jouw afgeschermde bedrijfsdashboard. Alleen toegankelijk met je eigen
          account.
        </p>
        <form onSubmit={login} className="space-y-5">
          {factor ? (
            <Field label="Verificatiecode">
              <input
                className={inputClass}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                required
              />
            </Field>
          ) : (
            <>
              <Field label="E-mailadres">
                <input
                  type="email"
                  autoComplete="username"
                  required
                  className={inputClass}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>
              <Field label="Wachtwoord">
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  className={inputClass}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
            </>
          )}
          <button
            className={`${buttonClass} w-full`}
            disabled={busy || !ready}
            type="submit"
          >
            {busy ? "Bezig…" : factor ? "Bevestig verificatiecode" : "Inloggen"}
          </button>
        </form>
        {!factor && (
          <button
            type="button"
            className="text-sm underline mt-5"
            onClick={reset}
            disabled={busy || !email}
          >
            Wachtwoord vergeten?
          </button>
        )}
        {message && (
          <div className="mt-5">
            <Message>{message}</Message>
          </div>
        )}
        <Link to="/" className="block text-sm mt-7">
          Terug naar je website
        </Link>
      </section>
    </main>
  );
}
