import { useEffect, useState } from "react";

export const groups = ["Tracking", "Notifications", "Analytics"] as const;
export type Group = (typeof groups)[number];
export type Event = {
  offset: number;
  time: number;
  distance: number;
  speed: number;
  lat: number;
  lng: number;
};
export const lengthKm = 8;

function location(
  offset: number,
  time: number,
  distance: number,
  speed: number,
): Event {
  const fraction = distance / lengthKm;
  return {
    offset,
    time,
    distance,
    speed,
    lat: +(18.49 + fraction * 0.05).toFixed(5),
    lng: +(73.82 + fraction * 0.05).toFixed(5),
  };
}

function initial(demo: boolean) {
  const now = Date.now();
  const events = demo
    ? Array.from({ length: 129 }, (_, i) =>
        location(i, now - (128 - i) * 2000, 4.8 - ((128 - i) * 24) / 1800, 24),
      )
    : [];
  return {
    events,
    running: demo,
    speed: 24,
    interval: 2,
    replay: 0,
    paused: { Tracking: false, Notifications: demo, Analytics: false },
    offsets: {
      Tracking: events.length,
      Notifications: demo ? 126 : 0,
      Analytics: events.length,
    },
  };
}

export function useSimulation() {
  const [state, set] = useState(() => initial(true));
  const { running, interval, replay, events, paused, offsets } = state;
  const replaying = replay > 0;
  useEffect(() => {
    if (!running || replaying) return;
    const timer = setInterval(
      () =>
        set((old) => {
          const distance = Math.min(
            lengthKm,
            (old.events.at(-1)?.distance ?? 0) +
              (old.speed * old.interval) / 3600,
          );
          const next = location(
            old.events.length,
            Date.now(),
            distance,
            old.speed,
          );
          const offsets = { ...old.offsets };
          for (const group of groups)
            if (!old.paused[group]) offsets[group] = next.offset + 1;
          return {
            ...old,
            events: [...old.events, next],
            offsets,
            running: distance < lengthKm,
          };
        }),
      interval * 1000,
    );
    return () => clearInterval(timer);
  }, [running, interval, replaying]);
  useEffect(() => {
    if (!replaying) return;
    const timer = setInterval(
      () =>
        set((old) => ({
          ...old,
          replay: old.replay >= old.events.length ? 0 : old.replay + 1,
        })),
      150,
    );
    return () => clearInterval(timer);
  }, [replaying]);
  const visible = replaying ? events.slice(0, replay) : events;
  function toggle(group: Group) {
    const wasPaused = paused[group];
    set({
      ...state,
      paused: { ...paused, [group]: !wasPaused },
      offsets: {
        ...offsets,
        [group]: wasPaused ? events.length : offsets[group],
      },
    });
  }
  return {
    state,
    visible,
    toggle,
    reset: () => set(initial(false)),
    update: (changes: Partial<typeof state>) =>
      set((old) => ({ ...old, ...changes })),
    last: (group: Group) =>
      visible[Math.min(visible.length, offsets[group]) - 1],
  };
}
