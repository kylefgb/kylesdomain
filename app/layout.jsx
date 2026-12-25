import './globals.css';
export const metadata = {
  title: "Kyle's Domain | The AI Office",
  description: "A real-time virtual office for Kyle’s autonomous team."
};
export default function RootLayout({children}) {
  return <html lang="en"><body>{children}</body></html>;
}
