'use client';
import { useState } from 'react';

const API = 'http://localhost:3001/api/v1';

export default function LoginPage() {
  const [email, setEmail] = useState('owner@test.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function submit() {
    setError('');
    try {
      const res = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) throw new Error('Identifiants invalides');
      const data = await res.json();
      sessionStorage.setItem('token', data.accessToken);
      window.location.href = '/dashboard';
    } catch (e: any) {
      setError(e.message);
    }
  }

  return (
    <main style={{ maxWidth: 360, margin: '80px auto' }}>
      <h1>Connexion</h1>
      <input style={{ display: 'block', width: '100%', marginBottom: 8 }} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
      <input style={{ display: 'block', width: '100%', marginBottom: 8 }} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mot de passe" />
      <button onClick={submit}>Se connecter</button>
      {error && <p style={{ color: 'crimson' }}>{error}</p>}
    </main>
  );
}
