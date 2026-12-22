import React, { useEffect, useState } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import { MenuLateral } from "../components/Menu";
import { API_BASE_URL } from "../config/api";

type Exame = {
  id_exame: number;
  tipo_exame: string;
  resultado: string;
  data_exame: string;
};

type Medico = {
  nome: string;
  especialidade: string;
};

type Consulta = {
  id_consulta: number;
  data_consulta: string;
  motivo?: string;
  diagnostico?: string;
  receita?: string; // pode ser URL do anexo
  medico: Medico;
  exames?: Exame[];
};

export default function ConsultaDetalhe() {
  const { id, consultaId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [consulta, setConsulta] = useState<Consulta | null>(
    (location.state as any)?.consulta || null
  );
  const [usuarioNome, setUsuarioNome] = useState<string>("Usuário");
  const [tipoUsuario, setTipoUsuario] = useState<string>("");
  
  useEffect(() => {
    const authStr = localStorage.getItem("auth");
    if (authStr) {
      try {
        const auth = JSON.parse(authStr);
        if (auth.username) setUsuarioNome(auth.username.toUpperCase());
        if (auth.tipo) setTipoUsuario(auth.tipo);
      } catch (e) {
        console.error("Erro ao ler auth:", e);
      }
    }
  }, []);
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    const fetchConsulta = async () => {
      if (consulta) return; // já veio via state
      if (!consultaId) return;

      setCarregando(true);
      try {
        const token = localStorage.getItem("token");
        const resp = await fetch(`${API_BASE_URL}/pacientes/${id}/historico/${consultaId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (!resp.ok) throw new Error("Erro ao buscar detalhes da consulta");

        const data = await resp.json();
        setConsulta(data);
      } catch (e) {
        console.error(e);
      } finally {
        setCarregando(false);
      }
    };

    fetchConsulta();
  }, [id, consultaId, consulta]);

  return (
    <div className="flex min-h-screen bg-gray-50">
      <MenuLateral />

      <main className="flex-1 sm:ml-64 p-8">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-semibold text-slate-700">Detalhes Da Consulta</h1>

            <div className="flex items-center gap-4">
              <div className="text-right hidden md:block">
                <div className="text-sm text-slate-700">{usuarioNome}</div>
                <div className="text-xs text-slate-500">{tipoUsuario}</div>
              </div>

              <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center">
                <span className="text-gray-600 font-semibold text-lg">
                  {usuarioNome.charAt(0).toUpperCase()}
                </span>
              </div>

              <div>
                <button onClick={() => navigate(-1)} className="px-3 py-2 border border-gray-300 rounded-md bg-white text-sm hover:bg-gray-50">Voltar</button>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            {carregando && <div>Carregando...</div>}

            {!carregando && !consulta && (
              <div className="text-center text-gray-500">Sem dados da consulta.</div>
            )}

            {!carregando && consulta && (
              <div>
                <div className="mb-4">
                  <div className="text-sm text-gray-500">Data</div>
                  <div className="text-slate-800 font-medium">{new Date(consulta.data_consulta).toLocaleDateString('pt-BR')}</div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm text-gray-500">Doutor</div>
                    <div className="text-slate-800">Dr. {consulta.medico.nome}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">Especialização</div>
                    <div className="text-slate-800">{consulta.medico.especialidade}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">Diagnóstico</div>
                    <div className="text-slate-800">{consulta.diagnostico || '-'}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">Conduta / Motivo</div>
                    <div className="text-slate-800">{consulta.motivo || '-'}</div>
                  </div>
                </div>

                {consulta.receita && (
                  <div className="mt-6">
                    <div className="text-sm text-gray-500 font-medium">Anexos / Documento</div>
                    <div className="mt-2 bg-gray-900 text-teal-300 p-3 rounded">
                      <div className="flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7l10 10M7 17L17 7" />
                        </svg>
                        <a href={consulta.receita} target="_blank" rel="noreferrer" className="text-sm">Receita: {consulta.receita}</a>
                      </div>
                    </div>
                  </div>
                )}

                {consulta.exames && consulta.exames.length > 0 && (
                  <div className="mt-6">
                    <div className="text-sm text-gray-500 font-medium">Exames solicitados</div>
                    <ul className="mt-2 space-y-1">
                      {consulta.exames.map((ex) => (
                        <li key={ex.id_exame} className="text-sm text-slate-800">• {ex.tipo_exame}: {ex.resultado} <span className="text-gray-500">({new Date(ex.data_exame).toLocaleDateString('pt-BR')})</span></li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex items-center gap-3 justify-end mt-6">
                  <button className="px-4 py-2 bg-teal-500 text-white rounded hover:bg-teal-600">Imprimir / Exportar PDF</button>
                  <button className="px-4 py-2 bg-gray-100 rounded hover:bg-gray-200" onClick={() => console.log('Editar')}>Editar</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

                      
