import type { Metadata } from "next";
import "@fontsource-variable/noto-sans";
import "@fontsource-variable/noto-sans-telugu";
import "@fontsource/cinzel/500.css";
import "@fontsource/cinzel/600.css";
import "@fontsource/cinzel/700.css";
import "./globals.css";
import { THEME_BOOT_SCRIPT } from "@/lib/theme/boot";
import { SessionProvider } from "@/lib/session";

export const metadata: Metadata = {
  title: "Divine Church",
  description: "Sermon planning and live presentation for churches",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="te" className="h-full antialiased" suppressHydrationWarning>
      <head>
        {/* Applies dark mode before the first paint (no white flash). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-full"><SessionProvider>{children}</SessionProvider></body>
    </html>
  );
}
