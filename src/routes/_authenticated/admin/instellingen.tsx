import { ChecklistEditor } from "@/components/hq/ChecklistEditor";
import { TrajectTemplateEditor } from "@/components/hq/TrajectTemplateEditor";
import { MailSettings } from "@/components/hq/Extras";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { hqHead } from "@/lib/hq";
import {
  Field,
  inputClass,
  buttonClass,
  Message,
} from "@/components/hq/Controls";
export const Route = createFileRoute("/_authenticated/admin/instellingen")({
  head: () => hqHead("Instellingen"),
  component: Settings,
});
function Settings() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [pending, setPending] = useState<{ id: string; qr: string } | null>(
    null,
  );
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const cache = useQueryClient();
  const navigate = useNavigate();
  useEffect(() => {
    void supabase.auth.mfa.listFactors().then(({ data, error }) => {
      if (error) {
        setMessage("Tweestapsverificatie kon niet worden geladen.");
        return;
      }
      setEnabled(data.totp.some((f) => f.status === "verified"));
    });
  }, []);
  async function enroll() {
    setBusy(true);
    setMessage("");
    try {
      const factors = await supabase.auth.mfa.listFactors();
      if (factors.error) throw factors.error;
      for (const f of factors.data.all.filter(
        (f) => f.factor_type === "totp" && f.status === "unverified",
      ))
        await supabase.auth.mfa.unenroll({ factorId: f.id });
      const result = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Danique HQ",
      });
      if (result.error) throw result.error;
      setPending({ id: result.data.id, qr: result.data.totp.qr_code });
    } catch {
      setMessage("Tweestapsverificatie instellen lukte niet. Probeer opnieuw.");
    } finally {
      setBusy(false);
    }
  }
  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!pending) return;
    setBusy(true);
    const result = await supabase.auth.mfa.challengeAndVerify({
      factorId: pending.id,
      code,
    });
    setBusy(false);
    if (result.error) {
      setMessage("De verificatiecode klopt niet. Probeer opnieuw.");
      return;
    }
    setEnabled(true);
    setPending(null);
    setCode("");
    setMessage(
      "Tweestapsverificatie is ingeschakeld. Bewaar de toegang tot je authenticator veilig.",
    );
    await cache.invalidateQueries({ queryKey: ["hq"] });
  }
  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const result = await supabase.auth.updateUser({
      password,
      current_password: current,
    });
    setBusy(false);
    setCurrent("");
    setPassword("");
    setMessage(
      result.error
        ? "Wachtwoord wijzigen lukte niet. Controleer je huidige wachtwoord en gebruik minstens 12 tekens."
        : "Je wachtwoord is gewijzigd.",
    );
  }
  async function cancel() {
    if (!pending) return;
    setBusy(true);
    const result = await supabase.auth.mfa.unenroll({ factorId: pending.id });
    setBusy(false);
    if (result.error) {
      setMessage("Annuleren lukt niet. Probeer opnieuw.");
      return;
    }
    setPending(null);
  }
  return (
    <div className="space-y-7">
      <header>
        <p className="hq-label mb-2">Danique HQ</p>
        <h1 className="font-serif text-4xl">Instellingen</h1>
        <p className="mt-3">Je account, je checklists en je ochtendmail.</p>
      </header>
      <section className="rounded-md border border-border bg-card p-6">
        <h2 className="font-serif text-2xl mb-3">Je privéaccount</h2>
        <p className="text-sm">
          Danique HQ is uitsluitend voor jouw account. Er is geen registratie en
          je hebt geen extra profiel.
        </p>
      </section>
      <section className="rounded-md border border-border bg-card p-6 space-y-4">
        <h2 className="font-serif text-2xl">Tweestapsverificatie</h2>
        <p className="text-sm">
          {enabled === null
            ? "Beveiliging controleren…"
            : enabled
              ? "Ingeschakeld. Je authenticatorcode is nodig bij het inloggen."
              : "Voeg een extra beveiligingsstap toe met een authenticator-app."}
        </p>
        {enabled === false && !pending && (
          <button className={buttonClass} onClick={enroll} disabled={busy}>
            Stel tweestapsverificatie in
          </button>
        )}
        {pending && (
          <>
            <p className="text-sm">
              Scan de QR-code met je authenticator-app. Deel deze code niet en
              bewaar je authenticator veilig.
            </p>
            <img
              src={pending.qr}
              alt="Persoonlijke QR-code voor tweestapsverificatie"
              width={220}
              height={220}
            />
            <form onSubmit={verify} className="space-y-4 max-w-sm">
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
              <div className="flex gap-3">
                <button className={buttonClass} disabled={busy}>
                  Verificatie activeren
                </button>
                <button
                  className={buttonClass}
                  type="button"
                  disabled={busy}
                  onClick={cancel}
                >
                  Annuleren
                </button>
              </div>
            </form>
          </>
        )}
      </section>
      <section className="rounded-md border border-border bg-card p-6">
        <h2 className="font-serif text-2xl mb-4">Wachtwoord wijzigen</h2>
        <form onSubmit={changePassword} className="space-y-4 max-w-md">
          <Field label="Huidig wachtwoord">
            <input
              className={inputClass}
              type="password"
              autoComplete="current-password"
              required
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
            />
          </Field>
          <Field label="Nieuw wachtwoord">
            <input
              className={inputClass}
              type="password"
              autoComplete="new-password"
              minLength={12}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <button className={buttonClass} disabled={busy}>
            Wachtwoord wijzigen
          </button>
        </form>
      </section>
      {message && <Message>{message}</Message>}
      <TrajectTemplateEditor />
      <ChecklistEditor />
      <MailSettings />
      <section className="rounded-md border border-border bg-card p-6">
        <h2 className="font-serif text-2xl mb-3">Importeren</h2>
        <p className="text-sm mb-4">
          Zet klanten, leads en taken uit een CSV-bestand in HQ. Je ziet eerst
          een voorbeeld.
        </p>
        <Link to="/admin/importeren" className={buttonClass}>
          Naar importeren
        </Link>
      </section>
      <section className="text-sm">
        <h2 className="font-serif text-2xl mb-3">Gegevens en koppelingen</h2>
        <p>
          Alleen zakelijke gegevens horen in HQ. Gezondheidsgegevens blijven in
          MijnDiAd. Plug&Pay is gekoppeld bij Financiën en wordt alleen
          gelezen. MailBlue is gekoppeld bij Leads en wordt ook alleen
          gelezen. Instagram is gekoppeld bij Instagram: HQ leest alleen je
          cijfers en plaatst niets.
        </p>
      </section>
    </div>
  );
}
