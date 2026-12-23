/** Vercel sets this for every build, so nothing needs configuring. */
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "modulo-cognitive-three.vercel.app";

export const siteUrl = `https://${host}`;
