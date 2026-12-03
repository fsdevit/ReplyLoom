import type { Metadata } from "next";
import Link from "next/link";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://replymosaic.online";

export const metadata: Metadata = {
  title: "Respostas para avaliações de clientes com a sua voz",
  description: "Prepare respostas cuidadosas para avaliações de clientes no idioma de quem escreveu. Você revisa cada resposta antes de usar.",
  alternates: {
    canonical: `${siteUrl}/pt`,
    languages: {
      "en-US": siteUrl,
      "pt-BR": `${siteUrl}/pt`,
      "x-default": siteUrl,
    },
  },
  openGraph: {
    locale: "pt_BR",
    title: "ReplyMosaic: respostas para avaliações de clientes",
    description: "Prepare respostas cuidadosas no idioma de quem escreveu. Você revisa cada resposta antes de usar.",
    url: `${siteUrl}/pt`,
    siteName: "ReplyMosaic",
    type: "website",
  },
};

export default function PortugueseLandingPage() {
  return (
    <main lang="pt-BR" className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <section className="rounded-2xl border border-border bg-surface p-7 sm:p-12">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary-dark dark:text-amber-300">ReplyMosaic · versão em português</p>
        <h1 className="mt-4 max-w-3xl font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">Respostas para todas as avaliações. Com a sua voz.</h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-muted">
          Cole uma avaliação e receba um rascunho de resposta no idioma de quem escreveu. Você pode editar e aprovar cada resposta; nada é publicado automaticamente.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link className="inline-flex min-h-12 items-center rounded-control bg-primary px-5 font-semibold text-ink hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" href="/tools/review-reply-generator">Experimentar a ferramenta gratuita</Link>
          <Link className="inline-flex min-h-12 items-center rounded-control border border-border px-5 font-semibold hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" href="/">Ver o site em inglês</Link>
        </div>
      </section>
      <section className="mt-12 grid gap-5 md:grid-cols-3">
        {[
          ["Defina o seu tom", "Escolha como a sua empresa conversa e quais promessas devem ser evitadas."],
          ["Adicione avaliações", "Cole avaliações ou importe um arquivo CSV para organizar o trabalho."],
          ["Revise antes de responder", "Edite o rascunho e decida quando e como publicar a resposta."],
        ].map(([title, text]) => (
          <article className="rounded-card border border-border bg-background p-6" key={title}>
            <h2 className="font-semibold">{title}</h2>
            <p className="mt-2 text-sm leading-7 text-muted">{text}</p>
          </article>
        ))}
      </section>
      <p className="mt-10 max-w-3xl text-sm leading-7 text-muted">
        Esta página apresenta a versão em português do ReplyMosaic. A interface e os demais materiais ainda estão em inglês. A integração oficial com o Google Business Profile depende de aprovação e não está disponível enquanto essa aprovação estiver pendente.
      </p>
    </main>
  );
}
