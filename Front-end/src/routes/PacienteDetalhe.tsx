import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { MenuLateral } from "../components/Menu";
import { API_BASE_URL } from '../config/api';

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
    id_consulta: number;
    data_consulta: string;
  }>;
}

interface Paciente {
  id: number;
  nome: string;
  dataNascimento: string;
  sexo: string;
  estadoCivil: string;
  rg: string;
  cpf: string;
  nomeMae: string;
  tipoSanguineo: string;
  telefone: string;
  celular: string;
  nacionalidade: string;
  naturalidade: string;
  profissao: string;
  religiao: string;
  convenio: string;
  quemIndicou: string;
  proximas_consultas?: Array<{
    id: number;
    data: string;
  }>;
};

export default function PacienteDetalhe() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [paciente, setPaciente] = useState<Paciente | null>(null);
  const [usuarioNome, setUsuarioNome] = useState<string>("Usuário");
  const [tipoUsuario, setTipoUsuario] = useState<string>("");
  const [modoEdicao, setModoEdicao] = useState(false);
  
  const handleInputChange = (campo: keyof Paciente, valor: string) => {
    if (paciente) {
      setPaciente({ ...paciente, [campo]: valor });
    }
  };
  
  const handleSalvar = async () => {
    if (!paciente) return;
    
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        alert("Não autorizado");
        return;
      }
      
      // Converter data de volta para formato ISO
      const partesData = paciente.dataNascimento.split('/');
      const dataISO = `${partesData[2]}-${partesData[1]}-${partesData[0]}`;
      
      const payload = {
        nome: paciente.nome,
        data_nasc: dataISO,
        cpf: paciente.cpf.replace(/\D/g, ''),
        genero: paciente.sexo,
        endereco: paciente.naturalidade || 'Não informado',
        telefone: paciente.celular.replace(/\D/g, ''),
        email: paciente.cpf.replace(/\D/g, '') + '@paciente.temp'
      };
      
      const response = await fetch(`${API_BASE_URL}/pacientes/${id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Erro ao atualizar paciente');
      }
      
      alert('Paciente atualizado com sucesso!');
      setModoEdicao(false);
    } catch (error: any) {
      console.error('Erro ao salvar:', error);
      alert(error.message || 'Erro ao salvar alterações');
    }
  };

  useEffect(() => {
    const buscarDados = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          throw new Error("Não autorizado");
        }

        const response = await fetch(`${API_BASE_URL}/pacientes/${id}`, {
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        });

        if (!response.ok) {
          throw new Error("Erro ao buscar dados do paciente");
        }

        const data: PacienteBackend = await response.json();
        
        setPaciente({
          id: data.id_paciente,
          nome: data.nome,
          dataNascimento: new Date(data.data_nasc).toLocaleDateString('pt-BR'),
          sexo: data.genero,
          estadoCivil: "Solteiro(a)", // Valor padrão - ajustar quando vier do backend
          rg: "00.000.000-0", // Valor padrão
          cpf: data.cpf,
          nomeMae: "", // Valor padrão
          tipoSanguineo: "O+", // Valor padrão
          telefone: data.telefone,
          celular: data.telefone,
          nacionalidade: "Brasil",
          naturalidade: "Pelotas",
          profissao: "",
          religiao: "",
          convenio: "Particular",
          quemIndicou: "",
          proximas_consultas: data.consultas?.map(c => ({
            id: c.id_consulta,
            data: new Date(c.data_consulta).toLocaleDateString('pt-BR')
          })).filter(c => new Date(c.data) > new Date())
        });

        const authStr = localStorage.getItem("auth");
        const medicoStr = localStorage.getItem("medico");
        
        if (authStr) {
          const auth = JSON.parse(authStr);
          if (auth.tipo) setTipoUsuario(auth.tipo);
          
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
      } catch (error) {
        console.error("Erro ao buscar dados:", error);
        setPaciente(null);
      }
    };

    if (id) {
      buscarDados();
    }
  }, [id]);

  return (
    <div className="flex min-h-screen bg-gray-50">
      <MenuLateral />

      <main className="flex-1 sm:ml-64 p-8">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-semibold text-slate-700">Dados Pessoais</h1>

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

          {!paciente && (
            <div className="p-6 bg-white rounded shadow">Carregando Dados Pessoais.</div>
          )}

          {paciente && (
            <div className="bg-white rounded-lg shadow p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-start gap-6">
                  <div className="w-24 h-24 rounded-full border bg-gray-300 flex items-center justify-center">
                    <span className="text-gray-600 font-bold text-3xl">
                      {paciente.nome.charAt(0).toUpperCase()}
                    </span>
                  </div>

                  <div className="flex-1">
                    <div className="mb-1">
                      <h2 className="text-lg font-medium text-slate-800">Dados Pessoais</h2>
                    </div>

                    <nav className="flex gap-8 border-b border-gray-100 pb-2 mb-3">
                      <button className="text-teal-600 border-b-2 border-teal-600 pb-2 font-medium">Dados Pessoais</button>
                      <button 
                        onClick={() => navigate(`/pacientes/${id}/historico`)}
                        className="text-gray-400 hover:text-teal-600 transition-colors"
                      >
                        Histórico Médico
                      </button>
                      <button className="text-gray-400 hover:text-teal-600 transition-colors">Prescrições</button>
                      <button className="text-gray-400 hover:text-teal-600 transition-colors">Consultas</button>
                    </nav>
                  </div>
                </div>

                {/* Botões de ação - ao lado direito */}
                <div className="flex gap-3">
                  {!modoEdicao ? (
                    <>
                      <button
                        onClick={() => setModoEdicao(true)}
                        className="px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 transition-colors font-medium"
                      >
                        💾 Editar
                      </button>
                      <button
                        onClick={() => {
                          if (confirm('Tem certeza que deseja excluir este paciente?')) {
                            // Lógica de exclusão aqui
                            navigate('/pacientes')
                          }
                        }}
                        className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors font-medium"
                      >
                        🗑️ Excluir
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={handleSalvar}
                        className="px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 transition-colors font-medium"
                      >
                        💾 Salvar
                      </button>
                      <button
                        onClick={() => setModoEdicao(false)}
                        className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors font-medium"
                      >
                        Cancelar
                      </button>
                    </>
                  )}
                </div>
              </div>

              <form className="space-y-3">
                {/* Nome - largura total */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
                  <input 
                    type="text" 
                    value={paciente.nome}
                    onChange={(e) => handleInputChange('nome', e.target.value)}
                    disabled={!modoEdicao}
                    className={`w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-teal-500 ${!modoEdicao ? 'bg-gray-50' : ''}`}
                  />
                </div>

                {/* Data Nascimento, Sexo, Estado Civil, RG */}
                <div className="grid grid-cols-5 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Data de Nascimento</label>
                    <input 
                      type="text"
                      value={paciente.dataNascimento}
                      disabled={!modoEdicao}
                      className={`w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-teal-500 ${!modoEdicao ? 'bg-gray-50' : ''}`}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Sexo</label>
                    <select 
                      value={paciente.sexo}
                      onChange={(e) => handleInputChange('sexo', e.target.value)}
                      disabled={!modoEdicao}
                      className={`w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-teal-500 ${!modoEdicao ? 'bg-gray-50' : ''}`}
                    >
                      <option>Selecione</option>
                      <option value="MASCULINO">Masculino</option>
                      <option value="FEMININO">Feminino</option>
                      <option value="OUTRO">Outro</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Estado Civil</label>
                    <select 
                      value={paciente.estadoCivil}
                      onChange={(e) => handleInputChange('estadoCivil', e.target.value)}
                      disabled={!modoEdicao}
                      className={`w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-teal-500 ${!modoEdicao ? 'bg-gray-50' : ''}`}
                    >
                      <option>Selecione</option>
                      <option>Solteiro(a)</option>
                      <option>Casado(a)</option>
                      <option>Divorciado(a)</option>
                      <option>Viúvo(a)</option>
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">RG</label>
                    <input 
                      type="text"
                      value={paciente.rg}
                      onChange={(e) => handleInputChange('rg', e.target.value)}
                      disabled={!modoEdicao}
                      placeholder="00.000.000-0"
                      className={`w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-teal-500 ${!modoEdicao ? 'bg-gray-50' : ''}`}
                    />
                  </div>
                </div>

                {/* CPF e Nome da Mãe */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">CPF</label>
                    <input 
                      type="text"
                      value={paciente.cpf}
                      onChange={(e) => handleInputChange('cpf', e.target.value)}
                      disabled={!modoEdicao}
                      placeholder="000.000.000-00"
                      className={`w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-teal-500 ${!modoEdicao ? 'bg-gray-50' : ''}`}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nome da Mãe</label>
                    <input 
                      type="text"
                      value={paciente.nomeMae}
                      onChange={(e) => handleInputChange('nomeMae', e.target.value)}
                      disabled={!modoEdicao}
                      placeholder="Digite o nome da mãe"
                      className={`w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-teal-500 ${!modoEdicao ? 'bg-gray-50' : ''}`}
                    />
                  </div>
                </div>

                {/* Tipo Sanguíneo, Telefone, Celular */}
                <div className="grid grid-cols-4 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tipo Sanguíneo</label>
                    <select 
                      value={paciente.tipoSanguineo}
                      onChange={(e) => handleInputChange('tipoSanguineo', e.target.value)}
                      disabled={!modoEdicao}
                      className={`w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-teal-500 ${!modoEdicao ? 'bg-gray-50' : ''}`}
                    >
                      <option>Selecione</option>
                      <option>A+</option>
                      <option>A-</option>
                      <option>B+</option>
                      <option>B-</option>
                      <option>AB+</option>
                      <option>AB-</option>
                      <option>O+</option>
                      <option>O-</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Telefone</label>
                    <input 
                      type="text"
                      value={paciente.telefone}
                      onChange={(e) => handleInputChange('telefone', e.target.value)}
                      disabled={!modoEdicao}
                      placeholder="(00) 0000-0000"
                      className={`w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-teal-500 ${!modoEdicao ? 'bg-gray-50' : ''}`}
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Celular</label>
                    <input 
                      type="text"
                      value={paciente.celular}
                      onChange={(e) => handleInputChange('celular', e.target.value)}
                      disabled={!modoEdicao}
                      placeholder="(00) 00000-0000"
                      className={`w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-teal-500 ${!modoEdicao ? 'bg-gray-50' : ''}`}
                    />
                  </div>
                </div>

                {/* País e Cidade */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">País</label>
                    <input 
                      type="text"
                      value={paciente.nacionalidade}
                      onChange={(e) => handleInputChange('nacionalidade', e.target.value)}
                      disabled={!modoEdicao}
                      placeholder="Ex: Brasil"
                      className={`w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-teal-500 ${!modoEdicao ? 'bg-gray-50' : ''}`}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Cidade</label>
                    <input 
                      type="text"
                      value={paciente.naturalidade}
                      onChange={(e) => handleInputChange('naturalidade', e.target.value)}
                      disabled={!modoEdicao}
                      placeholder="Ex: Pelotas"
                      className={`w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-teal-500 ${!modoEdicao ? 'bg-gray-50' : ''}`}
                    />
                  </div>
                </div>

                {/* Profissão e Religião */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Profissão</label>
                    <input 
                      type="text"
                      value={paciente.profissao}
                      onChange={(e) => handleInputChange('profissao', e.target.value)}
                      disabled={!modoEdicao}
                      placeholder="Digite a profissão"
                      className={`w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-teal-500 ${!modoEdicao ? 'bg-gray-50' : ''}`}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Religião</label>
                    <input 
                      type="text"
                      value={paciente.religiao}
                      onChange={(e) => handleInputChange('religiao', e.target.value)}
                      disabled={!modoEdicao}
                      placeholder="Digite a religião"
                      className={`w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-teal-500 ${!modoEdicao ? 'bg-gray-50' : ''}`}
                    />
                  </div>
                </div>

                {/* Convênio e Quem Indicou */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Possui Convênio?</label>
                    <select 
                      value={paciente.convenio}
                      onChange={(e) => handleInputChange('convenio', e.target.value)}
                      disabled={!modoEdicao}
                      className={`w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-teal-500 ${!modoEdicao ? 'bg-gray-50' : ''}`}
                    >
                      <option>Selecione</option>
                      <option>Unimed</option>
                      <option>Bradesco Saúde</option>
                      <option>Amil</option>
                      <option>SulAmérica</option>
                      <option>Particular</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Quem te indicou</label>
                    <input 
                      type="text"
                      value={paciente.quemIndicou}
                      onChange={(e) => handleInputChange('quemIndicou', e.target.value)}
                      disabled={!modoEdicao}
                      placeholder="Digite quem indicou"
                      className={`w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-teal-500 ${!modoEdicao ? 'bg-gray-50' : ''}`}
                    />
                  </div>
                </div>
              </form>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}