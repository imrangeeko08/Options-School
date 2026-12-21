import './globals.css';

export const metadata = {
  title: 'Options School Dashboard',
  description: 'Options School partner dashboard',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-950 antialiased">{children}</body>
    </html>
  );
}
