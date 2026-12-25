import Footer from "@/components/Footer";
import Header from "@/components/site/Header";
import Questions from "@/components/site/Questions";
import { BASICS, USING } from "@/lib/faqs";
import { CONTACT_EMAIL } from "@/lib/legal";

export default function Support() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[820px] bg-white px-5 pb-[14svh] pt-10 lg:px-10 lg:pt-[9vh]">
        <h1 className="display text-[clamp(2.7rem,12vw,3.8rem)] lg:text-[5rem]">
          Need a <b>hand?</b>
        </h1>
        <p className="mt-6 max-w-[33rem] text-[17px] leading-[1.6] text-[#55555a] lg:text-[19px]">
          Email us and one of us will write back. If something broke, tell us
          which iPhone you have and what you were doing when it happened.
        </p>
        <a
          href={`mailto:${CONTACT_EMAIL}`}
          className="mt-7 inline-block border-b-2 border-black pb-1 text-[20px] font-semibold tracking-[-0.03em] lg:text-[26px]"
        >
          {CONTACT_EMAIL}
        </a>
        <Questions title="Using the app" items={USING} className="mt-20" />
        <Questions title="Common questions" items={BASICS} className="mt-16" />
      </main>
      <Footer />
    </>
  );
}
