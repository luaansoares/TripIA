"use client";

import { useEffect, useRef, useState } from "react";
import {
    Bike,
    Bot,
    Bus,
    CalendarDays,
    Car,
    Check,
    Compass,
    LoaderCircle,
    Plane,
    RefreshCw,
    Send,
    User,
    WandSparkles,
} from "lucide-react";
import BuscaLocalidade, {
    type Localidade,
} from "@/components/ui/BuscaLocalidade";

type EtapaPergunta =
    | "destino"
    | "origem"
    | "periodo"
    | "viajantes"
    | "transporte"
    | "orcamento"
    | "preferencias"
    | "descricao";

type Etapa = EtapaPergunta | "resumo";

const ORDEM: EtapaPergunta[] = [
    "destino",
    "origem",
    "periodo",
    "viajantes",
    "transporte",
    "orcamento",
    "preferencias",
    "descricao",
];

const PERGUNTAS: Record<EtapaPergunta, string> = {
    destino: "Para começar, me diga: para onde você gostaria de viajar?",
    origem: "De onde você vai sair?",
    periodo: "Quando pretende ir e voltar?",
    viajantes: "Quantas pessoas vão viajar?",
    transporte: "Qual transporte vai usar?",
    orcamento:
        "Qual o orçamento total da viagem, em reais? Se preferir, pode pular.",
    preferencias: "Que estilo de viagem você prefere? Pode escolher vários.",
    descricao:
        "Para finalizar, conte o que você quer fazer: lugares que quer visitar, comidas que quer provar, ritmo da viagem, o que evitar... Se preferir, eu sugiro os melhores locais para você.",
};

const TRANSPORTES = [
    { nome: "Carro", icone: Car },
    { nome: "Moto", icone: Bike },
    { nome: "Ônibus", icone: Bus },
    { nome: "Avião", icone: Plane },
];

interface Mensagem {
    id: number;
    autor: "ia" | "usuario";
    texto: string;
    hora: string;
}

interface ChatPlanejamentoProps {
    destinoSelecionado: Localidade | null;
    origemSelecionada: Localidade | null;
    ida: string;
    volta: string;
    viajantes: string;
    transporte: string;
    orcamento: string;
    preferencias: string[];
    observacoes: string;
    dataHoje: string;
    tiposViagem: string[];
    carregando: boolean;
    erro: string;
    podeGerar: boolean;
    onDestino: (local: Localidade | null) => void;
    onOrigem: (local: Localidade | null) => void;
    onDatas: (ida: string, volta: string) => void;
    onViajantes: (valor: string) => void;
    onTransporte: (valor: string) => void;
    onOrcamento: (valor: string) => void;
    onPreferencias: (valor: string[]) => void;
    onObservacoes: (valor: string) => void;
    onGerar: () => void;
    onCancelar: () => void;
    onReiniciar: () => void;
}

function agora() {
    return new Date().toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
    });
}

function formatarData(data: string) {
    return data
        ? new Date(`${data}T12:00:00`).toLocaleDateString("pt-BR")
        : "";
}

function normalizar(texto: string) {
    return texto
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
}

function criarIntro(): Mensagem {
    return {
        id: 0,
        autor: "ia",
        texto: `Olá! 👋 Eu sou o Assistente do TripIA!\nVamos planejar sua próxima viagem?\n${PERGUNTAS.destino}`,
        hora: agora(),
    };
}

const classeChip =
    "inline-flex items-center gap-2 rounded-full border border-line bg-surface-alt px-3 py-2 text-xs font-semibold text-titulo transition hover:border-destaque hover:text-destaque";

