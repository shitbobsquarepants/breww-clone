'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Action, Kind, Stage, StageType, STAGE_TYPE_LABEL, UNIT_OF, stagesOf, uid, userId } from '@/lib/recipe';

const API = 'http://localhost:3001/api/v1';
const KIND_LABEL: Record<Kind, string> = { ingredient: 'Ingrédient', reading: 'Relevé', check: 'Contrôle', note: 'Note' };

export default function RecipeEditor() {
  const { id } = useParams<{ id: string }>();
  const [recipe, setRecipe] = useState<any>(null);
  const [stages, setStages] = useState<Stage[]>([]);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState('');
  const [stageId, setStageId] = useState('');
  const [f, setF] = useState<any>({ kind: 'ingredient', label: '', quantity: '', unit: 'kg', minute: '0', rtype: 'density', target: '', warn: '', tol: '', required: true });
  const [ns, setNs] = useState({ name: '', type: 'brewing' as StageType });

  const headers = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${sessionStorage.getItem('token')}` });

  useEffect(() => {
    if (!sessionStorage.getItem('token')) { window.location.href = '/login'; return; }
    fetch(`${API}/production/recipes/${id}`, { headers: headers() })
      .then((r) => r.json())
      .then((r) => { setRecipe(r); const s = stagesOf(r); setStages(s); setStageId(s[0]?.id ?? ''); })
      .catch(() => setMsg('API injoignable'));
  }, [id]);

  const num = (s: string) => (s.trim() === '' ? undefined : Number(s.replace(',', '.')));
  const update = (next: Stage[]) => { setStages(next); setDirty(true); };

  function addAction() {
    if (!f.label.trim() && f.kind !== 'reading') { setMsg('Texte requis'); return; }
    const a: Action = { id: uid(), kind: f.kind, label: f.label || (f.rtype === 'density' ? 'Densité' : f.rtype === 'ph' ? 'pH' : f.rtype === 'temperature' ? 'Température' : 'Relevé'), required: f.required };
    if (f.kind === 'ingredient') { a.quantity = num(f.quantity); a.unit = f.unit; a.minute = num(f.minute) ?? 0; if (!a.quantity) { setMsg('Quantité requise'); return; } }
    if (f.kind === 'reading') { a.rtype = f.rtype; a.unit = f.unit || UNIT_OF[f.rtype]; a.target = num(f.target); a.warn = num(f.warn); a.tol = num(f.tol); }
    setMsg('');
    update(stages.map((s) => (s.id === stageId ? { ...s, actions: [...s.actions, a] } : s)));
    setF({ ...f, label: '', quantity: '' });
  }

  const remove = (sid: string, aid: string) => update(stages.map((s) => (s.id === sid ? { ...s, actions: s.actions.filter((a) => a.id !== aid) } : s)));
  const toggleReq = (sid: string, aid: string) => update(stages.map((s) => (s.id === sid ? { ...s, actions: s.actions.map((a) => (a.id === aid ? { ...a, required: !a.required } : a)) } : s)));

  function addStage() {
    if (!ns.name.trim()) return;
    update([...stages, { id: uid(), name: ns.name, type: ns.type, actions: [] }]);
    setNs({ ...ns, name: '' });
  }

  async function save() {
    const ingredients = stages.flatMap((s) => s.actions.filter((a) => a.kind === 'ingredient').map((a) => ({
      materialId: a.id, materialName: a.label, quantity: a.quantity ?? 0, unit: a.unit ?? '', stage: s.name, timing: a.minute ?? 0,
    })));
    const res = await fetch(`${API}/production/recipes/${id}/versions`, {
      method: 'POST', headers: headers(),
      body: JSON.stringify({ name: recipe.name, description: recipe.description, ingredients, specifications: { ...(recipe.specifications || {}), stages }, createdBy: userId() }),
    });
    if (!res.ok) { setMsg(`Enregistrement impossible (${res.status})`); return; }
    setDirty(false); setMsg('Recette enregistrée (nouvelle version)');
    const r = await (await fetch(`${API}/production/recipes/${id}`, { headers: headers() })).json();
    setRecipe(r);
  }

  if (!recipe) return <main className="p-8">{msg || 'Chargement…'}</main>;

  const describe = (a: Action) =>
    a.kind === 'ingredient' ? `Ajouter ${a.quantity} ${a.unit} de ${a.label} (à ${a.minute} min)`
    : a.kind === 'reading' ? `Relevé : ${a.label}${a.target != null ? ` — cible ${a.target} ${a.unit ?? ''}${a.warn != null ? `, alerte ±${a.warn}` : ''}${a.tol != null ? `, hors spec ±${a.tol}` : ''}` : ''}`
    : a.label;

  return (
    <main className="p-8 text-denim max-w-4xl">
      <a href="/recipes" className="text-sm underline">← Recettes</a>
      <div className="flex items-center justify-between mt-2 mb-6">
        <div><h1 className="text-2xl font-bold">{recipe.name}</h1><p className="text-sm text-gray-500">Version {recipe.version}</p></div>
        <button onClick={save} disabled={!dirty} className={`rounded px-4 py-2 text-sm text-white ${dirty ? 'bg-denim' : 'bg-gray-300'}`}>Enregistrer</button>
      </div>
      {msg && <p className="text-sm mb-4 text-[#d08a14]">{msg}</p>}
      {dirty && <p className="text-xs text-[#d08a14] mb-2">Modifications non enregistrées</p>}

      {stages.map((s) => (
        <section key={s.id} className="bg-white rounded-xl shadow p-5 mb-4">
          <h2 className="font-semibold mb-1">{s.name} <span className="text-xs font-normal text-gray-400">{STAGE_TYPE_LABEL[s.type]}</span></h2>
          {s.actions.map((a) => (
            <div key={a.id} className="flex items-center justify-between border-b last:border-0 py-2 text-sm">
              <div><span className="text-xs text-gray-400 mr-2">{KIND_LABEL[a.kind]}</span>{describe(a)}</div>
              <div className="flex gap-3 text-xs">
                <button onClick={() => toggleReq(s.id, a.id)} className="underline">{a.required ? 'Obligatoire' : 'Optionnel'}</button>
                <button onClick={() => remove(s.id, a.id)} className="text-[#c0392b]">Supprimer</button>
              </div>
            </div>
          ))}
          {s.actions.length === 0 && <p className="text-sm text-gray-400">Aucune action.</p>}
        </section>
      ))}

      <section className="bg-white rounded-xl shadow p-5 mb-4">
        <h3 className="font-semibold mb-3">Ajouter une action</h3>
        <div className="grid grid-cols-4 gap-2 mb-2 text-sm">
          <select className="border rounded p-2" value={stageId} onChange={(e) => setStageId(e.target.value)}>{stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
          <select className="border rounded p-2" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{(Object.keys(KIND_LABEL) as Kind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select>
          <input className="border rounded p-2 col-span-2" placeholder={f.kind === 'ingredient' ? 'Ingrédient (ex. Malt Pilsner)' : f.kind === 'reading' ? 'Nom (optionnel)' : 'Texte'} value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} />
          {f.kind === 'ingredient' && (<>
            <input className="border rounded p-2" placeholder="Quantité" inputMode="decimal" value={f.quantity} onChange={(e) => setF({ ...f, quantity: e.target.value })} />
            <select className="border rounded p-2" value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })}>{['kg', 'g', 'L', 'mL'].map((u) => <option key={u}>{u}</option>)}</select>
            <input className="border rounded p-2" placeholder="Minute" inputMode="numeric" value={f.minute} onChange={(e) => setF({ ...f, minute: e.target.value })} />
          </>)}
          {f.kind === 'reading' && (<>
            <select className="border rounded p-2" value={f.rtype} onChange={(e) => setF({ ...f, rtype: e.target.value, unit: UNIT_OF[e.target.value] })}>
              <option value="density">Densité (SG)</option><option value="ph">pH</option><option value="temperature">Température</option><option value="custom">Autre</option>
            </select>
            <input className="border rounded p-2" placeholder="Cible" inputMode="decimal" value={f.target} onChange={(e) => setF({ ...f, target: e.target.value })} />
            <input className="border rounded p-2" placeholder="Alerte ±" inputMode="decimal" value={f.warn} onChange={(e) => setF({ ...f, warn: e.target.value })} />
            <input className="border rounded p-2" placeholder="Hors spec ±" inputMode="decimal" value={f.tol} onChange={(e) => setF({ ...f, tol: e.target.value })} />
          </>)}
        </div>
        <label className="text-sm mr-4"><input type="checkbox" checked={f.required} onChange={(e) => setF({ ...f, required: e.target.checked })} /> Obligatoire</label>
        <button onClick={addAction} className="bg-denim text-white rounded px-3 py-2 text-sm">Ajouter</button>
      </section>

      <section className="bg-white rounded-xl shadow p-5">
        <h3 className="font-semibold mb-3">Ajouter une étape</h3>
        <div className="flex gap-2 text-sm">
          <input className="border rounded p-2 flex-1" placeholder="Nom (ex. Whirlpool)" value={ns.name} onChange={(e) => setNs({ ...ns, name: e.target.value })} />
          <select className="border rounded p-2" value={ns.type} onChange={(e) => setNs({ ...ns, type: e.target.value as StageType })}>
            {(Object.keys(STAGE_TYPE_LABEL) as StageType[]).map((t) => <option key={t} value={t}>{STAGE_TYPE_LABEL[t]}</option>)}
          </select>
          <button onClick={addStage} className="bg-denim text-white rounded px-3 py-2">Ajouter</button>
        </div>
      </section>
    </main>
  );
}
