import { createFileRoute } from "@tanstack/react-router";
import { createHmac, timingSafeEqual } from "crypto";
import { z } from "zod";

// Plug&Pay "Webhook V2": a signed event that only names what changed; the
// details are fetched from the API afterwards. Nothing private is returned.
const eventSchema = z.object({
  event: z.object({
    trigger_type: z.string().min(1).max(80),
    triggerable_id: z.coerce.number().int().positive(),
    triggerable_type: z.string().min(1).max(80),
  }),
  rule_id: z.coerce.number().int().nullish(),
  sent_at: z.string().max(60).nullish(),
});

export const Route = createFileRoute("/api/public/plugpay")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const key = process.env["PLUGPAY_WEBHOOK_KEY"];
        if (!key) return new Response("Not configured", { status: 503 });
        const body = await request.text();
        const given = Buffer.from(request.headers.get("x-signature") ?? "");
        const expected = Buffer.from(
          createHmac("sha256", key).update(body).digest("hex"),
        );
        if (given.length !== expected.length || !timingSafeEqual(given, expected))
          return new Response("Invalid signature", { status: 401 });
        let json: unknown;
        try {
          json = JSON.parse(body);
        } catch {
          return new Response("Invalid body", { status: 400 });
        }
        const parsed = eventSchema.safeParse(json);
        if (!parsed.success) return new Response("Invalid body", { status: 400 });
        const { event } = parsed.data;
        const identity = {
          rule_id: parsed.data.rule_id ?? 0,
          trigger_type: event.trigger_type,
          triggerable_id: event.triggerable_id,
          sent_at: parsed.data.sent_at ?? "",
        };
        const { supabaseAdmin } = await import(
          "@/integrations/supabase/client.server"
        );
        // The same event can arrive again on a retry; it is recorded once.
        const saved = await supabaseAdmin
          .from("hq_pp_events")
          .upsert(
            { ...identity, triggerable_type: event.triggerable_type },
            {
              onConflict: "rule_id,trigger_type,triggerable_id,sent_at",
              ignoreDuplicates: true,
            },
          );
        if (saved.error) return new Response("Try again", { status: 500 });
        const row = await supabaseAdmin
          .from("hq_pp_events")
          .select("id,processed_at")
          .match(identity)
          .maybeSingle();
        if (row.error || !row.data)
          return new Response("Try again", { status: 500 });
        if (row.data.processed_at) return Response.json({ ok: true });
        try {
          const { syncPlugPayEvent } = await import("@/lib/plugpay.server");
          await syncPlugPayEvent(
            supabaseAdmin,
            event.triggerable_type,
            event.triggerable_id,
          );
        } catch (error) {
          console.error(
            "Plug&Pay webhook failed",
            error instanceof Error ? error.message : "unknown",
          );
          return new Response("Try again", { status: 500 });
        }
        await supabaseAdmin
          .from("hq_pp_events")
          .update({ processed_at: new Date().toISOString() })
          .eq("id", row.data.id);
        return Response.json({ ok: true });
      },
    },
  },
});
