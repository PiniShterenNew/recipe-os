"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { IconHome, IconSearch, IconHeart, IconPlus } from "./Icons";

export default function BottomNav() {
  const pathname = usePathname();

  const isHome = pathname === "/";
  const isSearch = pathname === "/search";
  const isFavorites = pathname === "/favorites";

  return (
    <>
      <Link href="/add" className="fab-add" aria-label="הוספת מתכון">
        <IconPlus size={28} />
      </Link>
      <nav className="bottom-nav">
        <Link href="/" className={`nav-item ${isHome ? "active" : ""}`}>
          <IconHome />
          <span>בית</span>
        </Link>
        <Link href="/#search" className={`nav-item ${isSearch ? "active" : ""}`}>
          <IconSearch />
          <span>חיפוש</span>
        </Link>
        <Link href="/favorites" className={`nav-item ${isFavorites ? "active" : ""}`}>
          <IconHeart />
          <span>מועדפים</span>
        </Link>
      </nav>
    </>
  );
}
