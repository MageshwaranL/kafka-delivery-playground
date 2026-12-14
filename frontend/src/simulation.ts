import { useEffect, useState } from "react";

export const groups = ["Tracking", "Notifications", "Analytics"] as const;
export type Group = (typeof groups)[number];
export type Event = {
  type: "ORDER_PICKED_UP" | "LOCATION_UPDATED" | "ORDER_DELIVERED";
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
  type: Event["type"] = "LOCATION_UPDATED",
): Event {
  const fraction = distance / lengthKm;
  return {
    type,
    offset,
    time,
    distance,
    speed,
    lat: +(18.49 + fraction * 0.05).toFixed(5),
    lng: +(73.82 + fraction * 0.05).toFixed(5),
  };
}

function initial() {
  const events: Event[] = [];
  return {
    events,
    running: false,
    speed: 24,
    interval: 2,
    replay: 0,
    paused: { Tracking: false, Notifications: false, Analytics: false },
    offsets: {
      Tracking: events.length,
      Notifications: 0,
      Analytics: events.length,
    },
  };
}

function publish(
  old: ReturnType<typeof initial>,
  distance: number,
  type: Event["type"],
) {
  const next = location(
    old.events.length,
    Date.now(),
    distance,
    old.speed,
    type,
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
}

export function useSimulation() {
  const [state, set] = useState(() => initial());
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
          if (!old.running || old.replay) return old;
          return publish(old, distance, "LOCATION_UPDATED");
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
    reset: () => set(initial()),
    pickup: () =>
      set((old) =>
        old.replay || old.events.length
          ? old
          : publish(old, 0, "ORDER_PICKED_UP"),
      ),
    skipToArrival: () =>
      set((old) => {
        const last = old.events.at(-1);
        return old.replay || !last || last.distance >= lengthKm
          ? old
          : publish(old, lengthKm, "LOCATION_UPDATED");
      }),
    deliver: () =>
      set((old) => {
        const last = old.events.at(-1);
        return old.replay ||
          last?.distance !== lengthKm ||
          last.type === "ORDER_DELIVERED"
          ? old
          : publish(old, lengthKm, "ORDER_DELIVERED");
      }),
    update: (changes: Partial<typeof state>) =>
      set((old) => ({ ...old, ...changes })),
    last: (group: Group) =>
      visible[Math.min(visible.length, offsets[group]) - 1],
  };
}
