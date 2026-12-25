import { cellStyle } from "@/lib/moments";

/** September 2026 starts on a Tuesday. */
const LEAD = 2;
const DAYS = 30;
/**
 * Which day each card lands on, in the order of lib/moments.js. Real months
 * are uneven: a full weekend, then nothing for days.
 */
const LANDS = [6, 27, 11, 22, 12, 1, 23, 26, 7, 20, 4, 10, 15, 28, 30, 24];

export default function Month() {
  return (
    <section className="relative mx-auto max-w-[1280px] px-5 pb-[14svh] pt-[10svh] lg:grid lg:grid-cols-[1fr_minmax(0,570px)] lg:items-center lg:gap-16 lg:px-10">
      <div className="veil relative z-10">
        <h2 className="display text-[clamp(2.7rem,12.4vw,3.8rem)] lg:text-[clamp(3.8rem,5.9vw,5.4rem)]">
          Film a bit.
          <br />
          <span className="ml-[0.55em] lg:ml-[0.9em]">Get back</span>
          <br />
          to <b>living.</b>
        </h2>
        <p className="mt-6 max-w-[27rem] text-[17px] leading-[1.6] text-[#55555a] lg:text-[18px]">
          A few seconds here and there. Whatever you're doing, whoever you're
          with. We'll put it all together for you at the end of the month.
        </p>
      </div>

      <div className="mt-12 lg:mt-0">
        <p className="mb-4 text-[17px] font-semibold tracking-[-0.02em]">
          September
        </p>
        <div className="grid grid-cols-7 gap-1.5 lg:gap-2.5" aria-hidden="true">
          {Array.from({ length: LEAD }, (_, i) => (
            <span key={`lead-${i}`} />
          ))}
          {Array.from({ length: DAYS }, (_, i) => {
            const card = LANDS.indexOf(i + 1);
            return (
              <span
                key={i}
                data-slot={card >= 0 ? `day-${card}` : undefined}
                className="day"
              >
                {i + 1}
                {card >= 0 && (
                  <span className="day-still" style={cellStyle(card)} />
                )}
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}
