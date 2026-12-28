import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { saveHQPurchase } from "@/lib/hq.functions";
import { offers, payments, purchaseSchema } from "@/lib/hq";
import { trajectMonths, type TrajectOffer } from "@/lib/hq-traject";
import { Field, HQSelect, inputClass, buttonClass, Message } from "./Controls";
import type { Database } from "@/integrations/supabase/types";
type Purchase = Database["public"]["Tables"]["hq_purchases"]["Row"];
export function PurchaseForm({
  clientId,
  purchase,
  onSaved,
}: {
  clientId: string;
  purchase?: Purchase;
  onSaved: () => void;
}) {
  const [values, setValues] = useState({
    offer: purchase?.offer ?? offers[0],
    start_date: purchase?.start_date ?? "",
    end_date: purchase?.end_date ?? "",
    next_appointment: purchase?.next_appointment
      ? new Date(
          new Date(purchase.next_appointment).getTime() -
            new Date(purchase.next_appointment).getTimezoneOffset() * 60000,
        )
          .toISOString()
          .slice(0, 16)
      : "",
    payment_status: purchase?.payment_status ?? payments[0],
    completed_sessions: purchase?.completed_sessions ?? 0,
    total_sessions: purchase?.total_sessions ?? 1,
  });
  const [error, setError] = useState("");
  const save = useServerFn(saveHQPurchase);
  const cache = useQueryClient();
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ["hq"] });
      onSaved();
    },
    onError: (e) => setError(e.message),
  });
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const parsed = purchaseSchema.safeParse({
          ...values,
          client_id: clientId,
          next_appointment: values.next_appointment
            ? new Date(values.next_appointment).toISOString()
            : null,
        });
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? "Controleer de velden");
          return;
        }
        mutation.mutate({
          data: {
            ...(purchase ? { id: purchase.id } : {}),
            purchase: parsed.data,
          },
        });
      }}
    >
      <HQSelect
        label="Aanbod"
        value={values.offer}
        options={offers}
        onChange={(offer) =>
          setValues({
            ...values,
            offer,
            ...(offer === "Losse 1:1 call"
              ? {
                  total_sessions: 1,
                  completed_sessions: Math.min(1, values.completed_sessions),
                }
              : {}),
          })
        }
      />
      <div className="grid sm:grid-cols-2 gap-4">
        {(["start_date", "end_date"] as const).map((key) => (
          <Field
            key={key}
            label={key === "start_date" ? "Startdatum" : "Einddatum"}
          >
            <input
              type="date"
              className={inputClass}
              value={values[key]}
              onChange={(e) => setValues({ ...values, [key]: e.target.value })}
            />
          </Field>
        ))}
      </div>
      {values.offer in trajectMonths && !values.end_date && (
        <p className="-mt-2 text-xs text-muted-foreground">
          Laat de einddatum leeg: HQ vult hem zelf in, {trajectMonths[values.offer as TrajectOffer]} maanden na de startdatum.
        </p>
      )}
      <Field label="Volgende afspraak">
        <input
          type="datetime-local"
          value={values.next_appointment}
          className={inputClass}
          onChange={(e) =>
            setValues({ ...values, next_appointment: e.target.value })
          }
        />
      </Field>
      <HQSelect
        label="Betaalstatus"
        value={values.payment_status}
        options={payments}
        onChange={(payment_status) => setValues({ ...values, payment_status })}
      />
      <div className="grid grid-cols-2 gap-4">
        <Field label="Afgeronde afspraken">
          <input
            type="number"
            min={0}
            max={values.total_sessions}
            required
            className={inputClass}
            value={values.completed_sessions}
            onChange={(e) =>
              setValues({
                ...values,
                completed_sessions: Number(e.target.value),
              })
            }
          />
        </Field>
        <Field label="Totaal afspraken">
          <input
            type="number"
            min={1}
            max={100}
            required
            disabled={values.offer === "Losse 1:1 call"}
            className={inputClass}
            value={values.total_sessions}
            onChange={(e) =>
              setValues({ ...values, total_sessions: Number(e.target.value) })
            }
          />
        </Field>
      </div>
      {values.offer === "Losse 1:1 call" && (
        <p className="text-xs">Eén gesprek van 1 uur, zonder traject.</p>
      )}
      {error && <Message>{error}</Message>}
      <button className={buttonClass} disabled={mutation.isPending}>
        {mutation.isPending ? "Opslaan…" : "Aankoop opslaan"}
      </button>
    </form>
  );
}
