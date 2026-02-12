import Link from "next/link";
import { SITE_NAME } from "@/lib/constants";

export default function Footer() {
  return (
    <footer className="border-t border-border pb-24">
      <div className="max-w-page mx-auto px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-xs text-muted">
          &copy; {new Date().getFullYear()} {SITE_NAME}. All rights reserved.
        </p>
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="text-xs text-muted hover:text-foreground transition-colors"
          >
            Home
          </Link>
          <Link
            href="/about"
            className="text-xs text-muted hover:text-foreground transition-colors"
          >
            About
          </Link>
          <span className="text-xs text-muted">RSS</span>
          <span className="text-xs text-muted">Legal</span>
        </div>
      </div>
    </footer>
  );
}
