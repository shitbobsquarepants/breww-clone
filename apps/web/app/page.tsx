export default function Home() {
  return (
    <div className="min-h-screen bg-cream text-denim p-8">
      <h1 className="text-3xl font-bold mb-6">
        Bienvenue sur Breww Clone
      </h1>
      <p className="text-lg">
        Connectez-vous pour accéder au tableau de bord de production.
      </p>
      <div className="space-y-4">
        <div>
          <h3 className="font-medium">Identifiants de test</h3>
          <p className="text-sm text-gray-600">
            Email: brasseur@test.fr\nMot de passe: password123
          </p>
        </div>
        <div>
          <h3 className="font-medium">API Endpoints</h3>
          <p className="text-sm text-gray-600">
            <span className="font-mono">POST /api/v1/auth/login</span> - Connexion\n<span className="font-mono">GET /api/v1/customers</span> - Clients\n<span className="font-mono">POST /api/v1/containers</span> - Conteneurs
          </p>
        </div>
      </div>
    </div>
  );
}
