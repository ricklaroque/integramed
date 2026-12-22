import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MenuAdmin from '../../components/MenuAdmin';
import { API_BASE_URL } from '../../config/api';

export default function AdminUserCreate() {
  const [searchParams] = useSearchParams();
  const tipoParam = (searchParams.get('tipo') || 'MEDICO').toUpperCase();
  const navigate = useNavigate();

  const [nome, setNome] = useState('');
  const [crm, setCrm] = useState('');
  const [especialidade, setEspecialidade] = useState('');
  const [contato, setContato] = useState('');
  const [hospitalId, setHospitalId] = useState<string | null>(null);
  const [hospitais, setHospitais] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (tipoParam === 'MEDICO') {
      fetch(`${API_BASE_URL}/hospitais`).then((r) => r.json()).then((data) => setHospitais(Array.isArray(data) ? data : [])).catch(() => setHospitais([]));
    }
  }, [tipoParam]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (tipoParam === 'MEDICO') {
        const body = { nome, crm, especialidade, contato, hospital_id: hospitalId };
        const res = await fetch(`${API_BASE_URL}/medicos`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          alert('Erro ao criar médico: ' + (err?.error || res.statusText));
        } else {
          alert('Médico criado com sucesso');
          navigate('/admin');
        }
      } else {
        const body = { username: nome, tipo: tipoParam };
        const res = await fetch(`${API_BASE_URL}/usuarios`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          alert('Backend não suportou criação de usuários: ' + (err?.error || res.statusText) + '\nVocê pode criar o usuário manualmente no backend.');
        } else {
          alert('Usuário criado com sucesso');
          navigate('/admin');
        }
      }
    } catch (err) {
      console.error(err);
      alert('Erro de rede ao tentar criar usuário');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <MenuAdmin />
      <main className="flex-1 ml-64 p-8 pt-6">
        <div className="max-w-4xl mx-auto">
          <div className="mb-4 flex items-center justify-between">
            <h1 className="text-2xl font-semibold">{tipoParam === 'MEDICO' ? 'Cadastro de Médico' : tipoParam === 'RECEPCIONISTA' ? 'Cadastro de Recepcionista' : 'Cadastro de Administrador'}</h1>
            <div>
              <button onClick={() => navigate('/admin')} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md">Voltar</button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="bg-white border rounded-md p-6 shadow-sm">
            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-3">
                <label className="text-xs text-gray-600">Nome</label>
                <input value={nome} onChange={(e) => setNome(e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-md" />
              </div>

              {tipoParam === 'MEDICO' && (
                <>
                  <div>
                    <label className="text-xs text-gray-600">Data de Nascimento</label>
                    <input className="w-full mt-1 px-3 py-2 border rounded-md" />
                  </div>
                  <div>
                    <label className="text-xs text-gray-600">Sexo</label>
                    <select className="w-full mt-1 px-3 py-2 border rounded-md">
                      <option>Selecionar</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-gray-600">CRM</label>
                    <input value={crm} onChange={(e) => setCrm(e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-md" />
                  </div>

                  <div>
                    <label className="text-xs text-gray-600">Especialidade</label>
                    <input value={especialidade} onChange={(e) => setEspecialidade(e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-md" />
                  </div>

                  <div>
                    <label className="text-xs text-gray-600">Contato</label>
                    <input value={contato} onChange={(e) => setContato(e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-md" />
                  </div>

                  <div>
                    <label className="text-xs text-gray-600">Hospital</label>
                    <select value={hospitalId ?? ''} onChange={(e) => setHospitalId(e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-md">
                      <option value="">Selecionar</option>
                      {hospitais.map((h) => (
                        <option key={h.id_hospital} value={h.id_hospital}>{h.nome}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {tipoParam !== 'MEDICO' && (
                <>
                  <div>
                    <label className="text-xs text-gray-600">Username</label>
                    <input value={nome} onChange={(e) => setNome(e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-md" />
                  </div>
                  <div>
                    <label className="text-xs text-gray-600">Telefone</label>
                    <input className="w-full mt-1 px-3 py-2 border rounded-md" />
                  </div>
                  <div>
                    <label className="text-xs text-gray-600">E-mail</label>
                    <input className="w-full mt-1 px-3 py-2 border rounded-md" />
                  </div>
                </>
              )}

            </div>

            <div className="mt-6 flex items-center justify-end gap-4">
              <button type="button" onClick={() => navigate('/admin')} className="flex items-center gap-3 px-4 py-2 bg-gray-100 border border-gray-200 rounded-lg shadow-sm">
                <span className="flex items-center justify-center w-7 h-7 rounded-full bg-white border-2 border-gray-800 text-gray-800">X</span>
                <span className="text-sm text-red-500 font-medium">Cancelar</span>
              </button>
              <button disabled={loading} className="px-6 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-md shadow">Salvar</button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
