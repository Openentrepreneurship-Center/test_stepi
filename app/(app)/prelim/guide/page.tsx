import CriteriaView, { type CriteriaTab } from "./criteria";

const KEYS: CriteriaTab[] = ["attach", "pref", "inx", "exx"];

export default async function PrelimGuidePage({ searchParams }: { searchParams: Promise<{ tab?: string | string[]; ticket?: string | string[] }> }) {
  const { tab, ticket } = await searchParams;
  return <CriteriaView initial={KEYS.find((k) => k === tab) ?? "attach"} ticket={typeof ticket === "string" ? ticket : undefined} />;
}
