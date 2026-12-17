import "./globals.css";
import Nav from "../components/Nav";

export const metadata = { title: "Explore Rwanda | Book a local guide" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Nav />
        <main>{children}</main>
      </body>
    </html>
  );
}
