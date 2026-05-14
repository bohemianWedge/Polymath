"use client";

import Image from "next/image";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { useUi } from "@/lib/stores/ui";

export function TopBar() {
  const openNewTask = useUi((s) => s.openNewTask);
  const openPalette = useUi((s) => s.openPalette);

  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/85 backdrop-blur supports-[backdrop-filter]:bg-bg/70">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-3 px-5">
        <Link href="/" className="flex items-center gap-2 pr-2">
          <Image
            src="/Polymath.png"
            alt="Polymath"
            width={28}
            height={28}
            priority
            className="h-7 w-7 rounded-lg"
          />
          <span className="text-[15px] font-bold tracking-tight">Polymath</span>
        </Link>

        <nav className="ml-3 hidden items-center gap-1 md:flex">
          <Link
            href="/"
            aria-current="page"
            className="rounded-lg px-3 py-1.5 text-[13px] font-semibold text-ink"
          >
            Accueil
          </Link>
          <NavLink href="/goals">Goals</NavLink>
          <NavLink href="/history">Historique</NavLink>
          <NavLink href="/archive">Archive</NavLink>
          <NavLink href="/retro">Rétro</NavLink>
        </nav>

        <div className="flex-1" />

        <button
          type="button"
          onClick={openPalette}
          aria-label="Ouvrir la palette de commandes"
          className="group hidden h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-left text-[13px] text-muted shadow-soft transition hover:border-ink/30 hover:text-ink md:inline-flex"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="pr-12">Rechercher, naviguer, créer…</span>
          <span className="flex items-center gap-1">
            <kbd className="kbd">⌘</kbd>
            <kbd className="kbd">K</kbd>
          </span>
        </button>

        <button
          type="button"
          onClick={() => openNewTask()}
          aria-label="Nouvelle tâche (raccourci N)"
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-ink px-3 text-[13px] font-semibold text-white shadow-soft transition hover:bg-ink/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Nouvelle tâche</span>
          <kbd className="kbd ml-1 border-white/15 bg-white/10 text-white/90">
            N
          </kbd>
        </button>
      </div>
    </header>
  );
}

function NavLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="rounded-lg px-3 py-1.5 text-[13px] font-medium text-muted transition hover:bg-surface2 hover:text-ink"
    >
      {children}
    </Link>
  );
}
