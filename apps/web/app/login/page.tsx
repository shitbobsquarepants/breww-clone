'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth/auth-context';

export default function LoginPage() {
  const [email, setEmail] = useState('brasseur@test.fr');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (e: any) {
      setError(e.message);
      setLoading(false);
    }
  }

  return (
    <main style={{ maxWidth: 360, margin: '80px auto', fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ marginBottom: 24 }}>Connexion</h1>
      <form onSubmit={submit}>
        <label style={{ display: 'block', marginBottom: 6, fontSize: 14 }}>Email</label>
        <input
          style={{ display: 'block', width: '100%', padding: 8, marginBottom: 16, border: '1px solid #ccc', borderRadius: 4 }}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          required
        />
        <label style={{ display: 'block', marginBottom: 6, fontSize: 14 }}>Mot de passe</label>
        <input
          style={{ display: 'block', width: '100%', padding: 8, marginBottom: 16, border: '1px solid #ccc', borderRadius: 4 }}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Mot de passe"
          required
        />
        <button
          type="submit"
          disabled={loading}
          style={{ width: '100%', padding: 10, background: '#16b364', color: 'white', border: 'none', borderRadius: 4, cursor: 'pointer' }}
        >
          {loading ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>
      {error && <p style={{ color: 'crimson', marginTop: 16 }}>{error}</p>}
      <p style={{ marginTop: 24, fontSize: 14, textAlign: 'center' }}>
        Pas de compte ? <Link href="/register" style={{ color: '#16b364', textDecoration: 'none' }}>Créer un compte</Link>
      </p>
    </main>
  );
}
