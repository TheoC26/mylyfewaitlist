import { Children, isValidElement } from "react";
import Footer from "@/components/Footer";
import { LAST_UPDATED } from "@/lib/legal";
import Header from "./Header";

/**
 * The shell for the privacy policy and the terms. Plain on purpose: one
 * reading column, numbered sections and a contents list. Nothing here animates.
 */

/** Headings read "7. How long we keep things", and link as #section-7. */
const anchor = (heading) => `section-${parseInt(heading, 10)}`;

export function H2({ children }) {
  return <h2 id={anchor(children)}>{children}</h2>;
}
export function H3({ children }) {
  return <h3>{children}</h3>;
}
export function P({ children }) {
  return <p>{children}</p>;
}
export function UL({ children }) {
  return <ul>{children}</ul>;
}
/** What has to stand out from the rest. In the terms, the law asks for it. */
export function Notice({ children }) {
  return <div className="legal-notice">{children}</div>;
}
/** All-caps blocks: conspicuousness is a legal requirement for these, not styling. */
export function Caps({ children }) {
  return <p className="legal-caps">{children}</p>;
}

function Contents({ headings }) {
  return (
    <ol className="space-y-2.5">
      {headings.map((heading) => (
        <li key={heading}>
          <a href={`#${anchor(heading)}`} className="hover:underline">
            {heading}
          </a>
        </li>
      ))}
    </ol>
  );
}

export default function LegalPage({ title, children }) {
  const headings = Children.toArray(children)
    .filter((child) => isValidElement(child) && child.type === H2)
    .map((child) => child.props.children);

  return (
    <>
      <Header plain />
      <main className="mx-auto max-w-[1120px] bg-white px-5 pb-24 pt-10 text-black lg:grid lg:grid-cols-[250px_minmax(0,700px)] lg:gap-20 lg:px-10 lg:pt-16">
        <nav
          aria-label="Contents"
          className="hidden text-[14px] leading-[1.45] text-[#55555a] lg:sticky lg:top-[104px] lg:block lg:max-h-[calc(100svh-130px)] lg:self-start lg:overflow-y-auto"
        >
          <Contents headings={headings} />
        </nav>
        <div>
          <h1 className="text-[32px] font-semibold leading-[1.15] tracking-[-0.03em] lg:text-[42px]">
            {title}
          </h1>
          <p className="mt-3 text-[15px] text-[#55555a]">
            <strong>Last Updated:</strong> {LAST_UPDATED}
          </p>
          <details className="mt-7 border-y border-[#d9d9dd] py-4 text-[15px] lg:hidden">
            <summary className="cursor-pointer font-semibold">Contents</summary>
            <div className="pt-4 text-[#55555a]">
              <Contents headings={headings} />
            </div>
          </details>
          <div className="legal">{children}</div>
        </div>
      </main>
      <Footer />
    </>
  );
}
