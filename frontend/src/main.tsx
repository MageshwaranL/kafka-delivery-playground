import { useEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  BatteryFull,
  Bell,
  Bike,
  ChartColumn,
  Check,
  ChevronRight,
  History,
  Layers,
  MapPin,
  PackageOpen,
  Pause,
  Phone,
  Play,
  RotateCcw,
  Signal,
  Wifi,
} from "lucide-react";
import "@fontsource-variable/geist";
import "./style.css";
import { groups, lengthKm, useSimulation } from "./simulation";
import React from "react";
import { publishLocation } from "./api";

const clock = (time: number) => new Date(time).toTimeString().slice(0, 8);
const route = [
  [8, 92],
  [16, 83],
  [27, 84],
  [34, 75],
  [45, 72],
  [45, 60],
  [53, 53],
  [66, 51],
  [70, 43],
  [67, 35],
  [77, 26],
  [84, 26],
  [86, 18],
];
function MapView({ distance }: { distance: number }) {
  const index =
    (distance < 4 ? distance / 20 : 0.2 + (distance - 4) / 5) *
    (route.length - 1);
  const segment = Math.min(Math.floor(index), route.length - 2);
  const [x, y] = route[segment].map(
    (v, i) => v + (route[segment + 1][i] - v) * (index - segment),
  );
  return (
    <div className="map">
      <span>Aundh</span>
      <span>Shivajinagar</span>
      <b>Pune</b>
      <span>Kothrud</span>
      <span>Deccan</span>
      <span>Erandwane</span>
      <svg className="route" viewBox="0 0 100 100" preserveAspectRatio="none">
        <polyline
          points={route.map((p) => p.join(",")).join(" ")}
          fill="none"
          stroke="#009349"
          strokeWidth="1.65"
          strokeLinejoin="round"
        />
      </svg>
      <MapPin className="pin" fill="#ed3339" color="white" />
      <i className="rider" style={{ left: x + "%", top: y + "%" }}>
        <Bike />
      </i>
    </div>
  );
}

function Mobile({
  title,
  subtitle,
  distance,
  children,
}: {
  title: string;
  subtitle?: string;
  distance: number;
  children: ReactNode;
}) {
  return (
    <div className="phone">
      <div className="status">
        10:24
        <div />
        <Signal />
        <Wifi />
        <BatteryFull />
      </div>
      <div className="title">
        {title}
        {subtitle && <small>{subtitle}</small>}
      </div>
      <MapView distance={distance} />
      <div className="sheet">{children}</div>
    </div>
  );
}

