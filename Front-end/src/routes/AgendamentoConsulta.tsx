import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { MenuLateral } from '../components/Menu';
import { API_BASE_URL } from '../config/api';
// Importa os ícones novos que vamos usar
import { 
  IoPersonOutline, 
  IoTimeOutline, 
  IoDocumentAttachOutline, 
  IoReceiptOutline, 
  IoCloseCircleOutline,
  IoSaveOutline 
} from 'react-icons/io5';

// --- Tipos e Dados ---
type Paciente = {
  id_paciente: number;
  nome: string;
  data_nasc?: string;
  genero?: string;
  cpf?: string;
  telefone?: string;
  email?: string;
  endereco?: string;
};

// Função para calcular a idade
function calculateAge(birthdate?: string) {
  if (!birthdate) return '?';
  const birthDate = new Date(birthdate);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
}
// ------------------------------

export default function AgendamentoConsulta() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [paciente, setPaciente] = useState<Paciente | null>(null);
  const [usuarioNome, setUsuarioNome] = useState<string>("Usuário");
  const [tipoUsuario, setTipoUsuario] = useState<string>("");
  const [medicoId, setMedicoId] = useState<number | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  // Atualiza o state do formulário para incluir os campos da foto
  const [formData, setFormData] = useState({
    motivo: '',
    diagnostico: '',
    conduta: '', // Campo novo
    observacoes: '' // Campo novo
  });

  // Carrega dados do paciente e médico
  useEffect(() => {
    const fetchPaciente = async () => {
      if (!id) return;
      
      setCarregando(true);
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/pacientes/${id}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (!response.ok) {
          throw new Error('Erro ao buscar paciente');
        }

        const data = await response.json();
        setPaciente(data);
      } catch (error) {
        console.error('Erro ao carregar paciente:', error);
        setPaciente(null);
      } finally {
        setCarregando(false);
      }
    };

    // Lógica para pegar nome do médico e ID
    const authStr = localStorage.getItem("auth");
    if (authStr) {
      try {
        const auth = JSON.parse(authStr);
        if (auth.username) setUsuarioNome(auth.username.toUpperCase());
        if (auth.tipo) setTipoUsuario(auth.tipo);
        
        // Buscar ID do médico pelo ID do usuário
        if (auth.id) {
          fetch(`${API_BASE_URL}/medicos/usuario/${auth.id}`, {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`,
              'Content-Type': 'application/json'
            }
          })
          .then(res => res.json())
          .then(data => {
            if (data.id_medico) {
              setMedicoId(data.id_medico);
            }
          })
          .catch(err => console.error('Erro ao buscar médico:', err));
        }
      } catch (e) { 
        console.error('Erro ao parsear auth:', e);
      }
    }

    fetchPaciente();
  }, [id]);

  // Função para atualizar o estado do formulário (funciona com <input> e <textarea>)
  function handleInputChange(e: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  }

  async function handleSalvar() {
    if (!paciente || !medicoId) {
      alert("Erro: Dados do paciente ou médico não encontrados!");
      return;
    }

    if (!formData.motivo.trim()) {
      alert("Por favor, preencha o motivo da consulta!");
      return;
    }

    setSalvando(true);
    try {
      const token = localStorage.getItem('token');
      
      // Criar a consulta
      const consultaData = {
        data_consulta: new Date().toISOString(), // Data e hora atual
        id_paciente: paciente.id_paciente,
        id_medico: medicoId,
        motivo: formData.motivo,
        diagnostico: formData.diagnostico || "",
        receita: formData.conduta || "" // Usando conduta como receita
      };

      const response = await fetch(`${API_BASE_URL}/consulta`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(consultaData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Erro ao salvar consulta');
      }

      const resultado = await response.json();
      console.log("Consulta salva:", resultado);
      
      alert("Consulta registrada com sucesso!");
      
      // Limpar formulário após salvar
      handleLimpar();
      
      // Redirecionar para o histórico do paciente
      navigate(`/pacientes/${paciente.id_paciente}/historico`);
      
    } catch (error) {
      console.error('Erro ao salvar consulta:', error);
      alert(`Erro ao salvar consulta: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
    } finally {
      setSalvando(false);
    }
  }

  // Atualiza o Limpar para os novos campos
  function handleLimpar() {
    setFormData({
      motivo: '',
      diagnostico: '',
      conduta: '',
      observacoes: ''
    });
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <MenuLateral />

      <main className="flex-1 sm:ml-64 p-8">
        
        {/* Cabeçalho (Não mexemos na fonte aqui, conforme pedido) */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-semibold text-slate-700">Tela de Consulta</h1>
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

        {/* Seção 1: Identificação do Paciente (Layout da foto) */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          {/* --- FONTE AUMENTADA --- */}
          <h2 className="text-2xl font-medium text-slate-800 mb-4">Identificação do Paciente</h2>
          
          {carregando ? (
            <div>Carregando...</div>
          ) : !paciente ? (
            <div>Paciente não encontrado</div>
          ) : (
            <div className="flex items-center gap-6">
              {/* Ícone */}
              <div className="w-20 h-20 rounded-full bg-teal-100 flex items-center justify-center text-teal-600 flex-shrink-0">
                <IoPersonOutline size={40} /> 
              </div>
              {/* Detalhes */}
              <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-x-6 gap-y-2">
                {/* Linha 1: Nome e Prontuário */}
                <div className="col-span-1 md:col-span-4">
                  {/* --- FONTE AUMENTADA --- */}
                  <div className="text-3xl font-semibold text-slate-900">{paciente.nome}</div>
                  {/* --- FONTE AUMENTADA + ESTILO MUDADO --- */}
                  <div className="text-lg">
                    <span className="text-gray-500">Prontuário: </span>
                    {paciente.cpf?.replace(/\D/g, '').slice(0, 6) ?? '553235'}
                  </div>
                </div>
                {/* Linha 2: Detalhes */}
                {/* --- FONTE AUMENTADA --- */}
                <div className="text-lg"><span className="text-gray-500">Gênero: </span>{paciente.genero ?? 'N/A'}</div>
                <div className="text-lg"><span className="text-gray-500">CPF: </span>{paciente.cpf ?? 'N/A'}</div>
                <div className="text-lg"><span className="text-gray-500">Idade: </span>{calculateAge(paciente.data_nasc)} anos</div>
                <div className="text-lg"><span className="text-gray-500">Telefone: </span>{paciente.telefone ?? 'N/A'}</div>
              </div>
            </div>
          )}
        </div>

        {/* Seção 2: Formulário da Consulta (Layout da foto) */}
        <div className="bg-white rounded-lg shadow p-6">
          {/* --- FONTE AUMENTADA --- */}
          <h2 className="text-2xl font-medium text-slate-800 mb-4">Registro da Consulta</h2>
          
          <form className="space-y-6">
            
            {/* Linha 1: Motivo da consulta */}
            <div className="grid grid-cols-12 items-start gap-4">
              {/* --- FONTE AUMENTADA --- */}
              <label htmlFor="motivo" className="col-span-12 md:col-span-2 text-left md:text-right text-lg font-medium text-gray-700 pt-2">
                Motivo da consulta
              </label>
              <div className="col-span-12 md:col-span-10">
                {/* --- MUDANÇA AQUI: `rows={3}` --- */}
                <textarea
                  id="motivo"
                  name="motivo"
                  value={formData.motivo}
                  onChange={handleInputChange}
                  rows={3} 
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-200"
                />
              </div>
            </div>
            
            {/* --- MUDANÇA AQUI: `textarea` com `rows={2}` --- */}
            {/* Linha 2: Diagnóstico */}
            <div className="grid grid-cols-12 items-start gap-4">
              {/* --- FONTE AUMENTADA --- */}
              <label htmlFor="diagnostico" className="col-span-12 md:col-span-2 text-left md:text-right text-lg font-medium text-gray-700 pt-2">
                Diagnóstico
              </label>
              <div className="col-span-12 md:col-span-10">
                {/* --- FONTE AUMENTADA --- */}
                <textarea
                  id="diagnostico"
                  name="diagnostico"
                  value={formData.diagnostico}
                  onChange={handleInputChange}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-200"
                />
              </div>
            </div>

            {/* --- MUDANÇA AQUI: `textarea` com `rows={2}` --- */}
            {/* Linha 3: Conduta */}
            <div className="grid grid-cols-12 items-start gap-4">
              {/* --- FONTE AUMENTADA --- */}
              <label htmlFor="conduta" className="col-span-12 md:col-span-2 text-left md:text-right text-lg font-medium text-gray-700 pt-2">
                Conduta
              </label>
              <div className="col-span-12 md:col-span-10">
                {/* --- FONTE AUMENTADA --- */}
                <textarea
                  id="conduta"
                  name="conduta"
                  value={formData.conduta}
                  onChange={handleInputChange}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-200"
                />
              </div>
            </div>

            {/* --- MUDANÇA AQUI: Voltamos para <input> para economizar espaço --- */}
            {/* Linha 4: Observações */}
            <div className="grid grid-cols-12 items-center gap-4">
              {/* --- FONTE AUMENTADA --- */}
              <label htmlFor="observacoes" className="col-span-12 md:col-span-2 text-left md:text-right text-lg font-medium text-gray-700">
                Observações
              </label>
              <div className="col-span-12 md:col-span-10">
                {/* --- FONTE AUMENTADA --- */}
                <input
                  type="text"
                  id="observacoes"
                  name="observacoes"
                  value={formData.observacoes}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-200"
                />
              </div>
            </div>

          </form>
        </div>

        {/* --- MUDANÇA AQUI: `mt-6` para economizar espaço --- */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 mt-6">
          
          {/* Botão da Esquerda (Fonte `text-base` mantida) */}
          <button
            onClick={() => paciente && navigate(`/pacientes/${paciente.id_paciente}/historico`)}
            disabled={!paciente}
            className="w-full md:w-auto bg-teal-600 text-white font-semibold py-3 px-6 rounded-lg flex items-center justify-center gap-2 hover:bg-teal-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            <IoTimeOutline className="w-5 h-5" />
            HISTÓRICO DE CONSULTAS
          </button>

          {/* Botões da Direita (Fonte `text-base` mantida, como no último ajuste) */}
          <div className="w-full md:w-auto grid grid-cols-2 gap-3">
            <button className="bg-teal-600 text-white text-base font-medium py-2.5 px-5 rounded-md flex items-center justify-center gap-2 hover:bg-teal-700 transition-colors">
              <IoDocumentAttachOutline className="w-4 h-4" />
              Anexar
            </button>
            <button className="bg-teal-600 text-white text-base font-medium py-2.5 px-5 rounded-md flex items-center justify-center gap-2 hover:bg-teal-700 transition-colors">
              <IoReceiptOutline className="w-4 h-4" />
              Receitas
            </button>
            <button 
              onClick={handleLimpar}
              className="bg-gray-200 text-gray-700 text-base font-medium py-2.5 px-5 rounded-md flex items-center justify-center gap-2 hover:bg-gray-300 transition-colors">
              <IoCloseCircleOutline className="w-4 h-4" />
              Cancelar
            </button>
            <button 
              onClick={handleSalvar}
              disabled={salvando || !medicoId}
              className="bg-teal-600 text-white text-base font-medium py-2.5 px-5 rounded-md flex items-center justify-center gap-2 hover:bg-teal-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed">
              <IoSaveOutline className="w-4 h-4" />
              {salvando ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </div>

      </main>
    </div>
  );
}