import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { MenuLateral } from "../components/Menu";
import { API_BASE_URL } from '../config/api';
import { 
  IoChevronBackOutline, 
  IoChevronForwardOutline, 
  IoAddCircleOutline, 
  IoMenuOutline, 
  IoSearchOutline, 
  IoCloseOutline,
  IoTrashOutline,
  IoCreateOutline,
  IoTimeOutline
} from "react-icons/io5";

interface ConsultaCalendario {
  id: number;
  texto: string;
  linha: number; // em qual linha de horário começa (0-9 para 08:00-17:00)
  duracaoLinhas: number; // quantas linhas ocupa
  diaIndex: number; // índice do dia da semana
}

export default function Calendario() {
  const navigate = useNavigate();
  const [tipoVisualizacao, setTipoVisualizacao] = useState<"semanal" | "mensal">("semanal");
  const [usuarioNome, setUsuarioNome] = useState("Usuário");
  const [tipoUsuario, setTipoUsuario] = useState("MÉDICO");
  const [menuAberto, setMenuAberto] = useState(false);
  const [modalNovoAgendamento, setModalNovoAgendamento] = useState(false);
  const [modalDetalhes, setModalDetalhes] = useState(false);
  const [modalEdicao, setModalEdicao] = useState(false);
  const [modalRemarcacao, setModalRemarcacao] = useState(false);
  const [consultaSelecionada, setConsultaSelecionada] = useState<any>(null);
  
  // Estado para navegação de semanas/meses
  const [semanaAtual, setSemanaAtual] = useState(0); // 0 = semana atual, -1 = anterior, +1 = próxima
  const [mesAtual, setMesAtual] = useState(new Date().getMonth()); // 0-11
  const [anoAtual, setAnoAtual] = useState(new Date().getFullYear());
  
  const [medicos, setMedicos] = useState<Array<{id_medico: number, nome: string}>>([]);
  const [pacientes, setPacientes] = useState<Array<{id_paciente: number, nome: string}>>([]);
  const [consultas, setConsultas] = useState<any[]>([]);
  const [horariosOcupados, setHorariosOcupados] = useState<string[]>([]);
  const [horariosOcupadosEdicao, setHorariosOcupadosEdicao] = useState<string[]>([]);
  const [horariosOcupadosRemarcacao, setHorariosOcupadosRemarcacao] = useState<string[]>([]);

  const [dadosNovoAgendamento, setDadosNovoAgendamento] = useState({
    id_paciente: '',
    id_medico: '',
    motivo: '',
    data: '',
    hora: ''
  });

  const [dadosRemarcacao, setDadosRemarcacao] = useState({
    novaData: '',
    novoHorario: ''
  });

  const [dadosEdicao, setDadosEdicao] = useState({
    data: '',
    hora: '',
    motivo: ''
  });

  // Carregar médicos, pacientes e consultas ao montar o componente
  useEffect(() => {
    // Carregar nome do usuário e tipo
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
            setUsuarioNome(medico.nome || auth.username || 'Usuário');
          } catch {
            setUsuarioNome(auth.username || 'Usuário');
          }
        } else {
          setUsuarioNome(auth.username || 'Usuário');
        }
      } catch (e) {
        console.error('Erro ao parsear auth:', e);
      }
    }
    
    carregarMedicos();
    carregarPacientes();
  }, []);

  // Carregar consultas quando mudar o período
  useEffect(() => {
    carregarConsultas();
  }, [semanaAtual, mesAtual, anoAtual, tipoVisualizacao]);

  // Buscar horários ocupados quando médico e data mudarem
  useEffect(() => {
    if (dadosNovoAgendamento.id_medico && dadosNovoAgendamento.data) {
      buscarHorariosOcupados();
    } else {
      setHorariosOcupados([]);
    }
  }, [dadosNovoAgendamento.id_medico, dadosNovoAgendamento.data]);

  // Buscar horários ocupados para edição
  useEffect(() => {
    if (consultaSelecionada && dadosEdicao.data) {
      buscarHorariosOcupadosEdicao();
    } else {
      setHorariosOcupadosEdicao([]);
    }
  }, [dadosEdicao.data]);

  // Buscar horários ocupados para remarcação
  useEffect(() => {
    if (consultaSelecionada && dadosRemarcacao.novaData) {
      buscarHorariosOcupadosRemarcacao();
    } else {
      setHorariosOcupadosRemarcacao([]);
    }
  }, [dadosRemarcacao.novaData]);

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

  const buscarHorariosOcupadosEdicao = async () => {
    if (!consultaSelecionada) return;
    
    try {
      const token = localStorage.getItem('token');
      const idMedico = consultaSelecionada.medico?.id_medico || consultaSelecionada.id_medico;
      const response = await fetch(
        `${API_BASE_URL}/consultas?id_medico=${idMedico}&data=${dadosEdicao.data}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.ok) {
        const consultasDoDia = await response.json();
        // Filtrar a consulta atual para não considerá-la como ocupada
        const horariosOcupadosArray = consultasDoDia
          .filter((c: any) => c.id_consulta !== consultaSelecionada.id_consulta)
          .map((consulta: any) => {
            const dataConsulta = new Date(consulta.data_consulta);
            return `${String(dataConsulta.getHours()).padStart(2, '0')}:00`;
          });
        setHorariosOcupadosEdicao(horariosOcupadosArray);
      }
    } catch (error) {
      console.error('Erro ao buscar horários ocupados:', error);
    }
  };

  const buscarHorariosOcupadosRemarcacao = async () => {
    if (!consultaSelecionada) return;
    
    try {
      const token = localStorage.getItem('token');
      const idMedico = consultaSelecionada.medico?.id_medico || consultaSelecionada.id_medico;
      const response = await fetch(
        `${API_BASE_URL}/consultas?id_medico=${idMedico}&data=${dadosRemarcacao.novaData}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.ok) {
        const consultasDoDia = await response.json();
        // Filtrar a consulta atual para não considerá-la como ocupada
        const horariosOcupadosArray = consultasDoDia
          .filter((c: any) => c.id_consulta !== consultaSelecionada.id_consulta)
          .map((consulta: any) => {
            const dataConsulta = new Date(consulta.data_consulta);
            return `${String(dataConsulta.getHours()).padStart(2, '0')}:00`;
          });
        setHorariosOcupadosRemarcacao(horariosOcupadosArray);
      }
    } catch (error) {
      console.error('Erro ao buscar horários ocupados:', error);
    }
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

  const carregarConsultas = async () => {
    try {
      const token = localStorage.getItem('token');
      let dataInicio, dataFim;

      if (tipoVisualizacao === 'semanal') {
        // Calcular data de início e fim da semana
        const hoje = new Date();
        const diaAtualDaSemana = hoje.getDay();
        const diasParaSegunda = diaAtualDaSemana === 0 ? -6 : 1 - diaAtualDaSemana;
        const primeiroDia = new Date(hoje);
        primeiroDia.setDate(hoje.getDate() + diasParaSegunda + (semanaAtual * 7));
        
        dataInicio = primeiroDia.toISOString().split('T')[0];
        
        const ultimoDia = new Date(primeiroDia);
        ultimoDia.setDate(primeiroDia.getDate() + 7);
        dataFim = ultimoDia.toISOString().split('T')[0];
      } else {
        // Calcular data de início e fim do mês
        const primeiroDia = new Date(anoAtual, mesAtual, 1);
        const ultimoDia = new Date(anoAtual, mesAtual + 1, 0);
        
        dataInicio = primeiroDia.toISOString().split('T')[0];
        dataFim = ultimoDia.toISOString().split('T')[0];
      }

      const response = await fetch(
        `${API_BASE_URL}/consultas?data_inicio=${dataInicio}&data_fim=${dataFim}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.ok) {
        const data = await response.json();
        setConsultas(data);
      }
    } catch (error) {
      console.error('Erro ao carregar consultas:', error);
    }
  };

  // Função para obter o título do período (Semana ou Mês)
  const getTituloPeriodo = () => {
    if (tipoVisualizacao === "semanal") {
      // Usar a mesma lógica de gerarDiasDaSemana() para consistência
      const hoje = new Date();
      const diaAtualDaSemana = hoje.getDay();
      
      // Calcular segunda-feira da semana atual
      const diasParaSegunda = diaAtualDaSemana === 0 ? -6 : 1 - diaAtualDaSemana;
      const primeiroDiaSemana = new Date(hoje);
      primeiroDiaSemana.setDate(hoje.getDate() + diasParaSegunda + (semanaAtual * 7));
      
      const ultimoDiaSemana = new Date(primeiroDiaSemana);
      ultimoDiaSemana.setDate(primeiroDiaSemana.getDate() + 6); // Domingo
      
      const diaInicio = primeiroDiaSemana.getDate();
      const mesInicio = primeiroDiaSemana.getMonth();
      const diaFim = ultimoDiaSemana.getDate();
      const mesFim = ultimoDiaSemana.getMonth();
      
      // Nomes dos meses abreviados
      const mesesAbrev = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
      
      if (mesInicio === mesFim) {
        return `Semana ${diaInicio} - ${diaFim}/${String(mesFim + 1).padStart(2, '0')}`;
      } else {
        return `Semana ${diaInicio}/${String(mesInicio + 1).padStart(2, '0')} - ${diaFim}/${String(mesFim + 1).padStart(2, '0')}`;
      }
    } else {
      // Visualização mensal
      const meses = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 
                     'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
      return `${meses[mesAtual]} ${anoAtual}`;
    }
  };

  const avancarPeriodo = () => {
    if (tipoVisualizacao === "semanal") {
      setSemanaAtual(semanaAtual + 1);
    } else {
      if (mesAtual === 11) {
        setMesAtual(0);
        setAnoAtual(anoAtual + 1);
      } else {
        setMesAtual(mesAtual + 1);
      }
    }
  };

  const voltarPeriodo = () => {
    if (tipoVisualizacao === "semanal") {
      setSemanaAtual(semanaAtual - 1);
    } else {
      if (mesAtual === 0) {
        setMesAtual(11);
        setAnoAtual(anoAtual - 1);
      } else {
        setMesAtual(mesAtual - 1);
      }
    }
  };

  const alterarVisualizacao = (tipo: "semanal" | "mensal") => {
    setTipoVisualizacao(tipo);
    if (tipo === "mensal") {
      // Ao voltar para mensal, mostrar o mês atual
      setMesAtual(new Date().getMonth());
      setAnoAtual(new Date().getFullYear());
    } else {
      // Ao voltar para semanal, mostrar a semana atual
      setSemanaAtual(0);
    }
  };

  // Função para gerar os dias do mês em formato de grade
  const gerarDiasDoMes = () => {
    const primeiroDia = new Date(anoAtual, mesAtual, 1);
    const ultimoDia = new Date(anoAtual, mesAtual + 1, 0);
    const diasNoMes = ultimoDia.getDate();
    const diaSemanaInicio = primeiroDia.getDay(); // 0 = Domingo, 1 = Segunda, etc
    
    const dias = [];
    
    // Deixar domingo como primeiro dia da semana (coluna 0)
    // Se o mês começa no domingo (0), não precisa de dias vazios
    // Se começa na segunda (1), precisa de 1 dia vazio, etc
    const diasVaziosInicio = diaSemanaInicio;
    
    // Adicionar dias vazios no início
    for (let i = 0; i < diasVaziosInicio; i++) {
      dias.push(null);
    }
    
    // Adicionar os dias do mês
    for (let dia = 1; dia <= diasNoMes; dia++) {
      dias.push(dia);
    }
    
    // Adicionar dias vazios no final para completar a grade (múltiplo de 7)
    const totalCelulas = dias.length;
    const diasVaziosFinal = totalCelulas % 7 === 0 ? 0 : 7 - (totalCelulas % 7);
    for (let i = 0; i < diasVaziosFinal; i++) {
      dias.push(null);
    }
    
    return dias;
  };

  // Função para obter número de consultas de um dia
  const getNumeroConsultasDia = (dia: number) => {
    // Contar consultas reais para esse dia
    const count = consultas.filter((consulta: any) => {
      const dataConsulta = new Date(consulta.data_consulta);
      return (
        dataConsulta.getDate() === dia &&
        dataConsulta.getMonth() === mesAtual &&
        dataConsulta.getFullYear() === anoAtual
      );
    }).length;
    
    return count;
  };

  const handleCancelarNovoAgendamento = () => {
    setModalNovoAgendamento(false);
    setDadosNovoAgendamento({
      id_paciente: '',
      id_medico: '',
      motivo: '',
      data: '',
      hora: ''
    });
  };

  const handleAbrirDetalhes = async (consulta: any) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/consultas/${consulta.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const detalhes = await response.json();
        setConsultaSelecionada(detalhes);
        setModalDetalhes(true);
      } else {
        alert('Erro ao carregar detalhes da consulta');
      }
    } catch (error) {
      console.error('Erro ao buscar detalhes:', error);
      alert('Erro ao carregar detalhes da consulta');
    }
  };

  const handleFecharDetalhes = () => {
    setModalDetalhes(false);
    setConsultaSelecionada(null);
  };

  const handleCancelarAgendamento = async () => {
    if (!consultaSelecionada || !confirm('Tem certeza que deseja cancelar este agendamento?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/consultas/${consultaSelecionada.id_consulta}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        alert('Agendamento cancelado com sucesso!');
        handleFecharDetalhes();
        carregarConsultas();
      } else {
        alert('Erro ao cancelar agendamento');
      }
    } catch (error) {
      console.error('Erro ao cancelar:', error);
      alert('Erro ao cancelar agendamento');
    }
  };

  const handleEditarAgendamento = () => {
    if (!consultaSelecionada) return;
    
    // Preencher dados de edição
    const dataConsulta = new Date(consultaSelecionada.data_consulta);
    const dataFormatada = dataConsulta.toISOString().split('T')[0];
    const horaFormatada = `${String(dataConsulta.getHours()).padStart(2, '0')}:00`;
    
    setDadosEdicao({
      data: dataFormatada,
      hora: horaFormatada,
      motivo: consultaSelecionada.motivo || ''
    });
    
    setModalDetalhes(false);
    setModalEdicao(true);
    
    // Buscar horários ocupados imediatamente após definir a data
    setTimeout(() => {
      buscarHorariosOcupadosEdicao();
    }, 100);
  };

  const handleSalvarEdicao = async () => {
    if (!consultaSelecionada) return;

    if (!dadosEdicao.data || !dadosEdicao.hora || !dadosEdicao.motivo) {
      alert('Por favor, preencha todos os campos');
      return;
    }

    try {
      const dataHoraCompleta = `${dadosEdicao.data}T${dadosEdicao.hora}:00`;

      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/consultas/${consultaSelecionada.id_consulta}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          data_consulta: dataHoraCompleta,
          motivo: dadosEdicao.motivo,
          id_paciente: consultaSelecionada.paciente?.id_paciente || consultaSelecionada.id_paciente,
          id_medico: consultaSelecionada.medico?.id_medico || consultaSelecionada.id_medico
        })
      });

      if (response.ok) {
        alert('Consulta editada com sucesso!');
        setModalEdicao(false);
        setDadosEdicao({ data: '', hora: '', motivo: '' });
        setConsultaSelecionada(null);
        carregarConsultas();
      } else {
        const errorData = await response.json();
        console.error('Erro da API:', errorData);
        alert(`Erro ao editar consulta: ${errorData.error || 'Erro desconhecido'}`);
      }
    } catch (error) {
      console.error('Erro ao editar:', error);
      alert('Erro ao editar consulta');
    }
  };

  const handleRemarcarConsulta = () => {
    setModalDetalhes(false);
    setModalRemarcacao(true);
    setDadosRemarcacao({
      novaData: '',
      novoHorario: ''
    });
  };

  const handleSalvarRemarcacao = async () => {
    if (!consultaSelecionada) return;

    if (!dadosRemarcacao.novaData || !dadosRemarcacao.novoHorario) {
      alert('Por favor, preencha a nova data e horário');
      return;
    }

    try {
      const dataHoraCompleta = `${dadosRemarcacao.novaData}T${dadosRemarcacao.novoHorario}:00`;

      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/consultas/${consultaSelecionada.id_consulta}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          data_consulta: dataHoraCompleta,
          motivo: consultaSelecionada.motivo,
          id_paciente: consultaSelecionada.paciente?.id_paciente || consultaSelecionada.id_paciente,
          id_medico: consultaSelecionada.medico?.id_medico || consultaSelecionada.id_medico
        })
      });

      if (response.ok) {
        alert('Consulta remarcada com sucesso!');
        setModalRemarcacao(false);
        setDadosRemarcacao({ novaData: '', novoHorario: '' });
        setConsultaSelecionada(null);
        carregarConsultas();
      } else {
        const errorData = await response.json();
        console.error('Erro da API:', errorData);
        alert(`Erro ao remarcar consulta: ${errorData.error || 'Erro desconhecido'}`);
      }
    } catch (error) {
      console.error('Erro ao remarcar:', error);
      alert('Erro ao remarcar consulta');
    }
  };

  const handleSalvarNovoAgendamento = async () => {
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
        handleCancelarNovoAgendamento();
        carregarConsultas();
      } else {
        const error = await response.json();
        alert(`Erro ao criar agendamento: ${error.error || 'Erro desconhecido'}`);
      }
    } catch (error) {
      console.error('Erro ao salvar agendamento:', error);
      alert('Erro ao criar agendamento');
    }
  };

  // Função para gerar os dias da semana (Segunda a Domingo) com datas reais
  const gerarDiasDaSemana = () => {
    const hoje = new Date();
    const primeiroDiaSemana = new Date(hoje);
    
    // Calcular a segunda-feira da semana baseada em semanaAtual
    const diaAtualDaSemana = hoje.getDay(); // 0 = Domingo, 1 = Segunda, ..., 6 = Sábado
    const diasAteSegunda = diaAtualDaSemana === 0 ? -6 : 1 - diaAtualDaSemana;
    
    primeiroDiaSemana.setDate(hoje.getDate() + diasAteSegunda + (semanaAtual * 7));
    
    const diasSemana = [];
    const diasNomes = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
    
    for (let i = 0; i < 7; i++) {
      const dia = new Date(primeiroDiaSemana);
      dia.setDate(primeiroDiaSemana.getDate() + i);
      
      diasSemana.push({
        nome: diasNomes[i],
        dia: dia.getDate(),
        mes: dia.getMonth(),
        ano: dia.getFullYear(),
        label: `${diasNomes[i]} ${dia.getDate()}`
      });
    }
    
    return diasSemana;
  };

  const diasSemanaCalculados = gerarDiasDaSemana();

  // Horários de 08:00 às 17:00
  const horarios = [
    "08:00", "09:00", "10:00", "11:00", "12:00",
    "13:00", "14:00", "15:00", "16:00", "17:00"
  ];

  // Função para converter consultas da API em posições no calendário
  const processarConsultasParaCalendario = (): { [key: string]: ConsultaCalendario } => {
    const consultasPosicionadas: { [key: string]: ConsultaCalendario } = {};
    
    consultas.forEach((consulta: any) => {
      const dataConsulta = new Date(consulta.data_consulta);
      const hora = dataConsulta.getHours();
      
      // Encontrar o índice do dia na semana (0-6 para Segunda a Domingo)
      let diaIndex = -1;
      diasSemanaCalculados.forEach((diaObj, index) => {
        if (
          diaObj.dia === dataConsulta.getDate() &&
          diaObj.mes === dataConsulta.getMonth() &&
          diaObj.ano === dataConsulta.getFullYear()
        ) {
          diaIndex = index;
        }
      });
      
      // Encontrar a linha de horário (0-9 para 08:00-17:00)
      const linhaHorario = hora - 8;
      
      if (diaIndex >= 0 && linhaHorario >= 0 && linhaHorario < 10) {
        const chave = `${diaIndex}-${linhaHorario}`;
        consultasPosicionadas[chave] = {
          id: consulta.id_consulta,
          texto: `${consulta.motivo} - ${consulta.paciente.nome}`,
          linha: linhaHorario,
          duracaoLinhas: 1,
          diaIndex
        };
      }
    });
    
    return consultasPosicionadas;
  };

  const consultasPorPosicao = processarConsultasParaCalendario();


  return (
    <div className="flex min-h-screen bg-gray-50">
      {menuAberto && <MenuLateral />}
      
      <main className={`flex-1 p-6 transition-all duration-300 ${menuAberto ? 'sm:ml-64' : ''}`}>
        <div className="max-w-full mx-auto">
          {/* Cabeçalho */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              {/* Logo IntegraMed com botão de menu */}
              <button 
                onClick={() => setMenuAberto(!menuAberto)}
                className="flex items-center gap-2 hover:opacity-80 transition-opacity"
              >
                <IoMenuOutline className="text-2xl text-gray-600" />
                <h1 className="text-2xl font-bold text-teal-600">IntegraMed</h1>
              </button>
              
              <div className="h-8 w-px bg-gray-300 mx-2"></div>
              
              <button 
                onClick={voltarPeriodo}
                className="text-gray-400 hover:text-gray-600"
              >
                <IoChevronBackOutline className="text-xl" />
              </button>
              <div>
                <h2 className="text-lg font-medium text-gray-700">{getTituloPeriodo()}</h2>
              </div>
              <button 
                onClick={avancarPeriodo}
                className="text-gray-400 hover:text-gray-600"
              >
                <IoChevronForwardOutline className="text-xl" />
              </button>
            </div>

            <div className="flex items-center gap-4">
              {/* Toggle Semanal/Mês */}
              <div className="flex bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => alterarVisualizacao("semanal")}
                  className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    tipoVisualizacao === "semanal"
                      ? "bg-white text-gray-800 shadow-sm"
                      : "text-gray-600"
                  }`}
                >
                  Semana
                </button>
                <button
                  onClick={() => alterarVisualizacao("mensal")}
                  className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    tipoVisualizacao === "mensal"
                      ? "bg-white text-gray-800 shadow-sm"
                      : "text-gray-600"
                  }`}
                >
                  Mês
                </button>
              </div>

              {/* Botão Novo Agendamento */}
              <button 
                onClick={() => setModalNovoAgendamento(true)}
                className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                <IoAddCircleOutline className="text-lg" />
                Novo Agendamento
              </button>

              {/* Avatar do usuário */}
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-sm font-medium text-gray-800">{usuarioNome}</div>
                  <div className="text-xs text-gray-400">{tipoUsuario}</div>
                </div>
                <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center">
                  <span className="text-gray-600 text-sm font-bold">
                    {usuarioNome.charAt(0)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Calendário */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            {tipoVisualizacao === "semanal" ? (
              // Visualização Semanal
              <>
                {/* Cabeçalho dos dias */}
                <div className="grid grid-cols-[80px_repeat(8,1fr)] border-b border-gray-200 bg-gray-50">
                  <div className="p-3"></div>
                  {diasSemanaCalculados.map((diaObj, index) => (
                    <div
                      key={index}
                      className="p-3 text-center text-sm font-medium text-gray-700 border-l border-gray-200"
                    >
                      {diaObj.label}
                    </div>
                  ))}
                </div>

                {/* Grade de horários */}
                <div className="relative">
                  {horarios.map((horario, horarioIndex) => (
                    <div key={horarioIndex} className="grid grid-cols-[80px_repeat(8,1fr)] border-b border-gray-100">
                      {/* Coluna de horários */}
                      <div className="p-3 text-xs text-gray-400 text-right bg-gray-50 border-r border-gray-200 h-[60px] flex items-center justify-end">
                        {horario}
                      </div>

                      {/* Colunas de dias */}
                      {diasSemanaCalculados.map((diaObj, diaIndex) => {
                        const chave = `${diaIndex}-${horarioIndex}`;
                        const consulta = consultasPorPosicao[chave];
                        
                        return (
                          <div
                            key={diaIndex}
                            className="p-1.5 border-l border-gray-100 h-[60px] relative hover:bg-gray-50 transition-colors"
                          >
                            {consulta && (
                              <div
                                className="bg-teal-600 text-white p-2 rounded text-xs font-medium cursor-pointer hover:bg-teal-700 transition-colors flex items-center"
                                style={{
                                  height: `${consulta.duracaoLinhas * 60 - 4}px`,
                                }}
                                onClick={() => handleAbrirDetalhes(consulta)}
                              >
                                {consulta.texto}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </>
            ) : (
              // Visualização Mensal
              <>
                {/* Cabeçalho dos dias da semana */}
                <div className="grid grid-cols-7 border-b border-gray-200 bg-gray-50">
                  {['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'].map((diaSemana, index) => (
                    <div
                      key={index}
                      className="p-3 text-center text-sm font-medium text-gray-700 border-l border-gray-200 first:border-l-0"
                    >
                      {diaSemana}
                    </div>
                  ))}
                </div>

                {/* Grade de dias do mês */}
                <div className="grid grid-cols-7">
                  {gerarDiasDoMes().map((dia, index) => {
                    const numeroConsultas = dia ? getNumeroConsultasDia(dia) : 0;
                    const hoje = new Date();
                    const ehHoje = dia === hoje.getDate() && mesAtual === hoje.getMonth() && anoAtual === hoje.getFullYear();
                    
                    return (
                      <div
                        key={index}
                        className={`min-h-[100px] p-3 border-b border-l border-gray-100 hover:bg-gray-50 transition-colors cursor-pointer ${
                          index % 7 === 0 ? 'border-l-0' : ''
                        } ${dia ? '' : 'bg-gray-50'}`}
                      >
                        {dia && (
                          <>
                            <div className={`text-2xl font-semibold mb-2 ${ehHoje ? 'text-teal-600' : 'text-gray-800'}`}>
                              {dia}
                            </div>
                            {numeroConsultas > 0 && (
                              <div className="bg-teal-600 text-white text-xs font-medium px-2 py-1 rounded inline-block">
                                {numeroConsultas}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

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
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Paciente *
                    </label>
                    <select
                      value={dadosNovoAgendamento.id_paciente}
                      onChange={(e) => setDadosNovoAgendamento({...dadosNovoAgendamento, id_paciente: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                      required
                    >
                      <option value="">Selecione um paciente</option>
                      {pacientes.map((paciente) => (
                        <option key={paciente.id_paciente} value={paciente.id_paciente}>
                          {paciente.nome}
                        </option>
                      ))}
                    </select>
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

        {/* Modal Detalhes da Consulta */}
        {modalDetalhes && consultaSelecionada && (
          <div 
            className="fixed inset-0 flex items-center justify-center z-50 p-4"
            style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
            onClick={handleFecharDetalhes}
          >
            <div 
              className="bg-white rounded-lg shadow-2xl max-w-4xl w-full"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Cabeçalho */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h2 className="text-2xl font-bold text-slate-800">Detalhes do Agendamento</h2>
                <button 
                  onClick={handleFecharDetalhes}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <IoCloseOutline className="text-3xl" />
                </button>
              </div>

              {/* Conteúdo */}
              <div className="p-6 grid grid-cols-2 gap-x-8 gap-y-4">
                <div className="py-1">
                  <p className="text-sm text-gray-500 mb-2">Nome do Paciente:</p>
                  <p className="text-lg font-semibold text-slate-800 py-1">
                    {consultaSelecionada.paciente?.nome || 'Não informado'}
                  </p>
                </div>

                <div className="py-1">
                  <p className="text-sm text-gray-500 mb-2">Médico:</p>
                  <p className="text-lg font-semibold text-slate-800 py-1">
                    {consultaSelecionada.medico?.nome || 'Não informado'}
                  </p>
                </div>

                <div className="py-1">
                  <p className="text-sm text-gray-500 mb-2">Tipo da Consulta:</p>
                  <p className="text-lg font-semibold text-slate-800 py-1">
                    {consultaSelecionada.motivo || 'Consulta'}
                  </p>
                </div>

                <div className="py-1">
                  <p className="text-sm text-gray-500 mb-2">Convênio:</p>
                  <p className="text-lg font-semibold text-slate-800 py-1">
                    {consultaSelecionada.paciente?.id_paciente 
                      ? ['SUS', 'Bradesco Saúde', 'Amil'][consultaSelecionada.paciente.id_paciente % 3]
                      : 'Não informado'}
                  </p>
                </div>

                <div className="py-1">
                  <p className="text-sm text-gray-500 mb-2">Data/Horário:</p>
                  <p className="text-lg font-semibold text-slate-800 py-1">
                    {consultaSelecionada.data_consulta 
                      ? `${new Date(consultaSelecionada.data_consulta).toLocaleDateString('pt-BR')}, ${new Date(consultaSelecionada.data_consulta).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
                      : 'Não informado'}
                  </p>
                </div>

                <div className="py-1">
                  <p className="text-sm text-gray-500 mb-2">Sala:</p>
                  <p className="text-lg font-semibold text-slate-800 py-1">C-01</p>
                </div>
              </div>

              {/* Ações */}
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

        {/* Modal de Remarcação */}
        {modalRemarcacao && consultaSelecionada && (
          <div 
            className="fixed inset-0 flex items-center justify-center z-50 p-4"
            style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
          >
            <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full">
              {/* Cabeçalho */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <div className="flex items-center gap-3">
                  <IoTimeOutline className="text-3xl text-teal-600" />
                  <h2 className="text-2xl font-bold text-slate-800">Remarcar Consulta</h2>
                </div>
                <button 
                  onClick={() => setModalRemarcacao(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <IoCloseOutline className="text-3xl" />
                </button>
              </div>

              {/* Conteúdo */}
              <div className="p-6">
                <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600">Agendamento atual:</p>
                  <p className="text-lg font-semibold text-slate-800">
                    {consultaSelecionada.paciente?.nome} - {consultaSelecionada.data_consulta 
                      ? `${new Date(consultaSelecionada.data_consulta).toLocaleDateString('pt-BR')}, ${new Date(consultaSelecionada.data_consulta).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
                      : 'Data não informada'}
                  </p>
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
                      {['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00']
                        .filter(hora => !horariosOcupadosRemarcacao.includes(hora))
                        .map(hora => (
                          <option key={hora} value={hora}>{hora}</option>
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
                    onClick={handleSalvarRemarcacao}
                    className="w-full bg-teal-600 hover:bg-teal-700 text-white py-3 rounded-md font-medium transition-colors"
                  >
                    Salvar Remarcação
                  </button>

                  <button
                    onClick={() => setModalRemarcacao(false)}
                    className="w-full bg-gray-200 hover:bg-gray-300 text-gray-700 py-3 rounded-md font-medium transition-colors"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal de Edição */}
        {modalEdicao && consultaSelecionada && (
          <div 
            className="fixed inset-0 flex items-center justify-center z-50 p-4"
            style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
          >
            <div className="bg-white rounded-lg shadow-2xl max-w-3xl w-full">
              {/* Cabeçalho */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <div className="flex items-center gap-3">
                  <IoCreateOutline className="text-3xl text-teal-600" />
                  <h2 className="text-2xl font-bold text-slate-800">Editar Consulta</h2>
                </div>
                <button 
                  onClick={() => setModalEdicao(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <IoCloseOutline className="text-3xl" />
                </button>
              </div>

              {/* Conteúdo */}
              <div className="p-6">
                <div className="grid grid-cols-2 gap-6 mb-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Paciente
                    </label>
                    <input
                      type="text"
                      value={consultaSelecionada.paciente?.nome || ''}
                      disabled
                      className="w-full px-4 py-2 bg-gray-100 border border-gray-300 rounded-md text-gray-600"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Médico
                    </label>
                    <input
                      type="text"
                      value={consultaSelecionada.medico?.nome || ''}
                      disabled
                      className="w-full px-4 py-2 bg-gray-100 border border-gray-300 rounded-md text-gray-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6 mb-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Data
                    </label>
                    <input
                      type="date"
                      value={dadosEdicao.data}
                      onChange={(e) => setDadosEdicao({...dadosEdicao, data: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Horário
                    </label>
                    <select
                      value={dadosEdicao.hora}
                      onChange={(e) => setDadosEdicao({...dadosEdicao, hora: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                    >
                      <option value="">Selecione um horário</option>
                      {['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00']
                        .filter(hora => !horariosOcupadosEdicao.includes(hora) || hora === dadosEdicao.hora)
                        .map(hora => (
                          <option key={hora} value={hora}>{hora}</option>
                        ))
                      }
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Motivo
                  </label>
                  <textarea
                    value={dadosEdicao.motivo}
                    onChange={(e) => setDadosEdicao({...dadosEdicao, motivo: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                    rows={3}
                  />
                </div>
              </div>

              {/* Ações */}
              <div className="p-6 border-t border-gray-200">
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={handleSalvarEdicao}
                    className="w-full bg-teal-600 hover:bg-teal-700 text-white py-3 rounded-md font-medium transition-colors"
                  >
                    Salvar Alterações
                  </button>

                  <button
                    onClick={() => setModalEdicao(false)}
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
