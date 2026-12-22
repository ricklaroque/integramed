import { PrismaClient } from "@prisma/client"
import { Router } from "express"

const prisma = new PrismaClient()
const router = Router()


router.get("/", async (req, res) => {
  const { medico_id, id_medico, paciente_id, data_inicio, data_fim, data } = req.query

  try {
    const filtro: any = {}
    
    // Aceita tanto medico_id quanto id_medico
    if (medico_id || id_medico) {
      filtro.id_medico = Number(medico_id || id_medico)
    }
    
    if (paciente_id) {
      filtro.id_paciente = Number(paciente_id)
    }
    
    // Se passar 'data', busca consultas do dia específico
    if (data) {
      const dataInicio = new Date(data as string)
      dataInicio.setHours(0, 0, 0, 0)
      const dataFim = new Date(data as string)
      dataFim.setHours(23, 59, 59, 999)
      
      filtro.data_consulta = {
        gte: dataInicio,
        lte: dataFim
      }
    } else if (data_inicio || data_fim) {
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
            nome: true,
            cpf: true,
            telefone: true
          }
        },
        medico: {
          select: {
            nome: true,
            crm: true,
            especialidade: true
          }
        }
      },
      orderBy: {
        data_consulta: 'desc'
      }
    })

    res.json(consultas)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Erro ao listar consultas" })
  }
})


router.get("/:id_consulta", async (req, res) => {
  const { id_consulta } = req.params
  try {
    const consulta = await prisma.consulta.findUnique({
      where: { id_consulta: Number(id_consulta) },
      include: { paciente: true, medico: true },
    })
    if (!consulta) {
      return res.status(404).json({ error: "Consulta não encontrada" })
    }
    res.json(consulta)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Erro ao buscar consulta" })
  }
})
router.put("/:id_consulta", async (req, res) => {
  const { id_consulta } = req.params
  const { data_consulta, id_paciente, id_medico, motivo, diagnostico, receita } = req.body

  try {
    const consulta = await prisma.consulta.findUnique({
      where: { id_consulta: Number(id_consulta) },
    })
    if (!consulta) {
      return res.status(404).json({ error: "Consulta não encontrada" })
    }

    // Verificar se já existe outra consulta no mesmo horário para o mesmo médico
    if (data_consulta && id_medico) {
      const consultaExistente = await prisma.consulta.findFirst({
        where: {
          id_medico: Number(id_medico),
          data_consulta: new Date(data_consulta),
          id_consulta: {
            not: Number(id_consulta) // Exclui a consulta atual da verificação
          }
        }
      })

      if (consultaExistente) {
        return res.status(400).json({ error: "Já existe uma consulta marcada para este horário" })
      }
    }

    const updatedConsulta = await prisma.consulta.update({
      where: { id_consulta: Number(id_consulta) },
      data: {
        data_consulta,
        id_paciente,
        id_medico,
        motivo,
        diagnostico,
        receita,
      },
    })
    res.json(updatedConsulta)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Erro ao atualizar consulta" })
  }
})


router.post("/", async (req, res) => {
  const { data_consulta, id_paciente, id_medico, motivo } = req.body

  
  if (!data_consulta || !id_paciente || !id_medico || !motivo) {
    return res.status(400).json({ 
      error: "Dados incompletos", 
      required: ["data_consulta", "id_paciente", "id_medico", "motivo"]
    })
  }

  try {
    
    const medico = await prisma.medico.findUnique({
      where: { id_medico: Number(id_medico) }
    })
    if (!medico) {
      return res.status(404).json({ error: "Médico não encontrado" })
    }

   
    const paciente = await prisma.paciente.findUnique({
      where: { id_paciente: Number(id_paciente) }
    })
    if (!paciente) {
      return res.status(404).json({ error: "Paciente não encontrado" })
    }

    
    const consultaExistente = await prisma.consulta.findFirst({
      where: {
        id_medico: Number(id_medico),
        data_consulta: new Date(data_consulta)
      }
    })

    if (consultaExistente) {
      return res.status(400).json({ error: "Já existe uma consulta marcada para este horário" })
    }

    const novaConsulta = await prisma.consulta.create({
      data: {
        data_consulta: new Date(data_consulta),
        id_paciente: Number(id_paciente),
        id_medico: Number(id_medico),
        motivo,
        diagnostico: "",
        receita: ""
      },
      include: {
        paciente: {
          select: {
            nome: true,
            telefone: true
          }
        },
        medico: {
          select: {
            nome: true,
            especialidade: true
          }
        }
      }
    })

    res.status(201).json(novaConsulta)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Erro ao criar consulta" })
  }
})


router.patch("/:id_consulta/diagnostico", async (req, res) => {
  const { id_consulta } = req.params
  const { diagnostico, receita } = req.body

  if (!diagnostico && !receita) {
    return res.status(400).json({ error: "Forneça o diagnóstico ou a receita" })
  }

  try {
    const consulta = await prisma.consulta.findUnique({
      where: { id_consulta: Number(id_consulta) }
    })

    if (!consulta) {
      return res.status(404).json({ error: "Consulta não encontrada" })
    }

    const updateData: any = {}
    if (diagnostico) updateData.diagnostico = diagnostico
    if (receita) updateData.receita = receita

    const updatedConsulta = await prisma.consulta.update({
      where: { id_consulta: Number(id_consulta) },
      data: updateData,
      include: {
        paciente: {
          select: {
            nome: true
          }
        },
        medico: {
          select: {
            nome: true,
            especialidade: true
          }
        }
      }
    })

    res.json(updatedConsulta)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Erro ao atualizar diagnóstico" })
  }
})


router.delete("/:id_consulta", async (req, res) => {
  const { id_consulta } = req.params

  try {
    const consulta = await prisma.consulta.findUnique({
      where: { id_consulta: Number(id_consulta) }
    })

    if (!consulta) {
      return res.status(404).json({ error: "Consulta não encontrada" })
    }

    
    if (new Date(consulta.data_consulta) < new Date()) {
      return res.status(400).json({ error: "Não é possível cancelar uma consulta que já aconteceu" })
    }

    await prisma.consulta.delete({
      where: { id_consulta: Number(id_consulta) }
    })

    res.status(200).json({ message: "Consulta cancelada com sucesso" })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Erro ao cancelar consulta" })
  }
})

export default router