export default function ChatPlanejamento({
    destinoSelecionado,
    origemSelecionada,
    ida,
    volta,
    viajantes,
    transporte,
    orcamento,
    preferencias,
    observacoes,
    dataHoje,
    tiposViagem,
    carregando,
    erro,
    podeGerar,
    onDestino,
    onOrigem,
    onDatas,
    onViajantes,
    onTransporte,
    onOrcamento,
    onPreferencias,
    onObservacoes,
    onGerar,
    onCancelar,
    onReiniciar,
}: ChatPlanejamentoProps) {
    const idRef = useRef(1);
    const areaRef = useRef<HTMLDivElement>(null);
    const timerRef = useRef<number | null>(null);

    const [mensagens, setMensagens] = useState<Mensagem[]>(() => [
        criarIntro(),
    ]);
    const [etapa, setEtapa] = useState<Etapa>("destino");
    const [concluidas, setConcluidas] = useState<EtapaPergunta[]>([]);
    const [digitando, setDigitando] = useState(false);
    const [texto, setTexto] = useState("");
    const [idaRascunho, setIdaRascunho] = useState(ida);
    const [voltaRascunho, setVoltaRascunho] = useState(volta);
    const [prefRascunho, setPrefRascunho] = useState<string[]>(preferencias);

    // Mantém a conversa rolada até a última mensagem.
    useEffect(() => {
        const area = areaRef.current;
        if (area) area.scrollTop = area.scrollHeight;
    }, [mensagens, digitando]);

    // Cancela o temporizador ao sair da página.
    useEffect(() => {
        return () => {
            if (timerRef.current) window.clearTimeout(timerRef.current);
        };
    }, []);

    function adicionar(autor: "ia" | "usuario", conteudo: string) {
        const id = idRef.current++;
        setMensagens((atuais) => [
            ...atuais,
            { id, autor, texto: conteudo, hora: agora() },
        ]);
    }

    function prepararEtapa(proxima: Etapa) {
        if (proxima === "periodo") {
            setIdaRascunho(ida);
            setVoltaRascunho(volta);
        }
        if (proxima === "preferencias") {
            setPrefRascunho(preferencias);
        }
    }

    // Registra a resposta do usuário e faz a próxima pergunta.
    function responder(
        exibido: string,
        concluida: EtapaPergunta,
        confirmacao: string
    ) {
        adicionar("usuario", exibido);

        const novas = concluidas.includes(concluida)
            ? concluidas
            : [...concluidas, concluida];
        setConcluidas(novas);
        setTexto("");

        // Se o usuário editou uma resposta, vai para a próxima pendente.
        const proxima: Etapa =
            ORDEM.find((e) => !novas.includes(e)) ?? "resumo";

        setDigitando(true);
        if (timerRef.current) window.clearTimeout(timerRef.current);

        timerRef.current = window.setTimeout(() => {
            const pergunta =
                proxima === "resumo"
                    ? "Reuni tudo o que preciso! Confira o resumo abaixo e, se estiver certo, é só criar o seu roteiro."
                    : PERGUNTAS[proxima];

            adicionar("ia", `${confirmacao}\n${pergunta}`);
            prepararEtapa(proxima);
            setEtapa(proxima);
            setDigitando(false);
        }, 600);
    }

    function naoEntendi(exibido: string, ajuda: string) {
        adicionar("usuario", exibido);
        setTexto("");
        adicionar("ia", ajuda);
    }

    function editar(chave: EtapaPergunta) {
        if (digitando) return;
        prepararEtapa(chave);
        setEtapa(chave);
        setTexto("");
        adicionar("ia", `Claro! Vamos ajustar isso.\n${PERGUNTAS[chave]}`);
    }

    function reiniciar() {
        if (timerRef.current) window.clearTimeout(timerRef.current);
        onReiniciar();
        idRef.current = 1;
        setMensagens([criarIntro()]);
        setEtapa("destino");
        setConcluidas([]);
        setDigitando(false);
        setTexto("");
        setIdaRascunho("");
        setVoltaRascunho("");
    }

    // ---------- RESPOSTAS ----------
    function selecionarDestino(local: Localidade | null) {
        if (!local) return;
        onDestino(local);
        responder(
            local.endereco || "Esse destino",
            "destino",
            "Excelente escolha! 🏝️"
        );
    }

    function selecionarOrigem(local: Localidade | null) {
        if (!local) return;
        onOrigem(local);
        responder(
            `Vou sair de ${local.endereco || "essa cidade"}`,
            "origem",
            "Anotado! 📍"
        );
    }

    const periodoValido =
        !!idaRascunho &&
        !!voltaRascunho &&
        (!dataHoje || idaRascunho >= dataHoje) &&
        voltaRascunho >= idaRascunho;

    function confirmarPeriodo() {
        if (!periodoValido) return;
        const dias =
            Math.round(
                (new Date(`${voltaRascunho}T12:00:00`).getTime() -
                    new Date(`${idaRascunho}T12:00:00`).getTime()) /
                (1000 * 60 * 60 * 24)
            ) + 1;
        onDatas(idaRascunho, voltaRascunho);
        responder(
            `${formatarData(idaRascunho)} a ${formatarData(voltaRascunho)}`,
            "periodo",
            `Ótimo! São ${dias} ${dias === 1 ? "dia" : "dias"} de viagem. 📅`
        );
    }

    function escolherViajantes(quantidade: number, exibido?: string) {
        if (quantidade < 1 || quantidade > 8) {
            naoEntendi(
                exibido ?? String(quantidade),
                "Consigo planejar para 1 a 8 viajantes. Quantas pessoas vão?"
            );
            return;
        }
        onViajantes(String(quantidade));
        responder(
            exibido ??
            (quantidade === 1
                ? "Vou sozinho"
                : `Seremos ${quantidade} pessoas`),
            "viajantes",
            quantidade === 1
                ? "Viagem solo, ótimo! 🎒"
                : "Boa, vai ser divertido! 👥"
        );
    }

    function escolherTransporte(nome: string, exibido?: string) {
        onTransporte(nome);
        responder(
            exibido ?? `Vou de ${nome.toLowerCase()}`,
            "transporte",
            nome === "Avião"
                ? "Combinado! ✈️ As passagens aéreas não entram na estimativa de custos."
                : "Combinado! 🚗"
        );
    }

    function escolherOrcamento(valor: number | null) {
        if (valor === null) {
            onOrcamento("");
            responder(
                "Prefiro não informar",
                "orcamento",
                "Sem problemas, vamos sem limite definido. 👍"
            );
            return;
        }
        onOrcamento(String(Math.round(valor)));
        responder(
            `R$ ${valor.toLocaleString("pt-BR")}`,
            "orcamento",
            "Orçamento anotado! 💰"
        );
    }

    function alternarPreferencia(tipo: string) {
        setPrefRascunho((atuais) =>
            atuais.includes(tipo)
                ? atuais.filter((item) => item !== tipo)
                : [...atuais, tipo]
        );
    }

    function confirmarPreferencias() {
        onPreferencias(prefRascunho);
        responder(
            prefRascunho.length > 0
                ? prefRascunho.join(", ")
                : "Sem preferência específica",
            "preferencias",
            "Perfeito! ✨"
        );
    }

    function enviarDescricao(conteudo: string | null) {
        onObservacoes(conteudo ?? "");
        responder(
            conteudo ?? "Pode sugerir você!",
            "descricao",
            conteudo
                ? "Anotei seus pedidos! Vou montar o roteiro em volta deles. 📝"
                : "Combinado! Vou escolher os melhores lugares para você. ✨"
        );
    }

    // Interpreta o texto digitado, de acordo com a pergunta atual.
    function enviarTexto() {
        const bruto = texto.trim();
        if (!bruto || digitando) return;
        const n = normalizar(bruto);

        if (etapa === "viajantes") {
            const numero = n.match(/\d+/);
            const quantidade = numero
                ? Number(numero[0])
                : /sozinh|so eu/.test(n)
                    ? 1
                    : /casal/.test(n)
                        ? 2
                        : null;
            if (quantidade === null) {
                naoEntendi(
                    bruto,
                    "Não entendi. Digite um número de 1 a 8, por exemplo: 2."
                );
                return;
            }
            escolherViajantes(quantidade, bruto);
            return;
        }

        if (etapa === "transporte") {
            const nome = n.includes("carro")
                ? "Carro"
                : n.includes("moto")
                    ? "Moto"
                    : n.includes("onibus")
                        ? "Ônibus"
                        : n.includes("aviao")
                            ? "Avião"
                            : null;
            if (!nome) {
                naoEntendi(
                    bruto,
                    "Não entendi. Escolha: carro, moto, ônibus ou avião."
                );
                return;
            }
            escolherTransporte(nome, bruto);
            return;
        }

        if (etapa === "orcamento") {
            if (/^(pular|pulo|nao|sem)/.test(n)) {
                escolherOrcamento(null);
                return;
            }
            const valor = parseFloat(
                bruto
                    .replace(/[^\d,.]/g, "")
                    .replace(/\./g, "")
                    .replace(",", ".")
            );
            if (!Number.isFinite(valor) || valor <= 0) {
                naoEntendi(
                    bruto,
                    "Não entendi o valor. Digite só números (ex.: 1500) ou toque em Pular."
                );
                return;
            }
            escolherOrcamento(valor);
            return;
        }

        if (etapa === "descricao") {
            enviarDescricao(bruto);
        }
    }

    // ---------- PAINEL DE ANDAMENTO ----------
    const itensPainel: {
        chave: EtapaPergunta;
        titulo: string;
        valor: string;
    }[] = [
            {
                chave: "destino",
                titulo: "Destino",
                valor: destinoSelecionado?.endereco || "",
            },
            {
                chave: "origem",
                titulo: "Origem",
                valor: origemSelecionada?.endereco || "",
            },
            {
                chave: "periodo",
                titulo: "Período da viagem",
                valor:
                    ida && volta
                        ? `${formatarData(ida)} a ${formatarData(volta)}`
                        : "",
            },
            {
                chave: "viajantes",
                titulo: "Viajantes",
                valor: `${viajantes} ${Number(viajantes) === 1 ? "pessoa" : "pessoas"}`,
            },
            { chave: "transporte", titulo: "Transporte", valor: transporte },
            {
                chave: "orcamento",
                titulo: "Orçamento",
                valor: orcamento
                    ? `R$ ${Number(orcamento).toLocaleString("pt-BR")}`
                    : "Não informado",
            },
            {
                chave: "preferencias",
                titulo: "Preferências",
                valor:
                    preferencias.length > 0
                        ? preferencias.join(", ")
                        : "Sem preferência",
            },
            {
                chave: "descricao",
                titulo: "Descrição",
                valor: observacoes
                    ? observacoes.length > 45
                        ? `${observacoes.slice(0, 45)}...`
                        : observacoes
                    : "A IA vai sugerir os locais",
            },
        ];

    const progresso = Math.round((concluidas.length / ORDEM.length) * 100);

    const sugestoes: {
        rotulo: string;
        acao: () => void;
        icone?: React.ReactNode;
    }[] =
        etapa === "viajantes"
            ? [1, 2, 3, 4].map((n) => ({
                rotulo: n === 1 ? "Viajo sozinho" : `Seremos ${n} pessoas`,
                acao: () => escolherViajantes(n),
            }))
            : etapa === "transporte"
                ? TRANSPORTES.map((t) => {
                    const Icone = t.icone;
                    return {
                        rotulo: t.nome,
                        acao: () => escolherTransporte(t.nome),
                        icone: <Icone size={14} />,
                    };
                })
                : etapa === "orcamento"
                    ? [
                        ...[1000, 3000, 5000].map((v) => ({
                            rotulo: `R$ ${v.toLocaleString("pt-BR")}`,
                            acao: () => escolherOrcamento(v),
                        })),
                        { rotulo: "Pular", acao: () => escolherOrcamento(null) },
                    ]
                    : etapa === "descricao"
                        ? [
                            {
                                rotulo: "Deixar a IA sugerir",
                                acao: () => enviarDescricao(null),
                            },
                        ]
                        : [];

    const mostraCampoTexto =
        etapa === "viajantes" ||
        etapa === "transporte" ||
        etapa === "orcamento" ||
        etapa === "descricao";

    const placeholderTexto =
        etapa === "viajantes"
            ? "Ex.: Seremos 3 pessoas"
            : etapa === "transporte"
                ? "Ex.: Vou de carro"
                : etapa === "orcamento"
                    ? "Ex.: 2500"
                    : "Ex.: quero conhecer o Centro Dragão do Mar, provar tapioca e ter um ritmo tranquilo...";

    return (
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
            {/* CHAT */}
            <section className="min-w-0 rounded-3xl border border-line bg-surface shadow-sm">
                <div className="flex items-center justify-between gap-3 p-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-destaque-suave text-destaque">
                            <Bot size={24} />
                        </div>
                        <div>
                            <h2 className="font-bold text-titulo">
                                Assistente TripIA
                            </h2>
                            <p className="text-xs text-muted">
                                Seu planejador de viagens inteligente
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={reiniciar}
                        className="flex items-center gap-2 rounded-full border border-destaque/40 px-4 py-2 text-xs font-semibold text-destaque transition hover:bg-destaque-suave"
                    >
                        <RefreshCw size={14} />
                        Nova conversa
                    </button>
                </div>

                <div
                    ref={areaRef}
                    className="flex h-[400px] flex-col gap-4 overflow-y-auto border-y border-line p-4"
                >
                    {mensagens.map((mensagem) => {
                        const ehIA = mensagem.autor === "ia";
                        return (
                            <div
                                key={mensagem.id}
                                className={`flex items-end gap-3 ${ehIA ? "" : "flex-row-reverse"}`}
                            >
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-destaque-suave text-destaque">
                                    {ehIA ? <Bot size={19} /> : <User size={18} />}
                                </div>
                                <div
                                    className={`flex max-w-[80%] flex-col ${ehIA ? "items-start" : "items-end"}`}
                                >
                                    <div
                                        className={`whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-6 ${ehIA
                                                ? "rounded-bl-sm border border-line bg-surface-alt text-titulo"
                                                : "rounded-br-sm bg-destaque text-white"
                                            }`}
                                    >
                                        {mensagem.texto}
                                    </div>
                                    <span className="mt-1 text-[10px] text-muted">
                                        {mensagem.hora}
                                    </span>
                                </div>
                            </div>
                        );
                    })}

                    {digitando && (
                        <div className="flex items-end gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-destaque-suave text-destaque">
                                <Bot size={19} />
                            </div>
                            <div className="flex gap-1 rounded-2xl rounded-bl-sm border border-line bg-surface-alt px-4 py-4">
                                <span className="h-2 w-2 animate-bounce rounded-full bg-muted [animation-delay:-0.3s]" />
                                <span className="h-2 w-2 animate-bounce rounded-full bg-muted [animation-delay:-0.15s]" />
                                <span className="h-2 w-2 animate-bounce rounded-full bg-muted" />
                            </div>
                        </div>
                    )}
                </div>

                {/* ÁREA DE RESPOSTA */}
                {!digitando && (
                    <div className="space-y-3 p-4">
                        {(etapa === "destino" || etapa === "origem") && (
                            <BuscaLocalidade
                                key={etapa}
                                label={
                                    etapa === "destino"
                                        ? "Destino"
                                        : "Cidade de origem"
                                }
                                placeholder={
                                    etapa === "destino"
                                        ? "Para onde pretende viajar?"
                                        : "Cidade de origem..."
                                }
                                selecionada={null}
                                onSelecionar={
                                    etapa === "destino"
                                        ? selecionarDestino
                                        : selecionarOrigem
                                }
                            />
                        )}

                        {etapa === "periodo" && (
                            <div className="space-y-3">
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <label className="block text-[10px] font-semibold uppercase tracking-wide text-muted">
                                        Ida
                                        <div className="mt-1 flex items-center gap-2 rounded-md border border-line bg-surface-alt px-2">
                                            <CalendarDays size={14} className="text-muted" />
                                            <input
                                                type="date"
                                                value={idaRascunho}
                                                min={dataHoje || undefined}
                                                onChange={(e) => {
                                                    setIdaRascunho(e.target.value);
                                                    if (
                                                        voltaRascunho &&
                                                        e.target.value > voltaRascunho
                                                    ) {
                                                        setVoltaRascunho("");
                                                    }
                                                }}
                                                className="w-full bg-transparent px-1.5 py-2 text-xs normal-case text-titulo outline-none"
                                            />
                                        </div>
                                    </label>
                                    <label className="block text-[10px] font-semibold uppercase tracking-wide text-muted">
                                        Volta
                                        <div className="mt-1 flex items-center gap-2 rounded-md border border-line bg-surface-alt px-2">
                                            <CalendarDays size={14} className="text-muted" />
                                            <input
                                                type="date"
                                                value={voltaRascunho}
                                                min={idaRascunho || dataHoje || undefined}
                                                onChange={(e) =>
                                                    setVoltaRascunho(e.target.value)
                                                }
                                                className="w-full bg-transparent px-1.5 py-2 text-xs normal-case text-titulo outline-none"
                                            />
                                        </div>
                                    </label>
                                </div>
                                <button
                                    type="button"
                                    disabled={!periodoValido}
                                    onClick={confirmarPeriodo}
                                    className="rounded-xl bg-destaque px-5 py-2.5 text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    Confirmar período
                                </button>
                            </div>
                        )}

                        {etapa === "preferencias" && (
                            <div className="space-y-3">
                                <div className="flex flex-wrap gap-2">
                                    {tiposViagem.map((tipo) => {
                                        const ativo = prefRascunho.includes(tipo);
                                        return (
                                            <button
                                                key={tipo}
                                                type="button"
                                                onClick={() => alternarPreferencia(tipo)}
                                                className={`rounded-full border px-3 py-1.5 text-xs transition ${ativo
                                                        ? "border-[#167D8D] bg-destaque-suave font-semibold text-titulo"
                                                        : "border-line bg-surface text-muted hover:border-destaque"
                                                    }`}
                                            >
                                                {ativo && (
                                                    <Check size={12} className="mr-1 inline" />
                                                )}
                                                {tipo}
                                            </button>
                                        );
                                    })}
                                </div>
                                <button
                                    type="button"
                                    onClick={confirmarPreferencias}
                                    className="rounded-xl bg-destaque px-5 py-2.5 text-sm font-bold text-white transition"
                                >
                                    Continuar
                                </button>
                            </div>
                        )}

                        {sugestoes.length > 0 && (
                            <div>
                                <p className="mb-2 text-xs text-muted">
                                    Você também pode dizer:
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    {sugestoes.map((sugestao) => (
                                        <button
                                            key={sugestao.rotulo}
                                            type="button"
                                            onClick={sugestao.acao}
                                            className={classeChip}
                                        >
                                            {sugestao.icone}
                                            {sugestao.rotulo}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {mostraCampoTexto && (
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    enviarTexto();
                                }}
                                className="flex items-end gap-2"
                            >
                                <textarea
                                    value={texto}
                                    onChange={(e) => setTexto(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" && !e.shiftKey) {
                                            e.preventDefault();
                                            enviarTexto();
                                        }
                                    }}
                                    rows={etapa === "descricao" ? 3 : 1}
                                    placeholder={placeholderTexto}
                                    className="min-h-[44px] w-full resize-none rounded-2xl border border-line bg-surface-alt px-4 py-3 text-sm text-titulo outline-none transition placeholder:text-muted focus:border-destaque focus:ring-2 focus:ring-destaque/20"
                                />
                                <button
                                    type="submit"
                                    aria-label="Enviar"
                                    className="flex h-11 w-12 shrink-0 items-center justify-center rounded-2xl bg-destaque text-white transition hover:brightness-110"
                                >
                                    <Send size={19} />
                                </button>
                            </form>
                        )}

                        {etapa === "resumo" && (
                            <div className="space-y-3">
                                <div className="rounded-2xl border border-line bg-surface-alt p-4 text-sm">
                                    <p className="mb-2 font-bold text-titulo">
                                        Resumo da viagem
                                    </p>
                                    <ul className="space-y-1 text-muted">
                                        <li>
                                            <strong className="text-titulo">Origem:</strong>{" "}
                                            {origemSelecionada?.endereco || "—"}
                                        </li>
                                        <li>
                                            <strong className="text-titulo">Destino:</strong>{" "}
                                            {destinoSelecionado?.endereco || "—"}
                                        </li>
                                        <li>
                                            <strong className="text-titulo">Período:</strong>{" "}
                                            {ida && volta
                                                ? `${formatarData(ida)} a ${formatarData(volta)}`
                                                : "—"}
                                        </li>
                                        <li>
                                            <strong className="text-titulo">Viajantes:</strong>{" "}
                                            {viajantes}
                                        </li>
                                        <li>
                                            <strong className="text-titulo">Transporte:</strong>{" "}
                                            {transporte}
                                        </li>
                                        <li>
                                            <strong className="text-titulo">Orçamento:</strong>{" "}
                                            {orcamento
                                                ? `R$ ${Number(orcamento).toLocaleString("pt-BR")}`
                                                : "Não informado"}
                                        </li>
                                    </ul>
                                </div>

                                {!podeGerar && (
                                    <p className="text-xs text-red-500">
                                        Confira origem, destino e datas. A ida não pode ser anterior a hoje.
                                    </p>
                                )}

                                {erro && (
                                    <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                                        {erro}
                                    </p>
                                )}

                                <div className="flex items-stretch gap-2">
                                    <button
                                        type="button"
                                        disabled={!podeGerar || carregando}
                                        onClick={onGerar}
                                        className="flex flex-[3] items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#102A43] to-[#167D8D] py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                                    >
                                        {carregando ? (
                                            <>
                                                <LoaderCircle size={16} className="animate-spin" />
                                                A preparar a sua viagem...
                                            </>
                                        ) : (
                                            <>
                                                <WandSparkles size={16} />
                                                Criar o meu roteiro com IA
                                            </>
                                        )}
                                    </button>
                                    <button
                                        type="button"
                                        disabled={!carregando}
                                        onClick={onCancelar}
                                        className="min-w-[110px] flex-1 rounded-lg border border-line bg-surface-alt px-3 text-sm font-bold text-titulo transition disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        Cancelar
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </section>

            {/* ANDAMENTO DO PLANEJAMENTO */}
            <aside className="min-w-0 rounded-3xl border border-line bg-surface p-5 shadow-sm">
                <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-destaque-suave text-destaque">
                        <Compass size={22} />
                    </div>
                    <div>
                        <h2 className="font-bold text-titulo">
                            Andamento do planejamento
                        </h2>
                        <p className="text-xs text-muted">
                            Acompanhe as informações coletadas
                        </p>
                    </div>
                </div>

                <div className="mb-4 h-2 overflow-hidden rounded-full bg-surface-alt">
                    <div
                        className="h-full rounded-full bg-destaque transition-all"
                        style={{ width: `${progresso}%` }}
                    />
                </div>

                <ul className="space-y-1">
                    {itensPainel.map((item) => {
                        const feito = concluidas.includes(item.chave);
                        return (
                            <li key={item.chave}>
                                <button
                                    type="button"
                                    disabled={!feito}
                                    onClick={() => editar(item.chave)}
                                    title={feito ? "Clique para editar" : undefined}
                                    className="flex w-full items-start gap-3 rounded-xl p-2 text-left transition enabled:hover:bg-surface-alt disabled:cursor-default"
                                >
                                    <span
                                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${feito
                                                ? "border-destaque bg-destaque text-white"
                                                : "border-line text-transparent"
                                            }`}
                                    >
                                        <Check size={14} />
                                    </span>
                                    <span className="min-w-0">
                                        <span className="block text-xs text-muted">
                                            {item.titulo}
                                        </span>
                                        <span
                                            className={`block break-words text-sm ${feito
                                                    ? "font-semibold text-titulo"
                                                    : "text-muted"
                                                }`}
                                        >
                                            {feito ? item.valor : "A definir"}
                                        </span>
                                    </span>
                                </button>
                            </li>
                        );
                    })}
                </ul>
                <p className="mt-3 text-[11px] text-muted">
                    Toque em um item concluído para corrigir a resposta.
                </p>
            </aside>
        </div>
    );
}