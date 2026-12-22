import React, { useState } from 'react';
import { useForm } from "react-hook-form"
import { useNavigate, Link } from "react-router-dom"
import { FaUser, FaLock, FaEye, FaEyeSlash } from 'react-icons/fa';
import { API_BASE_URL } from '../config/api';

type Inputs = {
  username: string
  senha: string
  manter: boolean
}

export default function Login() {
  const { register, handleSubmit } = useForm<Inputs>()
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string>("");

  async function onSubmit(data: Inputs) {
    try {
      setError("");
      // Faz POST para o backend
      const resp = await fetch(`${API_BASE_URL}/login`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ 
          username: data.username, 
          senha: data.senha 
        }),
      })

      const json = await resp.json().catch(() => ({}))

      if (!resp.ok) {
        const msg = json?.erro || 'Falha no login. Verifique seus dados.'
        alert(msg)
        return
      }

      const { id, username, tipo, token, medico } = json
      if (!token) {
        alert('Resposta inválida do servidor.')
        return
      }

      localStorage.setItem('auth', JSON.stringify({ id, username, tipo, token }))
      
      // Salva o nome real do usuário (vem no objeto medico do backend)
      if (medico?.nome) {
        localStorage.setItem('medico', JSON.stringify({ nome: medico.nome }))
      } else {
        localStorage.setItem('medico', JSON.stringify({ nome: username }))
      }
      
      localStorage.setItem('token', token)

      // Redireciona com base no tipo de usuário
      const tipoUpper = tipo?.toUpperCase()?.trim()
      
      if (tipoUpper === 'RECEPCIONISTA') {
        navigate('/home-recepcionista')
      } else {
        navigate('/home')
      }
    } catch (e) {
      alert('Erro ao conectar com o servidor. Tente novamente mais tarde.')
    }

  }
  
  return (
    
    <div className="w-screen h-screen flex">
      <div className="flex flex-col w-full max-w-md bg-white px-8 justify-center items-center">
        <h1 className="text-5xl font-bold mb-2 text-center">
          <img src="IntegraMed.png" alt="Logo IntegraMed" />
        </h1>
        <p className="text-slate-500 mb-8 text-center text-lg">
          Histórico, exames<br />e consultas em um só lugar!
        </p>
        <div className="rounded-lg border border-slate-300 bg-white p-5 elevated w-full">
          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="flex items-center bg-slate-200 rounded-md p-2 mb-3">
              <FaUser className="text-gray-500" />
              <input
                type="text"
                placeholder="NOME DE USUÁRIO"
                className="pl-3 w-full outline-none border-none bg-transparent font-semibold text-gray-700"
                {...register("username", { required: true })}
              />
            </div>
            <div className="flex items-center bg-slate-200 rounded-md p-2 mb-3">
              <FaLock className="text-gray-500" />
              <input
                type={showPassword ? "text" : "password"}
                placeholder="SENHA"
                className="pl-3 w-full outline-none border-none bg-transparent font-semibold text-gray-700"
                {...register("senha", { required: true })}
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="text-gray-500">
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>
            <button type="submit" className="w-full bg-teal-600 text-white font-semibold py-2 rounded-md hover:bg-teal-700 transition mt-2">
              ENTRAR
            </button>
          </form>
        </div>
      </div>
      <div className="h-screen w-screen flex items-center justify-center bg-blue-100">
        <img
          src="/medicos.png"
          alt="Equipe IntegraMed"
          className="w-full h-full object-cover"
        />
      </div>
    </div>
  );
}