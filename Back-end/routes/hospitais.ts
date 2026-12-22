import { PrismaClient } from "@prisma/client"
import { Router } from "express"

const prisma = new PrismaClient()
const router = Router()

// Listar todos os hospitais
router.get("/", async (req, res) => {
  try {
    const hospitais = await prisma.hospital.findMany({
      include: {
        medicos: {
          select: {
            nome: true,
            especialidade: true
          }
        }
      }
    })
    res.json(hospitais)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Erro ao listar hospitais" })
  }
})

// Buscar hospital por ID
router.get("/:id", async (req, res) => {
  const { id } = req.params
  try {
    const hospital = await prisma.hospital.findUnique({
      where: { id_hospital: Number(id) },
      include: {
        medicos: true
      }
    })

    if (!hospital) {
      return res.status(404).json({ error: "Hospital não encontrado" })
    }

    res.json(hospital)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Erro ao buscar hospital" })
  }
})

// Criar novo hospital
router.post("/", async (req, res) => {
  const { nome, CNPJ, endereco, contato } = req.body

  if (!nome || !CNPJ || !endereco || !contato) {
    return res.status(400).json({
      error: "Dados incompletos",
      required: ["nome", "CNPJ", "endereco", "contato"]
    })
  }

  try {
    // Verifica se já existe um hospital com o mesmo CNPJ
    const hospitalExistente = await prisma.hospital.findFirst({
      where: { CNPJ }
    })

    if (hospitalExistente) {
      return res.status(400).json({ error: "Já existe um hospital cadastrado com este CNPJ" })
    }

    const novoHospital = await prisma.hospital.create({
      data: {
        nome,
        CNPJ,
        endereco,
        contato
      }
    })

    res.status(201).json(novoHospital)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Erro ao criar hospital" })
  }
})

export default router
