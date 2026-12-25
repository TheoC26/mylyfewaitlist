import { BUSINESS_ADDRESS, CONTACT_EMAIL, PROVIDER_LEGAL } from "@/lib/legal";
import Link from "next/link";
import FooterSeen from "@/components/site/FooterSeen";

const PAGES = [
  ["/", "Home"],
  ["/about", "About"],
  ["/support", "Support"],
  ["/privacy", "Privacy"],
  ["/terms", "Terms"],
];
const SOCIAL = [
  ["https://www.instagram.com/mylyfe_app", "Instagram"],
  ["https://www.tiktok.com/@download.mylyfe", "TikTok"],
];

export default function Footer() {
  return (
    <footer className="relative z-10 bg-black text-[15px] text-white">
      <FooterSeen />
      <div className="mx-auto max-w-[1280px] px-5 py-10 lg:px-10 lg:py-12">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          <Link href="/" className="text-[22px] font-bold tracking-[-0.045em]">
            MyLyfe
          </Link>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-3">
            {PAGES.map(([href, label]) => (
              <Link key={href} href={href} className="hover:opacity-70">
                {label}
              </Link>
            ))}
            {SOCIAL.map(([href, label]) => (
              <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="hover:opacity-70">
                {label}
              </a>
            ))}
          </nav>
        </div>
        <div className="mt-10 flex flex-col gap-1.5 text-[13px] sm:flex-row sm:justify-between sm:gap-6">
          <p>
            © {new Date().getFullYear()} {PROVIDER_LEGAL} All rights reserved.
          </p>
          <p>{BUSINESS_ADDRESS}</p>
          <a href={`mailto:${CONTACT_EMAIL}`} className="hover:opacity-70">
            {CONTACT_EMAIL}
          </a>
        </div>
      </div>
    </footer>
  );
}
