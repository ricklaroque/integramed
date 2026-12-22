import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { MenuLateral } from "../components/Menu";
import { API_BASE_URL } from '../config/api';

export default function NovoPaciente() {
  const navigate = useNavigate();
  const [recepcionistaNome, setRecepcionistaNome] = useState('Usuário');
  const [tipoUsuario, setTipoUsuario] = useState('');
  const [dadosPaciente, setDadosPaciente] = useState({
    nome: '',
    dataNascimento: '',
    sexo: '',
    estadoCivil: '',
    rg: '',
    cpf: '',
    nomeMae: '',
    tipoSanguineo: '',
    telefone: '',
    celular: '',
    nacionalidade: '',
    naturalidade: '',
    profissao: '',
    religiao: '',
    convenio: '',
    quemIndicou: ''
  });

  useEffect(() => {
    const authStr = localStorage.getItem('auth');
    const medicoStr = localStorage.getItem('medico');
    
    if (authStr) {
      try {
        const auth = JSON.parse(authStr);
        setTipoUsuario(auth.tipo || '');
        
        // Tenta pegar o nome real do objeto medico
        if (medicoStr) {
          try {
            const medico = JSON.parse(medicoStr);
            setRecepcionistaNome(medico.nome || auth.username || 'Usuário');
          } catch {
            setRecepcionistaNome(auth.username || 'Usuário');
          }
        } else {
          setRecepcionistaNome(auth.username || 'Usuário');
        }
      } catch (e) {
        console.error('Erro ao parsear auth:', e);
      }
    }
  }, []);

  const handleInputChange = (campo: string, valor: string) => {
    if (campo === 'cpf') {
      valor = valor
        .replace(/\D/g, '')
        .slice(0, 11)
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
    }
    
    if (campo === 'celular') {
      valor = valor
        .replace(/\D/g, '')
        .slice(0, 11)
        .replace(/(\d{2})(\d)/, '($1) $2')
        .replace(/(\d{5})(\d)/, '$1-$2');
    }
    
    if (campo === 'telefone') {
      valor = valor
        .replace(/\D/g, '')
        .slice(0, 10)
        .replace(/(\d{2})(\d)/, '($1) $2')
        .replace(/(\d{4})(\d)/, '$1-$2');
    }
    
    setDadosPaciente({ ...dadosPaciente, [campo]: valor });
  };

  const handleSalvar = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        alert("Não autorizado");
        return;
      }

      if (!dadosPaciente.nome || !dadosPaciente.dataNascimento || !dadosPaciente.cpf || 
          !dadosPaciente.sexo || !dadosPaciente.celular) {
        alert("Por favor, preencha todos os campos obrigatórios: Nome, Data de Nascimento, CPF, Sexo e Celular");
        return;
      }

      const cpfLimpo = dadosPaciente.cpf.replace(/\D/g, '');
      if (cpfLimpo.length !== 11) {
        alert("CPF inválido! Deve conter 11 dígitos.");
        return;
      }

      const email = cpfLimpo + '@paciente.temp';

      const telefoneLimpo = dadosPaciente.celular.replace(/\D/g, '');

      const payload = {
        nome: dadosPaciente.nome.trim(),
        data_nasc: dadosPaciente.dataNascimento,
        cpf: cpfLimpo,
        genero: dadosPaciente.sexo,
        endereco: dadosPaciente.naturalidade?.trim() || 'Não informado',
        telefone: telefoneLimpo,
        email: email
      };

      console.log("Enviando dados:", payload);

      const response = await fetch(`${API_BASE_URL}/pacientes`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const responseData = await response.json();

      if (!response.ok) {
        console.error("Erro da API:", responseData);
        throw new Error(responseData.error || 'Erro ao cadastrar paciente');
      }

      console.log("Paciente criado:", responseData);
      
      alert("Paciente cadastrado com sucesso!");
      navigate('/pacientes');
    } catch (error: any) {
      console.error("Erro ao salvar paciente:", error);
      alert(error.message || "Erro ao salvar paciente");
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <MenuLateral />

      <main className="flex-1 sm:ml-64 p-4">
        <div className="max-w-7xl mx-auto">
          {/* Cabeçalho */}
          <div className="flex items-center justify-end mb-4">

            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-sm font-medium text-slate-700">{recepcionistaNome}</div>
                <div className="text-xs text-slate-500">{tipoUsuario}</div>
              </div>
              <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center">
                <span className="text-gray-600 font-semibold text-lg">
                  {recepcionistaNome.charAt(0)}
                </span>
              </div>
            </div>
          </div>

          {/* Card principal */}
          <div className="bg-white rounded-lg shadow-md p-4">
            {/* Título */}
            <div className="flex items-start gap-4 mb-4">
              <div className="flex-1">
                <h2 className="text-xl font-semibold text-slate-800 mb-3">Dados Pessoais</h2>
                
                <nav className="flex gap-8 border-b-2 border-gray-200 pb-2">
                  <button className="text-slate-800 font-medium border-b-4 border-slate-800 pb-2 -mb-0.5">
                    Dados Pessoais
                  </button>
                </nav>
              </div>

              {/* Botões de ação */}
              <div className="flex gap-3">
                <button
                  onClick={handleSalvar}
                  className="px-6 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-md font-medium transition-colors flex items-center gap-2"
                >
                  <span>💾</span>
                  Salvar
                </button>
                <button
                  onClick={() => navigate(-1)}
                  className="px-6 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-md font-medium transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </div>

            {/* Formulário */}
            <div className="space-y-3">
              {/* Nome */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nome <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={dadosPaciente.nome}
                  onChange={(e) => handleInputChange('nome', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Digite o nome completo"
                  required
                />
              </div>

              <div className="grid grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Data de Nascimento <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={dadosPaciente.dataNascimento}
                    onChange={(e) => handleInputChange('dataNascimento', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Sexo <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={dadosPaciente.sexo}
                    onChange={(e) => handleInputChange('sexo', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                    required
                  >
                    <option value="">Selecione</option>
                    <option value="Masculino">Masculino</option>
                    <option value="Feminino">Feminino</option>
                    <option value="Outros">Outros</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Estado Civil</label>
                  <select
                    value={dadosPaciente.estadoCivil}
                    onChange={(e) => handleInputChange('estadoCivil', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="">Selecione</option>
                    <option value="Solteiro">Solteiro(a)</option>
                    <option value="Casado">Casado(a)</option>
                    <option value="Divorciado">Divorciado(a)</option>
                    <option value="Viúvo">Viúvo(a)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">RG</label>
                  <input
                    type="text"
                    value={dadosPaciente.rg}
                    onChange={(e) => handleInputChange('rg', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="00.000.000-0"
                  />
                </div>
              </div>

              {/* Linha 2: CPF */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    CPF <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={dadosPaciente.cpf}
                    onChange={(e) => handleInputChange('cpf', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="000.000.000-00"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome da Mãe</label>
                <input
                  type="text"
                  value={dadosPaciente.nomeMae}
                  onChange={(e) => handleInputChange('nomeMae', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Digite o nome da mãe"
                />
              </div>

              <div className="grid grid-cols-5 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tipo Sanguíneo</label>
                  <select
                    value={dadosPaciente.tipoSanguineo}
                    onChange={(e) => handleInputChange('tipoSanguineo', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="">Selecione</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Telefone</label>
                  <input
                    type="tel"
                    value={dadosPaciente.telefone}
                    onChange={(e) => handleInputChange('telefone', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="(00) 0000-0000"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Celular <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    value={dadosPaciente.celular}
                    onChange={(e) => handleInputChange('celular', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="(00) 00000-0000"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">País</label>
                  <input
                    type="text"
                    value={dadosPaciente.nacionalidade}
                    onChange={(e) => handleInputChange('nacionalidade', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="Ex: Brasil"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cidade</label>
                  <input
                    type="text"
                    value={dadosPaciente.naturalidade}
                    onChange={(e) => handleInputChange('naturalidade', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="Ex: Pelotas"
                  />
                </div>
              </div>

              {/* Linha 4: Profissão e Religião */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Profissão</label>
                  <input
                    type="text"
                    value={dadosPaciente.profissao}
                    onChange={(e) => handleInputChange('profissao', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="Digite a profissão"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Religião</label>
                  <input
                    type="text"
                    value={dadosPaciente.religiao}
                    onChange={(e) => handleInputChange('religiao', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="Digite a religião"
                  />
                </div>
              </div>

              {/* Linha 5: Convênio e Quem te Indicou */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Possui Convênio?</label>
                  <select
                    value={dadosPaciente.convenio}
                    onChange={(e) => handleInputChange('convenio', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="">Selecione</option>
                    <option value="Unimed">Unimed</option>
                    <option value="Bradesco Saúde">Bradesco Saúde</option>
                    <option value="Amil">Amil</option>
                    <option value="SulAmérica">SulAmérica</option>
                    <option value="Particular">Particular</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Quem te Indicou</label>
                  <input
                    type="text"
                    value={dadosPaciente.quemIndicou}
                    onChange={(e) => handleInputChange('quemIndicou', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="Digite quem indicou"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
