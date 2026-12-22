import React from "react";
import ReactDOM from "react-dom/client";
import Login from "./routes/Login";
import Home from "./routes/Home";
import HomeRecepcionista from "./routes/HomeRecepcionista";
import Pacientes from "./routes/Pacientes";
import PacienteDetalhe from "./routes/PacienteDetalhe";
import NovoPaciente from "./routes/NovoPaciente";
import AgendamentoConsulta from "./routes/AgendamentoConsulta"; // 1. IMPORTAR A NOVA TELA AQUI
import Historico from "./routes/Historico";
import Calendario from "./routes/Calendario";
import "./index.css";
import { createBrowserRouter, RouterProvider, Navigate } from "react-router-dom";
import AdminHome from "./routes/admin/AdminHome";
import AdminLogin from "./routes/admin/AdminLogin";
import AdminUserDetail from "./routes/admin/AdminUserDetail";
import AdminUserCreate from "./routes/admin/AdminUserCreate";

const rotas = createBrowserRouter([
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/home",
    element: <Home />,
  },
  {
    path: "/home-recepcionista",
    element: <HomeRecepcionista />,
  },
  {
    path: "/calendario",
    element: <Calendario />,
  },
  // 2. ADICIONAR A ROTA DA NOVA TELA AQUI
  // Ela precisa do :id para saber de QUAL paciente é a consulta
  {
    path: "/pacientes/:id/consulta",
    element: <AgendamentoConsulta />,
  },
  {
    path: "/pacientes/:id/historico",
    element: <Historico />,
  },
  {
    path: "/pacientes/:id",
    element: <PacienteDetalhe />,
  },
  {
    path: "/pacientes/novo",
    element: <NovoPaciente />,
  },
  {
    path: "/pacientes",
    element: <Pacientes />,
  },
  {
    path: "/",
    element: <Navigate to="/login" replace />,
  },
  {
    path: "/admin",
    element: <AdminHome />,
  },
  {
    path: "/admin/login",
    element: <AdminLogin />,
  },
  {
    path: "/admin/usuarios/:id",
    element: <AdminUserDetail />,
  },
  {
    path: "/admin/usuarios/novo",
    element: <AdminUserCreate />,
  },
]);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <RouterProvider router={rotas} />
  </React.StrictMode>
);