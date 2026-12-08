import { getGroupById, ALL_MODE_ID } from "@/app/lib/chords";
import { notFound } from "next/navigation";
import { getChordsForGroup, getAllChords } from "@/app/lib/chord-queries";
import PlayModeContent from "@/app/components/PlayModeContent";

export default async function PlayMode({
  params,
}: {
  params: Promise<{ modeId: string }>;
}) {
  const { modeId } = await params;

  if (modeId === ALL_MODE_ID) {
    const chords = await getAllChords();
    return <PlayModeContent modeChords={chords} modeLabel="All Chords" />;
  }

  const group = getGroupById(modeId);
  if (!group) return notFound();

  const chords = await getChordsForGroup(modeId);
  return <PlayModeContent modeChords={chords} modeLabel={group.label} />;
}
