import "./globals.css";

export const metadata = {
  title: "News Pulse — Topic-Clustered News Timeline",
  description: "Live news articles grouped by topic and displayed as an interactive timeline. Pulls from BBC, NPR, and other major outlets.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
