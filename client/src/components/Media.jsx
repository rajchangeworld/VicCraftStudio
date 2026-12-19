// Video player, YouTube embed, video card and before/after slider
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Maximize, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { Img, SampleBadge } from './ui';
import { fileUrl } from '../api/client';
import { cx, img, youtubeId, ytThumb } from '../lib/utils';

const fmt = (t) => {
  if (!Number.isFinite(t)) return '0:00';
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};

/** Clean custom player for uploaded MP4/WEBM files. Nothing downloads until the visitor presses play. */
function FilePlayer({ src, poster, title, autoPlay }) {
  const v = useRef(null);
  const box = useRef(null);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [showUi, setShowUi] = useState(true);
  const hideTimer = useRef(null);

  const start = () => {
    setStarted(true);
    requestAnimationFrame(() => v.current?.play().catch(() => {}));
  };
  useEffect(() => {
    if (autoPlay) start();
  }, [autoPlay]);

  const toggle = () => {
    if (!started) return start();
    if (v.current.paused) v.current.play();
    else v.current.pause();
  };
  const nudgeUi = () => {
    setShowUi(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => playing && setShowUi(false), 2200);
  };
  const fullscreen = () => {
    const el = box.current;
    if (document.fullscreenElement) document.exitFullscreen();
    else if (el.requestFullscreen) el.requestFullscreen();
    else v.current?.webkitEnterFullscreen?.(); // iOS Safari
  };

  return (
    <div
      ref={box}
      className="group relative aspect-video w-full overflow-hidden bg-black"
      onMouseMove={nudgeUi}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'k') {
          e.preventDefault();
          toggle();
        }
      }}
    >
      {started ? (
        <video
          ref={v}
          src={fileUrl(src)}
          poster={poster ? img(poster, 1600) : undefined}
          className="h-full w-full object-contain"
          playsInline
          preload="metadata"
          muted={muted}
          onClick={toggle}
          onPlay={() => {
            setPlaying(true);
            nudgeUi();
          }}
          onPause={() => {
            setPlaying(false);
            setShowUi(true);
          }}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
          onEnded={() => setShowUi(true)}
        />
      ) : (
        <button onClick={start} className="absolute inset-0 h-full w-full" aria-label={`Play video: ${title || ''}`}>
          {poster && <Img src={poster} alt="" className="absolute inset-0 h-full w-full" sizes="100vw" />}
          <span className="absolute inset-0 bg-black/35" />
          <PlayBadge />
        </button>
      )}

      {started && (
        <div className={cx('absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-4 pb-3 pt-10 transition-opacity duration-300 sm:px-6', showUi ? 'opacity-100' : 'opacity-0')}>
          <input
            type="range"
            className="vc-range w-full"
            min={0}
            max={dur || 0}
            step="0.1"
            value={time}
            style={{ '--p': `${dur ? (time / dur) * 100 : 0}%` }}
            onChange={(e) => {
              v.current.currentTime = Number(e.target.value);
              setTime(Number(e.target.value));
            }}
            aria-label="Seek"
          />
          <div className="mt-1 flex items-center gap-4 text-[14px] text-white">
            <button onClick={toggle} aria-label={playing ? 'Pause' : 'Play'} className="hover:text-brand-light">
              {playing ? <Pause size={20} /> : <Play size={20} />}
            </button>
            <button onClick={() => setMuted((m) => !m)} aria-label={muted ? 'Unmute' : 'Mute'} className="hover:text-brand-light">
              {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
            </button>
            <span className="tabular-nums text-white/80">
              {fmt(time)} / {fmt(dur)}
            </span>
            <button onClick={fullscreen} className="ml-auto hover:text-brand-light" aria-label="Full screen">
              <Maximize size={19} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** YouTube: shows the thumbnail first and only loads the (privacy-enhanced) player after a click. */
function YouTubePlayer({ url, poster, title, autoPlay }) {
  const id = youtubeId(url);
  const [on, setOn] = useState(Boolean(autoPlay));
  if (!id) return <NoVideo poster={poster} text="This YouTube link is not valid." />;
  return (
    <div className="relative aspect-video w-full overflow-hidden bg-black">
      {on ? (
        <iframe
          className="absolute inset-0 h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
          title={title || 'Video'}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
        />
      ) : (
        <button onClick={() => setOn(true)} className="absolute inset-0 h-full w-full" aria-label={`Play video: ${title || ''}`}>
          <Img src={poster || ytThumb(url)} alt="" className="absolute inset-0 h-full w-full" sizes="100vw" />
          <span className="absolute inset-0 bg-black/35" />
          <PlayBadge />
        </button>
      )}
    </div>
  );
}

function NoVideo({ poster, text }) {
  return (
    <div className="relative grid aspect-video w-full place-items-center overflow-hidden bg-black">
      {poster && <Img src={poster} alt="" className="absolute inset-0 h-full w-full opacity-40" sizes="100vw" />}
      <div className="relative max-w-md px-6 text-center">
        <p className="t-sub text-white">Video coming soon</p>
        <p className="mt-2 text-white/75">{text}</p>
      </div>
    </div>
  );
}

export function PlayBadge({ small }) {
  return (
    <span
      className={cx(
        'absolute left-1/2 top-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-ink transition-all duration-300 group-hover:scale-105 group-hover:bg-brand group-hover:text-white',
        small ? 'h-14 w-14' : 'h-[76px] w-[76px] sm:h-[88px] sm:w-[88px]'
      )}
    >
      <Play size={small ? 22 : 30} className="ml-1" fill="currentColor" />
    </span>
  );
}

/** Pick the right player for a video record ({kind,url,poster|thumbnail,title}). */
export function VideoPlayer({ video, autoPlay = false }) {
  const poster = video.poster || video.thumbnail;
  if (!video.url) return <NoVideo poster={poster} text="The walkthrough for this project will be published here soon." />;
  if (video.kind === 'youtube' || youtubeId(video.url)) return <YouTubePlayer url={video.url} poster={poster} title={video.title} autoPlay={autoPlay} />;
  return <FilePlayer src={video.url} poster={poster} title={video.title} autoPlay={autoPlay} />;
}

export function VideoCard({ video, large = false }) {
  const thumb = video.thumbnail || ytThumb(video.url);
  return (
    <article className="group flex h-full flex-col">
      <Link to={`/videos/${video.slug}`} className="relative block" aria-label={`Watch: ${video.title}`}>
        <Img src={thumb} alt={video.title} reveal sizes={large ? '(min-width:1024px) 66vw, 100vw' : '(min-width:1024px) 33vw, 100vw'} className={large ? 'aspect-[16/9]' : 'aspect-[16/10]'} imgClassName="transition-transform duration-[1400ms] ease-lux group-hover:scale-[1.04]" />
        <span className="absolute inset-0 bg-black/25 transition-colors group-hover:bg-black/35" />
        <PlayBadge small={!large} />
        {video.duration && <span className="absolute bottom-4 right-4 rounded-full bg-black/70 px-3 py-1 text-[13px] font-medium tabular-nums">{video.duration}</span>}
        {video.isSample && <SampleBadge className="absolute left-4 top-4" />}
      </Link>
      <div className="flex flex-1 flex-col pt-6">
        <p className="text-[14px] font-medium text-brand-light sm:text-[15px]">{video.category}</p>
        <h3 className={cx('mt-2 text-white', large ? 't-h3' : 'font-display text-[21px] font-semibold leading-snug sm:text-[24px]')}>
          <Link to={`/videos/${video.slug}`} className="hover:text-brand-light">
            {video.title}
          </Link>
        </h3>
        {video.description && <p className="mt-3 line-clamp-3 text-white/75">{video.description}</p>}
      </div>
    </article>
  );
}

/** Drag-to-compare before/after images. Works with mouse, touch and keyboard (range input). */
export function BeforeAfter({ before, after }) {
  const [pos, setPos] = useState(50);
  return (
    <figure>
      <div className="relative aspect-[16/10] w-full select-none overflow-hidden bg-card">
        <Img src={after.url} alt={after.caption || 'After'} className="absolute inset-0 h-full w-full" sizes="100vw" />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          <Img src={before.url} alt={before.caption || 'Before'} className="absolute inset-0 h-full w-full" sizes="100vw" />
        </div>
        <div className="pointer-events-none absolute inset-y-0 w-[2px] bg-white" style={{ left: `${pos}%` }}>
          <span className="absolute left-1/2 top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-brand text-[13px] font-semibold text-white shadow-lg">
            ⇆
          </span>
        </div>
        <span className="absolute left-4 top-4 rounded-full bg-black/65 px-3 py-1 text-[13px] font-medium">Before</span>
        <span className="absolute right-4 top-4 rounded-full bg-black/65 px-3 py-1 text-[13px] font-medium">After</span>
        <input
          type="range"
          min={0}
          max={100}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
          aria-label="Drag to compare before and after"
        />
      </div>
      {(before.caption || after.caption) && (
        <figcaption className="mt-3 flex justify-between text-[15px] text-mute">
          <span>{before.caption}</span>
          <span>{after.caption}</span>
        </figcaption>
      )}
    </figure>
  );
}
