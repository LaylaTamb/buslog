import "@fontsource-variable/manrope";
import "@fontsource-variable/space-grotesk";
import "leaflet/dist/leaflet.css";
import "./style.css";
export const metadata = {
  title: "BusLog · Minhas viagens",
  description: "Seu mapa pessoal de ônibus",
};
export const viewport = { themeColor: "#11151a" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
import "./extra.css";
