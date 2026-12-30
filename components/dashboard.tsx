import Zh from "./zh";
import Link from "next/link";

const sections = {
  student: ["Tiến độ học", "Điểm bài test", "Từ vựng và ngữ pháp cần ôn", "Kinh nghiệm, xu và thành tích"],
  teacher: ["Quản lý bài học", "Mở khóa chương", "Tiến độ học viên"],
};

export default function Dashboard({ role }: { role: "student" | "teacher" }) {
  return (
    <section className="cards">
      <h2><Zh w="dashboard" /></h2>
      <Link className="button secondary" href="/nhan-vat">Xem thử nhân vật 3D</Link>
      {role === "student" && (
        <Link className="button" href="/notebook?tab=homework">Xem điểm và nhận xét bài tập</Link>
      )}
      {role === "teacher" && (
        <Link className="button" href="/duyet-hoc-vien">Duyệt học viên</Link>
      )}
      {sections[role].map((title) => (
        <div className="card" key={title}>
          <h3>{title}</h3>
          <p>Chưa làm xong.</p>
        </div>
      ))}
    </section>
  );
}
