import 'dotenv/config'
import { PrismaClient, TipoUsuario } from "@prisma/client"
import bcrypt from "bcrypt"

const prisma = new PrismaClient()

async function main() {
  const [username, senha, tipo, nome, medicoId] = process.argv.slice(2)

  if (!username || !senha || !nome || !(tipo in TipoUsuario)) {
    throw new Error(`Uso: createUser.ts <usuario> <senha> <${Object.keys(TipoUsuario).join("|")}> <nome> [id do medico]`)
  }

  const novo = await prisma.usuario.create({
    data: {
      username,
      password: await bcrypt.hash(senha, 10),
      tipo: tipo as TipoUsuario,
      nome,
      medico_id: medicoId ? Number(medicoId) : null,
    },
  })
  console.log("Usuário criado:", novo.id_usuario, novo.username, novo.tipo)
}

main()
  .catch((e) => {
    console.error(e.message)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
