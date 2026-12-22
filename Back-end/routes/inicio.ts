import { PrismaClient } from "@prisma/client"
import { Router } from "express"


const prisma = new PrismaClient()
const router = Router()

router.get("/dashboard", async (req, res) => {
  const { id_usuario, data } = req.query
  
  let hoje: Date
  if (data) {
    const [ano, mes, dia] = (data as string).split('-').map(Number)
    hoje = new Date(ano, mes - 1, dia)
  } else {
    hoje = new Date()
  }

  try {
    // Busca o usuário e suas relações
    const usuario = await prisma.usuario.findUnique({
      where: { id_usuario: Number(id_usuario) },
      include: {
        medico: true,
        paciente: true
      }
    })

    if (!usuario) {
      return res.status(404).json({ error: "Usuário não encontrado" })
    }

    // Define o filtro baseado no tipo de usuário
    const whereFilter: any = {}
    if (usuario.tipo === "MEDICO" && usuario.medico_id) {
      whereFilter.id_medico = usuario.medico_id
    } else if (usuario.tipo === "PACIENTE" && usuario.paciente_id) {
      whereFilter.id_paciente = usuario.paciente_id
    }

    // Agenda do dia
    const inicioDia = new Date(hoje)
    inicioDia.setHours(0, 0, 0, 0)
    
    const fimDia = new Date(hoje)
    fimDia.setHours(23, 59, 59, 999)
    
    const consultasDoDia = await prisma.consulta.findMany({
      where: {
        ...whereFilter,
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
        medico: true
      },
      orderBy: { data_consulta: "asc" },
    })
    
    //  Próxima consulta
    const proximaConsulta = await prisma.consulta.findFirst({
      where: {
        ...whereFilter,
        data_consulta: { gt: hoje },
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
        medico: true
      },
      orderBy: { data_consulta: "asc" },
    })
    
    //  Consultas da semana
    const inicioSemana = new Date(hoje)
    inicioSemana.setDate(hoje.getDate() - hoje.getDay()) // Domingo
    inicioSemana.setHours(0, 0, 0, 0)
    
    const fimSemana = new Date(inicioSemana)
    fimSemana.setDate(inicioSemana.getDate() + 6) // Sábado
    fimSemana.setHours(23, 59, 59, 999)
    
    const consultasSemana = await prisma.consulta.groupBy({
      by: ["data_consulta"],
      where: {
        ...whereFilter,
        data_consulta: {
          gte: inicioSemana,
          lte: fimSemana,
        },
      },
      _count: { id_consulta: true },
    })
    
    // Monta resposta final consolidada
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

export default router