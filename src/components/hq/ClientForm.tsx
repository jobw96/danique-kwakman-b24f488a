import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useNavigate } from "@tanstack/react-router";
import { saveHQClient } from "@/lib/hq.functions";
import { clientSchema, statuses } from "@/lib/hq";
import { leadChannels, NO_CHANNEL } from "@/lib/hq-extras";
import { Field, HQSelect, inputClass, buttonClass, Message } from "./Controls";
import type { z } from "zod";
export function ClientForm({
  client,
  onSaved,
}: {
  client?: z.infer<typeof clientSchema> & { id: string };
  onSaved?: () => void;
}) {
  const [values, setValues] = useState<z.infer<typeof clientSchema>>(
    client ?? { name: "", email: "", phone: "", status: "Nieuw", channel: null },
  );
  const [error, setError] = useState("");
  const cache = useQueryClient();
  const navigate = useNavigate();
  const save = useServerFn(saveHQClient);
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async (row) => {
      await cache.invalidateQueries({ queryKey: ["hq"] });
      onSaved?.();
      if (!client)
        await navigate({ to: "/admin/klanten/$id", params: { id: row.id } });
    },
    onError: (e) => setError(e.message),
  });
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const parsed = clientSchema.safeParse(values);
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? "Controleer de velden");
          return;
        }
        setError("");
        mutation.mutate({
          data: { ...(client ? { id: client.id } : {}), client: parsed.data },
        });
      }}
    >
      {(["name", "email", "phone"] as const).map((key) => (
        <Field
          key={key}
          label={{ name: "Naam", email: "E-mailadres", phone: "Telefoon" }[key]}
        >
          <input
            type={key === "email" ? "email" : key === "phone" ? "tel" : "text"}
            required={key === "name"}
            value={values[key] ?? ""}
            className={inputClass}
            onChange={(e) => setValues({ ...values, [key]: e.target.value })}
          />
        </Field>
      ))}
      <HQSelect
        label="Klantstatus"
        options={statuses}
        value={values.status}
        onChange={(status) =>
          setValues({ ...values, status: status as typeof values.status })
        }
      />
      <HQSelect
        label="Bron"
        options={[NO_CHANNEL, ...leadChannels]}
        value={values.channel ?? NO_CHANNEL}
        onChange={(channel) =>
          setValues({
            ...values,
            channel: leadChannels.find((c) => c === channel) ?? null,
          })
        }
      />
      <p className="text-xs">
        Bewaar alleen zakelijke klantgegevens. Gezondheidsgegevens blijven in
        MijnDiAd.
      </p>
      {error && <Message>{error}</Message>}
      <button className={buttonClass} disabled={mutation.isPending}>
        {mutation.isPending ? "Opslaan…" : "Klant opslaan"}
      </button>
    </form>
  );
}
