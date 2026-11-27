import type { ReactNode } from "react";
import type { SeminarContent } from "@/content/seminarContent";

function getDeadlineBadge(deadlineAt: string) {
  const deadline = new Date(deadlineAt);
  const now = new Date();
  if (now.getTime() > deadline.getTime()) return "마감";
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(deadline) - startOfDay(now)) / 86_400_000);
  return days === 0 ? "D-Day" : `D-${days}`;
}

export const SeminarDeadlineBand = ({ deadline }: { deadline: NonNullable<SeminarContent["deadline"]> }) => (
  <div className="flex items-center justify-between gap-3 break-keep rounded-lg bg-app-mint px-4 py-3">
    <span className="text-body-md font-medium text-app-primary-deep">{deadline.text}</span>
    <span className="shrink-0 rounded bg-app-error-strong px-2 py-0.5 text-body-sm font-medium text-white">
      {getDeadlineBadge(deadline.deadlineAt)}
    </span>
  </div>
);

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mb-8 break-keep last:mb-0">
    <h2 className="mb-3 text-title-lg font-semibold text-app-gray-900">{title}</h2>
    {children}
  </section>
);

export const SeminarContentSections = ({ content }: { content: SeminarContent }) => {
  const { takeaways, speakers, program, faq } = content;

  return (
    <>
      {takeaways && takeaways.items.length > 0 && (
        <Section title={takeaways.title}>
          <ol className="space-y-3.5">
            {takeaways.items.map((item, idx) => (
              <li key={idx} className="flex gap-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-app-mint text-caption-md font-semibold text-app-primary-deep">
                  {idx + 1}
                </span>
                <div>
                  <p className="text-body-md font-semibold text-app-gray-900">{item.title}</p>
                  {item.desc && <p className="mt-0.5 text-body-md text-app-gray-700">{item.desc}</p>}
                </div>
              </li>
            ))}
          </ol>
        </Section>
      )}

      {speakers && speakers.items.length > 0 && (
        <Section title={speakers.title}>
          <div className="grid grid-cols-2 gap-3">
            {speakers.items.map((speaker, idx) => (
              <div key={idx} className="rounded-lg border border-app-gray-100 bg-white px-3 py-4 text-center">
                {speaker.photo ? (
                  <img
                    src={speaker.photo}
                    alt={speaker.name}
                    loading="lazy"
                    className="mx-auto h-20 w-20 rounded-full object-cover"
                  />
                ) : (
                  <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-app-mint text-headline font-semibold text-app-primary-deep">
                    {speaker.name.charAt(0)}
                  </div>
                )}
                <p className="mt-3 text-title-md font-semibold text-app-gray-900">{speaker.name}</p>
                {speaker.org && <p className="mt-0.5 text-body-sm text-app-gray-600">{speaker.org}</p>}
                {speaker.note && (
                  <p className="mt-2 whitespace-pre-line text-body-sm font-medium text-app-primary-deep">
                    {speaker.note}
                  </p>
                )}
              </div>
            ))}
          </div>
        </Section>
      )}

      {program && program.items.length > 0 && (
        <Section title={program.title}>
          <ol className="ml-1.5 space-y-3 border-l-2 border-app-gray-100 pl-5">
            {program.items.map((item, idx) => (
              <li key={idx} className="relative text-body-md leading-[1.5] text-app-gray-700">
                <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-app-main ring-4 ring-white" />
                <span className="font-semibold text-app-gray-900">{item.title}</span>
                {item.desc && <> — {item.desc}</>}
              </li>
            ))}
          </ol>
        </Section>
      )}

      {faq && faq.items.length > 0 && (
        <Section title={faq.title}>
          <div className="space-y-2">
            {faq.items.map((item, idx) => (
              <div key={idx} className="rounded-lg bg-app-gray-50 px-4 py-3">
                <p className="text-body-md font-semibold text-app-gray-900">{item.q}</p>
                <p className="mt-1 text-body-md text-app-gray-700">{item.a}</p>
              </div>
            ))}
          </div>
        </Section>
      )}
    </>
  );
};

export const SeminarContentFooter = ({ footer }: { footer: NonNullable<SeminarContent["footer"]> }) => {
  const parts = [
    footer.host && `주최 ${footer.host}`,
    footer.organizer && `기획·운영 ${footer.organizer}`,
    footer.contact && `문의 ${footer.contact}`,
  ].filter(Boolean);
  if (parts.length === 0) return null;

  return (
    <footer className="break-keep border-t border-app-gray-100 pt-4 text-body-sm text-app-gray-600">
      {parts.join(" · ")}
    </footer>
  );
};
