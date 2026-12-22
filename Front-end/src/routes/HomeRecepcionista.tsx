import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MenuLateral } from '../components/Menu';
import { API_BASE_URL } from '../config/api';
import { 
  IoCalendarOutline, 
  IoAddCircleOutline,
  IoSearchOutline,
  IoCloseOutline,
  IoTrashOutline,
  IoCreateOutline,
  IoTimeOutline
} from 'react-icons/io5';

// Tipos
type ConsultaDoDia = {
  id: number;
  hora: string;
  paciente: string;
  medico: string;
  convenio: string;
  sala: string;
  tipoConsulta?: string;
  dataCompleta?: string;
  id_paciente?: number;
  id_medico?: number;
};

export default function HomeRecepcionista() {
  const navigate = useNavigate();
  const [recepcionistaNome, setRecepcionistaNome] = useState('RECEPCIONISTA');
  const [tipoUsuario, setTipoUsuario] = useState('');
  const [consultasDoDia, setConsultasDoDia] = useState<ConsultaDoDia[]>([]);
  const [medicoSelecionado, setMedicoSelecionado] = useState('');
  const [dataDesejada, setDataDesejada] = useState('');
  const [medicos, setMedicos] = useState<Array<{id_medico: number, nome: string}>>([]);
  const [pacientes, setPacientes] = useState<Array<{id_paciente: number, nome: string}>>([]);
  const [carregando, setCarregando] = useState(false);
  
  // Estado do Modal
  const [modalAberto, setModalAberto] = useState(false);
  const [consultaSelecionada, setConsultaSelecionada] = useState<ConsultaDoDia | null>(null);
  
  // Estados para modais de edição e remarcação
  const [modalEdicao, setModalEdicao] = useState(false);
  const [modalRemarcacao, setModalRemarcacao] = useState(false);
  const [modalNovoAgendamento, setModalNovoAgendamento] = useState(false);
  const [dadosEdicao, setDadosEdicao] = useState({
    paciente: '',
    medico: '',
    tipoConsulta: '',
    convenio: '',
    dataHorario: '',
    sala: ''
  });
  const [dadosNovoAgendamento, setDadosNovoAgendamento] = useState({
    id_paciente: '',
    id_medico: '',
    motivo: '',
    convenio: '',
    data: '',
    hora: ''
  });
  const [dadosRemarcacao, setDadosRemarcacao] = useState({
    novaData: '',
    novoHorario: ''
  });
  const [horariosOcupados, setHorariosOcupados] = useState<string[]>([]);
  
  // Estado para pesquisa de pacientes
  const [pesquisaPaciente, setPesquisaPaciente] = useState('');
  const [pacientesFiltrados, setPacientesFiltrados] = useState<Array<{id_paciente: number, nome: string}>>([]);
  const [mostrarListaPacientes, setMostrarListaPacientes] = useState(false);

  // Carrega dados do usuário logado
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
            setRecepcionistaNome(medico.nome || auth.username || 'Recepcionista');
          } catch {
            setRecepcionistaNome(auth.username || 'Recepcionista');
          }
        } else {
          setRecepcionistaNome(auth.username || 'Recepcionista');
        }
      } catch (e) {
        console.error('Erro ao parsear auth:', e);
      }
    }
    
    // Carregar médicos e pacientes
    carregarMedicos();
    carregarPacientes();
    carregarConsultasDoDia();
  }, []);
  
  // Fechar lista de pacientes ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.lista-pacientes-container')) {
        setMostrarListaPacientes(false);
      }
    };

    if (mostrarListaPacientes) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [mostrarListaPacientes]);

  // Buscar horários ocupados quando médico e data mudarem
  useEffect(() => {
    if (dadosNovoAgendamento.id_medico && dadosNovoAgendamento.data) {
      buscarHorariosOcupados();
    } else {
      setHorariosOcupados([]);
    }
  }, [dadosNovoAgendamento.id_medico, dadosNovoAgendamento.data]);

  const buscarHorariosOcupados = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${API_BASE_URL}/consultas?id_medico=${dadosNovoAgendamento.id_medico}&data=${dadosNovoAgendamento.data}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.ok) {
        const consultasDoDia = await response.json();
        const horariosOcupadosArray = consultasDoDia.map((consulta: any) => {
          const dataConsulta = new Date(consulta.data_consulta);
          return `${String(dataConsulta.getHours()).padStart(2, '0')}:00`;
        });
        setHorariosOcupados(horariosOcupadosArray);
      }
    } catch (error) {
      console.error('Erro ao buscar horários ocupados:', error);
    }
  };

  // Função para obter convênio do paciente (baseado no ID para manter consistência)
  const getConvenioPaciente = (id_paciente: number): string => {
    const convenios = ['SUS', 'Bradesco Saúde', 'Amil'];
    return convenios[id_paciente % 3];
  };

  const carregarMedicos = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/medicos`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setMedicos(data);
      }
    } catch (error) {
      console.error('Erro ao carregar médicos:', error);
    }
  };

  const carregarPacientes = async () => {
    try {
      const token = localStorage.getItem('token');
      const authStr = localStorage.getItem('auth');
      const auth = authStr ? JSON.parse(authStr) : null;
      
      const url = auth?.id 
        ? `${API_BASE_URL}/pacientes?id_usuario=${auth.id}`
        : `${API_BASE_URL}/pacientes`;
      
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setPacientes(data);
      }
    } catch (error) {
      console.error('Erro ao carregar pacientes:', error);
    }
  };
  
  // Função para filtrar pacientes conforme a pesquisa
  const handlePesquisaPaciente = (texto: string) => {
    setPesquisaPaciente(texto);
    if (texto.trim() === '') {
      setPacientesFiltrados([]);
      setMostrarListaPacientes(false);
    } else {
      const filtrados = pacientes.filter(p => 
        p.nome.toLowerCase().includes(texto.toLowerCase())
      );
      setPacientesFiltrados(filtrados);
      setMostrarListaPacientes(true);
    }
  };
  
  // Função para selecionar paciente da lista
  const selecionarPaciente = (paciente: {id_paciente: number, nome: string}) => {
    setPesquisaPaciente(paciente.nome);
    setDadosNovoAgendamento({
      ...dadosNovoAgendamento,
      id_paciente: paciente.id_paciente.toString(),
      convenio: getConvenioPaciente(paciente.id_paciente)
    });
    setMostrarListaPacientes(false);
  };

  const carregarConsultasDoDia = async (data?: string) => {
    setCarregando(true);
    try {
      const token = localStorage.getItem('token');
      const hoje = data || new Date().toISOString().split('T')[0];
      const amanha = new Date(hoje);
      amanha.setDate(amanha.getDate() + 1);
      
      const response = await fetch(
        `${API_BASE_URL}/consultas?data_inicio=${hoje}&data_fim=${amanha.toISOString().split('T')[0]}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      if (response.ok) {
        const data = await response.json();
        const consultasFormatadas: ConsultaDoDia[] = data.map((consulta: any) => {
          const dataConsulta = new Date(consulta.data_consulta);
          return {
            id: consulta.id_consulta,
            hora: dataConsulta.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
            paciente: consulta.paciente.nome,
            medico: consulta.medico.nome,
            convenio: getConvenioPaciente(consulta.id_paciente),
            sala: 'C-01',
            tipoConsulta: consulta.motivo,
            dataCompleta: dataConsulta.toLocaleString('pt-BR'),
            id_paciente: consulta.id_paciente,
            id_medico: consulta.id_medico
          };
        });
        setConsultasDoDia(consultasFormatadas);
      }
    } catch (error) {
      console.error('Erro ao carregar consultas:', error);
    } finally {
      setCarregando(false);
    }
  };

  // Carrega consultas do dia (mock por enquanto)
  useEffect(() => {
    // Removido - agora usa carregarConsultasDoDia
  }, []);

  function handleVerMais(consultaId: number) {
    const consulta = consultasDoDia.find(c => c.id === consultaId);
    if (consulta) {
      setConsultaSelecionada(consulta);
      setModalAberto(true);
    }
  }

  function handleFecharModal() {
    setModalAberto(false);
    setConsultaSelecionada(null);
  }

  function handleCancelarAgendamento() {
    if (consultaSelecionada) {
      if (window.confirm(`Tem certeza que deseja cancelar o agendamento de ${consultaSelecionada.paciente}?`)) {
        cancelarConsulta(consultaSelecionada.id);
      }
    }
  }

  const cancelarConsulta = async (id: number) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/consultas/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        alert('Consulta cancelada com sucesso!');
        handleFecharModal();
        carregarConsultasDoDia();
      } else {
        const error = await response.json();
        alert(`Erro ao cancelar consulta: ${error.error || 'Erro desconhecido'}`);
      }
    } catch (error) {
      console.error('Erro ao cancelar consulta:', error);
      alert('Erro ao cancelar consulta');
    }
  };

  function handleEditarAgendamento() {
    if (consultaSelecionada) {
      setDadosEdicao({
        paciente: consultaSelecionada.paciente,
        medico: consultaSelecionada.medico,
        tipoConsulta: consultaSelecionada.tipoConsulta || '',
        convenio: consultaSelecionada.convenio,
        dataHorario: consultaSelecionada.dataCompleta || consultaSelecionada.hora,
        sala: consultaSelecionada.sala
      });
      setModalAberto(false);
      setModalEdicao(true);
    }
  }

  function handleRemarcarConsulta() {
    if (consultaSelecionada) {
      setDadosRemarcacao({
        novaData: '',
        novoHorario: ''
      });
      setModalAberto(false);
      setModalRemarcacao(true);
    }
  }

  function handleSalvarEdicao() {
    if (consultaSelecionada) {
      editarConsulta(consultaSelecionada.id);
    }
  }

  const editarConsulta = async (id: number) => {
    try {
      const token = localStorage.getItem('token');
      
      // Encontrar IDs de paciente e médico pelos nomes
      const paciente = pacientes.find(p => p.nome === dadosEdicao.paciente);
      const medico = medicos.find(m => m.nome === dadosEdicao.medico);
      
      if (!paciente || !medico) {
        alert('Erro ao encontrar paciente ou médico');
        return;
      }
      
      // Converter data/horário para formato ISO
      const dataHoraCompleta = dadosEdicao.dataHorario;
      
      const response = await fetch(`${API_BASE_URL}/consultas/${id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          data_consulta: dataHoraCompleta,
          id_paciente: paciente.id_paciente,
          id_medico: medico.id_medico,
          motivo: dadosEdicao.tipoConsulta
        })
      });

      if (response.ok) {
        alert('Alterações salvas com sucesso!');
        setModalEdicao(false);
        setConsultaSelecionada(null);
        carregarConsultasDoDia();
      } else {
        const error = await response.json();
        alert(`Erro ao salvar alterações: ${error.error || 'Erro desconhecido'}`);
      }
    } catch (error) {
      console.error('Erro ao editar consulta:', error);
      alert('Erro ao salvar alterações');
    }
  }

  function handleSalvarRemarcacao() {
    if (consultaSelecionada) {
      remarcarConsulta(consultaSelecionada.id);
    }
  }

  const remarcarConsulta = async (id: number) => {
    try {
      const token = localStorage.getItem('token');
      
      if (!dadosRemarcacao.novaData || !dadosRemarcacao.novoHorario) {
        alert('Por favor, preencha a nova data e horário');
        return;
      }
      
      const dataHoraCompleta = `${dadosRemarcacao.novaData}T${dadosRemarcacao.novoHorario}:00`;
      
      // Buscar dados atuais da consulta para manter paciente e médico
      const consulta = consultasDoDia.find(c => c.id === id);
      if (!consulta) {
        alert('Consulta não encontrada');
        return;
      }
      
      const response = await fetch(`${API_BASE_URL}/consultas/${id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          data_consulta: dataHoraCompleta,
          id_paciente: consulta.id_paciente,
          id_medico: consulta.id_medico,
          motivo: consulta.tipoConsulta || 'Consulta'
        })
      });

      if (response.ok) {
        alert('Consulta remarcada com sucesso!');
        setModalRemarcacao(false);
        setConsultaSelecionada(null);
        setDadosRemarcacao({ novaData: '', novoHorario: '' });
        carregarConsultasDoDia();
      } else {
        const error = await response.json();
        alert(`Erro ao remarcar consulta: ${error.error || 'Erro desconhecido'}`);
      }
    } catch (error) {
      console.error('Erro ao remarcar consulta:', error);
      alert('Erro ao remarcar consulta');
    }
  }

  function handleCancelarEdicao() {
    setModalEdicao(false);
    setModalAberto(true);
  }

  function handleCancelarRemarcacao() {
    setModalRemarcacao(false);
    setModalAberto(true);
  }

  function handleBuscarHorarios() {
    if (medicoSelecionado && dataDesejada) {
      carregarConsultasDoDia(dataDesejada);
    }
  }

  function handleNovoAgendamento() {
    setDadosNovoAgendamento({
      id_paciente: '',
      id_medico: '',
      motivo: '',
      convenio: '',
      data: '',
      hora: ''
    });
    setPesquisaPaciente('');
    setPacientesFiltrados([]);
    setMostrarListaPacientes(false);
    setModalNovoAgendamento(true);
  }

  function handleVerCalendario() {
    navigate('/calendario');
  }

  async function handleSalvarNovoAgendamento() {
    try {
      const token = localStorage.getItem('token');
      
      // Combinar data e hora
      const dataHoraCompleta = `${dadosNovoAgendamento.data}T${dadosNovoAgendamento.hora}:00`;
      
      const response = await fetch(`${API_BASE_URL}/consultas`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          data_consulta: dataHoraCompleta,
          id_paciente: Number(dadosNovoAgendamento.id_paciente),
          id_medico: Number(dadosNovoAgendamento.id_medico),
          motivo: dadosNovoAgendamento.motivo
        })
      });

      if (response.ok) {
        alert('Agendamento criado com sucesso!');
        setModalNovoAgendamento(false);
        carregarConsultasDoDia();
      } else {
        const error = await response.json();
        alert(`Erro ao criar agendamento: ${error.error || 'Erro desconhecido'}`);
      }
    } catch (error) {
      console.error('Erro ao salvar agendamento:', error);
      alert('Erro ao criar agendamento');
    }
  }

  function handleCancelarNovoAgendamento() {
    setModalNovoAgendamento(false);
    setPesquisaPaciente('');
    setPacientesFiltrados([]);
    setMostrarListaPacientes(false);
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <MenuLateral />

      <main className="flex-1 sm:ml-64 p-6">
        {/* Cabeçalho */}
        <div className="flex items-center justify-end mb-6">
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-sm text-slate-700 font-medium">{recepcionistaNome}</div>
              <div className="text-xs text-slate-500">{tipoUsuario}</div>
            </div>
            <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center">
              <span className="text-gray-600 text-sm font-bold">
                {recepcionistaNome.charAt(0)}
              </span>
            </div>
          </div>
        </div>

        {/* Título da Agenda */}
        <div className="mb-4">
          <h2 className="text-2xl font-bold text-slate-800">
            Agenda do dia - {new Date().toLocaleDateString('pt-BR', { 
              day: '2-digit', 
              month: '2-digit', 
              year: 'numeric' 
            })}
          </h2>
        </div>

        {/* Tabela de Consultas */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden mb-6">
          <table className="w-full">
            <thead className="bg-teal-600 text-white">
              <tr>
                <th className="px-6 py-4 text-left font-semibold">Hora</th>
                <th className="px-6 py-4 text-left font-semibold">Pacientes</th>
                <th className="px-6 py-4 text-left font-semibold">Médico</th>
                <th className="px-6 py-4 text-left font-semibold">Convênio</th>
                <th className="px-6 py-4 text-left font-semibold">Sala</th>
                <th className="px-6 py-4 text-right font-semibold"></th>
              </tr>
            </thead>
            <tbody>
              {consultasDoDia.map((consulta, index) => (
                <tr 
                  key={consulta.id}
                  className={index % 2 === 1 ? 'bg-gray-100' : 'bg-white'}
                >
                  <td className="px-6 py-4 text-slate-700">{consulta.hora}</td>
                  <td className="px-6 py-4 text-slate-700">{consulta.paciente}</td>
                  <td className="px-6 py-4 text-slate-700">{consulta.medico}</td>
                  <td className="px-6 py-4 text-slate-700">{consulta.convenio}</td>
                  <td className="px-6 py-4 text-slate-700">{consulta.sala}</td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => handleVerMais(consulta.id)}
                      className="bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
                    >
                      Ver mais
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Seções Inferiores */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Agendamento Rápido */}
          <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
            <h2 className="text-xl font-semibold text-slate-800 mb-4">
              Agendamento Rápido
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Médico
                </label>
                <select
                  value={medicoSelecionado}
                  onChange={(e) => setMedicoSelecionado(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="">Selecione um médico</option>
                  {medicos.map((medico) => (
                    <option key={medico.id_medico} value={medico.nome}>
                      {medico.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Data Desejada
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={dataDesejada}
                    onChange={(e) => setDataDesejada(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <button
                onClick={handleBuscarHorarios}
                className="w-full bg-teal-600 hover:bg-teal-700 text-white py-3 rounded-md font-medium transition-colors flex items-center justify-center gap-2"
                disabled={!medicoSelecionado || !dataDesejada}
              >
                <IoSearchOutline className="text-xl" />
                Buscar horários
              </button>
            </div>
          </div>

          {/* Ações */}
          <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
            <h2 className="text-xl font-semibold text-slate-800 mb-4">Ações</h2>
            <div className="space-y-3">
              <button
                onClick={handleNovoAgendamento}
                className="w-full bg-teal-600 hover:bg-teal-700 text-white py-3 rounded-md font-medium transition-colors flex items-center justify-center gap-2"
              >
                <IoAddCircleOutline className="text-xl" />
                Novo Agendamento
              </button>

              <button
                onClick={handleVerCalendario}
                className="w-full bg-teal-600 hover:bg-teal-700 text-white py-3 rounded-md font-medium transition-colors flex items-center justify-center gap-2"
              >
                <IoCalendarOutline className="text-xl" />
                Ver Calendário Completo
              </button>
            </div>
          </div>
        </div>

        {/* Modal de Detalhes do Agendamento - Mesmo tamanho do modal de edição */}
        {modalAberto && consultaSelecionada && (
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4" style={{ backgroundColor: 'rgba(0, 0, 0, 0.05)' }}>
            <div className="bg-white rounded-lg shadow-2xl max-w-4xl w-full relative">
              {/* Cabeçalho do Modal */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h2 className="text-2xl font-bold text-slate-800">Detalhes do Agendamento</h2>
                <button
                  onClick={handleFecharModal}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <IoCloseOutline className="text-3xl" />
                </button>
              </div>

              {/* Conteúdo do Modal */}
              <div className="p-6 grid grid-cols-2 gap-x-8 gap-y-4">
                <div className="py-1">
                  <p className="text-sm text-gray-500 mb-2">Nome do Paciente:</p>
                  <p className="text-lg font-semibold text-slate-800 py-1">{consultaSelecionada.paciente}</p>
                </div>

                <div className="py-1">
                  <p className="text-sm text-gray-500 mb-2">Médico:</p>
                  <p className="text-lg font-semibold text-slate-800 py-1">{consultaSelecionada.medico}</p>
                </div>

                <div className="py-1">
                  <p className="text-sm text-gray-500 mb-2">Tipo da Consulta:</p>
                  <p className="text-lg font-semibold text-slate-800 py-1">
                    {consultaSelecionada.tipoConsulta || 'Consulta'}
                  </p>
                </div>

                <div className="py-1">
                  <p className="text-sm text-gray-500 mb-2">Convênio:</p>
                  <p className="text-lg font-semibold text-slate-800 py-1">{consultaSelecionada.convenio}</p>
                </div>

                <div className="py-1">
                  <p className="text-sm text-gray-500 mb-2">Data/Horário:</p>
                  <p className="text-lg font-semibold text-slate-800 py-1">
                    {consultaSelecionada.dataCompleta || `${consultaSelecionada.hora}`}
                  </p>
                </div>

                <div className="py-1">
                  <p className="text-sm text-gray-500 mb-2">Sala:</p>
                  <p className="text-lg font-semibold text-slate-800 py-1">{consultaSelecionada.sala}</p>
                </div>
              </div>

              {/* Ações do Modal */}
              <div className="p-6 border-t border-gray-200">
                <h3 className="text-lg font-semibold text-slate-800 mb-3">Ações</h3>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    onClick={handleCancelarAgendamento}
                    className="w-full bg-red-600 hover:bg-red-700 text-white py-3 rounded-md font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    <IoTrashOutline className="text-xl" />
                    Cancelar Agendamento
                  </button>

                  <button
                    onClick={handleEditarAgendamento}
                    className="w-full bg-teal-600 hover:bg-teal-700 text-white py-3 rounded-md font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    <IoCreateOutline className="text-xl" />
                    Editar Agendamento
                  </button>

                  <button
                    onClick={handleRemarcarConsulta}
                    className="w-full bg-gray-200 hover:bg-gray-300 text-gray-700 py-3 rounded-md font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    <IoTimeOutline className="text-xl" />
                    Remarcar Consulta
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal de Edição do Agendamento */}
        {modalEdicao && consultaSelecionada && (
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4" style={{ backgroundColor: 'rgba(0, 0, 0, 0.05)' }}>
            <div className="bg-white rounded-lg shadow-2xl max-w-4xl w-full relative">
              {/* Cabeçalho */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h2 className="text-2xl font-bold text-slate-800">Detalhes do Agendamento</h2>
                <button
                  onClick={() => setModalEdicao(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <IoCloseOutline className="text-3xl" />
                </button>
              </div>

              {/* Formulário de Edição */}
              <div className="p-6 grid grid-cols-2 gap-x-8 gap-y-4">
                <div>
                  <label className="block text-sm text-gray-500 mb-2">Nome do Paciente:</label>
                  <select
                    value={dadosEdicao.paciente}
                    onChange={(e) => {
                      const nomePaciente = e.target.value;
                      const pacienteEncontrado = pacientes.find(p => p.nome === nomePaciente);
                      setDadosEdicao({
                        ...dadosEdicao, 
                        paciente: nomePaciente,
                        convenio: pacienteEncontrado ? getConvenioPaciente(pacienteEncontrado.id_paciente) : ''
                      });
                    }}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    {pacientes.map((paciente) => (
                      <option key={paciente.id_paciente} value={paciente.nome}>
                        {paciente.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm text-gray-500 mb-2">Médico:</label>
                  <select
                    value={dadosEdicao.medico}
                    onChange={(e) => setDadosEdicao({...dadosEdicao, medico: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    {medicos.map((medico) => (
                      <option key={medico.id_medico} value={medico.nome}>
                        {medico.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm text-gray-500 mb-2">Data/Horário:</label>
                  <select
                    value={dadosEdicao.dataHorario}
                    onChange={(e) => setDadosEdicao({...dadosEdicao, dataHorario: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="25/10/2025 09:00">25/10/2025 09:00</option>
                    <option value="25/10/2025 10:00">25/10/2025 10:00</option>
                    <option value="25/10/2025 11:00">25/10/2025 11:00</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm text-gray-500 mb-2">Convênio:</label>
                  <input
                    type="text"
                    value={dadosEdicao.convenio}
                    disabled
                    className="w-full px-4 py-2 border border-gray-300 rounded-md text-lg font-semibold bg-gray-100 text-gray-600"
                  />
                </div>

                <div>
                  <label className="block text-sm text-gray-500 mb-2">Sala:</label>
                  <select
                    value={dadosEdicao.sala}
                    onChange={(e) => setDadosEdicao({...dadosEdicao, sala: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="C-01">C-01</option>
                    <option value="C-02">C-02</option>
                    <option value="C-03">C-03</option>
                  </select>
                </div>
              </div>

              {/* Ações */}
              <div className="p-6 border-t border-gray-200">
                <h3 className="text-lg font-semibold text-slate-800 mb-3">Ações</h3>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    onClick={handleCancelarEdicao}
                    className="w-full bg-red-600 hover:bg-red-700 text-white py-3 rounded-md font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    <IoTrashOutline className="text-xl" />
                    Cancelar Edição
                  </button>

                  <button
                    onClick={handleSalvarEdicao}
                    className="w-full bg-teal-600 hover:bg-teal-700 text-white py-3 rounded-md font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    <IoCreateOutline className="text-xl" />
                    Salvar Alterações
                  </button>

                  <button
                    onClick={handleCancelarRemarcacao}
                    className="w-full bg-gray-200 hover:bg-gray-300 text-gray-700 py-3 rounded-md font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    <IoTimeOutline className="text-xl" />
                    Remarcar Consulta
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal de Remarcação */}
        {modalRemarcacao && consultaSelecionada && (
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4" style={{ backgroundColor: 'rgba(0, 0, 0, 0.05)' }}>
            <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full relative">
              {/* Cabeçalho */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h2 className="text-2xl font-bold text-slate-800">Remarcar Consulta</h2>
                <button
                  onClick={() => setModalRemarcacao(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <IoCloseOutline className="text-3xl" />
                </button>
              </div>

              {/* Conteúdo */}
              <div className="p-6 space-y-4">
                <div className="bg-gray-50 p-4 rounded-md mb-4">
                  <p className="text-sm text-gray-500 mb-1">Paciente:</p>
                  <p className="text-lg font-semibold text-slate-800">{consultaSelecionada.paciente}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nova Data
                    </label>
                    <input
                      type="date"
                      value={dadosRemarcacao.novaData}
                      onChange={(e) => setDadosRemarcacao({...dadosRemarcacao, novaData: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Novo Horário
                    </label>
                    <select
                      value={dadosRemarcacao.novoHorario}
                      onChange={(e) => setDadosRemarcacao({...dadosRemarcacao, novoHorario: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                    >
                    <option value="">Selecione um horário</option>
                    <option value="08:00">08:00</option>
                    <option value="09:00">09:00</option>
                    <option value="10:00">10:00</option>
                    <option value="11:00">11:00</option>
                    <option value="12:00">12:00</option>
                    <option value="13:00">13:00</option>
                    <option value="14:00">14:00</option>
                    <option value="15:00">15:00</option>
                    <option value="16:00">16:00</option>
                    <option value="17:00">17:00</option>
                  </select>
                </div>
                </div>
              </div>

              {/* Ações */}
              <div className="p-6 border-t border-gray-200">
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={handleSalvarRemarcacao}
                    className="w-full bg-teal-600 hover:bg-teal-700 text-white py-3 rounded-md font-medium transition-colors"
                  >
                    Confirmar Remarcação
                  </button>

                  <button
                    onClick={handleCancelarRemarcacao}
                    className="w-full bg-gray-200 hover:bg-gray-300 text-gray-700 py-3 rounded-md font-medium transition-colors"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal Novo Agendamento */}
        {modalNovoAgendamento && (
          <div 
            className="fixed inset-0 flex items-center justify-center z-50"
            style={{ backgroundColor: 'rgba(0,0,0,0.05)' }}
            onClick={handleCancelarNovoAgendamento}
          >
            <div 
              className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Cabeçalho */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h2 className="text-2xl font-bold text-slate-800">Novo Agendamento</h2>
                <button
                  onClick={handleCancelarNovoAgendamento}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <IoCloseOutline className="text-3xl" />
                </button>
              </div>

              {/* Conteúdo */}
              <div className="p-6">
                {/* Grid de campos */}
                <div className="grid grid-cols-2 gap-6 mb-6">
                  <div className="relative">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Paciente *
                    </label>
                    <div className="flex gap-2">
                      <div className="flex-1 relative lista-pacientes-container">
                        <input
                          type="text"
                          value={pesquisaPaciente}
                          onChange={(e) => handlePesquisaPaciente(e.target.value)}
                          onFocus={() => {
                            if (pesquisaPaciente && pacientesFiltrados.length > 0) {
                              setMostrarListaPacientes(true);
                            }
                          }}
                          className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                          placeholder="Digite o nome do paciente..."
                          required
                        />
                        <IoSearchOutline className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-xl" />
                        
                        {/* Lista de pacientes filtrados */}
                        {mostrarListaPacientes && pacientesFiltrados.length > 0 && (
                          <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                            {pacientesFiltrados.map((paciente) => (
                              <div
                                key={paciente.id_paciente}
                                onClick={() => selecionarPaciente(paciente)}
                                className="px-4 py-2 hover:bg-teal-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                              >
                                {paciente.nome}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      
                      {/* Botão Novo Paciente */}
                      <button
                        type="button"
                        onClick={() => navigate('/pacientes/novo')}
                        className="px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 transition-colors flex items-center gap-2 whitespace-nowrap"
                        title="Cadastrar novo paciente"
                      >
                        <IoAddCircleOutline className="text-xl" />
                        Novo
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Médico *
                    </label>
                    <select
                      value={dadosNovoAgendamento.id_medico}
                      onChange={(e) => setDadosNovoAgendamento({...dadosNovoAgendamento, id_medico: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                      required
                    >
                      <option value="">Selecione um médico</option>
                      {medicos.map((medico) => (
                        <option key={medico.id_medico} value={medico.id_medico}>
                          {medico.nome}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Motivo da Consulta *
                    </label>
                    <input
                      type="text"
                      value={dadosNovoAgendamento.motivo}
                      onChange={(e) => setDadosNovoAgendamento({...dadosNovoAgendamento, motivo: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                      placeholder="Ex: Consulta de rotina"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Convênio *
                    </label>
                    <input
                      type="text"
                      value={dadosNovoAgendamento.convenio}
                      disabled
                      className="w-full px-4 py-2 border border-gray-300 rounded-md bg-gray-100 text-gray-600"
                      placeholder="Selecione um paciente primeiro"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Data *
                    </label>
                    <input
                      type="date"
                      value={dadosNovoAgendamento.data}
                      onChange={(e) => setDadosNovoAgendamento({...dadosNovoAgendamento, data: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Hora *
                    </label>
                    <select
                      value={dadosNovoAgendamento.hora}
                      onChange={(e) => setDadosNovoAgendamento({...dadosNovoAgendamento, hora: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                      required
                    >
                      <option value="">Selecione o horário</option>
                      {['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00']
                        .filter(horario => !horariosOcupados.includes(horario))
                        .map(horario => (
                          <option key={horario} value={horario}>{horario}</option>
                        ))
                      }
                    </select>
                  </div>
                </div>
              </div>

              {/* Ações */}
              <div className="p-6 border-t border-gray-200">
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={handleSalvarNovoAgendamento}
                    className="w-full bg-teal-600 hover:bg-teal-700 text-white py-3 rounded-md font-medium transition-colors"
                    disabled={!dadosNovoAgendamento.id_paciente || !dadosNovoAgendamento.id_medico || !dadosNovoAgendamento.data || !dadosNovoAgendamento.hora || !dadosNovoAgendamento.motivo}
                  >
                    Salvar Agendamento
                  </button>

                  <button
                    onClick={handleCancelarNovoAgendamento}
                    className="w-full bg-gray-200 hover:bg-gray-300 text-gray-700 py-3 rounded-md font-medium transition-colors"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
