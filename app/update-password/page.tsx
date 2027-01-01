import Link from "next/link";
import { UpdatePasswordForm } from "@/components/auth/update-password-form";

export default function UpdatePasswordPage() {
  return (
    <main className="auth-screen">
      <Link className="brand auth-brand" href="/"><span className="brand-mark">M</span><span>MAHAMAYA <i>STUDIO</i></span></Link>
      <section className="auth-card">
        <p className="eyebrow">SECURE ACCOUNT RECOVERY</p>
        <h1>Choose a new <em>password.</em></h1>
        <p className="muted">Open this page from the recovery email link before setting your new password.</p>
        <UpdatePasswordForm/>
      </section>
    </main>
  );
}
