import { cn, contextImageUrl, initialsFromName, readableOn } from "@/lib/utils";
import { Inbox } from "lucide-react";

type Props = {
  /** Context id — required when displaying a stored image */
  id?: string;
  name: string;
  color: string;
  imagePath?: string | null;
  isInbox?: boolean;
  size?: "sm" | "md";
  className?: string;
};

export function ContextAvatar({
  id,
  name,
  color,
  imagePath,
  isInbox,
  size = "md",
  className,
}: Props) {
  const dim = size === "sm" ? "h-7 w-7 text-[12px]" : "h-9 w-9 text-[14px]";

  if (isInbox) {
    return (
      <div
        aria-hidden
        className={cn(
          "grid flex-none place-items-center rounded-xl bg-ink/5 text-ink",
          dim,
          className
        )}
      >
        <Inbox className="h-4 w-4" />
      </div>
    );
  }

  const url = id ? contextImageUrl(id, imagePath ?? null) : null;

  if (url) {
    return (
      <div
        aria-hidden
        className={cn(
          "flex-none overflow-hidden rounded-xl bg-surface2",
          dim,
          className
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt="" className="h-full w-full object-cover" />
      </div>
    );
  }

  return (
    <div
      aria-hidden
      className={cn(
        "grid flex-none place-items-center rounded-xl font-bold tracking-tight",
        dim,
        className
      )}
      style={{ background: color, color: readableOn(color) }}
    >
      {initialsFromName(name)}
    </div>
  );
}
