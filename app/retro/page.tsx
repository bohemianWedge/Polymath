import { redirect } from "next/navigation";
import { currentWeekId } from "@/lib/iso-week";

export default function RetroIndex() {
  redirect(`/retro/${currentWeekId()}`);
}
