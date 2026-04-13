export default function KitchenDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  void params;
  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Detalle de cocina</h1>
      <p className="text-foreground/60">Administrar cocina — proximamente</p>
    </div>
  );
}
