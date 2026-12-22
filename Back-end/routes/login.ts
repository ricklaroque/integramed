import { PrismaClient } from "@prisma/client"
import { Router } from "express"
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"

const prisma = new PrismaClient()
const router = Router()

router.get("/", async (req, res) => {
  try {
    const usuarios = await prisma.usuario.findMany({
      select: {
        id_usuario: true,
        username: true,
        tipo: true,
      },
      orderBy: {
        id_usuario: "asc"
      }
    })

    res.status(200).json(usuarios)
  } catch (error) {
    res.status(500).json({ erro: "Erro ao listar usuários", detalhes: error })
  }
})


router.post("/", async (req, res) => {
  try {
    const { username, senha } = req.body
    console.log("Tentativa de login para:", username) // Log para debug

    if (!username || !senha) {
      console.log("Username ou senha não fornecidos")
      return res.status(400).json({ 
        erro: "Username e senha são obrigatórios",
        detalhes: {
          username: username ? "fornecido" : "não fornecido",
          senha: senha ? "fornecida" : "não fornecida"
        }
      })
    }

    const usuario = await prisma.usuario.findFirst({
      where: { username },
      include: {
        medico: {
          include: {
            consultas: {
              where: {
                data_consulta: {
                  gte: new Date() // Pega apenas consultas a partir de hoje
                }
              },
              include: {
                paciente: {
                  select: {
                    nome: true,
                    telefone: true,
                    email: true
                  }
                }
              },
              orderBy: {
                data_consulta: 'asc'
              }
            },
            hospital: {
              select: {
                nome: true,
                endereco: true,
                contato: true
              }
            }
          }
        }
      }
    })

    if (!usuario) {
      console.log("Usuário não encontrado:", username)
      return res.status(400).json({ erro: "Usuário não encontrado" })
    }

    const senhaValida = bcrypt.compareSync(senha, usuario.password)
    if (!senhaValida) {
      console.log("Senha inválida para usuário:", username)
      return res.status(400).json({ erro: "Senha incorreta" })
    }

    const token = jwt.sign({
      usuarioLogadoId: usuario.id_usuario,
      usuarioLogadoNome: usuario.username,
      usuarioTipo: usuario.tipo
    },
      process.env.JWT_KEY as string,
      { expiresIn: "1h" }
    )

    console.log("Login bem-sucedido para:", username)
    // Prepara os dados de resposta
    const resposta: any = {
      id: usuario.id_usuario,
      username: usuario.username,
      tipo: usuario.tipo,
      token
    }

    // Se for médico, inclui as informações do médico e suas consultas
    if (usuario.tipo === 'MEDICO' && usuario.medico) {
      resposta.medico = {
        id: usuario.medico.id_medico,
        nome: usuario.medico.nome,
        crm: usuario.medico.crm,
        especialidade: usuario.medico.especialidade,
        hospital: usuario.medico.hospital,
        consultas_agendadas: usuario.medico.consultas.map((consulta: any) => ({
          id: consulta.id_consulta,
          data: consulta.data_consulta,
          motivo: consulta.motivo,
          paciente: consulta.paciente
        }))
      }
    } else {
      // Para recepcionistas e outros tipos, retorna o nome do usuário
      resposta.medico = {
        nome: usuario.nome
      }
    }

    return res.status(200).json(resposta)
    
  } catch (error) {
    console.error("Erro no login:", error)
    return res.status(500).json({
      erro: "Erro ao processar login",
      detalhes: error
    })
  }
})
export default router