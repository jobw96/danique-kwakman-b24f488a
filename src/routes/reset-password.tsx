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
export const Route = createFileRoute("/reset-password")({
  head: () => hqHead("Wachtwoord instellen"),
  component: Reset,
});
function Reset() {
  const [allowed, setAllowed] = useState(false);
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    const hash = window.location.hash;
    const type = new URLSearchParams(hash.slice(1)).get("type");
    if (type !== "recovery" && type !== "invite") {
      setMessage("Open deze pagina via de beveiligde link uit je e-mail.");
      return;
    }
    void supabase.auth.getUser().then(({ data, error }) => {
      setAllowed(!error && !!data.user);
      if (error || !data.user)
        setMessage(
          "Deze link is niet geldig of verlopen. Vraag een nieuwe link aan.",
        );
    });
  }, []);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (password !== repeat) {
      setMessage("De wachtwoorden zijn niet gelijk.");
      return;
    }
    setBusy(true);
    const result = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (result.error) {
      setMessage(
        "Je wachtwoord kon niet worden opgeslagen. Gebruik een sterk wachtwoord of vraag een nieuwe link aan.",
      );
      return;
    }
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }
  return (
    <main className="hq min-h-screen flex items-center justify-center bg-background p-5">
      <section className="max-w-md w-full rounded-md border border-border bg-card p-8">
        <h1 className="font-serif text-3xl mb-6">Wachtwoord instellen</h1>
        {allowed && (
          <form className="space-y-4" onSubmit={save}>
            <Field label="Nieuw wachtwoord">
              <input
                type="password"
                minLength={12}
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Herhaal nieuw wachtwoord">
              <input
                type="password"
                minLength={12}
                autoComplete="new-password"
                required
                value={repeat}
                onChange={(e) => setRepeat(e.target.value)}
                className={inputClass}
              />
            </Field>
            <p className="text-sm">Gebruik minimaal 12 tekens.</p>
            <button className={buttonClass} disabled={busy}>
              Wachtwoord opslaan
            </button>
          </form>
        )}
        {message && <Message>{message}</Message>}
        <Link to="/auth" className="block text-sm mt-5">
          Naar inloggen
        </Link>
      </section>
    </main>
  );
}
