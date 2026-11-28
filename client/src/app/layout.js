import "./globals.css";

export const metadata = { title: "Teamdesk", description: "Manage your organization, members and projects" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
