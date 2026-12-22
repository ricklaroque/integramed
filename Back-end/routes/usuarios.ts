import { PrismaClient } from "@prisma/client"
import { Router } from "express"

const prisma = new PrismaClient()
const router = Router()

// Listar todos os médicos
router.get("/", async (req, res) => {
  try {
    const medicos = await prisma.medico.findMany({
      select: {
        id_medico: true,
        nome: true,
        crm: true,
        especialidade: true,
        contato: true,
        hospital: {
          select: {
            nome: true,
            id_hospital: true
          }
        },
        usuario: {
          select: {
            id_usuario: true,
            username: true,
            tipo: true
          }
        }
      },
      orderBy: {
        nome: "asc"
      }
    })

    res.json(medicos)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Erro ao listar médicos" })
  }
})

// Buscar médico por ID
router.get("/:id", async (req, res) => {
  const { id } = req.params

  try {
    const medico = await prisma.medico.findUnique({
      where: { id_medico: Number(id) },
      include: {
        hospital: true,
        usuario: {
          select: {
            id_usuario: true,
            username: true,
            tipo: true
          }
        },
        consultas: {
          include: {
            paciente: {
              select: {
                nome: true,
                telefone: true
              }
            }
          },
          orderBy: {
            data_consulta: "desc"
          },
          take: 10
        }
      }
    })

    if (!medico) {
      return res.status(404).json({ error: "Médico não encontrado" })
    }

    res.json(medico)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Erro ao buscar médico" })
  }
})

// Buscar médico pelo id_usuario
router.get("/usuario/:id_usuario", async (req, res) => {
  const { id_usuario } = req.params

  try {
    const usuario = await prisma.usuario.findUnique({
      where: { id_usuario: Number(id_usuario) },
      include: {
        medico: {
          include: {
            hospital: true
          }
        }
      }
    })

    if (!usuario || !usuario.medico) {
      return res.status(404).json({ error: "Médico não encontrado para este usuário" })
    }

    res.json(usuario.medico)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Erro ao buscar médico" })
  }
})

// Criar novo médico
router.post("/", async (req, res) => {
  const { nome, crm, especialidade, contato, hospital_id } = req.body

  if (!nome || !crm || !especialidade || !contato || !hospital_id) {
    return res.status(400).json({ 
      error: "Dados incompletos",
      required: ["nome", "crm", "especialidade", "contato", "hospital_id"]
    })
  }

  try {
    const novoMedico = await prisma.medico.create({
      data: {
        nome,
        crm,
        especialidade,
        contato,
        hospital_id: Number(hospital_id)
      }
    })

    res.status(201).json(novoMedico)
  } catch (error: any) {
    console.error(error)
    if (error.code === 'P2002') {
      return res.status(400).json({ error: "CRM já cadastrado" })
    }
    res.status(500).json({ error: "Erro ao criar médico" })
  }
})

export default router