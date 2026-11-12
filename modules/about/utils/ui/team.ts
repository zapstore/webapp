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

/** Core team, collaborators, and donors. People sit on the top row, organizations on the bottom. */
const PEOPLE: Person[] = [
  { name: 'Franzap', role: 'Founder', image: '/public/team/franzap.jpg', href: 'https://njump.me/npub1wf4pufsucer5va8g9p0rj5dnhvfeh6d8w0g6eayaep5dhps6rsgs43dgh9', x: -110, y: -112, size: 120 },
  { name: 'Pip', role: 'Backend', image: '/public/team/pip.jpg', href: 'https://njump.me/npub176p7sup477k5738qhxx0hk2n0cty2k5je5uvalzvkvwmw4tltmeqw7vgup', x: 110, y: -112, size: 110 },
  { name: 'And Other Stuff', role: 'Incubation', image: '/public/team/andotherstuff.jpg', href: 'https://njump.me/npub1t5u3wp5kj78jwnuphpf5mhx00nwwtfwq56d6j8atnu89gd454wcs6aj4c2', x: -330, y: 112, size: 100 },
  { name: 'Freedom Tech Co.', role: 'Donor', image: '/public/team/ftc.jpg', href: 'https://njump.me/npub1frdmtech5c3p6e8azwapy72tc289qeavr4mr9m55xl2nxae82r0sach4dd', x: -110, y: 112, size: 100 },
  { name: 'Opensats', role: 'Donor', image: '/public/team/opensats.jpg', href: 'https://njump.me/npub10pensatlcfwktnvjjw2dtem38n6rvw8g6fv73h84cuacxn4c28eqyfn34f', x: 110, y: 112, size: 100 },
  { name: 'HRF', role: 'Donor', image: '/public/team/hrf.jpg', href: 'https://njump.me/npub17xvf49kht23cddxgw92rvfktkd3vqvjgkgsdexh9847wl0927tqsrhc9as', x: 330, y: 112, size: 100 },
];

export function team() {
  return html`
    <section class="overflow-hidden border-t border-line py-20 md:pt-28 md:pb-16" aria-labelledby="team-heading">
      <div class="${CONTAINER}">
        <h2 id="team-heading" class="text-headline font-bold">The team behind it</h2>
        <p class="mt-2.5 max-w-[46ch] text-lead text-text-2">The builders, collaborators, and donors who make Zapstore possible.</p>
      </div>
      <ul class="${CONTAINER} mt-10 grid grid-cols-2 gap-x-6 gap-y-10 sm:hidden">
        ${PEOPLE.map(card)}
      </ul>
      <div class="relative mt-4 hidden h-[360px] [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)] sm:block md:h-[420px] lg:h-[480px]">
        <ul class="absolute top-1/2 left-1/2 h-[700px] w-[980px] origin-center -translate-x-1/2 -translate-y-1/2 scale-[0.7] md:scale-[0.84] lg:scale-100">
          ${PEOPLE.map(person)}
        </ul>
      </div>
    </section>
  `;
}

/** The picture is sized by rank and centred on the person's point, so a row's pictures share one centre line and every name sits on one baseline at one size. */
function person(member: Person) {
  return html`
    <li class="absolute" style=${`left:calc(50% + ${member.x}px);top:calc(50% + ${member.y}px);transform:translate(-50%,-60px)`}>
      <a href=${member.href} target="_blank" rel="noopener noreferrer" class="flex w-[200px] flex-col items-center gap-3 text-center">
        <span class="grid h-[120px] place-items-center">
          <img src=${member.image} alt="" width=${member.size} height=${member.size} loading="lazy" decoding="async" class="rounded-full border-2 border-white/8 object-cover" style=${`width:${member.size}px;height:${member.size}px`}>
        </span>
        <span>
          <b class="block text-title-4 whitespace-nowrap">${member.name}</b>
          <small class="text-body text-text-2">${member.role}</small>
        </span>
      </a>
    </li>
  `;
}

/** The phone layout: two to a row, every picture the same size. */
function card(member: Person) {
  return html`
    <li>
      <a href=${member.href} target="_blank" rel="noopener noreferrer" class="flex flex-col items-center gap-3 text-center">
        <img src=${member.image} alt="" width="96" height="96" loading="lazy" decoding="async" class="size-24 rounded-full border-2 border-white/8 object-cover">
        <span>
          <b class="block text-title-4">${member.name}</b>
          <small class="text-body text-text-2">${member.role}</small>
        </span>
      </a>
    </li>
  `;
}
