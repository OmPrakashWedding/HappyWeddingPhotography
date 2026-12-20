"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { navLinks, siteConfig } from "@/lib/site-config";
import {
  AboutIcon,
  BlogIcon,
  CloseIcon,
  GalleriesIcon,
  MenuIcon,
  PortfolioIcon,
} from "./icons";

const navIcons: Record<string, typeof AboutIcon> = {
  "/about": AboutIcon,
  "/blog": BlogIcon,
  "/portfolio": PortfolioIcon,
  "/galleries": GalleriesIcon,
};

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-cream-1/95 backdrop-blur border-b border-line">
      <div className="mx-auto max-w-[1440px] flex items-center justify-between h-[72px] md:h-[90px] px-6 md:px-16">
        <Link href="/" className="flex items-center gap-3" onClick={() => setMobileOpen(false)}>
          <Image
            src="/images/logo.jpg"
            alt={siteConfig.name}
            width={46}
            height={46}
            className="rounded-full object-cover w-9 h-9 md:w-[46px] md:h-[46px]"
          />
          <span className="font-serif text-lg md:text-[22px] tracking-wide">{siteConfig.name}</span>
        </Link>

        <nav className="hidden md:flex items-center gap-10">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`text-sm ${
                pathname === link.href
                  ? "font-semibold text-ink border-b-2 border-gold pb-1"
                  : "text-ink"
              }`}
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/contact"
            className="bg-gold hover:bg-gold-dark text-white px-7 py-3 rounded-full text-[13px] tracking-wider uppercase transition-colors"
          >
            Book Now
          </Link>
        </nav>

        <div className="flex items-center gap-3 md:hidden">
          <Link
            href="/contact"
            className="bg-gold text-white px-4 py-2 rounded-full text-xs tracking-wider uppercase"
          >
            Book Now
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="p-1 -mr-1 text-ink"
          >
            {mobileOpen ? <CloseIcon size={22} /> : <MenuIcon size={22} />}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <nav className="md:hidden border-t border-line bg-cream-1 px-6 py-2">
          {navLinks.map((link) => {
            const Icon = navIcons[link.href];
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 py-3.5 text-sm border-b border-line/60 last:border-0 ${
                  active ? "font-semibold text-ink" : "text-ink-soft"
                }`}
              >
                {Icon ? (
                  <Icon size={18} className={active ? "text-gold-dark" : "text-ink-soft"} />
                ) : null}
                {link.label}
              </Link>
            );
          })}
        </nav>
      ) : null}
    </header>
  );
}
