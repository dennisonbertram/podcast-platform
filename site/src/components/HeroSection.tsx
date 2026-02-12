import Link from "next/link";

export default function HeroSection() {
  return (
    <section className="py-16 sm:py-20">
      <h1 className="font-serif text-[42px] sm:text-[56px] leading-[1.1] tracking-tight">
        History, told like it actually happened.
      </h1>
      <p className="mt-4 text-lg text-muted">
        Long-form audio for people who like to go deep.
      </p>
      <Link
        href="/series/lewis-and-clark"
        className="inline-block mt-6 text-sm text-foreground hover:text-muted transition-colors"
      >
        Start with Episode 1 &rarr;
      </Link>
    </section>
  );
}
