import { PrismaClient } from "@prisma/client"
import { Router } from "express"

const prisma = new PrismaClient()
const router = Router()

// Dashboard do recepcionista - todas as consultas do dia
router.get("/dashboard", async (req, res) => {
  const { id_usuario, data } = req.query
  
  try {
    // Verifica se o usuário é recepcionista
    const usuario = await prisma.usuario.findUnique({
      where: { id_usuario: Number(id_usuario) }
    })

    if (!usuario) {
      return res.status(404).json({ error: "Usuário não encontrado" })
    }

    if (usuario.tipo !== "RECEPCIONISTA") {
      return res.status(403).json({ error: "Acesso negado. Apenas recepcionistas podem acessar." })
    }

    let hoje: Date
    if (data) {
      const [ano, mes, dia] = (data as string).split('-').map(Number)
      hoje = new Date(ano, mes - 1, dia)
    } else {
      hoje = new Date()
    }

    // Consultas do dia (TODAS, sem filtro de médico)
    const inicioDia = new Date(hoje)
    inicioDia.setHours(0, 0, 0, 0)
    
    const fimDia = new Date(hoje)
    fimDia.setHours(23, 59, 59, 999)
    
    const consultasDoDia = await prisma.consulta.findMany({
      where: {
        data_consulta: {
          gte: inicioDia,
          lte: fimDia
        },
      },
      include: {
        paciente: {
          select: {
            id_paciente: true,
            nome: true,
            cpf: true,
            telefone: true,
            email: true
          }
        },
        medico: {
          select: {
            id_medico: true,
            nome: true,
            crm: true,
            especialidade: true
          }
        }
      },
      orderBy: { data_consulta: "asc" },
    })
    
    // Próxima consulta
    const agora = new Date()
    const proximaConsulta = await prisma.consulta.findFirst({
      where: {
        data_consulta: { 
          gte: agora,
          lte: fimDia
        },
      },
      include: {
        paciente: {
          select: {
            id_paciente: true,
            nome: true,
            cpf: true,
            telefone: true,
            email: true
          }
        },
        medico: {
          select: {
            id_medico: true,
            nome: true,
            crm: true,
            especialidade: true
          }
        }
      },
      orderBy: { data_consulta: "asc" },
    })
    
    // Consultas da semana
    const inicioSemana = new Date(hoje)
    inicioSemana.setDate(hoje.getDate() - hoje.getDay())
    inicioSemana.setHours(0, 0, 0, 0)
    
    const fimSemana = new Date(inicioSemana)
    fimSemana.setDate(inicioSemana.getDate() + 6)
    fimSemana.setHours(23, 59, 59, 999)
    
    const consultasSemana = await prisma.consulta.groupBy({
      by: ["data_consulta"],
      where: {
        data_consulta: {
          gte: inicioSemana,
          lte: fimSemana,
        },
      },
      _count: { id_consulta: true },
    })
    
    res.json({
      totalConsultasHoje: consultasDoDia.length,
      consultasDoDia,
      proximaConsulta,
      consultasSemana,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Erro ao buscar dados do dashboard" })
  }
})

// Listar todas as consultas (com filtros opcionais)
router.get("/consultas", async (req, res) => {
  const { id_usuario, medico_id, data_inicio, data_fim } = req.query

  try {
    // Verifica se o usuário é recepcionista
    const usuario = await prisma.usuario.findUnique({
      where: { id_usuario: Number(id_usuario) }
    })

    if (!usuario || usuario.tipo !== "RECEPCIONISTA") {
      return res.status(403).json({ error: "Acesso negado" })
    }

    const filtro: any = {}
    
    if (medico_id) {
      filtro.id_medico = Number(medico_id)
    }
    
    if (data_inicio || data_fim) {
      filtro.data_consulta = {}
      if (data_inicio) {
        filtro.data_consulta.gte = new Date(data_inicio as string)
      }
      if (data_fim) {
        filtro.data_consulta.lte = new Date(data_fim as string)
      }
    }

    const consultas = await prisma.consulta.findMany({
      where: filtro,
      include: {
        paciente: {
          select: {
            id_paciente: true,
            nome: true,
            cpf: true,
            telefone: true,
            email: true
          }
        },
        medico: {
          select: {
            id_medico: true,
            nome: true,
            crm: true,
            especialidade: true
          }
        }
      },
      orderBy: {
        data_consulta: 'asc'
      }
    })

    res.json(consultas)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Erro ao listar consultas" })
  }
})

// Estatísticas gerais
router.get("/estatisticas", async (req, res) => {
  const { id_usuario } = req.query

  try {
    // Verifica se o usuário é recepcionista
    const usuario = await prisma.usuario.findUnique({
      where: { id_usuario: Number(id_usuario) }
    })

    if (!usuario || usuario.tipo !== "RECEPCIONISTA") {
      return res.status(403).json({ error: "Acesso negado" })
    }

    const hoje = new Date()
    hoje.setHours(0, 0, 0, 0)
    
    const amanha = new Date(hoje)
    amanha.setDate(amanha.getDate() + 1)

    // Total de consultas hoje
    const consultasHoje = await prisma.consulta.count({
      where: {
        data_consulta: {
          gte: hoje,
          lt: amanha
        }
      }
    })

    // Total de pacientes
    const totalPacientes = await prisma.paciente.count()

    // Total de médicos
    const totalMedicos = await prisma.medico.count()

    // Consultas pendentes (futuras)
    const consultasPendentes = await prisma.consulta.count({
      where: {
        data_consulta: {
          gte: hoje
        }
      }
    })

    res.json({
      consultasHoje,
      totalPacientes,
      totalMedicos,
      consultasPendentes
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Erro ao buscar estatísticas" })
  }
})

export default router
