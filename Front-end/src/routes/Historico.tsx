import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { MenuLateral } from "../components/Menu";
import { API_BASE_URL } from '../config/api';
import { IoPersonOutline } from "react-icons/io5";
import { MdBloodtype } from "react-icons/md";
import { FaPrescriptionBottleAlt, FaStethoscope } from "react-icons/fa";

type HistoricoItem = {
  id_consulta: number;
  data_consulta: string;
  motivo: string;
  diagnostico: string;
  receita: string;
  medico: {
    nome: string;
    especialidade: string;
  };
  exames?: Array<{
    id_exame: number;
    tipo_exame: string;
    resultado: string;
    data_exame: string;
  }>;
};

type Paciente = {
  id_paciente: number;
  nome: string;
  data_nasc: string;
  cpf: string;
  telefone: string;
  email: string;
  genero: string;
};

export default function Historico() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [usuarioNome, setUsuarioNome] = useState("Usuário");
  const [tipoUsuario, setTipoUsuario] = useState("");
  const [paciente, setPaciente] = useState<Paciente | null>(null);
  const [historico, setHistorico] = useState<HistoricoItem[]>([]);
  const [abaSelecionada, setAbaSelecionada] = useState<string>("historico");
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    const authStr = localStorage.getItem("auth");
    if (authStr) {
      try {
        const auth = JSON.parse(authStr);
        setUsuarioNome((auth.username || "Usuário").toUpperCase());
        setTipoUsuario(auth.tipo || "");
      } catch (e) {
        console.error("Erro ao parsear auth:", e);
      }
    }

    // Buscar histórico do paciente
    if (id) {
      fetchHistorico()
    }
  }, [id]);

  const fetchHistorico = async () => {
    if (!id) return
    
    setCarregando(true)
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${API_BASE_URL}/pacientes/${id}/historico`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })

      if (!response.ok) {
        throw new Error('Erro ao buscar histórico')
      }

      const data = await response.json()
      setPaciente(data.paciente)
      setHistorico(data.historico)
    } catch (error) {
      console.error('Erro ao carregar histórico:', error)
    } finally {
      setCarregando(false)
    }
  }

  const calcularIdade = (dataNasc: string) => {
    const hoje = new Date()
    const nascimento = new Date(dataNasc)
    let idade = hoje.getFullYear() - nascimento.getFullYear()
    const mes = hoje.getMonth() - nascimento.getMonth()
    if (mes < 0 || (mes === 0 && hoje.getDate() < nascimento.getDate())) {
      idade--
    }
    return idade
  }

  const formatarData = (data: string) => {
    return new Date(data).toLocaleDateString('pt-BR')
  }

  const getTipoEvento = (item: HistoricoItem): string => {
    if (item.exames && item.exames.length > 0) return 'exame'
    if (item.receita) return 'prescricao'
    return 'consulta'
  }

  const getIcone = (tipo: string) => {
    switch (tipo) {
      case "consulta":
        return <IoPersonOutline className="text-teal-600 text-xl" />;
      case "exame":
        return <MdBloodtype className="text-red-600 text-xl" />;
      case "prescricao":
        return <FaPrescriptionBottleAlt className="text-blue-600 text-xl" />;
      case "internacao":
        return <FaStethoscope className="text-purple-600 text-xl" />;
      default:
        return <IoPersonOutline className="text-gray-600 text-xl" />;
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <MenuLateral />

      <main className="flex-1 sm:ml-64 p-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-semibold text-slate-700">Histórico</h1>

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
            </div>
          </div>

          {/* Card do Paciente */}
          {paciente && (
            <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
              <div className="flex items-start gap-6">
                {/* Foto do paciente */}
                <div className="w-24 h-24 rounded-full bg-gray-300 flex items-center justify-center border-2 border-gray-200">
                  <span className="text-gray-600 font-bold text-3xl">
                    {paciente.nome.charAt(0).toUpperCase()}
                  </span>
                </div>

                {/* Informações do paciente */}
                <div className="flex-1">
                  <h2 className="text-2xl font-semibold text-slate-800 mb-2">
                    {paciente.nome}
                  </h2>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-2 text-sm text-slate-600">
                    <div>
                      <span className="font-medium">{calcularIdade(paciente.data_nasc)} Anos</span>
                    </div>
                    <div>
                      <span className="font-medium">CPF</span> {paciente.cpf}
                    </div>
                    <div>
                      <span className="font-medium">Email</span> {paciente.email}
                    </div>
                    <div>
                      <span className="font-medium">Telefone</span> {paciente.telefone}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tabs de navegação */}
          <div className="bg-white rounded-t-lg shadow-sm">
            <div className="flex border-b border-gray-200">
              <button
                onClick={() => navigate(`/pacientes/${id}`)}
                className="px-6 py-3 text-sm font-medium transition-colors text-gray-500 hover:text-gray-700"
              >
                Dados Pessoais
              </button>
              <button
                onClick={() => setAbaSelecionada("historico")}
                className={`px-6 py-3 text-sm font-medium transition-colors ${
                  abaSelecionada === "historico"
                    ? "text-teal-600 border-b-2 border-teal-600"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                Histórico Médico
              </button>
              <button
                onClick={() => setAbaSelecionada("prescricoes")}
                className={`px-6 py-3 text-sm font-medium transition-colors ${
                  abaSelecionada === "prescricoes"
                    ? "text-gray-400 border-b-2 border-transparent"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                Prescrições
              </button>
              <button
                onClick={() => setAbaSelecionada("consultas")}
                className={`px-6 py-3 text-sm font-medium transition-colors ${
                  abaSelecionada === "consultas"
                    ? "text-gray-400 border-b-2 border-transparent"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                Consultas
              </button>
            </div>

            {/* Conteúdo - Histórico Médico */}
            {abaSelecionada === "historico" && (
              <div className="p-6">
                {carregando && <div className="text-center py-8">Carregando histórico...</div>}
                
                {!carregando && historico.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    Nenhum registro encontrado no histórico médico.
                  </div>
                )}

                {!carregando && historico.length > 0 && (
                  <div className="space-y-4">
                    {/* Timeline */}
                    <div className="relative pl-8">
                      {/* Linha vertical da timeline */}
                      <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200"></div>

                      {historico.map((item, index) => {
                        const tipo = getTipoEvento(item)
                        return (
                          <div key={item.id_consulta} className="relative mb-8 last:mb-0">
                            {/* Ícone na timeline */}
                            <div className="absolute -left-8 w-8 h-8 rounded-full bg-white border-2 border-gray-200 flex items-center justify-center">
                              {getIcone(tipo)}
                            </div>

                            {/* Card do histórico */}
                            <div className="ml-6 bg-gray-50 rounded-lg p-4 hover:shadow-md transition-shadow">
                              <div className="flex items-start justify-between mb-2">
                                <div className="flex-1">
                                  <div className="flex items-center gap-3 mb-1">
                                    <span className="text-sm font-medium text-slate-600">
                                      {formatarData(item.data_consulta)}
                                    </span>
                                    <h3 className="text-base font-semibold text-slate-800">
                                      Consulta com Dr. {item.medico.nome}
                                    </h3>
                                  </div>
                                  <p className="text-sm text-slate-600 mb-1">
                                    <span className="font-medium">Especialidade:</span> {item.medico.especialidade}
                                  </p>
                                  <p className="text-sm text-slate-600 mb-1">
                                    <span className="font-medium">Motivo:</span> {item.motivo}
                                  </p>
                                  {item.diagnostico && (
                                    <p className="text-sm text-slate-600 mb-1">
                                      <span className="font-medium">Diagnóstico:</span> {item.diagnostico}
                                    </p>
                                  )}
                                  {item.receita && (
                                    <p className="text-sm text-slate-600 mb-1">
                                      <span className="font-medium">Receita:</span> {item.receita}
                                    </p>
                                  )}
                                  {item.exames && item.exames.length > 0 && (
                                    <div className="mt-2">
                                      <span className="font-medium text-sm text-slate-600">Exames:</span>
                                      {item.exames.map((exame) => (
                                        <div key={exame.id_exame} className="ml-4 text-sm text-slate-600">
                                          • {exame.tipo_exame} - {exame.resultado}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                                <button
                                  onClick={() => navigate(`/pacientes/${id}/historico/${item.id_consulta}`, { state: { consulta: item } })}
                                  className="ml-4 bg-teal-500 text-white text-sm px-4 py-2 rounded hover:bg-teal-600 transition-colors flex-shrink-0"
                                >
                                  Ver mais
                                </button>
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Placeholder para outras abas */}
            {abaSelecionada !== "historico" && (
              <div className="p-6 text-center text-gray-500">
                Conteúdo da aba "{abaSelecionada}" em desenvolvimento...
              </div>
            )}
          </div>
        </div>
      </main>
      {/* Modal removido: agora usamos rota separada para detalhe da consulta */}
    </div>
  );
}
