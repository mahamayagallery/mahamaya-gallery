
import Link from "next/link";
import Image from "next/image";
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
  Globe,
} from "lucide-react";
import { requireOwner } from "@/lib/auth";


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
  ["Website content", "/studio/website", Globe],
  ["Settings", "/studio/settings", Settings],
] as const;

export default async function StudioLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireOwner();

  return (
    <div className="studio-shell">
      <aside className="sidebar">
        <Link
          className="brand side-brand"
          href="/"
          aria-label="Mahamaya Studio home"
        >
          <Image
            src="/media/mahamaya-studio-logo.webp"
            alt="Mahamaya Studio logo"
            width={32}
            height={32}
            priority
            className="side-logo"
          />

          <span className="side-brand-name">
            MAHAMAYA
            <i>STUDIO</i>
          </span>
        </Link>

        <p className="side-label">YOUR WORKSPACE</p>

        <nav>
          {nav.map(([label, href, Icon]) => (
            <Link className="side-item" href={href} key={href}>
              <Icon size={17} />
              {label}
            </Link>
          ))}
        </nav>

        <div className="side-bottom">
          <Link className="side-item" href="/">
            <Images size={17} />
            View website
          </Link>

          <form action="/api/auth/logout" method="post">
            <button type="submit" className="side-item side-button">
              <LogOut size={17} />
              Sign out
            </button>
          </form>
        </div>
      </aside>

      <div className="studio-content">{children}</div>
    </div>
  );
}
