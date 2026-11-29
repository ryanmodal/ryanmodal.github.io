import { createFileRoute } from '@tanstack/react-router';
import { pageHead } from '@/lib/site/seo';
import { QuotePage } from '@/components/site/pages';

const SERVICES = ['Janelas', 'Portas', 'Box para banheiro', 'Guarda-corpo', 'Portões e gradis', 'Outros'];
type QuoteSearch = { servico?: string; detalhes?: string };

export const Route = createFileRoute('/orcamento')({
 head: () => pageHead('/orcamento', 'Orçamento sob medida', 'Solicite orçamento de janelas, portas e box. Medição gratuita e resposta em até 24h.', { noindex: false }),
 // O Showroom 3D abre esta página com a configuração escolhida já descrita.
 validateSearch: (search: Record<string, unknown>): QuoteSearch => ({
  servico: typeof search.servico === 'string' && SERVICES.includes(search.servico) ? search.servico : undefined,
  detalhes: typeof search.detalhes === 'string' ? search.detalhes.slice(0, 3000) : undefined,
 }),
 component: QuoteRoute,
});

function QuoteRoute() {
 const { servico, detalhes } = Route.useSearch();
 return <QuotePage service={servico} details={detalhes} />;
}
