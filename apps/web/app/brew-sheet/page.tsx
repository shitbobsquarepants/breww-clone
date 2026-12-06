export default function BrewSheet() {
  return (
    <div className="min-h-screen bg-cream text-denim p-8">
      <h1 className="text-3xl font-bold mb-6">Brew Sheet</h1>
      <div className="grid gap-6">
        <div className="bg-white/5 rounded-lg p-6">
          <h3 className="font-medium text-lg">Détail du brassin</h3>
          <p className="text-sm text-gray-600">
            Reprise des étapes de la recette en onglets.
          </p>
        </div>
        <div className="bg-white/5 rounded-lg p-6">
          <h3 className="font-medium text-lg">Post-brewing stages</h3>
          <p className="text-sm text-gray-600">
            Fermentation, Garde.
          </p>
        </div>
      </div>
    </div>
  );
}
