import { useState } from "react";

export default function LoginPage() {
  const [tenantId, setTenantId] = useState<string>("");
  
  const handleLogin = () => {
    if (tenantId.trim()) {
      localStorage.setItem("tenantId", tenantId);
      window.location.href = "/dashboard";
    }
  };
  
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-8">
      <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full">
        <h2 className="text-2xl font-bold mb-6">Connexion Brwery ERP</h2>
        <div className="space-y-4">
          <label className="block text-gray-700 text-sm font-bold mb-2">
            Identifiant tenant
          </label>
          <input
            id="tenantId"
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight"
            type="text"
            value={tenantId}
            onChange={(e) => setTenantId(e.target.value)}
          />
          <button
            onClick={handleLogin}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded"
          >
            Se connecter
          </button>
        </div>
        <p className="text-center text-sm text-gray-500 mt-6">
          Utilisez un tenant ID valide pour accéder au tableau de bord
        </p>
      </div>
    </div>
  );
}
