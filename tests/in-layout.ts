import type { ReactNode } from 'react';

/** A page in the layout that draws its title above the loading screen, as the server renders the two. Called as the page itself is. */
export const inLayout = <Props extends { params: Promise<object> }>(
  Layout: (props: { params: Props['params']; children: ReactNode }) => Promise<ReactNode>,
  Page: (props: Props) => Promise<ReactNode>,
) => async (props: Props) => Layout({ params: props.params, children: await Page(props) });
