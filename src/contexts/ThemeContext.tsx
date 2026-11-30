
"use client";

import {
    createContext,
    useContext,
    useEffect,
    useState,
} from "react";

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

    // 1) Recupera imediatamente a preferência local.
    useEffect(() => {
        try {
            const guardado = localStorage.getItem(CHAVE_TEMA);

            if (temaValido(guardado)) {
                setTema(guardado);
            }
        } catch {
            // Mantém o tema padrão.
        }

        setIniciado(true);
    }, []);

    // 2) Recupera a preferência salva na conta Neon.
    useEffect(() => {
        if (!iniciado) return;

        let ativo = true;

        async function carregarTemaDaConta() {
            try {
                const resposta = await fetch(
                    "/api/configuracoes/aparencia",
                    {
                        method: "GET",
                        cache: "no-store",
                    }
                );

                if (!resposta.ok) return;

                const dados = await resposta.json();
                const temaSalvo = dados.aparencia?.tema;

                if (ativo && temaValido(temaSalvo)) {
                    setTema(temaSalvo);
                }
            } catch (error) {
                console.error(
                    "Não foi possível carregar o tema da conta:",
                    error
                );
            }
        }

        carregarTemaDaConta();

        return () => {
            ativo = false;
        };
    }, [iniciado]);

    // 3) Aplica o tema e mantém o localStorage sincronizado.
    useEffect(() => {
        if (!iniciado) return;

        function atualizarTemaVisual() {
            setTemaEfetivo(aplicarTema(tema));
        }

        atualizarTemaVisual();

        try {
            localStorage.setItem(CHAVE_TEMA, tema);
        } catch {
            // Ignora indisponibilidade do localStorage.
        }

        const media = window.matchMedia(
            "(prefers-color-scheme: dark)"
        );

        media.addEventListener("change", atualizarTemaVisual);

        return () => {
            media.removeEventListener("change", atualizarTemaVisual);
        };
    }, [tema, iniciado]);

    // 4) Atualiza imediatamente o tema escolhido.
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
