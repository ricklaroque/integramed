import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MenuLateral } from "../components/Menu";
import { API_BASE_URL } from '../config/api';

import { IoChevronBackOutline, IoChevronForwardOutline, IoAddCircleOutline } from 'react-icons/io5';

interface PacienteBackend {
  id_paciente: number;
  nome: string;
  cpf: string;
  telefone: string;
  email: string;
  data_nasc: string;
  genero: string;
  endereco: string;
  consultas?: Array<{
    data_consulta: string;
  }>;
}

interface Paciente {
  id: number;
  nome: string;
  cpf: string;
  telefone: string;
  email: string;
  dataNascimento: string;
  genero: string;
  endereco: string;
  proxima: string | null;
}

export default function Pacientes() {
  const [filtro, setFiltro] = useState("");
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [usuarioNome, setUsuarioNome] = useState('Usuário');
  const [tipoUsuario, setTipoUsuario] = useState('');
  const navigate = useNavigate();

  // Efeito para buscar os dados dos pacientes e informações do usuário
  useEffect(() => {
    const buscarDados = async () => {
      setCarregando(true);
      try {
        // Busca informações do usuário logado
        const authStr = localStorage.getItem('auth');
        const medicoStr = localStorage.getItem('medico');
        const token = localStorage.getItem('token');
        
        if (!token) {
          throw new Error('Não autorizado');
        }

        let auth = null;
        if (authStr) {
          auth = JSON.parse(authStr);
          setTipoUsuario(auth.tipo || '');
          
          // Tenta pegar o nome real do objeto medico
          if (medicoStr) {
            try {
              const medico = JSON.parse(medicoStr);
              setUsuarioNome(medico.nome || auth.username || 'Usuário');
            } catch {
              setUsuarioNome(auth.username || 'Usuário');
            }
          } else {
            setUsuarioNome(auth.username || 'Usuário');
          }
        }

        // Busca lista de pacientes (filtra por tipo de usuário no backend)
        const url = auth?.id 
          ? `${API_BASE_URL}/pacientes?id_usuario=${auth.id}`
          : `${API_BASE_URL}/pacientes`;

        const response = await fetch(url, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (!response.ok) {
          throw new Error('Erro ao buscar pacientes');
        }

        const data: PacienteBackend[] = await response.json();
        
        // Mapeia os dados do backend para o formato esperado pelo frontend
        const pacientesMapeados = data.map(p => ({
          id: p.id_paciente,
          nome: p.nome,
          cpf: p.cpf,
          telefone: p.telefone,
          email: p.email,
          dataNascimento: new Date(p.data_nasc).toLocaleDateString('pt-BR'),
          genero: p.genero,
          endereco: p.endereco,
          proxima: p.consultas?.find(c => new Date(c.data_consulta) > new Date())
            ? new Date(p.consultas.find(c => new Date(c.data_consulta) > new Date())!.data_consulta).toLocaleDateString('pt-BR')
            : null
        }));

        setPacientes(pacientesMapeados.sort((a, b) => a.nome.localeCompare(b.nome)));
      } catch (error) {
        console.error('Erro ao buscar dados:', error);
      } finally {
        setCarregando(false);
      }
    };

    buscarDados();
  }, []);

  const listagemFiltrada = pacientes.filter((p) =>
    p.nome.toLowerCase().includes(filtro.toLowerCase()) || 
    p.cpf.includes(filtro) ||
    p.telefone.includes(filtro) ||
    p.email.toLowerCase().includes(filtro.toLowerCase()) ||
    p.dataNascimento.includes(filtro)
  );

  function handleVerMais(id: number) {
    navigate(`/pacientes/${id}`);
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <MenuLateral />

      <main className="flex-1 sm:ml-64 p-8">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <h1 className="text-slate-700 text-xl font-medium">
                Olá {tipoUsuario === 'MEDICO' ? `Dr. ${usuarioNome}` : usuarioNome}
              </h1>
              <button
                onClick={() => navigate('/pacientes/novo')}
                className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors shadow-sm"
              >
                <IoAddCircleOutline className="text-xl" />
                <span className="text-sm font-medium">Adicionar Paciente</span>
              </button>
            </div>

            <div className="flex items-center gap-3">
              <input
                value={filtro}
                onChange={(e) => setFiltro(e.target.value)}
                placeholder="Buscar..."
                className="w-72 px-4 py-2 border border-gray-200 rounded shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-200"
              />
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-sm font-medium text-slate-700">
                    {tipoUsuario === 'MEDICO' ? `Dr. ${usuarioNome}` : usuarioNome}
                  </p>
                  <p className="text-xs text-slate-500">{tipoUsuario}</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center">
                  <span className="text-gray-600 font-bold text-sm">
                    {usuarioNome.charAt(0)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded shadow bg-white">
            <div className="bg-teal-600 text-white grid grid-cols-12 gap-4 items-center px-6 py-3">
              <div className="col-span-3 font-medium">Nome</div>
              <div className="col-span-2 font-medium">CPF</div>
              <div className="col-span-2 font-medium">Contato</div>
              <div className="col-span-2 font-medium">Data Nasc.</div>
              <div className="col-span-2 font-medium">Próxima</div>
              <div className="col-span-1"></div>
            </div>

            <div>
              {carregando && (
                <div className="p-8 text-center text-slate-500">
                  <div className="animate-spin inline-block w-6 h-6 border-2 border-current border-t-transparent rounded-full mb-2"></div>
                  <p>Carregando pacientes...</p>
                </div>
              )}

              {!carregando && listagemFiltrada.length === 0 && (
                <div className="p-8 text-center text-slate-500">
                  <p>Nenhum paciente encontrado.</p>
                </div>
              )}

              {!carregando && listagemFiltrada.length > 0 && (
                <ul>
                  {listagemFiltrada.map((p, idx) => (
                    <li
                      key={p.id}
                      className={`${
                        idx % 2 === 0 ? "bg-white" : "bg-slate-50"
                      } px-6 py-4 grid grid-cols-12 gap-4 items-center hover:bg-slate-100 transition-colors`}
                    >
                      <div className="col-span-3 text-sm text-slate-900 font-medium">{p.nome}</div>
                      <div className="col-span-2 text-sm text-slate-600">{p.cpf}</div>
                      <div className="col-span-2 text-sm text-slate-600">
                        {p.telefone}
                        {p.email && (
                          <div className="text-xs text-slate-400">{p.email}</div>
                        )}
                      </div>
                      <div className="col-span-2 text-sm text-slate-600">{p.dataNascimento}</div>
                      <div className="col-span-2 text-sm">
                        {p.proxima ? (
                          <span className="text-teal-600">{p.proxima}</span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </div>
                      <div className="col-span-1 text-right">
                        <button
                          onClick={() => handleVerMais(p.id)}
                          className="bg-teal-500 text-white text-sm px-3 py-1.5 rounded-lg hover:bg-teal-600 transition-colors"
                        >
                          Ver mais
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}