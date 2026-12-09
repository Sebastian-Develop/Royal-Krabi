import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  redirect,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { SiteFooter, SiteHeader } from "../components/site";
import { GoldCursor } from "../components/gold-cursor";
import { LaunchFooter, LaunchHeader } from "../components/coming-soon";
import { getPreviewTestMode } from "../lib/preview-test-mode";
import { getPublicLaunchMode } from "../lib/launch-mode";
import { isLaunchPage, isOperatorPage, launch, previewPaymentWarning } from "../lib/launch";
import { ChristmasAtmosphere, ChristmasTopBanner } from "../components/christmas-promotion";
import { SiteChrome } from "../components/site-chrome";
import { SeasonalSnow, useSeasonalActive } from "../components/seasonal/seasonal";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  validateSearch: (search: Record<string, unknown>): { ansicht?: string } => {
    const view = search["ansicht"];
    return view === "website" || view === "coming-soon" ? { ansicht: view } : {};
  },
  beforeLoad: ({ location, search }) => {
    const previewTestMode = getPreviewTestMode();
    if (location.pathname.startsWith("/lovable/")) return { publicLaunch: false, launchShell: false, previewTestMode };
    const publicLaunch = getPublicLaunchMode();
    if (publicLaunch && !isLaunchPage(location.pathname) && !isOperatorPage(location.pathname)) throw redirect({ to: "/", search: {} });
    return { publicLaunch, previewTestMode, launchShell: publicLaunch || search.ansicht === "coming-soon" || (launch.publicComingSoon && publicLaunch && location.pathname === "/" && search.ansicht !== "website") };
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "author", content: "Royal Krabi Serenity Thaimassage" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
    ],
    scripts: [
      {
        children: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`,
      },
      {
        async: true,
        src: "https://www.googletagmanager.com/gtm.js?id=GTM-KGQ6N6MG",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="de">
      <head>
        <HeadContent />
      </head>
      <body>
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-KGQ6N6MG"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
            title="Google Tag Manager"
          />
        </noscript>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient, launchShell, previewTestMode } = Route.useRouteContext();
  const pathname = useRouterState({ select: state => state.location.pathname });
  const showChristmas = !launchShell && !isOperatorPage(pathname);
  const seasonal = useSeasonalActive();
  const christmasTheme = seasonal && !launchShell && pathname === "/";

  return (
    <QueryClientProvider client={queryClient}>
      <div className={christmasTheme ? "theme-christmas" : undefined}>
      {christmasTheme ? <SeasonalSnow/> : showChristmas && <ChristmasAtmosphere/>}
      {launchShell ? <LaunchHeader/> : <SiteChrome>{showChristmas && <ChristmasTopBanner/>}<SiteHeader /></SiteChrome>}
      {previewTestMode && <aside className="border-b border-primary bg-background px-4 py-3 text-center text-sm font-semibold text-primary" role="note">{previewPaymentWarning}</aside>}
      <Outlet />
      {launchShell ? <LaunchFooter/> : <><SiteFooter /><GoldCursor /></>}
      </div>
    </QueryClientProvider>
  );
}
