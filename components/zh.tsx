import { words, type WordKey } from "../lib/words";

export default function Zh({ w }: { w: WordKey }) {
  return (
    <span lang="zh-CN" data-word={w}>
      {words[w][0]}
    </span>
  );
}
