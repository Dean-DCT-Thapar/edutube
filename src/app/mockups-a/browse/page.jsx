import BrowseView from "./BrowseView";

// /mockups-a/browse?q=sql&dept=CSED&filters=open
export default async function BrowseMockup({ searchParams }) {
  const sp = await searchParams;
  return (
    <BrowseView
      initialQuery={typeof sp?.q === "string" ? sp.q : ""}
      initialDept={typeof sp?.dept === "string" ? sp.dept : "All"}
      initialFilters={sp?.filters === "open"}
    />
  );
}
