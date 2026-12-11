import type { Metadata, Viewport } from "next";
import Link from "next/link";
import dynamic from "next/dynamic";
import { Cinzel, Space_Grotesk, JetBrains_Mono } from "next/font/google";
import { ModeProvider } from "@/lib/flags";
import { SoundProvider } from "@/lib/sound";
import { MotionToggle } from "@/components/ui/motion-toggle";
import { SoundToggle, SoundPermissionPrompt } from "@/components/sound";
import { CornerBountyButton } from "@/components/biyoo/corner-bounty-button";
import { LivingWall } from "@/components/background/site-wall";
import { identity } from "@/content";
import "@/styles/globals.css";

const GlobalBiyoo = dynamic(
  () => import("@/components/biyoo/puppet/global-biyoo").then((m) => m.GlobalBiyoo)
);

const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-cinzel",
  display: "swap",
  preload: true,
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://sumitmahajan.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Sumit Mahajan",
    template: "%s | Sumit Mahajan",
  },
  description:
    "Sumit Mahajan — 3rd-year CSE undergrad, Pimpri Chinchwad University, Pune. Graduating March 2028. Targeting: GSoC 2027 (CNCF / Kubeflow / KubeVirt).",
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: "/apple-icon",
  },
  openGraph: {
    title: "Sumit Mahajan",
    description:
      "Sumit Mahajan — 3rd-year CSE undergrad, Pimpri Chinchwad University, Pune. Graduating March 2028. Targeting: GSoC 2027 (CNCF / Kubeflow / KubeVirt).",
    url: siteUrl,
    siteName: "Sumit Mahajan",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: `${siteUrl}/og/og-image.png`,
        width: 1200,
        height: 630,
        alt: "Sumit Mahajan — 3rd-year CSE undergrad, Pimpri Chinchwad University, Pune",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Sumit Mahajan",
    description:
      "Sumit Mahajan — 3rd-year CSE undergrad, Pimpri Chinchwad University, Pune. Graduating March 2028. Targeting: GSoC 2027 (CNCF / Kubeflow / KubeVirt).",
    images: [`${siteUrl}/og/og-image.png`],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#07080B",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: identity.name,
    url: siteUrl,
    sameAs: [identity.contact.github, identity.contact.linkedin].filter(Boolean),
    affiliation: {
      "@type": "EducationalOrganization",
      name: identity.institution,
    },
    alumniOf: {
      "@type": "EducationalOrganization",
      name: identity.institution,
      endDate: "2028",
    },
    description: `${identity.degree}, ${identity.institution}, ${identity.city}. Graduating ${identity.graduation}.`,
  };

  return (
    <html
      lang="en"
      className={`${cinzel.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <link
          rel="preload"
          as="image"
          href="/biyoo/parts/body.png"
          fetchPriority="high"
        />
      </head>
      <body className="min-h-screen bg-void text-feather antialiased font-ui flex flex-col overflow-x-hidden">
        {/* Skip to Main Content Link (Keyboard accessible, first focusable item) */}
        <nav aria-label="Skip navigation">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:bg-ink focus:border-2 focus:border-star focus:text-star focus:font-mono focus:text-sm focus:rounded focus:shadow-2xl focus:outline-none"
          >
            Skip to main content &rarr;
          </a>
        </nav>

        {/* JSON-LD Person schema (Strictly no email, phone, or address per Rule 3) */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
        <ModeProvider>
          <SoundProvider>
            {/* Global Living Wall Background */}
            <LivingWall />

            {/* Persistent Accessible Header */}
            <header className="sticky top-0 z-50 w-full border-b border-line bg-void/90 backdrop-blur-md overflow-x-hidden">
              <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-1.5 sm:gap-x-3 gap-y-1.5 px-2 sm:px-6 lg:px-8 py-1.5 sm:py-3">
                <Link
                  href="/"
                  data-biyoo-point
                  prefetch={false}
                  className={`${cinzel.className} order-1 font-display text-[11px] min-[390px]:text-xs sm:text-base font-bold tracking-tight sm:tracking-wider text-feather hover:text-star transition-colors shrink-0 whitespace-nowrap`}
                >
                  SUMIT MAHAJAN
                </Link>

                {/* Recruiter Navigation: persistent on both mobile and desktop */}
                <nav
                  aria-label="Main navigation"
                  className="order-3 lg:order-2 w-full lg:w-auto flex items-center justify-between lg:justify-start gap-1.5 sm:gap-4 lg:gap-5 border-t border-line/40 pt-1 lg:border-t-0 lg:pt-0 font-mono text-[11px] sm:text-xs text-mist"
                >
                  <Link
                    href="/#scenario-select"
                    className="whitespace-nowrap py-1 hover:text-star transition-colors"
                  >
                    Projects
                  </Link>
                  <Link
                    href="/#readers-record"
                    className="whitespace-nowrap py-1 hover:text-star transition-colors"
                  >
                    Skills
                  </Link>
                  <Link
                    href="/#about"
                    className="whitespace-nowrap py-1 hover:text-star transition-colors"
                  >
                    About
                  </Link>
                  <Link
                    href="/#contact"
                    className="whitespace-nowrap py-1 hover:text-star transition-colors"
                  >
                    Contact
                  </Link>
                  <a
                    href={identity.contact.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="whitespace-nowrap py-1 text-star hover:text-feather transition-colors"
                  >
                    GitHub ↗
                  </a>
                  <a
                    href={identity.contact.resumePdf || "/resume/Sumit-Mahajan-Backend.pdf"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="whitespace-nowrap py-1 text-star hover:text-feather underline underline-offset-4 decoration-star/40 hover:decoration-star transition-colors"
                  >
                    Resume
                  </a>
                </nav>

                <div className="order-2 lg:order-3 flex items-center gap-1 sm:gap-3 lg:gap-4 shrink-0">
                  {/* Motion mode toggle: Full / Light */}
                  <MotionToggle />

                  {/* Sound toggle: On / Off */}
                  <SoundToggle />

                  {/* Skip to plain version link - visible on first paint, keyboard focusable */}
                  <Link
                    href="/skip"
                    data-biyoo-point
                    prefetch={false}
                    className="font-mono text-[11px] sm:text-sm text-mist hover:text-star underline underline-offset-4 decoration-star/40 hover:decoration-star transition-colors focus:ring-2 focus:ring-star focus:outline-none rounded px-1.5 sm:px-2 py-1 shrink-0 whitespace-nowrap"
                  >
                    <span className="lg:hidden">Skip &rarr;</span>
                    <span className="hidden lg:inline">Skip to plain version &rarr;</span>
                  </Link>
                </div>
              </div>
            </header>

            <div className="flex-1">{children}</div>

            {/* Persistent Corner Bounty Button */}
            <CornerBountyButton />

            {/* Step 5: Persistent Fixed Bottom-Right Global Biyoo Puppet */}
            <GlobalBiyoo />

            {/* Non-blocking Sound Permission Prompt ("Biyoo wants to say hi. Turn sound on?") */}
            <SoundPermissionPrompt />
          </SoundProvider>
        </ModeProvider>
      </body>
    </html>
  );
}
