export type Testimonial = {
  quote: string;
  name: string;
  business: string;
};

export function Testimonials({ items }: { items: Testimonial[] }) {
  if (items.length === 0) return null;

  return (
    <section aria-label="Customer stories" className="grid gap-4 md:grid-cols-3">
      {items.map((item) => (
        <figure className="rounded-card border border-border bg-background p-6 shadow-soft" key={`${item.name}-${item.business}`}>
          <blockquote className="text-sm leading-6 text-foreground">“{item.quote}”</blockquote>
          <figcaption className="mt-4 text-sm">
            <span className="font-semibold">{item.name}</span>
            <span className="block text-muted">{item.business}</span>
          </figcaption>
        </figure>
      ))}
    </section>
  );
}
