import "./globals.css";
import { Shell } from "../lib/api";
import GlobalSearch from "../components/GlobalSearch";
export const metadata = {
  title: "BorrowSpace",
  description: "Borrow more. Buy less. Build community.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t}catch(e){}",
          }}
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500&family=Space+Grotesk:wght@600;700&display=swap"
        />
      </head>
      <body>
        <Shell search={<GlobalSearch />}>{children}</Shell>
      </body>
    </html>
  );
}
