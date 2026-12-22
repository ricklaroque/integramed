import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FaTimes } from 'react-icons/fa';
import MenuAdmin from '../../components/MenuAdmin';
import { API_BASE_URL } from '../../config/api';

export default function AdminUserDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [item, setItem] = useState<any>(null);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);

    async function load() {
      try {
        let res = await fetch(`${API_BASE_URL}/usuarios/${id}`);
        if (res.ok) {
          const data = await res.json();
          setItem({ ...data, __source: 'USUARIO' });
          return;
        }

        res = await fetch(`${API_BASE_URL}/medicos/${id}`);
        if (res.ok) {
          const data = await res.json();
          setItem({ ...data, __source: 'MEDICO' });
          return;
        }

        const [medicosRes, usuariosRes] = await Promise.all([
          fetch(`${API_BASE_URL}/medicos`).then((r) => r.json()).catch(() => []),
          fetch(`${API_BASE_URL}/login`).then((r) => r.json()).catch(() => []),
        ]);

        const foundMed = Array.isArray(medicosRes) ? medicosRes.find((m: any) => String(m.id_medico) === String(id)) : null;
        if (foundMed) {
          setItem({ ...foundMed, __source: 'MEDICO' });
          return;
        }

        const foundUser = Array.isArray(usuariosRes) ? usuariosRes.find((u: any) => String(u.id_usuario) === String(id)) : null;
        if (foundUser) {
          setItem({ ...foundUser, __source: 'USUARIO' });
          return;
        }

        setError('Usuário não encontrado');
      } catch (err) {
        console.error(err);
        setError('Erro ao carregar dados');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [id]);

  async function handleSave() {
    if (!item) return;
    try {
      let ok = false;
      if (item.__source === 'MEDICO') {
        const res = await fetch(`${API_BASE_URL}/medicos/${item.id_medico}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item),
        });
        ok = res.ok;
      } else {
        const res = await fetch(`${API_BASE_URL}/usuarios/${item.id_usuario}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item),
        });
        ok = res.ok;
      }

      if (!ok) {
        alert('Backend não respondeu com sucesso — alteração aplicada localmente apenas.');
      } else {
        alert('Dados salvos com sucesso.');
      }
    } catch (err) {
      console.error(err);
      alert('Erro ao contatar backend — alteração aplicada localmente.');
    }

    setIsEditing(false);
  }

  async function handleDelete() {
    if (!item) return;
    if (!confirm('Deseja realmente excluir este usuário?')) return;

    try {
      let ok = false;
      if (item.__source === 'MEDICO') {
        const res = await fetch(`${API_BASE_URL}/medicos/${item.id_medico}`, { method: 'DELETE' });
        ok = res.ok;
      } else {
        const res = await fetch(`${API_BASE_URL}/usuarios/${item.id_usuario}`, { method: 'DELETE' });
        ok = res.ok;
      }

      if (!ok) {
        alert('Backend não respondeu com sucesso — remoção aplicada localmente apenas.');
      } else {
        alert('Usuário excluído com sucesso.');
      }
    } catch (err) {
      console.error(err);
      alert('Erro ao contatar backend — remoção aplicada localmente.');
    }

    navigate('/admin');
  }

  if (loading) return (
    <div className="flex min-h-screen bg-gray-50">
      <MenuAdmin />
      <main className="flex-1 ml-64 p-8 pt-6">
        <div className="max-w-4xl mx-auto">Carregando...</div>
      </main>
    </div>
  );

  if (error) return (
    <div className="flex min-h-screen bg-gray-50">
      <MenuAdmin />
      <main className="flex-1 ml-64 p-8 pt-6">
        <div className="max-w-4xl mx-auto text-red-600">{error}</div>
      </main>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-gray-50">
      <MenuAdmin />

      <main className="flex-1 ml-64 p-8 pt-6">
        <div className="max-w-4xl mx-auto">
          <div className="mb-4 flex items-center justify-between">
            <h1 className="text-2xl font-semibold">Dados Pessoais</h1>
            <div>
              <button onClick={() => navigate('/admin')} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md">Voltar</button>
            </div>
          </div>

          <div className="bg-white border rounded-md p-6 shadow-sm">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-20 h-20 rounded-full overflow-hidden border">
                <img src={item?.foto || '/Profissional-TI.png'} alt="avatar" className="w-full h-full object-cover" />
              </div>
              <div>
                <div className="text-lg font-medium">{item?.nome ?? item?.username}</div>
                <div className="text-sm text-gray-500">{item?.email ?? ''}</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="text-xs text-gray-600">Nome</label>
                <input value={item?.nome ?? item?.username ?? ''} onChange={(e) => setItem((s:any) => ({ ...s, nome: e.target.value }))} disabled={!isEditing} className="w-full mt-1 px-3 py-2 border rounded-md" />
              </div>

              <div>
                <label className="text-xs text-gray-600">Data de Nascimento</label>
                <input value={item?.data_nascimento ?? ''} onChange={(e) => setItem((s:any) => ({ ...s, data_nascimento: e.target.value }))} disabled={!isEditing} className="w-full mt-1 px-3 py-2 border rounded-md" />
              </div>

              <div>
                <label className="text-xs text-gray-600">Gênero</label>
                <input value={item?.genero ?? ''} onChange={(e) => setItem((s:any) => ({ ...s, genero: e.target.value }))} disabled={!isEditing} className="w-full mt-1 px-3 py-2 border rounded-md" />
              </div>

              <div>
                <label className="text-xs text-gray-600">CPF</label>
                <input value={item?.cpf ?? ''} onChange={(e) => setItem((s:any) => ({ ...s, cpf: e.target.value }))} disabled={!isEditing} className="w-full mt-1 px-3 py-2 border rounded-md" />
              </div>

              <div>
                <label className="text-xs text-gray-600">E-mail</label>
                <input value={item?.email ?? ''} onChange={(e) => setItem((s:any) => ({ ...s, email: e.target.value }))} disabled={!isEditing} className="w-full mt-1 px-3 py-2 border rounded-md" />
              </div>

              <div>
                <label className="text-xs text-gray-600">Telefone</label>
                <input value={item?.contato ?? item?.telefone ?? ''} onChange={(e) => setItem((s:any) => ({ ...s, contato: e.target.value, telefone: e.target.value }))} disabled={!isEditing} className="w-full mt-1 px-3 py-2 border rounded-md" />
              </div>

              <div className="col-span-3">
                <label className="text-xs text-gray-600">Endereço</label>
                <input value={item?.endereco ?? ''} onChange={(e) => setItem((s:any) => ({ ...s, endereco: e.target.value }))} disabled={!isEditing} className="w-full mt-1 px-3 py-2 border rounded-md" />
              </div>
            </div>

            {/* Action buttons positioned like the mockup: delete (left small) and edit/save (right wide) */}
            <div className="mt-6 flex items-center justify-end gap-4">
              <button onClick={handleDelete} aria-label="Excluir usuário" className="flex items-center gap-3 px-4 py-2 bg-gray-100 border border-gray-200 rounded-lg shadow-sm">
                <span className="flex items-center justify-center w-7 h-7 rounded-full bg-white border-2 border-gray-800 text-gray-800">
                  <FaTimes />
                </span>
                <span className="text-sm text-red-500 font-medium">Excluir</span>
              </button>

              {!isEditing ? (
                <button onClick={() => setIsEditing(true)} className="px-6 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-md shadow" style={{ minWidth: 140 }}>Editar</button>
              ) : (
                <button onClick={handleSave} className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md shadow" style={{ minWidth: 140 }}>Salvar</button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
