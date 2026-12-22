import React, { useState } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { API_BASE_URL } from "../../config/api";

export default function AdminLogin() {
  const [username, setUsername] = useState("");
  const [senha, setSenha] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const [showSenha, setShowSenha] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, senha }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.erro || data.error || "Credenciais inválidas");
        setLoading(false);
        return;
      }

      if (data.tipo !== "ADMIN") {
        setError("Acesso negado: usuário não é administrador");
        setLoading(false);
        return;
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("usuario", JSON.stringify({ id: data.id, username: data.username, tipo: data.tipo }));

      navigate("/admin", { replace: true });
    } catch (err: any) {
      console.error(err);
      setError("Erro ao conectar com o servidor");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center mb-6">
          <img src="/IntegraMed.png" alt="IntegraMed" className="h-12 object-contain" />
        </div>

        <div className="bg-white border rounded-md p-6 shadow">
          <h2 className="text-2xl font-semibold text-slate-800 mb-4">Login do Administrador</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Usuário</label>
              <input value={username} onChange={(e) => setUsername(e.target.value)} className="w-full border rounded-md px-3 py-2 bg-slate-50" placeholder="ex: admin" />
            </div>

            <div>
              <label className="block text-sm text-gray-600 mb-1">Senha</label>
              <div className="relative">
                <input
                  type={showSenha ? "text" : "password"}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  className="w-full border rounded-md px-3 py-2 bg-slate-50 pr-10"
                  placeholder="sua senha"
                />
                <button
                  type="button"
                  onClick={() => setShowSenha((s) => !s)}
                  aria-label={showSenha ? "Ocultar senha" : "Mostrar senha"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showSenha ? <FiEyeOff className="w-5 h-5" /> : <FiEye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {error && <div className="text-sm text-red-600">{error}</div>}

            <div className="flex items-center justify-between">
              <button type="submit" className="bg-teal-600 text-white px-4 py-2 rounded-md shadow" disabled={loading}>
                {loading ? "Entrando..." : "Entrar"}
              </button>
              <button type="button" onClick={() => navigate("/login")} className="text-sm text-gray-600">
                Voltar
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
