import { activities } from "@/activities/registry";
import { SettingsForm } from "@/components/SettingsForm";
import { settingsCopy as copy } from "@/copy/en";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("/settings", copy.title, copy.description);

export default function SettingsPage() {
  return (
    <main id="content" className="mx-auto max-w-5xl *:max-w-3xl px-5 pt-8 pb-24 sm:px-8 sm:pt-14">
      <h1 className="text-display font-semibold">{copy.title}</h1>
      <SettingsForm
        activities={activities
          .filter((a) => a.actions.length > 0)
          .map(({ id, name, actions }) => ({ id, name, actions }))}
      />
    </main>
  );
}
