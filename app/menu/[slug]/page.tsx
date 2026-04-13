export default function MenuPublicPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  void params;
  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Menu</h1>
      <p className="text-foreground/60">Menu publico de la cocina — proximamente</p>
    </div>
  );
}
