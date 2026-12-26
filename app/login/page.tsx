import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentOwner } from "@/lib/auth";
import { loginAction } from "@/app/actions";
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const owner = await getCurrentOwner();
  if (owner) redirect("/studio");
  const params = await searchParams;
  return <main className="auth-screen"><Link className="brand auth-brand" href="/"><span className="brand-mark">M</span><span>MAHAMAYA <i>GALLERY</i></span></Link><section className="auth-card"><p className="eyebrow">PRIVATE OWNER ACCESS</p><h1>Welcome <em>back.</em></h1><p className="muted">Sign in to manage your events, photographs and clients.</p>{params.error === "not-owner" && <p className="alert">This account is not authorised for the owner workspace.</p>}{params.error === "invalid" && <p className="alert">Email or password is incorrect.</p>}<form action={loginAction} className="form-stack"><label>Email address<input name="email" type="email" autoComplete="email" required placeholder="you@example.com"/></label><label>Password<input name="password" type="password" autoComplete="current-password" required placeholder="Your password"/></label><button className="button button-gold" type="submit">Sign in to studio</button></form><Link className="text-link" href="/">← Back to website</Link></section><p className="auth-foot">Access is restricted to the Mahamaya Gallery owner.</p></main>;
}
