import { isPreview } from "../lib/preview";

// Chỉ hiện trên bản thử: cho biết bản này nối với database nào
export default function PreviewBanner() {
  if (!isPreview) return null;
  const project = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/^https?:\/\//, "").split(".")[0];
  return (
    <p className="preview-banner">
      Bản thử · chỉ đọc, trừ Flashcard · Database thử: {project || "chưa cài đặt"}
    </p>
  );
}
