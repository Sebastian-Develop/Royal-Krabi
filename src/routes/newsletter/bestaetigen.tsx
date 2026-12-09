import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { z } from "zod";
import { PageHero } from "@/components/site";
import { confirmMarketingConsent } from "@/lib/marketing.functions";

export const Route = createFileRoute("/newsletter/bestaetigen")({
  validateSearch: z.object({ token: z.string().optional() }),
  head: () => ({ meta: [
    { title: "Anmeldung bestätigen | Royal Krabi Serenity Thaimassage" },
    { name: "description", content: "Bestätigung Ihrer E-Mail-Anmeldung bei Royal Krabi Serenity Thaimassage." },
    { name: "robots", content: "noindex" },
    { property: "og:title", content: "Anmeldung bestätigen | Royal Krabi" },
    { property: "og:description", content: "Bestätigung Ihrer E-Mail-Anmeldung." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Page,
});

function Page() {
  const { token } = Route.useSearch();
  const confirm = useServerFn(confirmMarketingConsent);
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  useEffect(() => {
    if (!token) { setState("error"); return; }
    confirm({ data: { token } }).then(r => setState(r.ok && !r.unsubscribed ? "ok" : "error")).catch(() => setState("error"));
  }, [token]);
  return <><PageHero title="E-Mail-Anmeldung"/><main className="container legal-content"><section>
    {state === "loading" && <p>Ihre Anmeldung wird bestätigt …</p>}
    {state === "ok" && <p>Vielen Dank! Ihre Anmeldung ist bestätigt. Sie erhalten künftig Angebote und Neuigkeiten per E-Mail und können sich jederzeit über den Link in jeder E-Mail abmelden.</p>}
    {state === "error" && <p>Der Bestätigungslink ist ungültig oder wurde bereits widerrufen. Bei Fragen erreichen Sie uns über die <Link to="/kontakt">Kontaktseite</Link>.</p>}
    <p><Link to="/">Zur Startseite</Link></p>
  </section></main></>;
}
