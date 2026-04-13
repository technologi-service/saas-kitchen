export default function KdsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Sin sidebar: UI tactil de pantalla completa para cocina
  return <div className="min-h-screen bg-background">{children}</div>;
}
