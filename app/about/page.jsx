import Image from "next/image";
import Footer from "@/components/Footer";
import { GetApp } from "@/components/landing/Hero";
import Header from "@/components/site/Header";
import Questions from "@/components/site/Questions";
import Wordmark from "@/components/site/Wordmark";
import { BASICS, USING } from "@/lib/faqs";
import founders from "@/public/moments/founders.jpg";

const STEPS = [
  [
    "Film something small",
    "Family dinner. The bus ride to work. Your roommate asleep on the couch. A few seconds is plenty, and 30 is the most you get.",
  ],
  [
    "Pick who sees it",
    "One friend, a circle or only you. A circle is a group chat for up to 30 people, like your roommates or your family.",
  ],
  [
    "See what they’re up to",
    "Your friends’ moments play one after another. If someone’s been quiet, nudge them and they have three hours to show you what they are up to.",
  ],
  [
    "Watch your month play back",
    "Once a month, on the day you were born, your clips come back as a montage. Your circles get one too.",
  ],
];

export default function About() {
  return (
    <>
      <Header />
      <main className="bg-white">
        <section className="mx-auto max-w-[1280px] px-5 pt-10 lg:px-10 lg:pt-[9vh]">
          <h1 className="display max-w-[13ch] text-[clamp(2.7rem,12vw,3.8rem)] lg:text-[clamp(4.2rem,7.6vw,7rem)]">
            Lyfe happens <b>between</b> the highlights.
          </h1>
          <p className="mt-6 max-w-[33rem] text-[17px] leading-[1.6] text-[#55555a] lg:mt-9 lg:text-[20px]">
            MyLyfe is for the parts of your life you’d never think to post, and
            for the few people who’d want to see them anyway.
          </p>
        </section>

        <Wordmark />

        <section className="mx-auto max-w-[1280px] px-5 pb-[14svh] pt-[10svh] lg:grid lg:grid-cols-[minmax(0,420px)_1fr] lg:items-center lg:gap-[8vw] lg:px-10 lg:pt-[16svh]">
          <figure className="mx-auto w-[74%] max-w-[420px] -rotate-3 lg:w-full">
            <Image
              src={founders}
              alt="The two founders of MyLyfe in graduation caps and gowns, arms around each other"
              sizes="(min-width: 1024px) 420px, 74vw"
              placeholder="blur"
              className="h-auto w-full rounded-[22px]"
            />
            <figcaption className="mt-3 text-[15px] text-[#6b6b70]">
              Yes, we took the graduation photos too.
            </figcaption>
          </figure>
          <div className="mt-14 lg:mt-0">
            <h2 className="display text-[clamp(1.9rem,8vw,2.4rem)] !leading-[1.18] lg:text-[clamp(2.7rem,3.9vw,3.6rem)]">
              We’re best friends who didn’t want to <b>lose each other.</b>
            </h2>
            <div className="mt-6 max-w-[34rem] space-y-4 text-[17px] leading-[1.65] text-[#55555a] lg:mt-8 lg:text-[18px]">
              <p>
                So we built MyLyfe to stay close. When people you love live
                somewhere else, you often hear about the big news. The ordinary
                moments every day can be what you miss most.
              </p>
              <p>
                We wanted those back. What your best friend had for dinner, who made them
                laugh, how their walk home look like at night. It takes a few seconds
                to film, and later on it’s what you are most glad that you have.
              </p>
              <p className="text-black">We hope it does the same for you.</p>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1280px] px-5 pb-[14svh] lg:px-10">
          <h2 className="display text-[clamp(2.4rem,10.4vw,3.2rem)] lg:text-[clamp(3.4rem,5vw,4.6rem)]">
            How it <b>works</b>
          </h2>
          <ol className="mt-9 border-t border-[#e6e6e9] lg:mt-14">
            {STEPS.map(([title, body]) => (
              <li
                key={title}
                className="border-b border-[#e6e6e9] py-7 lg:grid lg:grid-cols-2 lg:items-baseline lg:gap-10 lg:py-10"
              >
                <h3 className="text-[22px] font-semibold tracking-[-0.035em] lg:text-[32px]">
                  {title}
                </h3>
                <p className="mt-2 max-w-[33rem] text-[17px] leading-[1.6] text-[#55555a] lg:mt-0 lg:text-[18px]">
                  {body}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <div id="faq" className="mx-auto max-w-[820px] scroll-mt-24 px-5 lg:px-10">
          <Questions title="Common questions" items={BASICS} />
          <Questions title="Using the app" items={USING} className="mt-16" />
        </div>

        <section className="mx-auto flex max-w-[900px] flex-col items-center px-5 py-[16svh] text-center lg:px-10">
          <h2 className="display text-[clamp(2.4rem,10.4vw,3.2rem)] lg:text-[clamp(3.4rem,5vw,4.6rem)]">
            Somebody wants to see your <b>small moments.</b>
          </h2>
          <GetApp className="mt-9 w-full sm:w-auto" />
          <p className="mt-5 text-[15px] text-[#6b6b70]">Free on iPhone.</p>
        </section>
      </main>
      <Footer />
    </>
  );
}
