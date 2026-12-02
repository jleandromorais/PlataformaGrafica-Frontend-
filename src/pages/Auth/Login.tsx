import { useEffect, useState, type FormEvent } from "react";
import { authApi } from "../../api/auth";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Lock, Mail } from "lucide-react";
import { AuthShell } from "./AuthShell";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";
import { Alert } from "../../components/ui/Alert";
import { useAuth } from "../../auth/AuthContext";
import { mensagemDeErro } from "../../api/client";

export default function LoginPage() {
  const { entrar } = useAuth();
  const navegar = useNavigate();
  const local = useLocation();
  const destino = (local.state as { de?: string } | null)?.de ?? "/";

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  // "Criar conta" só aparece com o cadastro aberto (fechado por padrão no servidor desde 26/11).
  const [cadastroAberto, setCadastroAberto] = useState(false);
  useEffect(() => {
    let vivo = true;
    authApi.cadastroAberto().then((a) => { if (vivo) setCadastroAberto(a); }).catch(() => {});
    return () => { vivo = false; };
  }, []);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      await entrar(email, senha);
      navegar(destino, { replace: true });
    } catch (err) {
      setErro(mensagemDeErro(err, "Não foi possível entrar."));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <AuthShell
      titulo="Entrar"
      subtitulo="Acesse a plataforma com seu e-mail e senha."
      rodape={cadastroAberto
        ? <>Não tem conta? <Link to="/cadastro" className="text-sky-400 hover:underline">Criar conta</Link></>
        : <>Não tem conta? Peça ao administrador do sistema.</>}
    >
      <form onSubmit={enviar} className="flex flex-col gap-4">
        {erro && <Alert variant="error" className="whitespace-pre-line">{erro}</Alert>}
        <Input label="E-mail" type="email" autoComplete="email" required autoFocus
          className="rounded-none! border-linha focus:border-primaria"
          icon={<Mail size={15} />} placeholder="voce@arpe.pe.gov.br"
          value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input label="Senha" type="password" autoComplete="current-password" required
          className="rounded-none! border-linha focus:border-primaria"
          icon={<Lock size={15} />} placeholder="Sua senha"
          value={senha} onChange={(e) => setSenha(e.target.value)} />
        <Button type="submit" variant="solid" size="lg" loading={enviando} className="mt-1 w-full justify-center rounded-none! text-sm">Entrar</Button>
      </form>
    </AuthShell>
  );
}
