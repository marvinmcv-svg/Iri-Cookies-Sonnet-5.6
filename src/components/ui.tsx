/** Small shared pieces: one stroke-icon family, the brand mark and the bitten edge. */
import type { SVGProps } from "react";

const Icon = ({ d, ...p }: { d: string } & SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d={d} />
  </svg>
);
export const BagIcon = () => <Icon d="M5 8h14l-1 12H6L5 8Zm4 0V7a3 3 0 0 1 6 0v1" />;
export const BoxIcon = () => <Icon d="M4 9h16v11H4zM3 5h18v4H3zM12 5v15" />;
export const ChatIcon = () => <Icon d="M20 11.5a8 8 0 0 1-11.5 7.2L4 20l1.3-4.5A8 8 0 1 1 20 11.5Z" />;
export const CookieIcon = () => <Icon d="M20.8 11a9 9 0 1 1-7.9-7.9 3 3 0 0 0 3 3.900 3 3 0 0 0 4.9 4ZM9 9h.01M8 15h.01M14 15h.01M12 11.500h.01" />;
export const CloseIcon = () => <Icon d="M6 6l12 12M18 6 6 18" />;
export const PlusIcon = () => <Icon d="M12 5v14M5 12h14" />;
export const MinusIcon = () => <Icon d="M5 12h14" />;
export const SendIcon = () => <Icon d="M4 12 20 4l-4 16-4-6-8-2Z" />;
export const PauseIcon = () => <Icon d="M9 5v14M15 5v14" />;
export const PlayIcon = () => <Icon d="M7 5l12 7-12 7z" />;

export const Wordmark = ({ height = 26 }: { height?: number }) => (
  <img src="/brand/wordmark.svg" alt="IriCookies" height={height} width={Math.round((height * 3491) / 640)} />
);

/** A section edge with two scalloped bites taken out of it, after the logo. */
export const BiteEdge = ({ color }: { color: string }) => (
  <svg className="bite-edge" viewBox="0 0 1440 90" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path fill={color} d="M0 90V0h204c-3 25 12 41 33 39 4 24 31 34 51 22 17 20 50 18 61-4 22 9 43-8 39-31 14 0 25-10 27-26h640c-2 17 8 31 24 33-2 21 18 35 37 28 8 21 37 27 52 10 17 15 46 7 49-16 20 1 34-16 29-55h194v90Z" />
  </svg>
);