function App() {
  const {
    state,
    visible,
    toggle,
    update,
    reset,
    pickup,
    deliver,
    skipToArrival,
    last,
  } = useSimulation();
  const { running, replay, paused, offsets, speed, interval } = state;
  const [open, setOpen] = useState<number | null>(-1);
  const [contact, setContact] = useState(false);
  const current = visible.at(-1);
  const tracking = last("Tracking");
  const analytics = last("Analytics");
  const notification = last("Notifications");
  const remaining = lengthKm - (tracking?.distance ?? 0);
  const atDoor = current?.distance === lengthKm;
  const finished = current?.type === "ORDER_DELIVERED";
  const delivered = tracking?.type === "ORDER_DELIVERED";
  const messages = [
    [7.9, "Rider outside"],
    [7.5, "Arriving soon"],
    [6, "Rider nearby"],
    [0, "Order picked up"],
  ] as const;
  const message = messages.find(
    ([min]) => (notification?.distance ?? 0) >= min,
  )!;
  const since = visible.find((e) => e.distance >= message[0]);
  const history = visible.slice(-50).reverse();
  const average = analytics
    ? visible
        .slice(0, analytics.offset + 1)
        .reduce((sum, e) => sum + e.speed, 0) /
      (analytics.offset + 1)
    : 0;

  const [publishedCount, setPublishedCount] = React.useState(0);
  const [publishedError, setPublishedError] = React.useState("");
  const nextEvent = state.events[publishedCount];

  useEffect(() => {
    if (!nextEvent)
      {
         return;
      }

    publishLocation(nextEvent)
      .then(() => {
        setPublishedCount((count) => count + 1);
      })
      .catch((error: unknown) => {
       setPublishedError(error.message);
      });
  }, [nextEvent, publishedCount, state.events.length]);

  function clear() {
    reset();
    setOpen(-1);
    setContact(false);
    setPublishedCount(0);
    setPublishedError("");
  }
  return (
    <>
      <header>
        <h1>
          <PackageOpen />
          Delivery Playground
        </h1>
        <strong>Order #1042</strong>
        <strong className="green">
          <i className="dot" />
          {replay
            ? "Replay"
            : running
              ? "Live"
              : finished
                ? "Delivered"
                : atDoor
                  ? "At destination"
                  : current
                    ? "Paused"
                    : "Ready"}
        </strong>
        <button
          disabled={!current}
          onClick={() => {
            update({ replay: replay ? 0 : 1 });
            setOpen(-1);
          }}
        >
          <History />
          {replay ? "Exit replay" : "Replay events"}
        </button>
        <button onClick={clear}>
          <RotateCcw />
          Reset
        </button>
      </header>
      <main>
        <section>
          <h2>Delivery partner</h2>
          <p>Producer</p>
          <Mobile
            distance={current?.distance ?? 0}
            title={
              finished
                ? "Delivered"
                : atDoor
                  ? "At destination"
                  : running
                    ? "On the way"
                    : current
                      ? "Paused"
                      : "Ready for pickup"
            }
          >
            <div className="name">
              <Bike /> Aarav · Rider 07
            </div>
            <div className="controls">
              <label>
                Speed
                <select
                  disabled={!!replay}
                  value={speed}
                  onChange={(e) => update({ speed: +e.target.value })}
                >
                  {[12, 24, 36, 48, 60].map((v) => (
                    <option value={v} key={v}>
                      {v} km/h
                    </option>
                  ))}
                </select>
              </label>
              <label>
                GPS
                <select
                  disabled={!!replay}
                  value={interval}
                  onChange={(e) => update({ interval: +e.target.value })}
                >
                  {[1, 2, 5, 10].map((v) => (
                    <option value={v} key={v}>
                      {v} sec
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="published">
              <Layers />
              {visible.length} events
              {current && !atDoor && (
                <button
                  className="skip"
                  disabled={!!replay}
                  onClick={skipToArrival}
                >
                  Skip to arrival
                </button>
              )}
            </div>
            <button
              className="primary"
              disabled={!!replay}
              onClick={
                finished
                  ? clear
                  : atDoor
                    ? deliver
                    : !current
                      ? pickup
                      : () => update({ running: !running })
              }
            >
              {finished ? (
                <RotateCcw />
              ) : atDoor ? (
                <Check />
              ) : !current ? (
                <PackageOpen />
              ) : running ? (
                <Pause />
              ) : (
                <Play />
              )}
              {finished
                ? "New delivery"
                : atDoor
                  ? "Mark delivered"
                  : !current
                    ? "Order picked up"
                    : running
                      ? "Pause delivery"
                      : "Resume delivery"}
            </button>
          </Mobile>
        </section>
        <section className="engine">
          <ArrowRight className="left" />
          <ArrowRight className="right" />
          <h2>Apache Kafka</h2>
          <div className="topic">
            Topic <strong>rider-locations</strong>
          </div>
          {publishedError && <p role="alert">{publishedError}</p>}
          <div className="stats box">
            {[
              ["Published", publishedCount],
              ["Events/sec", running && !replay ? 1 / interval : 0],
              ["Partitions", 1],
            ].map(([k, v]) => (
              <div key={k}>
                {k}
                <b>{v}</b>
              </div>
            ))}
          </div>
          <div className="box events">
            <h3>Live GPS events</h3>
            <div className="row labels">
              <span />
              Time<span>Rider</span>
              <span>Partition</span>
              <span>Offset</span>
              <span>Payload</span>
            </div>
            <div className="scroll">
              {!current && <p>Confirm pickup to start GPS updates.</p>}
              {history.map((e, i) => {
                const expanded = open === e.offset || (open === -1 && i === 0);
                return (
                  <div key={e.offset} className={expanded ? "expanded" : ""}>
                    <button
                      className="row"
                      aria-expanded={expanded}
                      onClick={() => setOpen(expanded ? null : e.offset)}
                    >
                      <ChevronRight />
                      {clock(e.time)}
                      <span>Rider 07</span>
                      <span>0</span>
                      <span>{e.offset}</span>
                      <span className="green">{"{ }"}</span>
                    </button>
                    {expanded && (
                      <code>
                        {JSON.stringify({
                          ...(e.type !== "LOCATION_UPDATED" && {
                            eventType: e.type,
                            orderId: "1042",
                          }),
                          riderId: "07",
                          lat: e.lat,
                          lng: e.lng,
                        })}
                      </code>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="box groups">
            <h3>Consumer groups</h3>
            <div className="group labels">
              <span>Group</span>
              <span>Committed</span>
              <span>Lag</span>
              <span>Control</span>
            </div>
            {groups.map((g) => (
              <div className="group" key={g}>
                <b>{g}</b>
                <span>{offsets[g]}</span>
                <span>
                  <i className={"dot " + (paused[g] ? "amber" : "")} />
                  {state.events.length - offsets[g]}
                </span>
                <button disabled={!!replay} onClick={() => toggle(g)}>
                  {paused[g] ? <Play /> : <Pause />}
                  {paused[g] ? "Resume" : "Pause"}
                </button>
              </div>
            ))}
          </div>
        </section>
        <section>
          <h2>Customer</h2>
          <p>Consumer</p>
          <Mobile
            distance={tracking?.distance ?? 0}
            title={
              delivered
                ? "Delivered"
                : remaining === 0
                  ? "Rider outside"
                  : tracking
                    ? "Arriving in " +
                      Math.ceil((remaining * 60) / tracking.speed) +
                      " min"
                    : "Preparing order"
            }
            subtitle={remaining.toFixed(1) + " km remaining"}
          >
            <div className="progress">
              {["Order placed", "Preparing", "On the way", "Delivered"].map(
                (s, i) => (
                  <div
                    key={s}
                    className={
                      i < (delivered ? 4 : tracking ? 3 : 2) ? "active" : ""
                    }
                  >
                    <i>{i < (delivered ? 4 : tracking ? 2 : 1) && <Check />}</i>
                    {s}
                  </div>
                ),
              )}
            </div>
            <div className="restaurant">
              <img src="/burger.jpg" alt="Burger" />
              <div>
                Burger House
                <small>
                  <img src="/rider.jpg" alt="" />
                  {contact
                    ? "Rider 07 · Aarav"
                    : delivered
                      ? "Order delivered"
                      : tracking
                        ? "Aarav is on the way"
                        : "Waiting for Aarav"}
                </small>
              </div>
              <button
                aria-label="Rider contact"
                onClick={() => setContact(!contact)}
              >
                <Phone />
              </button>
            </div>
            <div className="connection">
              <i className={"dot " + (paused.Tracking ? "amber" : "")} />
              {paused.Tracking ? "Tracking paused" : "Simulated GPS feed"}
            </div>
          </Mobile>
        </section>
      </main>
      <footer>
        {groups.map((g, i) => (
          <section className="box" key={g}>
            {[<MapPin />, <Bell />, <ChartColumn />][i]}
            <div>
              <h3>
                {i === 0 ? "Tracking Service" : g}
                {paused[g] && <em>Paused</em>}
              </h3>
              {i === 0 ? (
                tracking ? (
                  <div>
                    {tracking.lat}° N, {tracking.lng}° E{" "}
                    <span>Last update {clock(tracking.time)}</span>
                  </div>
                ) : (
                  "Awaiting location"
                )
              ) : i === 1 ? (
                notification ? (
                  notification.type === "ORDER_DELIVERED" ? (
                    "Order delivered · " + clock(notification.time)
                  ) : (
                    message[1] + " · " + clock(since!.time)
                  )
                ) : (
                  "Waiting for pickup"
                )
              ) : (
                <div>
                  {(analytics?.distance ?? 0).toFixed(1)} km travelled{" "}
                  <span>{average.toFixed(0)} km/h average</span>
                </div>
              )}
            </div>
          </section>
        ))}
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
