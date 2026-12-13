import "@fontsource-variable/manrope/index.css";
import "@fontsource-variable/newsreader/index.css";
import "./style.css";
export const metadata = {
  title: "Meridian | Acupressure Atlas",
  description: "Explore the twelve primary meridians in 3D.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
