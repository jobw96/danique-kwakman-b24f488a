import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";

// Oud gratis e-book is vervangen door het weekmenu; 301 naar de nieuwe pagina.
const redirect = () =>
  new Response(null, {
    status: 301,
    headers: { Location: "/e-book-weekmenu" },
  });

export const Route = createFileRoute("/e-book-recepten-snacks")({
  server: { handlers: { GET: redirect, HEAD: redirect } },
});
