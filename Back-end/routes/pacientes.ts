import { PrismaClient } from "@prisma/client"
import { Router } from "express"

const prisma = new PrismaClient()
const router = Router()

// Listar pacientes (filtra por tipo de usuário)
router.get("/", async (req, res) => {
  const { id_usuario } = req.query

  try {
    // Se não passar id_usuario, retorna todos (para compatibilidade)
    if (!id_usuario) {
      const pacientes = await prisma.paciente.findMany({
        select: {
          id_paciente: true,
          nome: true,
          cpf: true,
          telefone: true,
          email: true,
          data_nasc: true,
          genero: true,
          endereco: true
        },
        orderBy: {
          nome: "asc"
        }
      })
      return res.json(pacientes)
    }

    // Busca o usuário para verificar o tipo
    const usuario = await prisma.usuario.findUnique({
      where: { id_usuario: Number(id_usuario) },
      include: {
        medico: true
      }
    })

    if (!usuario) {
      return res.status(404).json({ error: "Usuário não encontrado" })
    }

    // RECEPCIONISTA vê todos os pacientes
    if (usuario.tipo === "RECEPCIONISTA") {
      const pacientes = await prisma.paciente.findMany({
        select: {
          id_paciente: true,
          nome: true,
          cpf: true,
          telefone: true,
          email: true,
          data_nasc: true,
          genero: true,
          endereco: true
        },
        orderBy: {
          nome: "asc"
        }
      })
      return res.json(pacientes)
    }

    // MÉDICO vê apenas pacientes que têm consulta com ele
    if (usuario.tipo === "MEDICO" && usuario.medico_id) {
      const pacientes = await prisma.paciente.findMany({
        where: {
          consultas: {
            some: {
              id_medico: usuario.medico_id
            }
          }
        },
        select: {
          id_paciente: true,
          nome: true,
          cpf: true,
          telefone: true,
          email: true,
          data_nasc: true,
          genero: true,
          endereco: true
        },
        orderBy: {
          nome: "asc"
        }
      })
      return res.json(pacientes)
    }

    // PACIENTE vê apenas seus próprios dados
    if (usuario.tipo === "PACIENTE" && usuario.paciente_id) {
      const paciente = await prisma.paciente.findUnique({
        where: { id_paciente: usuario.paciente_id },
        select: {
          id_paciente: true,
          nome: true,
          cpf: true,
          telefone: true,
          email: true,
          data_nasc: true,
          genero: true,
          endereco: true
        }
      })
      return res.json(paciente ? [paciente] : [])
    }

    // Tipo de usuário não identificado
    res.json([])
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Erro ao listar pacientes" })
  }
})

// Buscar paciente por ID
router.get("/:id", async (req, res) => {
  const { id } = req.params

  try {
    const paciente = await prisma.paciente.findUnique({
      where: { id_paciente: Number(id) },
      include: {
        consultas: {
          include: {
            medico: {
              select: {
                nome: true,
                especialidade: true
              }
            }
          },
          orderBy: {
            data_consulta: "desc"
          }
        }
      }
    })

    if (!paciente) {
      return res.status(404).json({ error: "Paciente não encontrado" })
    }

    res.json(paciente)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Erro ao buscar paciente" })
  }
})

// Buscar histórico médico de um paciente
router.get("/:id/historico", async (req, res) => {
  const { id } = req.params

  try {
    const paciente = await prisma.paciente.findUnique({
      where: { id_paciente: Number(id) },
      select: {
        id_paciente: true,
        nome: true,
        cpf: true,
        telefone: true,
        email: true,
        data_nasc: true,
        genero: true
      }
    })

    if (!paciente) {
      return res.status(404).json({ error: "Paciente não encontrado" })
    }

    const consultas = await prisma.consulta.findMany({
      where: { id_paciente: Number(id) },
      include: {
        medico: {
          select: {
            nome: true,
            especialidade: true
          }
        },
        exames: true
      },
      orderBy: {
        data_consulta: "desc"
      }
    })

    res.json({
      paciente,
      historico: consultas
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: "Erro ao buscar histórico" })
  }
})

// Criar novo paciente
router.post("/", async (req, res) => {
  const { nome, data_nasc, cpf, genero, endereco, telefone, email } = req.body

  if (!nome || !data_nasc || !cpf || !genero || !endereco || !telefone || !email) {
    return res.status(400).json({ 
      error: "Dados incompletos",
      required: ["nome", "data_nasc", "cpf", "genero", "endereco", "telefone", "email"]
    })
  }

  try {
    const novoPaciente = await prisma.paciente.create({
      data: {
        nome,
        data_nasc: new Date(data_nasc),
        cpf,
        genero,
        endereco,
        telefone,
        email
      }
    })

    res.status(201).json(novoPaciente)
  } catch (error: any) {
    console.error(error)
    if (error.code === 'P2002') {
      return res.status(400).json({ error: "CPF ou email já cadastrado" })
    }
    res.status(500).json({ error: "Erro ao criar paciente" })
  }
})

// Atualizar paciente
router.put("/:id", async (req, res) => {
  const { id } = req.params
  const { nome, data_nasc, cpf, genero, endereco, telefone, email } = req.body

  try {
    const pacienteExiste = await prisma.paciente.findUnique({
      where: { id_paciente: Number(id) }
    })

    if (!pacienteExiste) {
      return res.status(404).json({ error: "Paciente não encontrado" })
    }

    const pacienteAtualizado = await prisma.paciente.update({
      where: { id_paciente: Number(id) },
      data: {
        nome: nome || pacienteExiste.nome,
        data_nasc: data_nasc ? new Date(data_nasc) : pacienteExiste.data_nasc,
        cpf: cpf || pacienteExiste.cpf,
        genero: genero || pacienteExiste.genero,
        endereco: endereco || pacienteExiste.endereco,
        telefone: telefone || pacienteExiste.telefone,
        email: email || pacienteExiste.email
      }
    })

    res.json(pacienteAtualizado)
  } catch (error: any) {
    console.error(error)
    if (error.code === 'P2002') {
      return res.status(400).json({ error: "CPF ou email já cadastrado" })
    }
    res.status(500).json({ error: "Erro ao atualizar paciente" })
  }
})

export default router
