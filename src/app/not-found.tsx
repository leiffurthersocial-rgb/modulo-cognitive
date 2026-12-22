import { buttonStyles } from "@/components/Button";
import { GlyphMark } from "@/components/Glyph";
import { site } from "@/copy/en";

export default function NotFound() {
  return (
    <main id="content" className="mx-auto max-w-5xl *:max-w-3xl px-5 pt-8 pb-24 sm:px-8 sm:pt-14">
      <GlyphMark glyph="........." className="size-16" />
      <h1 className="mt-8 text-display font-semibold">{site.notFound.title}</h1>
      <p className="mt-3 text-lead text-soft">{site.notFound.body}</p>
      <a href="/" className={`${buttonStyles.primary} mt-10`}>
        {site.notFound.action}
      </a>
    </main>
  );
}
