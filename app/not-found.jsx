import Link from "next/link";
import Footer from "@/components/Footer";
import Header from "@/components/site/Header";

export const metadata = { title: "Page not found | MyLyfe" };

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="flex min-h-[70svh] flex-col items-center justify-center bg-white px-5 py-20 text-center">
        <h1 className="display text-[clamp(2.7rem,12vw,3.8rem)] lg:text-[5rem]">
          Nothing <b>here.</b>
        </h1>
        <p className="mt-5 text-[17px] leading-[1.6] text-[#55555a]">
          This page doesn’t exist, or it moved.
        </p>
        <Link href="/" className="get-app mt-8">
          Go to the homepage
        </Link>
      </main>
      <Footer />
    </>
  );
}
