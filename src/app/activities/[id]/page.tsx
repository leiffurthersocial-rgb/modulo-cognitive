import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { activities, getActivity } from "@/activities/registry";
import { TrainsPanel } from "@/components/TrainsPanel";
import { pageMetadata } from "@/lib/metadata";
import { ActivityShell } from "@/shell/ActivityShell";
import { ToolShell } from "@/shell/ToolShell";

export const dynamicParams = false;

export function generateStaticParams() {
  return activities.map(({ id }) => ({ id }));
}

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const meta = getActivity(id);
  return meta ? pageMetadata(`/activities/${id}`, meta.name, meta.description) : {};
}

export default async function ActivityPage({ params }: Props) {
  const meta = getActivity((await params).id);
  if (!meta) notFound();
  const { id, name, description, glyph, instructions, actions } = meta;
  const Shell = meta.shell === "tool" ? ToolShell : ActivityShell;
  return (
    <Shell
      meta={{ id, name, description, glyph, instructions, actions }}
      all={activities.map((a) => ({ id: a.id, name: a.name, minutes: a.minutes, category: a.category, glyph: a.glyph }))}
      trains={<TrainsPanel meta={meta} />}
    />
  );
}
