import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { FeedbackButton } from "../components/FeedbackButton";
import { Toaster } from "sonner";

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

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  const handleClearCacheAndReload = () => {
    // Game progress is stored in localStorage. Never clear it from the
    // recovery screen; a reload is safe and preserves the player's collection.
    window.location.href = "/";
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground font-sans">
      <div className="max-w-lg w-full text-center p-6 bg-card border border-border rounded-xl shadow-lg">
        <div className="text-4xl mb-3">⚠️</div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          Ops! Não foi possível carregar a página
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Ocorreu um erro inesperado na renderização do aplicativo. Você pode tentar recarregar ou limpar o cache local se o problema persistir.
        </p>

        {error?.message && (
          <div className="mt-4 text-left">
            <details className="bg-muted/60 border border-border rounded p-2 text-xs font-mono text-muted-foreground overflow-auto max-h-48 cursor-pointer">
              <summary className="font-semibold text-foreground select-none cursor-pointer">
                Detalhes do erro técnico: {error.message}
              </summary>
              <pre className="mt-2 whitespace-pre-wrap text-[11px] leading-relaxed">
                {error.stack || error.message}
              </pre>
            </details>
          </div>
        )}

        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <button
            onClick={() => {
              router.invalidate();
              reset();
              window.location.reload();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 shadow-sm cursor-pointer"
          >
            Tentar novamente
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent cursor-pointer"
          >
            Ir para o início
          </a>
          <button
            type="button"
            onClick={handleClearCacheAndReload}
            className="inline-flex items-center justify-center rounded-md bg-amber-600/90 text-white px-4 py-2 text-sm font-medium transition-colors hover:bg-amber-600 shadow-sm cursor-pointer"
            title="Limpa cartinhas em cache corrompidas e reinicia o jogo do zero"
          >
            🧹 Limpar Cache e Reiniciar
          </button>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Zero to Top Card — Duelo Retrô de Futebol" },
      {
        name: "description",
        content:
          "Duelo retrô de cartas de futebol por turnos. Escolha seus craques nostálgicos, ative traps surpresas e dispute o título da várzea ao profissional!",
      },
      { name: "theme-color", content: "#070e1b" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "ZTT Card" },
      { property: "og:title", content: "Zero to Top Card — Duelo Retrô de Futebol" },
      {
        property: "og:description",
        content:
          "Duelo retrô de cartas de futebol por turnos. Escolha seus craques nostálgicos, ative traps surpresas e dispute o título da várzea ao profissional!",
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Zero to Top Card" },
      { property: "og:image", content: "https://zttcard.pages.dev/og-image.jpg" },
      { property: "og:image:width", content: "1280" },
      { property: "og:image:height", content: "720" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Zero to Top Card — Duelo Retrô de Futebol" },
      {
        name: "twitter:description",
        content:
          "Duelo retrô de cartas de futebol por turnos. Escolha seus craques nostálgicos, ative traps surpresas e dispute o título da várzea ao profissional!",
      },
      { name: "twitter:image", content: "https://zttcard.pages.dev/og-image.jpg" },
    ],
    links: [
      { rel: "manifest", href: "/manifest.json" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      {
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
        crossOrigin: "anonymous",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Press+Start+2P&family=Bebas+Neue&family=Inter:wght@400;600&family=Alfa+Slab+One&family=Rubik+Mono+One&family=Michroma&display=swap",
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
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <FeedbackButton />
      <Toaster position="top-center" richColors />
    </QueryClientProvider>
  );
}
