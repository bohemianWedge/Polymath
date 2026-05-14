"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Folder } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { ColorSwatches } from "./color-swatches";
import { createContext } from "@/lib/actions/contexts";
import { CONTEXT_PALETTE } from "@/lib/palette";

type Props = {
  trigger: React.ReactNode;
  /** if true, navigate to the new context page after creation */
  openAfterCreate?: boolean;
};

export function NewContextDialog({ trigger, openAfterCreate }: Props) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [color, setColor] = useState<string>(CONTEXT_PALETTE[1].hex); // orange default
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (open) {
      setName("");
      setColor(CONTEXT_PALETTE[1].hex);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length === 0) return;
    startTransition(async () => {
      const { id } = await createContext({ name: trimmed, color });
      setOpen(false);
      if (openAfterCreate) router.push(`/context/${id}`);
    });
  }

  return (
    <>
      <span onClick={() => setOpen(true)} className="contents">
        {trigger}
      </span>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>Nouveau contexte</DialogTitle>
          <DialogDescription>
            Donne un nom et une couleur au nouveau domaine de ta vie.
          </DialogDescription>

          <form onSubmit={submit} className="p-5">
            <div className="mb-4 flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-muted">
              <Folder className="h-3.5 w-3.5" />
              Nouveau contexte
            </div>

            <div className="rounded-xl bg-bg p-4 ring-1 ring-line">
              <input
                ref={inputRef}
                type="text"
                required
                maxLength={80}
                placeholder="Ex. La Passerelle, Sport, Lecture…"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-transparent text-[15px] font-medium text-ink outline-none placeholder:text-muted"
              />

              <div className="mt-4">
                <p className="mb-2 text-[11.5px] font-semibold uppercase tracking-wider text-muted">
                  Couleur
                </p>
                <ColorSwatches value={color} onChange={setColor} />
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between text-[11.5px] text-muted">
              <span className="flex items-center gap-1">
                <kbd className="kbd">Échap</kbd> annuler
              </span>
              <button
                type="submit"
                disabled={isPending || name.trim().length === 0}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-ink px-3 text-[13px] font-semibold text-white shadow-soft transition hover:bg-ink/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isPending ? "Création…" : "Créer"}
                <kbd className="kbd ml-1 border-white/15 bg-white/10 text-white/90">
                  ↵
                </kbd>
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
