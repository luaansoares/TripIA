"use client";

import { useEffect, useRef, useState } from "react";
import MapaLeafletLoader from "@/components/map/MapaLeafletCarregador";
import Sidebar from "@/components/layout/Sidebar";
import {
    MapPin,
    Navigation,
    Search,
    Sparkles,
    LoaderCircle,
    Utensils,
    Landmark,
    BedDouble,
    Cross,
    Pill,
    Fuel,
    ShoppingCart,
    Check,
    type LucideIcon,
} from "lucide-react";

interface Localizacao {
    latitude: number;
    longitude: number;
}

interface DestinoSelecionado extends Localizacao {
    nome: string;
    endereco?: string;
}

interface ResultadoLocalidade extends DestinoSelecionado {
    id: string;
    regiao?: string;
    pais?: string;
    codigoPais?: string;
}

interface LocalProximo {
    id: string;
    nome: string;
    categoria: string;
    endereco?: string;
    bairro?: string;
    cidade?: string;
    latitude: number;
    longitude: number;
    distancia?: number;
}

interface ResultadoApiLocal {
    id: string;
    nome: string;
    categoria: string[];
    endereco?: string;
    bairro?: string;
    cidade?: string;
    latitude: number;
    longitude: number;
    distancia?: number;
}

interface RespostaLocais {
    resultados?: ResultadoApiLocal[];
    erro?: string;
}

type CategoriaLocal =
    | "restaurantes"
    | "atracoes"
    | "hoteis"
    | "hospitais"
    | "farmacias"
    | "postos"
    | "supermercados";

const categorias: { id: CategoriaLocal; nome: string; icone: LucideIcon }[] = [
    { id: "restaurantes", nome: "Restaurantes", icone: Utensils },
    { id: "atracoes", nome: "Atrações", icone: Landmark },
    { id: "hoteis", nome: "Hotéis", icone: BedDouble },
    { id: "hospitais", nome: "Hospitais", icone: Cross },
    { id: "farmacias", nome: "Farmácias", icone: Pill },
    { id: "postos", nome: "Postos", icone: Fuel },
    { id: "supermercados", nome: "Supermercados", icone: ShoppingCart },
];

