import express from 'express'
import 'dotenv/config'
import cors from 'cors'


import routesLogin from './routes/login'
import routesConsulta from './routes/consulta'
import routesInicio from './routes/inicio'
import routesUsuarios from './routes/usuarios'
import routesPacientes from './routes/pacientes'
import routesMedicos from './routes/medicos'
import routesHospitais from './routes/hospitais'
import routesRecepcionista from './routes/recepcionista'

if (!process.env.JWT_KEY) throw new Error('Defina JWT_KEY no arquivo .env')

const app = express()
const port = 3000

app.use(express.json())
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175', 'http://localhost:5176'],
  credentials: true
}))


app.use("/login", routesLogin)
app.use("/inicio", routesInicio)
app.use("/usuarios", routesUsuarios)
app.use("/consulta", routesConsulta)
app.use("/consultas", routesConsulta) // Alias para compatibilidade com front-end
app.use("/pacientes", routesPacientes)
app.use("/medicos", routesMedicos)
app.use("/hospitais", routesHospitais)
app.use("/recepcionista", routesRecepcionista)


app.get('/', (req, res) => {
  res.send('Integramed API')
})

app.listen(port, () => {
  console.log(`Servidor rodando na porta: ${port}`)
})