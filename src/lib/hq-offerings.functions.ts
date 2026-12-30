import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireHQ } from "./hq-access";
import { offeringSchema } from "./hq-offerings";

const id = z.object({ id: z.string().uuid() });

export const listHQOfferings = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("hq_offerings")
      .select("id,name,section,kind,price,duration,link,archived,position,created_at")
      .order("section")
      .order("position")
      .order("created_at")
      .order("id")
      .limit(1000);
    if (error) throw new Error("Het aanbod kon niet worden geladen.");
    return { offerings: data ?? [] };
  });

export const saveHQOffering = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((input) =>
    z
      .object({
        id: z.string().uuid(),
        isNew: z.boolean(),
        offering: offeringSchema,
      })
      .parse(input),
  )
  .handler(async ({ context, data }) => {
    const db = context.supabase;
    const nextPosition = async (section: string) => {
      const last = await db
        .from("hq_offerings")
        .select("position")
        .eq("section", section)
        .order("position", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (last.error) throw new Error("De volgorde kon niet worden bepaald.");
      return (last.data?.position ?? 0) + 10;
    };

    if (data.isNew) {
      const { error } = await db.from("hq_offerings").insert({
        id: data.id,
        ...data.offering,
        position: await nextPosition(data.offering.section),
      });
      if (error) throw new Error("De aanbieding kon niet worden opgeslagen.");
      return { ok: true };
    }

    const before = await db
      .from("hq_offerings")
      .select("section")
      .eq("id", data.id)
      .maybeSingle();
    if (before.error || !before.data) throw new Error("De aanbieding is niet gevonden.");
    const position =
      before.data.section === data.offering.section
        ? undefined
        : await nextPosition(data.offering.section);
    const { error } = await db
      .from("hq_offerings")
      .update({
        ...data.offering,
        ...(position === undefined ? {} : { position }),
        updated_at: new Date().toISOString(),
      })
      .eq("id", data.id);
    if (error) throw new Error("De aanbieding kon niet worden opgeslagen.");
    return { ok: true };
  });

export const setHQOfferingArchived = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((input) => id.extend({ archived: z.boolean() }).parse(input))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("hq_offerings")
      .update({ archived: data.archived, updated_at: new Date().toISOString() })
      .eq("id", data.id)
      .select("id")
      .single();
    if (error) throw new Error("De archiveringsstatus kon niet worden gewijzigd.");
    return { ok: true };
  });