export default function MapaPage() {
    const [localizacao, setLocalizacao] = useState<Localizacao | null>(null);
    const [destinoSelecionado, setDestinoSelecionado] =
        useState<DestinoSelecionado | null>(null);

    const [buscandoLocalizacao, setBuscandoLocalizacao] = useState(false);
    const [mensagem, setMensagem] = useState("");

    const [mostrarSugestoes, setMostrarSugestoes] = useState(false);
    const areaPesquisaRef = useRef<HTMLDivElement>(null);

    const [busca, setBusca] = useState("");
    const [resultados, setResultados] = useState<ResultadoLocalidade[]>([]);
    const [buscando, setBuscando] = useState(false);
    const [erroBusca, setErroBusca] = useState("");

    const [categoriaSelecionada, setCategoriaSelecionada] =
        useState<CategoriaLocal | null>(null);

    const [locaisProximos, setLocaisProximos] = useState<LocalProximo[]>([]);
    const [buscandoLocais, setBuscandoLocais] = useState(false);
    const [erroLocais, setErroLocais] = useState("");

    // BUSCA DE CIDADES
    useEffect(() => {
        const termo = busca.trim();

        if (termo.length < 2) {
            setResultados([]);
            setBuscando(false);
            setErroBusca("");
            return;
        }

        const controlador = new AbortController();

        const temporizador = setTimeout(async () => {
            setBuscando(true);
            setErroBusca("");

            try {
                const resposta = await fetch(
                    `/api/localidades?busca=${encodeURIComponent(termo)}`,
                    { signal: controlador.signal }
                );

                if (!resposta.ok) {
                    throw new Error("Não foi possível pesquisar localidades.");
                }

                const dados = await resposta.json();

                setResultados(dados.resultados ?? []);
            } catch (erro) {
                if (erro instanceof Error && erro.name === "AbortError") {
                    return;
                }

                setResultados([]);
                setErroBusca("Erro ao pesquisar localidades. Tente novamente.");
            } finally {
                if (!controlador.signal.aborted) {
                    setBuscando(false);
                }
            }
        }, 350);

        return () => {
            clearTimeout(temporizador);
            controlador.abort();
        };
    }, [busca]);

    // BUSCA DE ESTABELECIMENTOS PRÓXIMOS
    useEffect(() => {
        if (!categoriaSelecionada) {
            setLocaisProximos([]);
            setErroLocais("");
            setBuscandoLocais(false);
            return;
        }

        const referencia = destinoSelecionado ?? localizacao;

        if (!referencia) {
            setLocaisProximos([]);
            setErroLocais(
                "Selecione uma cidade ou obtenha sua localização primeiro."
            );
            return;
        }

        const latitude = referencia.latitude;
        const longitude = referencia.longitude;

        const controlador = new AbortController();

        async function buscarLocais() {
            setBuscandoLocais(true);
            setErroLocais("");
            setLocaisProximos([]);

            try {
                const parametros = new URLSearchParams({
                    lat: String(latitude),
                    lon: String(longitude),
                    categoria: categoriaSelecionada!,
                    raio: "5000",
                });

                const resposta = await fetch(
                    `/api/locais-proximos?${parametros.toString()}`,
                    { signal: controlador.signal }
                );

                const dados: RespostaLocais = await resposta.json();

                if (!resposta.ok) {
                    throw new Error(
                        dados.erro ||
                        "Não foi possível buscar os estabelecimentos."
                    );
                }

                const locaisFormatados: LocalProximo[] = (
                    dados.resultados ?? []
                ).map((local) => ({
                    ...local,
                    categoria: Array.isArray(local.categoria)
                        ? local.categoria.join(", ")
                        : "",
                }));

                setLocaisProximos(locaisFormatados);

                if (locaisFormatados.length === 0) {
                    setErroLocais(
                        "Nenhum estabelecimento encontrado nessa região."
                    );
                }
            } catch (erro) {
                if (erro instanceof Error && erro.name === "AbortError") {
                    return;
                }

                setLocaisProximos([]);

                setErroLocais(
                    erro instanceof Error
                        ? erro.message
                        : "Erro ao buscar estabelecimentos."
                );
            } finally {
                if (!controlador.signal.aborted) {
                    setBuscandoLocais(false);
                }
            }
        }

        buscarLocais();

        return () => {
            controlador.abort();
        };
    }, [categoriaSelecionada, destinoSelecionado, localizacao]);

    // LOCALIZAÇÃO DO USUÁRIO
    function obterLocalizacao() {
        if (!navigator.geolocation) {
            setMensagem("Seu navegador não suporta geolocalização.");
            return;
        }

        setBuscandoLocalizacao(true);
        setMensagem("");

        navigator.geolocation.getCurrentPosition(
            (posicao) => {
                setLocalizacao({
                    latitude: posicao.coords.latitude,
                    longitude: posicao.coords.longitude,
                });

                setMensagem("Sua localização foi encontrada!");
                setBuscandoLocalizacao(false);
            },
            (erro) => {
                let mensagemErro =
                    "Não foi possível obter sua localização.";

                if (erro.code === erro.PERMISSION_DENIED) {
                    mensagemErro =
                        "Permissão de localização negada. Autorize o acesso no navegador.";
                } else if (erro.code === erro.POSITION_UNAVAILABLE) {
                    mensagemErro =
                        "Sua localização está indisponível no momento.";
                } else if (erro.code === erro.TIMEOUT) {
                    mensagemErro =
                        "A localização demorou muito para responder. Tente novamente.";
                }

                setMensagem(mensagemErro);
                setBuscandoLocalizacao(false);
            },
            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 0,
            }
        );
    }

    // SELECIONAR CIDADE
    function selecionarDestino(destino: ResultadoLocalidade) {
        setDestinoSelecionado({
            nome: destino.nome,
            endereco: destino.endereco,
            latitude: destino.latitude,
            longitude: destino.longitude,
        });

        setBusca(destino.nome);
        setResultados([]);
        setErroBusca("");
        setMensagem(`Destino selecionado: ${destino.nome}`);
        setMostrarSugestoes(false);
    }

    // SELECIONAR CATEGORIA
    function selecionarCategoria(categoria: CategoriaLocal) {
        const referencia = destinoSelecionado ?? localizacao;

        if (!referencia) {
            setMensagem(
                "Selecione uma cidade ou obtenha sua localização antes de pesquisar estabelecimentos."
            );
            return;
        }

        setMensagem("");

        setCategoriaSelecionada((atual) =>
            atual === categoria ? null : categoria
        );
    }

    // FECHAR SUGESTÕES AO CLICAR FORA
    useEffect(() => {
        function fecharSugestoes(evento: PointerEvent) {
            if (
                areaPesquisaRef.current &&
                !areaPesquisaRef.current.contains(evento.target as Node)
            ) {
                setMostrarSugestoes(false);
            }
        }

        document.addEventListener("pointerdown", fecharSugestoes);

        return () => {
            document.removeEventListener("pointerdown", fecharSugestoes);
        };
    }, []);

    // TEXTO DA PÍLULA DE STATUS (uma única mensagem por vez)
    const temTotal =
        !!categoriaSelecionada &&
        !buscandoLocais &&
        locaisProximos.length > 0;

    const textoStatus = buscandoLocais
        ? "Procurando estabelecimentos próximos..."
        : erroLocais ||
        mensagem ||
        (temTotal
            ? `${locaisProximos.length} estabelecimentos encontrados em um raio de 5 km.`
            : "");

    const mostrarStatus = buscandoLocais || textoStatus !== "";

    return (
        <div className="min-h-screen bg-background">
            <Sidebar />

            <main className="relative z-0 ml-0 min-h-screen min-w-0 p-4 pt-20 md:p-8 lg:ml-[264px] lg:pt-8">
                <div className="mx-auto w-full max-w-[1800px]">

                    {/* CABEÇALHO */}
                    <header className="mb-6">
                        <div className="flex items-center gap-2 text-sm font-semibold text-destaque">
                            <MapPin size={17} />
                            MEU MAPA
                        </div>

                        <h1 className="mt-2 text-2xl font-extrabold text-titulo md:text-3xl">
                            Explore o mundo ao seu redor
                        </h1>

                        <p className="mt-2 text-sm text-muted">
                            Encontre lugares, descubra destinos e trace suas rotas.
                        </p>
                    </header>

                    {/* ÁREA PRINCIPAL DO MAPA */}
                    <section className="relative h-[calc(100vh-14rem)] min-h-[520px] overflow-hidden rounded-2xl border border-line bg-surface shadow-sm lg:h-[calc(100vh-11rem)]">

                        {/* MAPA PREENCHENDO TUDO */}
                        <div className="absolute inset-0 z-0">
                            <MapaLeafletLoader
                                localizacao={localizacao}
                                destinoSelecionado={destinoSelecionado}
                                locaisProximos={locaisProximos}
                            />
                        </div>

                        {/* CONTROLES FLUTUANTES */}
                        <div className="pointer-events-none absolute left-4 right-4 top-4 z-[1000] flex flex-col gap-3">

                            {/* BUSCA (com "Minha localização" dentro) */}
                            <div
                                ref={areaPesquisaRef}
                                className="pointer-events-auto relative w-full max-w-2xl"
                            >
                                <Search
                                    size={19}
                                    className="absolute left-4 top-1/2 -translate-y-1/2 text-destaque"
                                />

                                <input
                                    type="text"
                                    value={busca}
                                    onFocus={() => {
                                        if (busca.trim().length >= 2) {
                                            setMostrarSugestoes(true);
                                        }
                                    }}
                                    onChange={(evento) => {
                                        const valor = evento.target.value;

                                        setBusca(valor);
                                        setDestinoSelecionado(null);
                                        setMensagem("");
                                        setMostrarSugestoes(
                                            valor.trim().length >= 2
                                        );
                                    }}
                                    placeholder="Pesquisar uma cidade ou localidade..."
                                    autoComplete="off"
                                    className="h-12 w-full rounded-2xl border border-line/60 bg-surface/80 pl-12 pr-24 text-sm text-titulo shadow-lg shadow-black/10 outline-none backdrop-blur-md transition placeholder:text-muted focus:border-destaque focus:ring-2 focus:ring-destaque/25 md:pr-52"
                                />

                                {buscando && (
                                    <LoaderCircle
                                        size={18}
                                        className="absolute right-16 top-1/2 -translate-y-1/2 animate-spin text-destaque md:right-52"
                                    />
                                )}

                                <button
                                    type="button"
                                    onClick={obterLocalizacao}
                                    disabled={buscandoLocalizacao}
                                    aria-label="Minha localização"
                                    className="absolute right-1.5 top-1/2 flex h-9 -translate-y-1/2 items-center justify-center gap-2 rounded-xl bg-destaque px-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 md:px-4"
                                >
                                    {buscandoLocalizacao ? (
                                        <>
                                            <LoaderCircle
                                                size={16}
                                                className="animate-spin"
                                            />
                                            <span className="hidden md:inline">
                                                Localizando...
                                            </span>
                                        </>
                                    ) : (
                                        <>
                                            <Navigation size={16} />
                                            <span className="hidden md:inline">
                                                Minha localização
                                            </span>
                                        </>
                                    )}
                                </button>

                                {/* SUGESTÕES DE CIDADES */}
                                {mostrarSugestoes && busca.trim().length >= 2 && (
                                    <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-line bg-surface shadow-xl">
                                        {resultados.length > 0 ? (
                                            <ul className="max-h-80 overflow-y-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                                                {resultados.map((resultado) => (
                                                    <li key={resultado.id}>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                selecionarDestino(resultado)
                                                            }
                                                            className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-surface-alt"
                                                        >
                                                            <MapPin
                                                                size={18}
                                                                className="mt-0.5 shrink-0 text-destaque"
                                                            />

                                                            <span className="min-w-0">
                                                                <span className="block text-sm font-semibold text-titulo">
                                                                    {resultado.nome}
                                                                </span>

                                                                <span className="mt-1 block text-xs text-muted">
                                                                    {[
                                                                        resultado.regiao,
                                                                        resultado.pais,
                                                                    ]
                                                                        .filter(Boolean)
                                                                        .join(", ")}
                                                                </span>
                                                            </span>
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : (
                                            !buscando && (
                                                <p className="px-4 py-4 text-sm text-muted">
                                                    {erroBusca ||
                                                        "Nenhuma localidade encontrada."}
                                                </p>
                                            )
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* FILTROS (pílulas com ícone) */}
                            <div className="pointer-events-auto -mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-2 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                                {categorias.map((categoria) => {
                                    const Icone = categoria.icone;
                                    const ativa =
                                        categoriaSelecionada === categoria.id;

                                    return (
                                        <button
                                            key={categoria.id}
                                            type="button"
                                            aria-pressed={ativa}
                                            onClick={() =>
                                                selecionarCategoria(categoria.id)
                                            }
                                            className={`flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold backdrop-blur-md transition ${ativa
                                                ? "border-destaque bg-destaque text-white shadow-lg shadow-[#167D8D]/40"
                                                : "border-line/60 bg-surface/80 text-titulo shadow-md shadow-black/10 hover:-translate-y-0.5 hover:border-destaque hover:text-destaque"
                                                }`}
                                        >
                                            {ativa ? (
                                                <Check size={15} strokeWidth={3} />
                                            ) : (
                                                <Icone size={15} />
                                            )}
                                            {categoria.nome}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* STATUS / MENSAGENS (pílula inferior) */}
                        {mostrarStatus && (
                            <div
                                role="status"
                                className="pointer-events-none absolute bottom-4 left-1/2 z-[1000] flex max-w-[calc(100%-9rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-line/60 bg-surface/80 px-4 py-2 text-xs text-muted shadow-lg shadow-black/10 backdrop-blur-md md:text-sm"
                            >
                                {buscandoLocais && (
                                    <LoaderCircle
                                        size={16}
                                        className="shrink-0 animate-spin"
                                    />
                                )}
                                <span className="truncate">{textoStatus}</span>
                            </div>
                        )}

                        {/* ASSISTENTE FLUTUANTE */}
                        <button
                            type="button"
                            aria-label="Assistente TripIA"
                            className="absolute bottom-5 right-5 z-[1000] flex h-14 w-14 items-center justify-center rounded-2xl bg-[#102A43] text-white shadow-xl transition hover:scale-105 hover:bg-destaque"
                        >
                            <Sparkles size={24} />
                        </button>
                    </section>
                </div>
            </main>
        </div>
    );
}