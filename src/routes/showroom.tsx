import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { pageHead } from '@/lib/site/seo';

export const Route = createFileRoute('/showroom')({
 head: () => pageHead('/showroom', 'Showroom 3D de esquadrias', 'Configure em 3D janelas, portas, box, portões, brises, guarda-corpos e corrimãos de alumínio: modelo, medidas, cor, vidro e abertura. Peça o orçamento da configuração escolhida.'),
 component: ShowroomPage,
});

function ShowroomPage() {
 // O configurador é um arquivo estático em /public; a configuração viaja no hash do endereço.
 const [hash, setHash] = useState('');
 useEffect(() => { setHash(window.location.hash); }, []);
 return <section className="bg-surface">
  <h1 className="sr-only">Showroom 3D de esquadrias de alumínio</h1>
  <iframe src={`/showroom-3d.html${hash}`} title="Showroom 3D da Modal Esquadrias" allow="fullscreen; clipboard-write; web-share" className="block h-[calc(100dvh-4rem)] min-h-[560px] w-full border-0" />
 </section>;
}
