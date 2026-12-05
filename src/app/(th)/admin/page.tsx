import AdminAuth from "./AdminAuth";

export default function AdminPage() {
  return (
    <section className="section section--white" style={{ paddingTop: "var(--sp-7)" }}>
      <div className="container" style={{ maxWidth: 1100 }}>
        <h1>KAI RICHY Admin</h1>
        <AdminAuth />
      </div>
    </section>
  );
}
