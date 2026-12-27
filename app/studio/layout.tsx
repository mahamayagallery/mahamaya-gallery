import Link from "next/link";
import type { ReactNode } from "react";
import {
  BarChart3,
  CalendarDays,
  ClipboardList,
  Contact,
  FileText,
  Home,
  Images,
  LogOut,
  Package,
  Receipt,
  ScanFace,
  Settings,
  ShoppingBag,
  Users,
} from "lucide-react";
import { requireOwner } from "@/lib/auth";
import { logoutAction } from "@/app/actions";

const nav = [
  ["Overview", "/studio", Home],
  ["Events", "/studio/events", CalendarDays],
  ["Clients", "/studio/clients", Contact],
  ["Enquiries", "/studio/enquiries", Users],
  ["Services", "/studio/services", Package],
  ["Orders", "/studio/orders", ShoppingBag],
  ["Invoices", "/studio/invoices", FileText],
  ["Expenses", "/studio/expenses", Receipt],
  ["Reports", "/studio/reports", BarChart3],
  ["Face search history", "/studio/face-search-history", ScanFace],
  ["Tasks", "/studio/tasks", ClipboardList],
  ["Settings", "/studio/settings", Settings],
] as const;

export default async function StudioLayout({ children }: { children: ReactNode }) {
  await requireOwner();
  return (
    <div className="studio-shell">
      <aside className="sidebar">
        <Link className="brand side-brand" href="/">
          <span className="brand-mark">M</span>
          <span>MAHAMAYA <i>GALLERY</i></span>
        </Link>
        <p className="side-label">YOUR WORKSPACE</p>
        <nav>
          {nav.map(([label, href, Icon]) => (
            <Link className="side-item" href={href} key={href}>
              <Icon size={17} />{label}
            </Link>
          ))}
        </nav>
        <div className="side-bottom">
          <Link className="side-item" href="/"><Images size={17} /> View website</Link>
          <form action={logoutAction}>
            <button className="side-item side-button"><LogOut size={17} /> Sign out</button>
          </form>
        </div>
      </aside>
      <div className="studio-content">{children}</div>
    </div>
  );
}
