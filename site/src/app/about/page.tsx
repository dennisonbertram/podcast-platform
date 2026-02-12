import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { SITE_NAME } from "@/lib/constants";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: `About — ${SITE_NAME}`,
  description: "About Podcraft — deep-dive history podcasts.",
};

export default function AboutPage() {
  return (
    <>
      <Header />
      <main className="max-w-content mx-auto px-4 py-16">
        <h1 className="font-serif text-4xl font-bold mb-8">About</h1>
        <div className="space-y-6 text-base leading-[1.8] text-foreground/80">
          <p>
            Every episode is researched, written, and produced because some
            stories deserve more than a summary.
          </p>
          <p>
            {SITE_NAME} is a collection of long-form history podcasts. Each
            series takes a single subject and goes deep — not the highlights,
            not the greatest hits, but the full story as it actually unfolded,
            with all the complexity and human messiness that usually gets
            smoothed over.
          </p>
          <p>
            The goal is simple: tell these stories the way they deserve to be
            told. No shortcuts, no oversimplifications, no rush.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
