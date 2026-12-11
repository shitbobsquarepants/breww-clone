'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth/auth-context';
import { API } from '@/lib/api';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      window.location.href = '/login';
    }
  }, [user]);

  async function updatePassword(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const res = await fetch(`${API}/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionStorage.getItem('token')}`,
        },
        body: JSON.stringify({ currentPassword: password, newPassword }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Échec du changement de mot de passe');
      }
      setMessage('Mot de passe modifié avec succès');
      setPassword('');
      setNewPassword('');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  if (!user) return null;

  return (
    <main style={{ maxWidth: 500, margin: '40px auto', fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ margin: 0 }}>Mon profil</h1>
        <Link href="/production" style={{ color: '#16b364', textDecoration: 'none' }}>&larry; Retour à la production</Link>
      </div>

      <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 24, marginBottom: 24 }}>
        <h2 style={{ marginTop: 0, fontSize: 16, color: '#334155' }}>Informations du compte</h2>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <tr>
            <td style={{ padding: '8px 0', color: '#64748b', width: 120 }}>Email</td>
            <td style={{ padding: '8px 0', fontWeight: 500 }}>{user.email}</td>
          </tr>
          <tr>
            <td style={{ padding: '8px 0', color: '#64748b' }}>Rôle</td>
            <td style={{ padding: '8px 0', fontWeight: 500 }}>{user.role}</td>
          </tr>
          <tr>
            <td style={{ padding: '8px 0', color: '#64748b' }}>ID utilisateur</td>
            <td style={{ padding: '8px 0', fontWeight: 500, fontFamily: 'monospace', fontSize: 12 }}>{user.id}</td>
          </tr>
          <tr>
            <td style={{ padding: '8px 0', color: '#64748b' }}>ID locataire</td>
            <td style={{ padding: '8px 0', fontWeight: 500, fontFamily: 'monospace', fontSize: 12 }}>{user.tenantId}</td>
          </tr>
          <tr>
            <td style={{ padding: '8px 0', color: '#64748b' }}>2FA activée</td>
            <td style={{ padding: '8px 0', fontWeight: 500 }}>{user.twoFactorEnabled ? 'Oui' : 'Non'}</td>
          </tr>
        </table>
      </div>

      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 24 }}>
        <h2 style={{ marginTop: 0, fontSize: 16, color: '#334155' }}>Changer le mot de passe</h2>
        <form onSubmit={updatePassword} style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 300 }}>
          <label style={{ fontSize: 13, color: '#475569' }}>Mot de passe actuel</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 4, fontSize: 14 }}
            required
          />
          <label style={{ fontSize: 13, color: '#475569' }}>Nouveau mot de passe</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 4, fontSize: 14 }}
            required
          />
          <button
            type="submit"
            disabled={loading}
            style={{ padding: 10, background: '#16b364', color: 'white', border: 'none', borderRadius: 4, cursor: 'pointer', fontWeight: 500 }}
          >
            {loading ? 'Enregistrement…' : 'Modifier le mot de passe'}
          </button>
        </form>
      </div>

      {message && <p style={{ color: '#15803d', marginTop: 16, fontSize: 14 }}>{message}</p>}
      {error && <p style={{ color: '#dc2626', marginTop: 16, fontSize: 14 }}>{error}</p>}
    </main>
  );
}