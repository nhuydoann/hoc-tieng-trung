import AccountPanel from "../components/account-panel";

export default function HomePage() {
  return (
    <div style={{ textAlign: "center", padding: "32px 0" }}>
      <h1 lang="zh-CN" style={{ fontSize: 56, margin: "0 0 24px" }}>
        你好！
      </h1>
      <div style={{ textAlign: "left" }}>
        <AccountPanel />
      </div>
    </div>
  );
}
