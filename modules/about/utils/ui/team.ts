import { html } from '@webjsdev/core';
import { CONTAINER } from '#lib/utils/ui.ts';

interface Person {
  name: string;
  role: string;
  image: string;
  href: string;
  x: number;
  y: number;
  size: number;
}

/** Core team, collaborators, and donors. Positions match the original spread, without the donate control. */
const PEOPLE: Person[] = [
  { name: 'Franzap', role: 'Founder', image: '/public/team/franzap.jpg', href: 'https://njump.me/npub1wf4pufsucer5va8g9p0rj5dnhvfeh6d8w0g6eayaep5dhps6rsgs43dgh9', x: 0, y: 0, size: 120 },
  { name: 'And Other Stuff', role: 'Incubation', image: '/public/team/andotherstuff.jpg', href: 'https://njump.me/npub1t5u3wp5kj78jwnuphpf5mhx00nwwtfwq56d6j8atnu89gd454wcs6aj4c2', x: -220, y: 0, size: 104 },
  { name: 'Freedom Tech Co.', role: 'Donor', image: '/public/team/ftc.jpg', href: 'https://njump.me/npub1frdmtech5c3p6e8azwapy72tc289qeavr4mr9m55xl2nxae82r0sach4dd', x: 220, y: 0, size: 104 },
  { name: 'Pip', role: 'Backend', image: '/public/team/pip.jpg', href: 'https://njump.me/npub176p7sup477k5738qhxx0hk2n0cty2k5je5uvalzvkvwmw4tltmeqw7vgup', x: -110, y: -200, size: 104 },
  { name: 'Niel', role: 'Design', image: '/public/team/niel.jpg', href: 'https://njump.me/npub149p5act9a5qm9p47elp8w8h3wpwn2d7s2xecw2ygnrxqp4wgsklq9g722q', x: 110, y: -200, size: 104 },
  { name: 'Francis Mars', role: 'Growth', image: '/public/team/francismars.jpg', href: 'https://njump.me/npub1kzkrmkvgq4ppwj0j5pdr0vj5mgpmtcapc6sjuw3wajvg40ryrwrsu2p65n', x: -330, y: -200, size: 92 },
  { name: 'Elsat', role: 'Support', image: '/public/team/elsat.jpg', href: 'https://njump.me/npub1zafcms4xya5ap9zr7xxr0jlrtrattwlesytn2s42030lzu0dwlzqpd26k5', x: 330, y: -200, size: 92 },
  { name: 'Opensats', role: 'Donor', image: '/public/team/opensats.jpg', href: 'https://njump.me/npub10pensatlcfwktnvjjw2dtem38n6rvw8g6fv73h84cuacxn4c28eqyfn34f', x: -110, y: 200, size: 100 },
  { name: 'HRF', role: 'Donor', image: '/public/team/hrf.jpg', href: 'https://njump.me/npub17xvf49kht23cddxgw92rvfktkd3vqvjgkgsdexh9847wl0927tqsrhc9as', x: 110, y: 200, size: 100 },
];

export function team() {
  return html`
    <section class="overflow-hidden border-t border-line py-20 md:pt-28 md:pb-16" aria-labelledby="team-heading">
      <div class="${CONTAINER}">
        <h2 id="team-heading" class="text-headline font-semibold">The people behind it</h2>
        <p class="mt-2.5 max-w-[46ch] text-lg text-text-2">The people, collaborators, and donors who make Zapstore possible.</p>
      </div>
      <div class="relative mt-4 h-[400px] [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)] sm:h-[460px] md:h-[560px] lg:h-[640px]">
        <ul class="absolute top-1/2 left-1/2 h-[640px] w-[980px] origin-center -translate-x-1/2 -translate-y-1/2 scale-[0.58] sm:scale-[0.7] md:scale-[0.84] lg:scale-100">
          ${PEOPLE.map(person)}
        </ul>
      </div>
    </section>
  `;
}

function person(member: Person) {
  const scale = member.size / 120;
  return html`
    <li class="absolute" style=${`left:calc(50% + ${member.x}px);top:calc(50% + ${member.y}px);transform:translate(-50%,-50%) scale(${scale})`}>
      <a href=${member.href} target="_blank" rel="noopener noreferrer" class="flex w-[180px] flex-col items-center gap-2.5 text-center">
        <img src=${member.image} alt="" width="120" height="120" loading="lazy" decoding="async" class="size-[120px] rounded-full border-2 border-white/8 object-cover">
        <span>
          <b class="block text-xl font-semibold whitespace-nowrap">${member.name}</b>
          <small class="text-base text-text-2">${member.role}</small>
        </span>
      </a>
    </li>
  `;
}
