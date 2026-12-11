import ProfileView from "./ProfileView";

const STYLE_IDS = ["initials", "lorelei", "notionists"];

// /mockups-a/profile?style=lorelei&round=1 opens the picker on a style and shuffle round.
export default async function ProfileMockup({ searchParams }) {
  const sp = await searchParams;
  const style = STYLE_IDS.includes(sp?.style) ? sp.style : "notionists";
  const round = Math.max(0, Math.min(50, parseInt(sp?.round, 10) || 0));
  return <ProfileView initialStyle={style} initialRound={round} />;
}
