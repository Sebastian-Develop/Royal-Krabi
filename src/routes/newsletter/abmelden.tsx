import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { z } from "zod";
import { PageHero } from "@/components/site";
import { unsubscribeMarketing } from "@/lib/marketing.functions";

export const Route = createFileRoute("/newsletter/abmelden")({
  validateSearch: z.object({ token: z.string().optional() }),
  head: () => ({ meta: [
    { title: "Abmelden | Royal Krabi Serenity Thaimassage" },
    { name: "description", content: "Abmeldung von E-Mail-Angeboten bei Royal Krabi Serenity Thaimassage." },
    { name: "robots", content: "noindex" },
    { property: "og:title", content: "Abmelden | Royal Krabi" },
    { property: "og:description", content: "Abmeldung von E-Mail-Angeboten." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Page,
});

function Page() {
  const { token } = Route.useSearch();
  const unsubscribe = useServerFn(unsubscribeMarketing);
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  useEffect(() => {
    if (!token) { setState("error"); return; }
    unsubscribe({ data: { token } }).then(r => setState(r.ok ? "ok" : "error")).catch(() => setState("error"));
  }, [token]);
  return <><PageHero title="E-Mail-Abmeldung"/><main className="container legal-content"><section>
    {state === "loading" && <p>Ihre Abmeldung wird verarbeitet …</p>}
    {state === "ok" && <p>Sie wurden abgemeldet und erhalten keine Angebote und Neuigkeiten mehr per E-Mail. Bestell- und Zahlungsinformationen erhalten Sie weiterhin.</p>}
    {state === "error" && <p>Der Abmeldelink ist ungültig. Schreiben Sie uns gern über die <Link to="/kontakt">Kontaktseite</Link>, dann melden wir Sie ab.</p>}
    <p><Link to="/">Zur Startseite</Link></p>
  </section></main></>;
}
