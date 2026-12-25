'use client';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Play } from '@untitledui/icons';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { cn } from '@/lib/utils/cn';
import { FadeImage } from '@/components/layout/fade-image';
import { SwipeRow } from './swipe-row';
import leaves from '@/assets/products-home/featured-leaves.svg';

/** A look already resolved to one locale. `id` is its identity; without `video` it shows its picture and no play button. */
export type MakeupLookCard = {
  id: string;
  title: string;
  image: string;
  video?: string;
  /** The lens worn in the look, and its page. */
  lensName: string;
  href: string;
};

function LookVideo({ src, title, playing, onPlay, onPause, dict }: {
  src: string;
  /** The look's, which names the button. */
  title: string;
  playing: boolean;
  /** The video's own events, which say what plays: a refused or interrupted `play()` leaves no card looking as if it played. */
  onPlay: (video: HTMLVideoElement) => void;
  onPause: () => void;
  dict: Dictionary['articles']['makeupLooks'];
}) {
  const video = useRef<HTMLVideoElement>(null);
  // The picture stays until a frame is there to replace it, and comes back at the end. A pause keeps the paused frame.
  const [started, setStarted] = useState(false);
  // Between a play and its first frame the video only loads: the round stays, and pulses. A stall later on keeps the frame alone.
  const [running, setRunning] = useState(false);

  function toggle() {
    const player = video.current!;
    if (!player.paused) {
      player.pause();
      return;
    }
    // After a failure only a fresh load can play.
    if (player.error) player.load();
    player.play().catch(() => {});
  }

  return (
    <>
      <video
        ref={video}
        src={src}
        preload="none"
        playsInline
        className={cn('absolute inset-0 size-full object-cover', !started && 'invisible')}
        onPlay={(event) => {
          setRunning(false);
          onPlay(event.currentTarget);
        }}
        onPlaying={() => {
          setStarted(true);
          setRunning(true);
        }}
        onPause={onPause}
        onEnded={() => setStarted(false)}
        onError={(event) => {
          setStarted(false);
          // A video that breaks half way does not count as paused by itself.
          event.currentTarget.pause();
        }}
      />
      {/* One button over the whole picture, so that a press on the video pauses it and focus stays put while the round is hidden. */}
      <button
        type="button"
        aria-label={fill(playing ? dict.pause : dict.play, { title })}
        onClick={toggle}
        className="absolute inset-0 flex items-center justify-center rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset"
      >
        <span className={cn('flex size-11 items-center justify-center rounded-full bg-neutral-1/50 text-white', playing && (running ? 'invisible' : 'animate-pulse'))}>
          <Play aria-hidden className="size-6 stroke-2" />
        </span>
      </button>
    </>
  );
}

/**
 * "Makeup look cùng Vivimoon" on the Knowledge list (`1090:1370`, phone `1141:12569`): portrait cards in a row that scrolls
 * sideways, each playing its video in place, with sound, over a link to the lens worn in the look. One plays at a time. On a
 * phone "Xem tất cả video" follows the row. It spans its parent, its own gutter included. For a lens's own clips use
 * `ProductVideos`; for Products Home's, `TvCarousel`.
 *
 * Differences from the frames (spec #499, Departs from Figma): row 9, five cards cut by the page's edge are a row that scrolls,
 * with no arrows; row 10, no playing state is drawn, so the video fills the picture, the play button hides, a press pauses and no
 * control bar shows; row 14, every phone card is 318 high. Nor is loading drawn: the play button pulses until the video runs, and
 * a press then cancels. A video that cannot load goes back to its picture, with no message.
 *
 * @summary The Makeup Looks as a swiping row of cards that play their video in place.
 */
