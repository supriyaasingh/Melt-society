"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Logo } from "@/components/ui/Logo";
import { useCart } from "@/components/providers/CartProvider";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/about", label: "Our Story" },
  { href: "/shop", label: "Products" },
  { href: "/preorder", label: "Pre-Order" },
  { href: "/contact", label: "Contact" },
];

export function Header({ announcement }: { announcement: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const [q, setQ] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const { cart, setOpen, bump } = useCart();

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const navigate = () => {
    setMenu(false);
    setSearch(false);
  };

  return (
    <>
      {announcement && (
        <Link
          href="/preorder"
          className="block bg-espresso px-4 py-2 text-center text-[13px] font-medium text-cream/90 transition hover:text-cream"
        >
          <span className="mr-1.5 text-caramel">✦</span>
          {announcement}
          <span className="ml-2 inline-block transition group-hover:translate-x-1">→</span>
        </Link>
      )}
      <header
        className={`sticky top-0 z-50 transition-all duration-300 ${
          scrolled ? "bg-cream/90 shadow-[0_8px_30px_-18px_rgba(33,20,17,.5)] backdrop-blur-md" : "bg-cream"
        }`}
      >
        <div className="container-melt flex h-[72px] items-center justify-between gap-4">
          <Logo />
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={isActive(n.href) ? "page" : undefined}
                className={`rounded-full px-5 py-2 text-[15px] font-medium transition ${
                  isActive(n.href) ? "bg-berry/60 text-cocoa" : "text-cocoa/80 hover:bg-berry/25 hover:text-cocoa"
                }`}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Search products"
              aria-expanded={search}
              onClick={() => setSearch((s) => !s)}
              className="rounded-full p-2.5 transition hover:bg-berry/25"
            >
              <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <circle cx="10" cy="10" r="7" />
                <path d="m20 20-4.5-4.5" strokeLinecap="round" />
              </svg>
            </button>
            <button
              type="button"
              aria-label={`Open cart, ${cart?.count ?? 0} items`}
              onClick={() => setOpen(true)}
              className="relative rounded-full p-2.5 transition hover:bg-berry/25"
            >
              <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M2 3h3l2.4 11.2a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.5L21 7H6" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="10" cy="20" r="1.4" />
                <circle cx="18" cy="20" r="1.4" />
              </svg>
              <span
                key={bump}
                className={`absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-cocoa px-1 text-[11px] font-bold text-cream ${
                  bump ? "animate-bump" : ""
                }`}
              >
                {cart?.count ?? 0}
              </span>
            </button>
            <button
              type="button"
              className="rounded-full p-2.5 transition hover:bg-berry/25 lg:hidden"
              aria-label="Open menu"
              aria-expanded={menu}
              onClick={() => setMenu(true)}
            >
              <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h10" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>
        <AnimatePresence>
          {search && (
            <motion.form
              role="search"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-cocoa/10"
              onSubmit={(e) => {
                e.preventDefault();
                navigate();
                router.push(`/shop?q=${encodeURIComponent(q.trim())}`);
              }}
            >
              <div className="container-melt flex gap-2 py-3">
                <label htmlFor="site-search" className="sr-only">
                  Search chocolates
                </label>
                <input
                  id="site-search"
                  autoFocus
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  maxLength={80}
                  placeholder="Search bombs, flavours, dark chocolate…"
                  className="input !rounded-full"
                />
                <button className="btn-cocoa">Search</button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </header>

      <AnimatePresence>
        {menu && (
          <motion.div className="fixed inset-0 z-[60] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button aria-label="Close menu" className="absolute inset-0 bg-espresso/60" onClick={() => setMenu(false)} />
            <motion.nav
              aria-label="Mobile"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 26, stiffness: 260 }}
              className="absolute right-0 top-0 flex h-full w-[82%] max-w-sm flex-col bg-cocoa p-6 text-cream"
            >
              <div className="flex items-center justify-between">
                <Logo light />
                <button aria-label="Close menu" onClick={() => setMenu(false)} className="rounded-full p-2 hover:bg-cream/10">
                  <svg width="24" height="24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
              <ul className="mt-10 space-y-1">
                {NAV.map((n, i) => (
                  <motion.li key={n.href} initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.05 * i + 0.1 }}>
                    <Link
                      href={n.href}
                      onClick={navigate}
                      className={`block rounded-2xl px-4 py-3 font-display text-3xl ${isActive(n.href) ? "bg-berry text-cocoa" : "hover:bg-cream/10"}`}
                    >
                      {n.label}
                    </Link>
                  </motion.li>
                ))}
              </ul>
              <p className="mt-auto font-hand text-2xl text-berry">Life is short. Make it melt. ♡</p>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
