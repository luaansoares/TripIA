"use client";

import {
    createContext,
    useContext,
    useEffect,
    useState,
} from "react";
import { createClient } from "@/lib/supabase/client";

type Tema = "claro" | "escuro" | "automatico";
type TemaEfetivo = "claro" | "escuro";

type ThemeContextType = {
    tema: Tema;
    temaEfetivo: TemaEfetivo;
    atualizarTema: (novoTema: Tema) => void;
};

const CHAVE_TEMA = "tripia-tema";
const TEMAS: Tema[] = ["claro", "escuro", "automatico"];

const ThemeContext = createContext<ThemeContextType | undefined>(
    undefined
);

function calcularTemaEfetivo(tema: Tema): TemaEfetivo {
    if (tema === "automatico") {
        return window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "escuro"
            : "claro";
    }

    return tema;
}

function aplicarTema(tema: Tema): TemaEfetivo {
    const efetivo = calcularTemaEfetivo(tema);

    document.documentElement.setAttribute("data-theme", efetivo);

    return efetivo;
}

function temaValido(valor: unknown): valor is Tema {
    return typeof valor === "string" && TEMAS.includes(valor as Tema);
}

export function ThemeProvider({
    children,
}: {
    children: React.ReactNode;
}) {
    const [tema, setTema] = useState<Tema>("claro");
    const [temaEfetivo, setTemaEfetivo] =
        useState<TemaEfetivo>("claro");
    const [iniciado, setIniciado] = useState(false);

    // 1) Ao abrir o app: lê o último tema guardado.
    useEffect(() => {
        try {
            const guardado = localStorage.getItem(CHAVE_TEMA);
            if (temaValido(guardado)) {
                setTema(guardado);
            }
        } catch {
            // localStorage indisponível: segue com o padrão.
        }

        setIniciado(true);
    }, []);

    // 2) Aplica o tema da conta direto da sessão, sem fetch.
    useEffect(() => {
        const supabase = createClient();

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((evento, sessao) => {
            if (
                evento === "INITIAL_SESSION" ||
                evento === "SIGNED_IN"
            ) {
                const salvo =
                    sessao?.user?.user_metadata?.aparencia?.tema;

                if (temaValido(salvo)) {
                    setTema(salvo);
                }
            }
        });

        return () => {
            subscription.unsubscribe();
        };
    }, []);

    // 3) Aplica o tema e guarda no localStorage sempre que mudar.
    useEffect(() => {
        // Evita sobrescrever o localStorage com o padrão antes da leitura.
        if (!iniciado) return;

        function atualizarTemaVisual() {
            setTemaEfetivo(aplicarTema(tema));
        }

        atualizarTemaVisual();

        try {
            localStorage.setItem(CHAVE_TEMA, tema);
        } catch {
            // ignora
        }

        const media = window.matchMedia(
            "(prefers-color-scheme: dark)"
        );

        media.addEventListener("change", atualizarTemaVisual);

        return () => {
            media.removeEventListener("change", atualizarTemaVisual);
        };
    }, [tema, iniciado]);

    // Atualiza imediatamente o tema escolhido.
    function atualizarTema(novoTema: Tema) {
        setTema(novoTema);
        setTemaEfetivo(aplicarTema(novoTema));
    }

    return (
        <ThemeContext.Provider
            value={{
                tema,
                temaEfetivo,
                atualizarTema,
            }}
        >
            {children}
        </ThemeContext.Provider>
    );
}

export function useTema() {
    const contexto = useContext(ThemeContext);

    if (!contexto) {
        throw new Error(
            "useTema deve ser utilizado dentro de ThemeProvider."
        );
    }

    return contexto;
}