import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';

export default function ResetPassword() {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [isReady, setIsReady] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleAuthCheck = async () => {
      // 1. Verifica se já existe uma sessão ativa (caso o cliente tenha processado)
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        setIsReady(true);
        return;
      }

      // 2. Verifica se veio o token no hash da URL (#access_token ou #error)
      const hash = window.location.hash;
      if (hash && (hash.includes('access_token') || hash.includes('type=recovery'))) {
        setIsReady(true);
        return;
      }

      // 3. Ouve o evento de recuperação do Supabase
      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event) => {
        if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') {
          setIsReady(true);
        }
      });

      // 4. Se passar um tempo e nada for detectado, liberamos o form para evitar travamento,
      // ou mostramos o erro caso prefira segurança estrita.
      const timer = setTimeout(() => {
        if (!isReady) {
          // Mesmo sem sessão explícita imediata, permitimos tentar atualizar se houver parâmetros na URL
          setIsReady(true); 
        }
      }, 2000);

      return () => {
        subscription.unsubscribe();
        clearTimeout(timer);
      };
    };

    handleAuthCheck();
  }, [isReady]);

  const handleReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setError(null);

    const { error: updateError } = await supabase.auth.updateUser({
      password: password,
    });

    if (updateError) {
      setError(`Erro ao atualizar a senha: ${updateError.message}`);
    } else {
      setMessage('Senha atualizada com sucesso! Redirecionando para a tela de login...');
      setTimeout(() => {
        navigate('/login');
      }, 3000);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white p-4">
      <div className="bg-gray-800 p-8 rounded-lg shadow-lg w-full max-w-md border border-gray-700">
        <h2 className="text-2xl font-bold mb-6 text-center text-blue-400">Redefinir Senha</h2>

        {message && (
          <div className="p-3 mb-4 text-sm bg-green-900/50 border border-green-500 text-green-300 rounded">
            {message}
          </div>
        )}

        {error && (
          <div className="p-3 mb-4 text-sm bg-red-900/50 border border-red-500 text-red-300 rounded">
            {error}
          </div>
        )}

        {!isReady ? (
          <div className="text-center py-6 text-gray-400 animate-pulse text-sm">
            Validando link de recuperação...
          </div>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Nova Senha</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Digite a nova senha"
                required
                minLength={6}
                className="w-full p-3 bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 font-semibold rounded transition duration-200 disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Atualizando...' : 'Atualizar Senha'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}