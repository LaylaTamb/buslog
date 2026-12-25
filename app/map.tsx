import L from "leaflet";
import { useEffect, useRef, useState } from "react";
import { LocateFixed, Plus, Minus } from "lucide-react";
import { Trip, Point, color } from "./model";
const center: Point = [-23.555, -46.65];
export default function MapView({
  trips,
  layer,
  draft,
  add,
  open,
}: {
  trips: Trip[];
  layer: number;
  draft?: Trip;
  add: (p: Point) => void;
  open: (t: Trip) => void;
}) {
  const target = useRef<HTMLDivElement>(null);
  const [map, set] = useState<L.Map>();
  const [offline, error] = useState(false);
  const ref = useRef({ add, open, draft });
  ref.current = { add, open, draft };
  useEffect(() => {
    const m = L.map(target.current!, {
      zoomControl: false,
      zoomAnimation: false,
      doubleClickZoom: false,
    }).setView(center, 12);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    })
      .on("tileerror", () => error(true))
      .on("tileload", () => error(false))
      .addTo(m);
    m.on("click", (e) => {
      if (ref.current.draft) ref.current.add([e.latlng.lat, e.latlng.lng]);
    });
    set(m);
    return () => {
      m.remove();
    };
  }, []);
  const bounds = trips.flatMap((t) => t.path);
  function reset() {
    if (!map) return;
    if (bounds.length)
      map.fitBounds(L.latLngBounds(bounds), {
        paddingTopLeft: innerWidth > 800 ? [410, 100] : [30, 140],
        paddingBottomRight: [45, innerWidth > 800 ? 60 : 165],
        maxZoom: 15,
        animate: false,
      });
    else map.setView(center, 12, { animate: false });
  }
  const signature = JSON.stringify(bounds);
  useEffect(() => {
    if (!draft) reset();
  }, [map, signature, !!draft]);
  useEffect(() => {
    if (!map) return;
    const group = L.layerGroup().addTo(map);
    if (layer === 1 && !draft) {
      const canvas = document.createElement("canvas");
      canvas.className = "heat";
      map.getContainer().append(canvas);
      function paint() {
        if (!map) return;
        const size = map.getSize();
        canvas.width = size.x;
        canvas.height = size.y;
        const g = canvas.getContext("2d")!;
        for (const t of trips) {
          const points = t.path.map((p) => map.latLngToContainerPoint(p));
          for (let i = 1; i < points.length; i++) {
            const a = points[i - 1],
              b = points[i],
              n = Math.max(1, Math.ceil(a.distanceTo(b) / 9));
            for (let k = 0; k < n; k++) {
              const x = a.x + ((b.x - a.x) * k) / n,
                y = a.y + ((b.y - a.y) * k) / n;
              if (x < -40 || y < -40 || x > size.x + 40 || y > size.y + 40)
                continue;
              const grad = g.createRadialGradient(x, y, 0, x, y, 40);
              grad.addColorStop(0, "#ffffff34");
              grad.addColorStop(1, "#ffffff00");
              g.fillStyle = grad;
              g.fillRect(x - 40, y - 40, 80, 80);
            }
          }
        }
        const im = g.getImageData(0, 0, size.x, size.y),
          d = im.data;
        for (let i = 0; i < d.length; i += 4) {
          let a = d[i + 3];
          if (!a) continue;
          const rgb =
            a < 94
              ? [29, 126, 156]
              : a < 168
                ? [42, 172, 148]
                : a < 212
                  ? [218, 148, 60]
                  : [227, 88, 35];
          d.set(rgb, i);
          d[i + 3] = Math.min(175, a * 1.18);
        }
        g.putImageData(im, 0, 0);
      }
      paint();
      map.on("moveend resize", paint);
      return () => {
        map.off("moveend resize", paint);
        canvas.remove();
        group.remove();
      };
    }
    for (const t of draft ? [draft] : trips) {
      if (!t.path.length) continue;
      const click = () => {
        if (!draft) ref.current.open(t);
      };
      const col = color(t);
      if (layer === 0 || draft) {
        const l = L.polyline(t.path, {
          color: col,
          weight: 5,
          interactive: !draft,
        })
          .addTo(group)
          .on("click", click);
        if (!draft && t.path.length > 1) {
          const el = document.createElement("b");
          el.textContent = t.line;
          el.style.background = col;
          l.bindTooltip(el, {
            permanent: true,
            direction: "center",
            className: "lineLabel",
            interactive: true,
          }).openTooltip();
          l.getTooltip()?.on("click", click);
        }
      }
      t.path.forEach((p, i) => {
        if (i && i < t.path.length - 1 && !draft) return;
        const marker = L.circleMarker(p, {
          color: col,
          fillColor: "white",
          fillOpacity: 1,
          radius: i && i < t.path.length - 1 ? 4 : 7,
          interactive: !draft,
        })
          .addTo(group)
          .on("click", click);
        if (!draft && layer === 2) {
          let el = document.createElement("span");
          el.textContent = (i ? t.to : t.from) || t.line;
          marker.bindTooltip(el, { permanent: true });
        }
      });
    }
    return () => {
      group.remove();
    };
  }, [map, trips, layer, draft]);
  return (
    <>
      <div className="map" ref={target} />
      {offline && (
        <span className="offline">Mapa indisponível. Confira sua conexão.</span>
      )}
      <div className="tools">
        <button title="Centralizar mapa" onClick={reset}>
          <LocateFixed />
        </button>
        <button title="Ampliar" onClick={() => map?.zoomIn()}>
          <Plus />
        </button>
        <button title="Reduzir" onClick={() => map?.zoomOut()}>
          <Minus />
        </button>
      </div>
    </>
  );
}
