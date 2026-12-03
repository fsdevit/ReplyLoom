import { faqItems } from "@/lib/faq";

export function FaqList({ limit }: { limit?: number }) {
  const items = typeof limit === "number" ? faqItems.slice(0, limit) : faqItems;
  return (
    <div className="divide-y divide-border">
      {items.map((item) => (
        <details className="group py-5" key={item.question}>
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-5 text-left font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-details-marker]:hidden">
            {item.question}
            <span aria-hidden="true" className="text-xl font-normal text-muted transition-transform group-open:rotate-45">+</span>
          </summary>
          <p className="max-w-3xl pb-2 pr-8 pt-2 text-sm leading-7 text-muted">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
