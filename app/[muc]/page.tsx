const titles: Record<string, string> = {
  notebook: "Notebook",
  flashcard: "Flashcard",
  homework: "Homework",
  test: "Test",
  dashboard: "Dashboard",
};

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(titles).map((muc) => ({ muc }));
}

export default async function SectionPage({
  params,
}: {
  params: Promise<{ muc: string }>;
}) {
  const { muc } = await params;
  return (
    <>
      <h1>{titles[muc]}</h1>
      <p>Phần này chưa làm xong.</p>
    </>
  );
}
