"use client";

import Link from "next/link";
import { useState } from "react";
import { SITE_NAME } from "@/lib/constants";
import SearchDialog from "./SearchDialog";

export default function Header() {
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <>
      <header className="border-b border-border">
        <div className="max-w-page mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/" className="font-sans text-[10px] font-bold uppercase tracking-[0.5px]">
            {SITE_NAME}
          </Link>
          <div className="flex items-center gap-6">
            <button
              onClick={() => setSearchOpen(true)}
              className="font-sans text-[10px] font-bold uppercase tracking-[0.5px] text-foreground hover:text-muted transition-colors"
            >
              Search
            </button>
            <Link
              href="/about"
              className="font-sans text-[10px] font-bold uppercase tracking-[0.5px] text-foreground hover:text-muted transition-colors"
            >
              Subscribe
            </Link>
          </div>
        </div>
      </header>
      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
