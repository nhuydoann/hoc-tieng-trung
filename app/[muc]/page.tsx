import Zh from "../../components/zh";
import type { WordKey } from "../../lib/words";
const titles: Record<string, WordKey> = {
  game: "game",
  flashcard: "flashcard",
  test: "test",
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
      <h1><Zh w={titles[muc]} /></h1>
      <p>Phần này chưa làm xong.</p>
    </>
  );
}
