import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom' 
import { MenuLateral } from '../components/Menu'
import { IoChevronBackOutline, IoChevronForwardOutline, IoPersonOutline } from 'react-icons/io5'
import { API_BASE_URL } from '../config/api';

type ConsultaBackend = {
  id_consulta: number
  data_consulta: string
  motivo: string
  diagnostico: string
  receita: string
  paciente: {
    id_paciente: number 
    nome: string
    cpf: string
    telefone: string
    email: string
  }
}

type DashboardData = {
  totalConsultasHoje: number
  consultasDoDia: ConsultaBackend[]
  proximaConsulta: ConsultaBackend | null
  consultasSemana: Array<{
    data_consulta: string
    _count: { id_consulta: number }
  }>
}

// <-- MUDANÇA 2 (PARTE A): Adicionar 'idPaciente' ao tipo
type Consulta = {
  titulo: string
  paciente?: string
  inicio: string // HH:mm
  fim: string // HH:mm
  idPaciente: number 
}

export default function Home() {
  const [loading, setLoading] = useState(true)
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null)
  const [usuarioNome, setUsuarioNome] = useState('Usuário')
  const [tipoUsuario, setTipoUsuario] = useState<string>('')
  const [idUsuario, setIdUsuario] = useState<number | null>(null)
  const [dataSelecionada, setDataSelecionada] = useState(new Date())
  const [dataSource, setDataSource] = useState<'api' | 'mock' | ''>('')

  
  useEffect(() => {
    const authStr = localStorage.getItem('auth')
    const medicoStr = localStorage.getItem('medico')
    
    if (authStr) {
      try {
        const auth = JSON.parse(authStr)
        setIdUsuario(auth.id)
        setTipoUsuario(auth.tipo || '')
        
        // Tenta pegar o nome real do objeto medico
        if (medicoStr) {
          try {
            const medico = JSON.parse(medicoStr)
            setUsuarioNome(medico.nome || auth.username || 'Usuário')
          } catch {
            setUsuarioNome(auth.username || 'Usuário')
          }
        } else {
          setUsuarioNome(auth.username || 'Usuário')
        }
      } catch (e) {
        console.error('Erro ao parsear auth:', e)
      }
    } else {
      setUsuarioNome('USUÁRIO')
      setIdUsuario(1) 
    }
  }, [])

  useEffect(() => {
    if (!idUsuario) return

    const fetchDashboard = async () => {
      setLoading(true)
      try {
        const token = localStorage.getItem('token')
        const dateStr = dataSelecionada.toISOString().slice(0, 10)
  console.log('[Home] solicitando dashboard para', dateStr, 'idUsuario=', idUsuario)
  const response = await fetch(`${API_BASE_URL}/inicio/dashboard?id_usuario=${idUsuario}&data=${dateStr}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        })

        if (!response.ok) {
          throw new Error('Erro ao buscar dados do dashboard')
        }

  const data: DashboardData = await response.json()
  console.log('[Home] resposta API:', data)
  setDashboardData(data)
  setDataSource('api')
      } catch (error) {
  console.error('Erro ao carregar dashboard:', error)
  setDataSource('mock')
        const dia = new Date(dataSelecionada)
        const day = dia.getDate()

        const nomes = ['Maria Santos', 'João Silva', 'Ana Pereira', 'Carlos Lima', 'Mariana Souza', 'Pedro Alves']

        const horarios = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17]

        const quantidade = (day % 4) 

        const consultasDoDiaMock: ConsultaBackend[] = []
        for (let i = 0; i < quantidade; i++) {
          const h = horarios[(day + i) % horarios.length]
          const dt = new Date(dia)
          dt.setHours(h, 0, 0, 0)
          consultasDoDiaMock.push({
            id_consulta: i + 1,
            data_consulta: dt.toISOString(),
            motivo: i === 0 ? 'Consulta de rotina' : 'Retorno',
            diagnostico: '',
            receita: '',
            paciente: {
              id_paciente: (day + i) % 50 + 1,
              nome: nomes[(day + i) % nomes.length],
              cpf: '00000000000',
              telefone: '(11) 90000-0000',
              email: 'paciente@example.com'
            }
          })
        }

        const proxima = consultasDoDiaMock.length > 0 ? consultasDoDiaMock[0] : null

        const consultasSemanaMock = Array.from({ length: 7 }, (_, idx) => {
          const d = new Date(dia)
          d.setDate(d.getDate() - d.getDay() + idx) 
          const count = ((day + idx) % 4)
          return { data_consulta: d.toISOString(), _count: { id_consulta: count } }
        })

  console.log('[Home] usando mock para', dia.toISOString().slice(0,10), 'quantidade=', consultasDoDiaMock.length, consultasDoDiaMock)
  setDashboardData({
          totalConsultasHoje: consultasDoDiaMock.length,
          consultasDoDia: consultasDoDiaMock,
          proximaConsulta: proxima,
          consultasSemana: consultasSemanaMock
        })
      } finally {
        setLoading(false)
      }
    }

    fetchDashboard()
  }, [idUsuario, dataSelecionada])

  const consultasHoje: Consulta[] = (dashboardData?.consultasDoDia || [])
    .filter(c => {
      const d = new Date(c.data_consulta)
      return d.toDateString() === dataSelecionada.toDateString()
    })
    .map(c => {
      const dataConsulta = new Date(c.data_consulta)
      const inicio = `${String(dataConsulta.getHours()).padStart(2, '0')}:${String(dataConsulta.getMinutes()).padStart(2, '0')}`
      const dataFim = new Date(dataConsulta.getTime() + 60 * 60 * 1000)
      const fim = `${String(dataFim.getHours()).padStart(2, '0')}:${String(dataFim.getMinutes()).padStart(2, '0')}`
      return {
        titulo: 'Consulta',
        paciente: c.paciente.nome,
        inicio,
        fim,
        idPaciente: c.paciente.id_paciente
      }
    })

  const agora = new Date()
  const horaAtualMinutos = agora.getHours() * 60 + agora.getMinutes()
  
  const consultasFuturas = dataSelecionada.toDateString() === agora.toDateString()
    ? consultasHoje.filter(c => toMinutes(c.inicio) >= horaAtualMinutos)
    : consultasHoje

  const proximaConsultaFiltrada = consultasFuturas.length > 0 
    ? consultasFuturas.reduce((a, b) => {
        const aMin = toMinutes(a.inicio)
        const bMin = toMinutes(b.inicio)
        return aMin <= bMin ? a : b
      })
    : null

  const H_INICIO = 8
  const PX_HORA = 52 
  function toMinutes(hhmm: string) {
    const [h, m] = hhmm.split(':').map(Number)
    return h * 60 + (m || 0)
  }
  function posicaoTop(hhmm: string) {
    const minutos = toMinutes(hhmm) - H_INICIO * 60
    return (minutos / 60) * PX_HORA
  }
  function alturaBloco(inicio: string, fim: string) {
    const diffMin = Math.max(0, toMinutes(fim) - toMinutes(inicio))
    return Math.max(36, (diffMin / 60) * PX_HORA) 
  }

  const horas = Array.from({ length: 10 }, (_, i) => `${String(H_INICIO + i).padStart(2, '0')}:00`)

  const consultasPorDia = dashboardData?.consultasSemana.map(item => ({
    dia: new Date(item.data_consulta).getDay(),
    quantidade: item._count.id_consulta
  })) || []

  if (loading) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <MenuLateral />
        <main className="flex-1 sm:ml-64 p-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-slate-500 text-lg">Carregando dados...</div>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <MenuLateral />

      <main className="flex-1 sm:ml-64 p-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-slate-700 text-xl font-medium">
            Olá {tipoUsuario === 'MEDICO' ? `Dr. ${usuarioNome}` : usuarioNome}, você possui {consultasHoje.length} {consultasHoje.length === 1 ? 'consulta' : 'consultas'} para hoje
          </h1>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-medium text-slate-700">
                {tipoUsuario === 'MEDICO' ? `Dr. ${usuarioNome}` : usuarioNome}
              </p>
              <p className="text-xs text-slate-500">{tipoUsuario}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center">
              <span className="text-gray-600 font-semibold text-lg">
                {usuarioNome.charAt(0).toUpperCase()}
              </span>
            </div>
          </div>
        </div>


        <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 md:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-slate-700 text-lg font-semibold">Agenda do dia</h2>
            <div className="flex items-center gap-2">
              <button 
                aria-label="dia anterior" 
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
                onClick={() => {
                  const novaData = new Date(dataSelecionada)
                  novaData.setDate(novaData.getDate() - 1)
                  setDataSelecionada(novaData)
                }}
              >
                <IoChevronBackOutline className="text-xl" />
              </button>
              <span className="px-3 py-1 rounded-full bg-teal-600 text-white text-sm font-medium select-none">
                {dataSelecionada.toLocaleDateString('pt-BR')}
              </span>
              <button 
                aria-label="próximo dia" 
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
                onClick={() => {
                  const novaData = new Date(dataSelecionada)
                  novaData.setDate(novaData.getDate() + 1)
                  setDataSelecionada(novaData)
                }}
              >
                <IoChevronForwardOutline className="text-xl" />
              </button>
            </div>
          </div>

          <div className="relative overflow-hidden" style={{ height: '520px' }}>
            <div className="absolute inset-0 overflow-y-auto pr-2">
              <div className="relative" style={{ minHeight: '520px' }}>
                {horas.map((hora) => (
                  <div key={hora} className="flex items-start h-[52px]">
                    <div className="w-14 text-[11px] md:text-xs text-slate-400 leading-5 pt-1 select-none">
                      {hora}
                    </div>
                    <div className="flex-1 border-t border-slate-200" />
                  </div>
                ))}

                {consultasHoje.length > 0 ? (
                  consultasHoje.map((c, idx) => {
                    const top = posicaoTop(c.inicio)
                    const height = alturaBloco(c.inicio, c.fim)
                    return (
                      <Link
                        key={`${c.inicio}-${idx}`}
                        to={`/pacientes/${c.idPaciente}/consulta`}
                        className="absolute bg-teal-600 text-white rounded-md shadow px-3 py-2 overflow-hidden 
                                   cursor-pointer hover:bg-teal-700 transition-colors"
                        style={{ 
                          top, 
                          height: Math.min(height, 520 - top),
                          left: '56px',
                          right: '16px'
                        }}
                      >
                        <div className="text-sm md:text-base font-semibold truncate">{c.titulo}</div>
                        {c.paciente && (
                          <div className="text-xs md:text-sm opacity-95 truncate">{c.paciente}</div>
                        )}
                      </Link>
                    )
                  })
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-slate-400 text-center">
                      <p className="text-lg font-medium">Nenhuma consulta agendada</p>
                      <p className="text-sm mt-1">Aproveite para descansar ou realizar outras atividades</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
          <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h3 className="text-slate-700 font-semibold mb-4">Próxima consulta</h3>
            {proximaConsultaFiltrada ? (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-teal-600 text-white flex items-center justify-center">
                    <IoPersonOutline />
                  </div>
                  <div>
                    <div className="text-slate-700 font-medium leading-tight">
                      {proximaConsultaFiltrada.paciente}
                    </div>
                    <div className="text-slate-400 text-sm">
                      {proximaConsultaFiltrada.inicio}
                    </div>
                  </div>
                </div>
                <button className="bg-teal-600 text-white px-4 py-2 rounded-full text-sm hover:bg-teal-700 transition-colors">
                  Ver prontuário
                </button>
              </div>
            ) : (
              <div className="text-slate-400 text-sm py-4">
                Nenhuma consulta agendada
              </div>
            )}
          </section>

          <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h3 className="text-slate-700 font-semibold mb-4">
              Consultas da semana: {dashboardData?.consultasSemana.reduce((acc, item) => acc + item._count.id_consulta, 0) || 0}
            </h3>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-green-500"></div>
                <span className="text-sm text-slate-600">
                  {dashboardData?.consultasSemana.filter(c => c._count.id_consulta > 0).length || 0} dias com consultas
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                <span className="text-sm text-slate-600">
                  {dashboardData?.totalConsultasHoje || 0} consultas confirmadas
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                <span className="text-sm text-slate-600">
                  {Math.max(0, (dashboardData?.consultasSemana.length || 0) - (dashboardData?.consultasSemana.filter(c => c._count.id_consulta > 0).length || 0))} dias livres
                </span>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}