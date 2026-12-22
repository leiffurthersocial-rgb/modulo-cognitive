import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { activities } from "@/activities/registry";
import { CommandMenu } from "@/components/CommandMenu";
import { LogoMark } from "@/components/Glyph";
import { categories, commandMenu, site } from "@/copy/en";
import { themeScript } from "@/lib/settings-script";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const anybody = localFont({
  src: "./anybody-latin.woff2",
  weight: "100 900",
  variable: "--font-anybody",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: site.title, template: `%s | ${site.name}` },
  description: site.description,
  applicationName: site.name,
  appleWebApp: { capable: true, title: "modulo", statusBarStyle: "default" },
};

const destinations = [
  ...activities.map((a) => ({ name: a.name, group: categories[a.category], href: `/activities/${a.id}` })),
  ...[
    ["/", commandMenu.all],
    ["/progress", site.nav.progress],
    ["/science", site.nav.science],
    ["/what-it-trains", commandMenu.trains],
    ["/settings", site.nav.settings],
  ].map(([href, name]) => ({ name: name!, group: commandMenu.pages, href: href! })),
];

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f3f3" },
    { media: "(prefers-color-scheme: dark)", color: "#1e2124" },
  ],
};

/**
 * Links are plain anchors: next/link would add about 10 KB of script to every
 * page, and these pages are small static files. Browsers that support it fetch
 * the next page when a link is hovered or pressed.
 */
const prefetchRules = JSON.stringify({
  prefetch: [{ where: { href_matches: "/*" }, eagerness: "moderate" }],
});

/** Offline support. Seconds after load, so that it never competes with the page. */
const registerWorker = `if("serviceWorker"in navigator)addEventListener("load",function(){setTimeout(function(){navigator.serviceWorker.register("/sw.js").catch(function(){})},3000)})`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={anybody.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh">
        <a
          href="#content"
          className="skip-link absolute left-4 -top-20 z-20 bg-ink px-4 py-3 text-surface focus:top-4"
        >
          {site.skipLink}
        </a>
        <header>
          <nav
            aria-label={site.nav.label}
            className="mx-auto flex max-w-5xl items-center gap-x-4 px-5 text-small whitespace-nowrap sm:gap-x-8 sm:px-8 sm:text-body"
          >
            <a href="/" className="mr-auto flex min-h-14 items-center gap-2 font-semibold sm:gap-3">
              <LogoMark className="size-6" />
              <span className="max-[430px]:sr-only">{site.name}</span>
            </a>
            <CommandMenu destinations={destinations} text={commandMenu.text} />
            <a href="/progress" className="flex min-h-14 items-center hover:underline">
              {site.nav.progress}
            </a>
            <a href="/science" className="flex min-h-14 items-center hover:underline">
              {site.nav.science}
            </a>
            <a href="/settings" className="flex min-h-14 items-center hover:underline">
              {site.nav.settings}
            </a>
          </nav>
        </header>
        {children}
        <script type="speculationrules" dangerouslySetInnerHTML={{ __html: prefetchRules }} />
        {process.env.NODE_ENV === "production" && (
          <script dangerouslySetInnerHTML={{ __html: registerWorker }} />
        )}
      </body>
    </html>
  );
}
