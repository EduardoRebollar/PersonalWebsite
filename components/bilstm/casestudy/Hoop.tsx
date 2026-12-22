import { Arrive } from './Arrive';
import { Sewn } from './Sewn';

/**
 * The embroidery hoop: raw cotton stretched in a hoop that is half indigo,
 * half orange, with the project's question sewn in the middle. The orange
 * running stitch around the inside is sewn in once, over 1.9 s, when the hoop
 * arrives. The text scales with the hoop (container units).
 */
export function Hoop() {
  return (
    <Arrive className="bl-hoop">
      <svg viewBox="0 0 800 824" aria-hidden="true" focusable="false" className="bl-hoop__art">
        <path
          d="M66 214C40 290 22 372 30 452C10 540 44 610 88 668C120 742 210 780 292 794C372 826 470 818 548 786C640 768 706 700 738 622C782 548 788 452 770 372C770 282 716 196 656 142C590 84 500 44 410 46C318 34 226 66 166 122C118 144 86 176 66 214Z"
          fill="url(#bl-cotton)"
        />
        <circle cx="400" cy="430" r="356" fill="none" stroke="#000" strokeOpacity=".16" strokeWidth="30" />
        <path d="M400 780A350 350 0 0 1 400 80" fill="none" stroke="#6d6cf0" strokeWidth="24" />
        <path d="M400 80A350 350 0 0 1 400 780" fill="none" stroke="#fb923c" strokeWidth="24" />
        <path d="M400 771A341 341 0 0 1 400 89" fill="none" stroke="#3f38b8" strokeWidth="5" />
        <path d="M400 89A341 341 0 0 1 400 771" fill="none" stroke="#b9500f" strokeWidth="5" />
        <rect x="372" y="50" width="22" height="42" rx="5" fill="#b4b5c4" />
        <rect x="406" y="50" width="22" height="42" rx="5" fill="#b4b5c4" />
        <rect x="350" y="62" width="100" height="14" rx="4" fill="#e6e7f0" />
        <rect x="446" y="54" width="20" height="30" rx="6" fill="#f4f5fa" />
        <mask id="bl-hoopsew">
          <circle
            className="bl-stitchline"
            cx="400"
            cy="430"
            r="306"
            fill="none"
            stroke="#fff"
            strokeWidth="12"
            pathLength="1"
            strokeDasharray="1"
            transform="rotate(-90 400 430)"
          />
        </mask>
        <circle
          cx="400"
          cy="430"
          r="306"
          fill="none"
          stroke="#fb923c"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray="17 12"
          mask="url(#bl-hoopsew)"
        />
        <g fill="none" stroke="#b9bacb" strokeWidth="4" strokeLinecap="round">
          <path d="M44 300C54 312 48 330 38 342M52 560C40 566 34 580 40 596M196 752C200 740 214 738 222 744M560 772C566 758 582 754 594 760M744 628C732 620 730 604 738 592M776 330C764 334 752 326 750 312M640 138C632 146 618 144 612 134M150 150C162 156 164 170 156 180" />
        </g>
        <path
          d="M652 672C700 730 756 700 752 770C748 836 640 822 628 868"
          fill="none"
          stroke="#c2570c"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M652 672C700 730 756 700 752 770C748 836 640 822 628 868"
          fill="none"
          stroke="#fdba74"
          strokeWidth="5"
          strokeDasharray="7 6"
          strokeLinecap="round"
        />
        <g transform="translate(652 664) rotate(52)">
          <path
            d="M0 150L-6 20C-8 4 -4 -8 0 -8S8 4 6 20Z"
            fill="#f4f5fa"
            stroke="#83849a"
            strokeWidth="3"
            transform="translate(0 -120)"
          />
          <path d="M0 -118V-100" stroke="#25252c" strokeWidth="3.4" strokeLinecap="round" />
        </g>
      </svg>
      <Sewn as="p" variant="cotton" className="bl-hoop__text">
        If two AI models learn from the same comments, how much does the way they&rsquo;re built
        matter?
      </Sewn>
    </Arrive>
  );
}
