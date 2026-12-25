export type Point = [number, number];
export type Trip = {
  id: string;
  line: string;
  kind: number;
  date: string;
  time: string;
  from: string;
  to: string;
  reason: string;
  company: string;
  minutes: string;
  path: Point[];
  rating: number;
  service: string;
};
export type Diary = {
  trips: Trip[];
  stars: string[];
  ratings: Record<string, number>;
};
export const empty: Diary = { trips: [], stars: [], ratings: {} };
export function today() {
  const d = new Date();
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export function fresh(): Trip {
  return {
    id: crypto.randomUUID(),
    line: "",
    kind: 0,
    date: today(),
    time: "",
    from: "",
    to: "",
    reason: "",
    company: "",
    minutes: "",
    path: [],
    rating: -1,
    service: "Municipal",
  };
}
export const keyOf = (t: Trip) =>
  t.service + " · " + t.line.trim().toUpperCase();
export const stop = (t: Trip, end: boolean) => {
  let p = t.path.at(end ? -1 : 0);
  return (
    "Ponto · " +
    (p
      ? p.map((n) => n.toFixed(4)).join(",")
      : (end ? t.to : t.from).trim().toLowerCase())
  );
};
export function color(t: Trip) {
  return ["#ff812e", "#48ccbf", "#b096ff", "#65abff", "#ffc550", "#f58eb5"][
    Array.from(t.line).reduce((s, c) => s + c.charCodeAt(0), 0) % 6
  ];
}
export function km(t: Trip) {
  const rad = Math.PI / 180;
  return t.path.slice(1).reduce((s, [x, y], i) => {
    let [a, b] = t.path[i];
    return (
      s +
      12742 *
        Math.asin(
          Math.sqrt(
            Math.sin(((x - a) * rad) / 2) ** 2 +
              Math.cos(a * rad) *
                Math.cos(x * rad) *
                Math.sin(((y - b) * rad) / 2) ** 2,
          ),
        )
    );
  }, 0);
}
