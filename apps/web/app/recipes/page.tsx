export default function Recipes() {
  return (
    <div className="min-h-screen bg-cream text-denim p-8">
      <h1 className="text-3xl font-bold mb-6">Recettes</h1>
      <div className="grid gap-6">
        <div className="bg-white/5 rounded-lg p-6">
          <h3 className="font-medium text-lg">Nouvelle recette</h3>
          <p className="text-sm text-gray-600">
            Cliquez pour créer une nouvelle recette de brassin.
          </p>
        </div>
        <div className="bg-white/5 rounded-lg p-6">
          <h3 className="font-medium text-lg">Recettes existantes</h3>
          <p className="text-sm text-gray-600">
            Liste des recettes existantes dans le système.
          </p>
        </div>
      </div>
    </div>
  );
}
