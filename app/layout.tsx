import "./globals.css";
import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { initDb } from "@/lib/db/init";
import { GlobalShell } from "@/components/global-shell";
import {
  listContextsForPicker,
  listActiveGoalsForPicker,
} from "@/lib/queries/pickers";
import { loadSearchIndex } from "@/lib/queries/search-index";
import { listAllResources } from "@/lib/queries/resources";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Polymath — Second cerveau",
  description: "Tes vies en parallèle, en un coup d'œil.",
};

// Run migrations + seed once on server boot
initDb();

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const contexts = listContextsForPicker();
  const goals = listActiveGoalsForPicker();
  const searchIndex = loadSearchIndex();
  const resourcesByContext = listAllResources();
  // Map<contextId, contextName> for the resources dialog header
  const contextNames = new Map(contexts.map((c) => [c.id, c.name]));

  return (
    <html lang="fr" className={jakarta.variable}>
      <body className="font-sans">
        {children}
        <GlobalShell
          contexts={contexts}
          goals={goals}
          searchIndex={searchIndex}
          resourcesByContext={resourcesByContext}
          contextNames={contextNames}
        />
      </body>
    </html>
  );
}
