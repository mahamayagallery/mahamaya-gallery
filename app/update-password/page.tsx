import Link from "next/link";
import { UpdatePasswordForm } from "@/components/auth/update-password-form";

export default async function UpdatePasswordPage({searchParams}:{searchParams:Promise<{to?:string}>}) {
  const params = await searchParams;
  const destination = params.to === "client" ? "/client/login" : "/login";
  return (
    <main className="auth-screen">
      <Link className="brand auth-brand" href="/" aria-label="Mahamaya Studio home">
        <img src="/media/mahamaya-studio-logo.webp" alt="Mahamaya Studio logo" />
        <span>MAHAMAYA <i>STUDIO</i></span>
      </Link>
      <section className="auth-card">
        <p className="eyebrow">SECURE ACCOUNT RECOVERY</p><h1>Choose a new <em>password.</em></h1>
        <p className="muted">Open this page from the recovery email link before setting your new password.</p>
        <UpdatePasswordForm destination={destination}/>
      </section>
    </main>
  );
}
