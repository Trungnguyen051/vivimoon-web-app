import type { LinkProps } from 'next/link';

/** What a link of the search panel does besides opening its page: closing the panel, in place of the phone's history step. */
export type PanelLinkProps = Pick<LinkProps, 'replace' | 'onNavigate'>;
