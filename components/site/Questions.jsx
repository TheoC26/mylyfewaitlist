import { Icon } from "./icons";

/** A plain list of questions. Native <details>, so it works without scripts. */
export default function Questions({ title, items, className = "" }) {
  return (
    <section className={className}>
      <h2 className="text-[24px] font-semibold tracking-[-0.035em] lg:text-[28px]">{title}</h2>
      <div className="mt-5 border-t border-[#e6e6e9]">
        {items.map(({ q, a }) => (
          <details key={q} className="question border-b border-[#e6e6e9]">
            <summary className="flex cursor-pointer items-center justify-between gap-6 py-5 text-[17px] font-medium tracking-[-0.02em] lg:text-[18px]">
              {q}
              <Icon name="close" className="question-mark h-5 w-5 shrink-0" />
            </summary>
            <p className="max-w-[40rem] pb-6 pr-8 text-[16px] leading-[1.65] text-[#55555a]">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
