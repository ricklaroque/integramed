import React, { useEffect, useState } from "react";
import { useNavigate } from 'react-router-dom';
import MenuAdmin from "../../components/MenuAdmin";
import { API_BASE_URL } from "../../config/api";
import { FaUserPlus, FaSearch } from "react-icons/fa";

type Medico = {
  id_medico: number;
  nome: string;
  contato?: string | null;
  crm?: string | null;
  especialidade?: string | null;
  hospital?: any;
};

type Usuario = {
  id_usuario: number;
  username: string;
  tipo: string;
};

export default function AdminHome() {
  const [loggedUser, setLoggedUser] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"MEDICOS" | "RECEP" | "ADMIN">("MEDICOS");
  const [medicos, setMedicos] = useState<Medico[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);

    Promise.all([
      fetch(`${API_BASE_URL}/medicos`).then((r) => r.json()),
      fetch(`${API_BASE_URL}/login`).then((r) => r.json()),
    ])
      .then(([medicosData, usuariosData]) => {
        setMedicos(Array.isArray(medicosData) ? medicosData : []);
        setUsuarios(Array.isArray(usuariosData) ? usuariosData : []);
      })
      .catch((err) => {
        console.error(err);
        setError("Erro ao carregar dados do servidor");
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    try {
      const u = localStorage.getItem("usuario");
      if (u) {
        const parsed = JSON.parse(u);
        setLoggedUser(parsed.username || parsed?.name || "");
      } else {
        setLoggedUser("");
      }
    } catch (err) {
      setLoggedUser("");
    }
  }, []);

  const filteredMedicos = medicos.filter((m) => m.nome.toLowerCase().includes(search.toLowerCase()));

  const filteredUsuarios = usuarios.filter((u) =>
    u.username.toLowerCase().includes(search.toLowerCase())
  );

  const recepcionistas = filteredUsuarios.filter((u) => u.tipo === "RECEPCIONISTA");
  const administradores = filteredUsuarios.filter((u) => u.tipo === "ADMIN");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalItem, setModalItem] = useState<any>(null);
  const [isEditing, setIsEditing] = useState(false);

  const navigate = useNavigate();

  function openModal(item: any, type: string) {
    // Keep for fallback, but prefer route navigation
    setModalItem({ ...item, __type: type });
    setIsEditing(false);
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setModalItem(null);
    setIsEditing(false);
  }

  async function handleSave() {
    if (!modalItem) return;

    const type = modalItem.__type;

    // Try to call backend if endpoints exist. If not, fallback to local update.
    try {
      let ok = false;
      if (type === 'MEDICO') {
        const res = await fetch(`${API_BASE_URL}/medicos/${modalItem.id_medico}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(modalItem),
        });
        ok = res.ok;
      } else {
        // try users route (may not exist)
        const res = await fetch(`${API_BASE_URL}/usuarios/${modalItem.id_usuario}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(modalItem),
        });
        ok = res.ok;
      }

      if (!ok) {
        // fallback: update local state only
        if (type === 'MEDICO') {
          setMedicos((prev) => prev.map((m) => (m.id_medico === modalItem.id_medico ? modalItem : m)));
        } else {
          setUsuarios((prev) => prev.map((u) => (u.id_usuario === modalItem.id_usuario ? modalItem : u)));
        }
        alert('Salvar: backend não respondeu com sucesso — atualização aplicada localmente apenas (verifique endpoints).');
      } else {
        alert('Dados salvos com sucesso.');
      }
    } catch (err) {
      console.error(err);
      if (modalItem.__type === 'MEDICO') {
        setMedicos((prev) => prev.map((m) => (m.id_medico === modalItem.id_medico ? modalItem : m)));
      } else {
        setUsuarios((prev) => prev.map((u) => (u.id_usuario === modalItem.id_usuario ? modalItem : u)));
      }
      alert('Erro ao contatar backend — alterações aplicadas apenas localmente.');
    }

    setIsEditing(false);
    closeModal();
  }

  async function handleDelete() {
    if (!modalItem) return;
    const confirmed = confirm('Deseja realmente excluir este usuário do sistema?');
    if (!confirmed) return;

    try {
      let ok = false;
      if (modalItem.__type === 'MEDICO') {
        const res = await fetch(`${API_BASE_URL}/medicos/${modalItem.id_medico}`, { method: 'DELETE' });
        ok = res.ok;
      } else {
        const res = await fetch(`${API_BASE_URL}/usuarios/${modalItem.id_usuario}`, { method: 'DELETE' });
        ok = res.ok;
      }

      if (!ok) {
        // fallback local removal
        if (modalItem.__type === 'MEDICO') setMedicos((p) => p.filter((m) => m.id_medico !== modalItem.id_medico));
        else setUsuarios((p) => p.filter((u) => u.id_usuario !== modalItem.id_usuario));
        alert('Exclusão: backend não respondeu com sucesso — remoção aplicada localmente apenas (verifique endpoints).');
      } else {
        alert('Usuário excluído com sucesso.');
      }
    } catch (err) {
      console.error(err);
      if (modalItem.__type === 'MEDICO') setMedicos((p) => p.filter((m) => m.id_medico !== modalItem.id_medico));
      else setUsuarios((p) => p.filter((u) => u.id_usuario !== modalItem.id_usuario));
      alert('Erro ao contatar backend — exclusão aplicada apenas localmente.');
    }

    closeModal();
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <MenuAdmin />

      <main className="flex-1 ml-64 p-8 pt-6">
        <div className="w-full border-b border-gray-200 pb-4 mb-6">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <div />
            <div className="flex items-center gap-3">
              <span className="text-sm text-slate-700">{loggedUser || 'Administrador'}</span>
              <div className="w-8 h-8 rounded-full overflow-hidden border">
                <img src="/Profissional-TI.png" alt="user" className="w-full h-full object-cover" onError={(e) => {(e.target as HTMLImageElement).src = '/medicos.png'}} />
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto mt-0">
          <div className="mb-2">
            <h1 className="text-4xl font-semibold text-slate-800">Home do Administrador <span className="text-gray-400 font-normal">Gerenciamento de Usuários</span></h1>
          </div>

          <div className="bg-white rounded-md border p-4 mb-6 shadow-sm">
            <div className="flex items-center gap-4 mb-4">
              <div className="flex items-center bg-teal-50 rounded-md overflow-hidden">
                <button onClick={() => setActiveTab("MEDICOS")} className={`px-5 py-2 ${activeTab === 'MEDICOS' ? 'bg-teal-600 text-white' : 'bg-teal-50 text-gray-600'}`}>Médicos</button>
                <button onClick={() => setActiveTab("RECEP")} className={`px-5 py-2 ${activeTab === 'RECEP' ? 'bg-teal-600 text-white' : 'bg-teal-50 text-gray-600'}`}>Recepcionistas</button>
                <button onClick={() => setActiveTab("ADMIN")} className={`px-5 py-2 ${activeTab === 'ADMIN' ? 'bg-teal-600 text-white' : 'bg-teal-50 text-gray-600'}`}>Administradores</button>
              </div>

              <div className="flex-1 flex items-center justify-center">
                <div className="relative w-2/3">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"><FaSearch /></span>
                  <input placeholder="Buscar..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full h-10 pl-10 pr-4 border rounded-md shadow-sm text-sm bg-white" />
                </div>
              </div>

              <div className="flex-shrink-0">
                <button onClick={() => {
                    const tipo = activeTab === 'MEDICOS' ? 'MEDICO' : activeTab === 'RECEP' ? 'RECEPCIONISTA' : 'ADMIN';
                    navigate(`/admin/usuarios/novo?tipo=${tipo}`);
                  }}
                  className="flex items-center gap-2 bg-teal-600 text-white px-4 py-2 rounded-md shadow-md">
                  <FaUserPlus />
                  <span className="text-sm">Adicionar Usuário</span>
                </button>
              </div>
            </div>

            <div className="mt-2">
              <div className="grid grid-cols-12 bg-teal-600 text-white text-sm font-medium py-3 px-6 rounded-t-md">
                <div className="col-span-5">Nome</div>
                <div className="col-span-4">Contato</div>
                <div className="col-span-2">Data do Cadastro</div>
                <div className="col-span-1 text-right"> </div>
              </div>

              {loading && (
                <div className="p-6 text-center text-sm">Carregando...</div>
              )}

              {error && (
                <div className="p-6 text-center text-red-600">{error}</div>
              )}

              {!loading && !error && (
                <div>
                  {activeTab === "MEDICOS" && (
                    <div>
                      {filteredMedicos.length === 0 ? (
                        <div className="p-6 text-sm text-gray-500">Nenhum médico encontrado.</div>
                      ) : (
                        filteredMedicos.map((m, idx) => (
                          <div key={m.id_medico} className={`${idx % 2 === 0 ? 'bg-gray-100' : 'bg-white'} grid grid-cols-12 items-center py-4 px-4 border-b border-gray-200`}>
                            <div className="col-span-5 text-sm text-slate-800">{m.nome}</div>
                            <div className="col-span-4 text-sm text-gray-700">{m.contato || '—'}</div>
                            <div className="col-span-2 text-sm text-gray-700">—</div>
                            <div className="col-span-1 text-right">
                              <button onClick={() => navigate(`/admin/usuarios/${m.id_medico}`)} className="px-3 py-1 bg-teal-600 text-white rounded-md text-sm">Ver mais</button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {activeTab === "RECEP" && (
                    <div>
                      {recepcionistas.length === 0 ? (
                        <div className="p-6 text-sm text-gray-500">Nenhuma recepcionista encontrada.</div>
                      ) : (
                        recepcionistas.map((u, idx) => (
                          <div key={u.id_usuario} className={`${idx % 2 === 0 ? 'bg-gray-100' : 'bg-white'} grid grid-cols-12 items-center py-4 px-4 border-b border-gray-200`}>
                            <div className="col-span-5 text-sm text-slate-800">{u.username}</div>
                            <div className="col-span-4 text-sm text-gray-700">—</div>
                            <div className="col-span-2 text-sm text-gray-700">—</div>
                            <div className="col-span-1 text-right">
                              <button onClick={() => navigate(`/admin/usuarios/${u.id_usuario}`)} className="px-3 py-1 bg-teal-600 text-white rounded-md text-sm">Ver mais</button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {activeTab === "ADMIN" && (
                    <div>
                      {administradores.length === 0 ? (
                        <div className="p-6 text-sm text-gray-500">Nenhum administrador encontrado.</div>
                      ) : (
                        administradores.map((u, idx) => (
                          <div key={u.id_usuario} className={`${idx % 2 === 0 ? 'bg-gray-100' : 'bg-white'} grid grid-cols-12 items-center py-4 px-4 border-b border-gray-200`}>
                            <div className="col-span-5 text-sm text-slate-800">{u.username}</div>
                            <div className="col-span-4 text-sm text-gray-700">—</div>
                            <div className="col-span-2 text-sm text-gray-700">—</div>
                            <div className="col-span-1 text-right">
                              <button onClick={() => navigate(`/admin/usuarios/${u.id_usuario}`)} className="px-3 py-1 bg-teal-600 text-white rounded-md text-sm">Ver mais</button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="text-xs text-gray-500 mt-2">Observação: os dados são carregados diretamente da API. Alguns campos (ex.: data de cadastro, contato de usuários) podem não existir no modelo atual; são exibidos como '—' quando ausentes.</div>
        </div>

        {modalOpen && modalItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/40" onClick={closeModal} />
            <div className="relative w-full max-w-2xl bg-white rounded-md shadow-lg p-6 z-10">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-xl font-semibold text-slate-800">Detalhes do {modalItem.__type === 'MEDICO' ? 'Médico' : modalItem.__type === 'RECEP' ? 'Recepcionista' : 'Administrador'}</h2>
                  <div className="text-sm text-gray-500">ID: {modalItem.id_medico ?? modalItem.id_usuario}</div>
                </div>
                <div className="flex gap-2">
                  {!isEditing && <button onClick={() => setIsEditing(true)} className="px-3 py-1 bg-yellow-400 text-white rounded-md">Editar</button>}
                  {isEditing && <button onClick={handleSave} className="px-3 py-1 bg-teal-600 text-white rounded-md">Salvar</button>}
                  <button onClick={handleDelete} className="px-3 py-1 bg-red-600 text-white rounded-md">Excluir</button>
                  <button onClick={closeModal} className="px-3 py-1 bg-gray-200 text-gray-700 rounded-md">Fechar</button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-gray-600">Nome</label>
                  <input value={modalItem.nome ?? modalItem.username ?? ''} onChange={(e) => setModalItem((s: any) => ({ ...s, nome: e.target.value, username: e.target.value }))} disabled={!isEditing} className="w-full mt-1 px-3 py-2 border rounded-md" />
                </div>

                <div>
                  <label className="text-xs text-gray-600">Contato</label>
                  <input value={modalItem.contato ?? ''} onChange={(e) => setModalItem((s: any) => ({ ...s, contato: e.target.value }))} disabled={!isEditing} className="w-full mt-1 px-3 py-2 border rounded-md" />
                </div>

                {modalItem.__type === 'MEDICO' && (
                  <>
                    <div>
                      <label className="text-xs text-gray-600">CRM</label>
                      <input value={modalItem.crm ?? ''} onChange={(e) => setModalItem((s: any) => ({ ...s, crm: e.target.value }))} disabled={!isEditing} className="w-full mt-1 px-3 py-2 border rounded-md" />
                    </div>

                    <div>
                      <label className="text-xs text-gray-600">Especialidade</label>
                      <input value={modalItem.especialidade ?? ''} onChange={(e) => setModalItem((s: any) => ({ ...s, especialidade: e.target.value }))} disabled={!isEditing} className="w-full mt-1 px-3 py-2 border rounded-md" />
                    </div>
                  </>
                )}

                {modalItem.__type !== 'MEDICO' && (
                  <div>
                    <label className="text-xs text-gray-600">Tipo</label>
                    <input value={modalItem.tipo ?? ''} onChange={(e) => setModalItem((s: any) => ({ ...s, tipo: e.target.value }))} disabled={!isEditing} className="w-full mt-1 px-3 py-2 border rounded-md" />
                  </div>
                )}

                <div>
                  <label className="text-xs text-gray-600">Observações</label>
                  <textarea value={modalItem.observacao ?? ''} onChange={(e) => setModalItem((s: any) => ({ ...s, observacao: e.target.value }))} disabled={!isEditing} className="w-full mt-1 px-3 py-2 border rounded-md h-24" />
                </div>
              </div>

              <div className="text-sm text-gray-500 mt-3">Nota: Edição e exclusão tentam chamar endpoints REST (PUT/DELETE). Se os endpoints não existirem no backend, as alterações serão aplicadas localmente apenas para fins de desenvolvimento.</div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
