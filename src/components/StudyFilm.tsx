import { useEffect, useId, useRef, useState } from 'react';

type StudyFilmProps = {
  title: string;
  poster: string;
  src: string;
  caption?: string;
  runtime: number;
  screenRecording?: boolean;
  chapters?: ReadonlyArray<readonly [number, string]>;
};

export function StudyFilm({title, poster, src, caption, runtime, chapters = [], screenRecording = false}: StudyFilmProps) {
  const captionId = useId();
  const film = useRef<HTMLVideoElement>(null);
  const [chapter, setChapter] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(runtime);
  const clock = (seconds: number) =>
    `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

  useEffect(() => {
    const player = film.current;
    if (!player) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let onScreen = false;
    let resume = true;
    const syncPlayback = () => {
      if (document.hidden || !onScreen || motion.matches) {
        player.pause();
      } else if (resume) {
        void player.play().catch(() => {});
      }
    };
    const rememberPause = () => {
      if (onScreen && !document.hidden && !motion.matches) resume = false;
    };
    const rememberPlay = () => { resume = true; };
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.intersectionRatio >= .35;
      syncPlayback();
    }, { threshold: [0, .35] });
    player.addEventListener('pause', rememberPause);
    player.addEventListener('play', rememberPlay);
    const fullscreen = () => { player.controls = document.fullscreenElement === player; };
    document.addEventListener('fullscreenchange', fullscreen);
    observer.observe(player);
    document.addEventListener('visibilitychange', syncPlayback);
    motion.addEventListener('change', syncPlayback);
    return () => {
      observer.disconnect();
      document.removeEventListener('fullscreenchange', fullscreen);
      player.removeEventListener('pause', rememberPause);
      player.removeEventListener('play', rememberPlay);
      document.removeEventListener('visibilitychange', syncPlayback);
      motion.removeEventListener('change', syncPlayback);
    };
  }, []);

  return (
      <figure className="min-w-0 w-full">
        <video ref={film} muted playsInline loop preload="none"
          aria-label={title}
          data-screen-recording={screenRecording || undefined}
          aria-describedby={caption ? captionId : undefined} poster={poster}
          className={screenRecording ? 'block aspect-video w-full' : 'block aspect-video w-full bg-black'}
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
          onLoadedMetadata={event => setDuration(event.currentTarget.duration)}
          onTimeUpdate={event => {
            const t = event.currentTarget.currentTime;
            setTime(t);
            let current = 0;
            chapters.forEach(([start], i) => { if (t >= start) current = i; });
            setChapter(current);
          }}>
          <source src={src} type="video/mp4" />
        </video>
        <div role="group" aria-label="Film playback" className="mt-5 flex items-center gap-3 text-xs text-white/75 sm:gap-5">
          <button type="button" className="min-w-12 py-3 text-left hover:text-emerald-300"
            onClick={() => {
              const player = film.current;
              if (player?.paused) void player.play().catch(() => {});
              else player?.pause();
            }}>{playing ? 'Pause' : 'Play'}</button>
          <input type="range" aria-label="Film position" aria-valuetext={clock(time)}
            min={0} max={duration} step={0.1} value={time}
            className="h-1 min-w-0 flex-1 cursor-pointer accent-emerald-400"
            onChange={event => {
              const player = film.current;
              const seconds = Number(event.target.value);
              if (player) player.currentTime = seconds;
              setTime(seconds);
            }} />
          <span className="tabular-nums">{clock(time)} / {clock(duration)}</span>
          {document.fullscreenEnabled && <button type="button" className="py-3 hover:text-emerald-300"
            onClick={() => void film.current?.requestFullscreen().catch(() => {})}>Fullscreen</button>}
        </div>
        {chapters.length > 0 && <div role="group" aria-label="Film chapters" className="mt-5 flex flex-wrap gap-2">
          {chapters.map(([start, name], i) => (
            <button type="button" key={name} aria-pressed={chapter === i}
              className="rounded-full bg-white/5 px-3 py-2 text-xs text-white/70 hover:bg-white/10 aria-pressed:bg-white aria-pressed:text-black"
              onClick={() => {
                const player = film.current;
                if (!player) return;
                player.currentTime = start;
                void player.play().catch(() => {});
              }}>{name}</button>
          ))}
        </div>}
        {caption && <figcaption id={captionId} className="mt-6 text-sm text-white/60">{caption}</figcaption>}
      </figure>
  );
}