export function MakeupLooks({ looks, allHref, dict }: {
  looks: MakeupLookCard[];
  /** Where "Xem tất cả video" leads. */
  allHref: string;
  dict: Dictionary['articles']['makeupLooks'];
}) {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const section = useRef<HTMLElement>(null);
  const current = useRef<HTMLVideoElement>(null);

  // The page can hide the section while a video plays (`display: none` leaves it no size): its sound must not go on unseen.
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width === 0) current.current?.pause();
    });
    observer.observe(section.current!);
    return () => observer.disconnect();
  }, []);

  /** One at a time, however the video was started: its button, or a media key that knows no button. */
  function started(id: string, video: HTMLVideoElement) {
    // The observer fires only as the width changes: a media key starts a video long hidden.
    if (section.current!.offsetWidth === 0) return video.pause();
    if (current.current !== video) current.current?.pause();
    current.current = video;
    setPlayingId(id);
  }

  return (
    <section ref={section} className="relative isolate flex flex-col gap-4 overflow-hidden bg-primary-1 px-4 py-8 md:px-10 lg:gap-10 lg:pt-18 lg:pb-20">
      {/* The drawn background (`1329:72054`) is larger than the band and cut by it; the leaves are the featured lens's. */}
      <div aria-hidden className="absolute -inset-y-[16.5px] -right-47 -left-2.5 -z-10 bg-[linear-gradient(118.23deg,#fff7f4_0.375%,#e6d3af_97.41%)] max-lg:hidden">
        <Image src={leaves} alt="" width={575} height={583} unoptimized className="absolute -top-35 -left-11 mix-blend-multiply" />
      </div>

      <div data-arrive className="flex flex-col gap-1 lg:gap-2">
        <h2 className="text-title-20 text-neutral-1 lg:text-title-48">{dict.title}</h2>
        <p className="text-body-14 text-wrap text-neutral-2 lg:hidden">{dict.lineMobile}</p>
        <p className="text-body-16 text-neutral-2 max-lg:hidden">{dict.line}</p>
      </div>

      {/* The vertical padding keeps the cards' shadows inside the row's clip. */}
      {/* Rises whole: cards that rose inside it would be cut at the row's edge. */}
      <div data-arrive>
        <SwipeRow className="-my-3 gap-3 py-3 lg:gap-6">
          {looks.map((look) => (
            <div
              key={look.id}
              data-slot="makeup-look"
              className="flex w-50 shrink-0 snap-start flex-col gap-2.5 rounded-[20px] bg-white px-2 pt-2 pb-3 shadow-card-1 lg:w-70.5 lg:gap-4 lg:px-3 lg:pt-3 lg:pb-5"
            >
              <div className="relative h-62 overflow-hidden rounded-xl bg-neutral-5 lg:h-85">
                <FadeImage src={look.image} alt="" fill className="object-cover" sizes="(min-width: 1024px) 258px, 184px" />
                <div className="absolute inset-0 bg-black/10" />
                {look.video ? (
                  <LookVideo
                    src={look.video}
                    title={look.title}
                    playing={playingId === look.id}
                    onPlay={(video) => started(look.id, video)}
                    onPause={() => setPlayingId((id) => (id === look.id ? null : id))}
                    dict={dict}
                  />
                ) : null}
              </div>
              <div className="flex flex-col items-start gap-1 px-1 lg:gap-2">
                {/* One line each, so every card is as high as drawn. */}
                <h3 className="max-w-full truncate text-body-14 text-neutral-1 lg:text-title-20">{look.title}</h3>
                <Link href={look.href} className="flex max-w-full items-center gap-1 text-body-12 text-primary-4 lg:text-body-14">
                  <span className="truncate">{fill(dict.lensUsed, { name: look.lensName })}</span>
                  <ArrowRight aria-hidden className="size-3.5 shrink-0 lg:size-4" />
                </Link>
              </div>
            </div>
          ))}
        </SwipeRow>
      </div>

      <Link href={allHref} className="flex items-center gap-1 self-start text-body-14 text-primary-4 lg:hidden">
        {dict.all}
        <ArrowRight aria-hidden className="size-4" />
      </Link>
    </section>
  );
}
