"use client";

import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import {
    MapContainer,
    TileLayer,
    useMap,
    CircleMarker,
    Marker,
    Popup,
    Polyline,
    ZoomControl,
} from "react-leaflet";
import { divIcon } from "leaflet";

interface PontoMapa {
    latitude: number;
    longitude: number;
}

interface DestinoMapa extends PontoMapa {
    nome: string;
    endereco?: string;
}

interface LocalProximo extends PontoMapa {
    id: string;
    nome: string;
    categoria: string;
    endereco?: string;
    bairro?: string;
    cidade?: string;
    distancia?: number;
}

interface InstrucaoRota {
    texto: string;
    tipo: string;
    distancia: number;
    duracao: number;
}

interface ResultadoRota {
    sucesso: boolean;
    geometria: [number, number][];
    distancia: number;
    duracao: number;
    instrucoes?: InstrucaoRota[];
    erro?: string;
}

interface ResumoRota {
    distancia: number;
    duracao: number;
    destino: string;
}

interface MapaLeafletProps {
    localizacao: PontoMapa | null;
    destinoSelecionado: DestinoMapa | null;
    locaisProximos?: LocalProximo[];
}

type Transporte = "Carro" | "Moto" | "Ônibus" | "Bicicleta" | "A pé";

interface VisualizacaoProps {
    localizacao: PontoMapa | null;
    destinoSelecionado: DestinoMapa | null;
    localizacaoAtual: PontoMapa | null;
    navegacaoAtiva: boolean;
    heading: number | null;
}

function AtualizarVisualizacao({
    localizacao,
    destinoSelecionado,
    localizacaoAtual,
    navegacaoAtiva,
    heading,
}: VisualizacaoProps) {
    const mapa = useMap();
    const inicializouNavegacao = useRef(false);

    useEffect(() => {
        const temporizador = window.setTimeout(() => {
            mapa.invalidateSize({ pan: false });
        }, 100);
        return () => window.clearTimeout(temporizador);
    }, [mapa, navegacaoAtiva]);

    useEffect(() => {
        if (!navegacaoAtiva || !localizacaoAtual) {
            inicializouNavegacao.current = false;
            return;
        }
        // Define o zoom apenas ao entrar no modo de navegação.
        // Depois disso, panTo acompanha o GPS sem sobrescrever o zoom manual.
        if (!inicializouNavegacao.current) {
            mapa.setView(
                [localizacaoAtual.latitude, localizacaoAtual.longitude],
                Math.max(mapa.getZoom(), 16),
                { animate: false }
            );
            inicializouNavegacao.current = true;
            return;
        }
        mapa.panTo(
            [localizacaoAtual.latitude, localizacaoAtual.longitude],
            { animate: true, duration: 0.45 }
        );
    }, [navegacaoAtiva, localizacaoAtual, mapa]);

    useEffect(() => {
        if (navegacaoAtiva) return;
        if (destinoSelecionado) {
            mapa.flyTo(
                [destinoSelecionado.latitude, destinoSelecionado.longitude],
                14,
                { duration: 1.2 }
            );
            return;
        }
        if (localizacao) {
            mapa.flyTo(
                [localizacao.latitude, localizacao.longitude],
                15,
                { duration: 1.2 }
            );
        }
    }, [localizacao, destinoSelecionado, navegacaoAtiva, mapa]);

    // O heading é recebido pelo componente para que a rotação do mapa
    // seja controlada pelo componente pai, sem recriar a instância Leaflet.
    void heading;

    return null;
}

function AjustarMapaRota({ geometria }: { geometria: [number, number][] }) {
    const mapa = useMap();

    useEffect(() => {
        if (geometria.length >= 2) {
            mapa.fitBounds(geometria, {
                paddingTopLeft: [60, 140],
                paddingBottomRight: [60, 60],
                maxZoom: 15,
                animate: true,
            });
        }
    }, [geometria, mapa]);

    return null;
}

function formatarCategoria(categoria: string) {
    const categorias = categoria.toLowerCase();
    if (categorias.includes("supermarket")) return "Supermercado";
    if (categorias.includes("catering.restaurant")) return "Restaurante";
    if (categorias.includes("catering.cafe")) return "Cafeteria";
    if (categorias.includes("catering.fast_food")) return "Fast food";
    if (categorias.includes("catering.food_court")) return "Praça de alimentação";
    if (categorias.includes("catering.bar")) return "Bar";
    if (categorias.includes("catering.pub")) return "Pub";
    if (categorias.includes("accommodation")) return "Hotel / Hospedagem";
    if (categorias.includes("healthcare.hospital")) return "Hospital";
    if (categorias.includes("healthcare.pharmacy")) return "Farmácia";
    if (categorias.includes("service.vehicle.fuel")) return "Posto de combustível";
    if (
        categorias.includes("tourism.attraction") ||
        categorias.includes("leisure.park") ||
        categorias.includes("museum") ||
        categorias.includes("theatre")
    ) {
        return "Atração turística";
    }
    return "Estabelecimento";
}

function obterEmojiLocal(categoria: string) {
    const valor = categoria.toLowerCase();
    if (valor.includes("supermarket")) return "🛒";
    if (valor.includes("restaurant")) return "🍽️";
    if (valor.includes("cafe")) return "☕";
    if (valor.includes("fast_food") || valor.includes("food_court")) return "🍔";
    if (valor.includes("bar") || valor.includes("pub")) return "🍻";
    if (valor.includes("accommodation")) return "🏨";
    if (valor.includes("hospital")) return "🏥";
    if (valor.includes("pharmacy")) return "💊";
    if (valor.includes("fuel")) return "⛽";
    if (valor.includes("park")) return "🌳";
    if (valor.includes("museum")) return "🏛️";
    if (valor.includes("theatre")) return "🎭";
    if (valor.includes("tourism.attraction")) return "📍";
    return "📌";
}

function criarIconeLocal(categoria: string) {
    const emoji = obterEmojiLocal(categoria);

    return divIcon({
        className: "tripia-place-marker",
        html: `
            <div style="
                width: 34px;
                height: 34px;
                display: flex;
                align-items: center;
                justify-content: center;
                border: 2px solid #ffffff;
                border-radius: 50%;
                background: #ffffff;
                box-shadow: 0 2px 7px rgba(16,42,67,.35);
                font-size: 19px;
                line-height: 1;
            " aria-label="${emoji}">
                ${emoji}
            </div>
        `,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
        popupAnchor: [0, -17],
    });
}

function formatarDistancia(distancia: number) {
    if (distancia >= 1000) {
        return `${(distancia / 1000).toFixed(1).replace(".", ",")} km`;
    }
    return `${Math.round(distancia)} m`;
}

function formatarDuracao(segundos: number) {
    const minutos = Math.round(segundos / 60);
    if (minutos < 60) return `${minutos} min`;
    const horas = Math.floor(minutos / 60);
    const minutosRestantes = minutos % 60;
    return minutosRestantes > 0
        ? `${horas} h ${minutosRestantes} min`
        : `${horas} h`;
}

function normalizarAngulo(angulo: number) {
    return ((angulo % 360) + 360) % 360;
}

export default function MapaLeaflet({
    localizacao,
    destinoSelecionado,
    locaisProximos = [],
}: MapaLeafletProps) {
    const [geometriaRota, setGeometriaRota] = useState<[number, number][]>([]);
    const [resumoRota, setResumoRota] = useState<ResumoRota | null>(null);
    const [calculandoRota, setCalculandoRota] = useState(false);
    const [localCalculando, setLocalCalculando] = useState<string | null>(null);
    const [erroRota, setErroRota] = useState("");
    const [transporte, setTransporte] = useState<Transporte>("Carro");
    const [localSelecionado, setLocalSelecionado] = useState<LocalProximo | null>(null);
    const [localizacaoAtual, setLocalizacaoAtual] = useState<PontoMapa | null>(localizacao);
    const [mostrarMarcadorUsuario, setMostrarMarcadorUsuario] = useState(Boolean(localizacao));
    const [navegacaoAtiva, setNavegacaoAtiva] = useState(false);
    const [erroGPS, setErroGPS] = useState("");
    const [heading, setHeading] = useState<number | null>(null);
    const [instrucoes, setInstrucoes] = useState<InstrucaoRota[]>([]);
    const [mostrarInstrucao, setMostrarInstrucao] = useState(true);

    const watchIdRef = useRef<number | null>(null);
    const headingGpsRef = useRef<number | null>(null);
    const headingBussolaRef = useRef<number | null>(null);
    const ultimoHeadingRef = useRef<number | null>(null);

    useEffect(() => {
        if (!navegacaoAtiva && localizacao) {
            setLocalizacaoAtual(localizacao);
            setMostrarMarcadorUsuario(true);
        }
    }, [localizacao, navegacaoAtiva]);

    const atualizarHeading = useCallback((novoHeading: number) => {
        if (!Number.isFinite(novoHeading)) return;
        const normalizado = normalizarAngulo(novoHeading);
        const anterior = ultimoHeadingRef.current;
        if (anterior === null) {
            ultimoHeadingRef.current = normalizado;
            setHeading(normalizado);
            return;
        }
        // Suaviza pequenas oscilações da bússola/GPS.
        const diferenca = ((normalizado - anterior + 540) % 360) - 180;
        const suavizado = normalizarAngulo(anterior + diferenca * 0.25);
        ultimoHeadingRef.current = suavizado;
        setHeading(suavizado);
    }, []);

    useEffect(() => {
        if (!navegacaoAtiva) return;
        if (!navigator.geolocation) {
            setErroGPS("Seu navegador não oferece suporte à geolocalização.");
            setNavegacaoAtiva(false);
            return;
        }
        setErroGPS("");
        const atualizarOrientacaoDispositivo = (evento: DeviceOrientationEvent) => {
            const orientacao = evento as DeviceOrientationEvent & {
                webkitCompassHeading?: number;
            };
            let direcao: number | null = null;
            if (
                typeof orientacao.webkitCompassHeading === "number" &&
                Number.isFinite(orientacao.webkitCompassHeading)
            ) {
                // Bússola do Safari/iOS.
                direcao = orientacao.webkitCompassHeading;
            } else if (
                orientacao.absolute &&
                typeof orientacao.alpha === "number"
            ) {
                const anguloTela = window.screen.orientation?.angle ?? 0;
                direcao = normalizarAngulo(360 - orientacao.alpha + anguloTela);
            }
            if (direcao !== null) {
                headingBussolaRef.current = direcao;
                // Prioriza a direção GPS quando o usuário está em movimento.
                if (headingGpsRef.current === null) {
                    atualizarHeading(direcao);
                }
            }
        };
        window.addEventListener(
            "deviceorientation",
            atualizarOrientacaoDispositivo,
            true
        );
        watchIdRef.current = navigator.geolocation.watchPosition(
            (posicao) => {
                const novaLocalizacao = {
                    latitude: posicao.coords.latitude,
                    longitude: posicao.coords.longitude,
                };
                setLocalizacaoAtual(novaLocalizacao);
                const direcaoGps = posicao.coords.heading;
                if (
                    typeof direcaoGps === "number" &&
                    Number.isFinite(direcaoGps) &&
                    posicao.coords.speed !== null &&
                    posicao.coords.speed > 0.8
                ) {
                    headingGpsRef.current = direcaoGps;
                    atualizarHeading(direcaoGps);
                } else {
                    headingGpsRef.current = null;
                    if (headingBussolaRef.current !== null) {
                        atualizarHeading(headingBussolaRef.current);
                    }
                }
                setErroGPS("");
            },
            (erro) => {
                if (erro.code === erro.PERMISSION_DENIED) {
                    setErroGPS(
                        "Permissão de localização negada. Autorize o acesso à localização no navegador."
                    );
                } else if (erro.code === erro.POSITION_UNAVAILABLE) {
                    setErroGPS("Localização indisponível no momento.");
                } else if (erro.code === erro.TIMEOUT) {
                    setErroGPS("Tempo esgotado ao obter sua localização.");
                } else {
                    setErroGPS("Não foi possível obter sua localização.");
                }
                setNavegacaoAtiva(false);
            },
            {
                enableHighAccuracy: true,
                maximumAge: 1000,
                timeout: 20000,
            }
        );
        return () => {
            window.removeEventListener(
                "deviceorientation",
                atualizarOrientacaoDispositivo,
                true
            );
            if (watchIdRef.current !== null) {
                navigator.geolocation.clearWatch(watchIdRef.current);
                watchIdRef.current = null;
            }
            headingGpsRef.current = null;
            headingBussolaRef.current = null;
        };
    }, [navegacaoAtiva, atualizarHeading]);

    const calcularRota = useCallback(
        async (local: LocalProximo, modalidade: Transporte = transporte) => {
            const origem = localizacaoAtual ?? destinoSelecionado ?? localizacao;
            if (!origem) {
                setErroRota("Selecione uma cidade ou obtenha sua localização primeiro.");
                return;
            }
            if (
                origem.latitude === local.latitude &&
                origem.longitude === local.longitude
            ) {
                setErroRota("A origem e o destino são o mesmo local.");
                return;
            }
            setLocalSelecionado(local);
            setTransporte(modalidade);
            setCalculandoRota(true);
            setLocalCalculando(local.id);
            setErroRota("");
            setGeometriaRota([]);
            setResumoRota(null);
            try {
                const resposta = await fetch("/api/rota", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        locais: [
                            {
                                latitude: origem.latitude,
                                longitude: origem.longitude,
                            },
                            {
                                latitude: local.latitude,
                                longitude: local.longitude,
                            },
                        ],
                        transporte: modalidade,
                    }),
                });
                const dados = await resposta.json();
                if (!resposta.ok) {
                    throw new Error(
                        dados.erro || "Não foi possível calcular a rota."
                    );
                }
                const resultado = dados as ResultadoRota;
                if (
                    !Array.isArray(resultado.geometria) ||
                    resultado.geometria.length < 2
                ) {
                    throw new Error("A rota retornada não possui coordenadas válidas.");
                }
                setGeometriaRota(resultado.geometria);
                setInstrucoes(
                    Array.isArray(resultado.instrucoes)
                        ? resultado.instrucoes
                        : []
                );
                setResumoRota({
                    distancia: resultado.distancia,
                    duracao: resultado.duracao,
                    destino: local.nome,
                });
            } catch (erro) {
                setErroRota(
                    erro instanceof Error
                        ? erro.message
                        : "Erro ao calcular a rota."
                );
            } finally {
                setCalculandoRota(false);
                setLocalCalculando(null);
            }
        },
        [localizacaoAtual, destinoSelecionado, localizacao, transporte]
    );

    function limparRota() {
        setNavegacaoAtiva(false);
        setGeometriaRota([]);
        setResumoRota(null);
        setErroRota("");
        setErroGPS("");
        setInstrucoes([]);
        setLocalSelecionado(null);
        setTransporte("Carro");
        setHeading(null);
        ultimoHeadingRef.current = null;
    }

    async function iniciarNavegacao() {
        setErroGPS("");
        if (!localizacaoAtual && !localizacao) {
            setErroGPS(
                "Obtenha sua localização antes de iniciar a navegação."
            );
            return;
        }
        // iOS/Safari exige solicitação de permissão após interação do usuário.
        const Orientacao = DeviceOrientationEvent as typeof DeviceOrientationEvent & {
            requestPermission?: () => Promise<"granted" | "denied">;
        };
        if (typeof Orientacao.requestPermission === "function") {
            try {
                const permissao = await Orientacao.requestPermission();
                if (permissao !== "granted") {
                    setErroGPS(
                        "A bússola não foi autorizada. O GPS continuará disponível."
                    );
                }
            } catch {
                setErroGPS(
                    "Não foi possível ativar a bússola. O GPS continuará disponível."
                );
            }
        }
        ultimoHeadingRef.current = null;
        headingGpsRef.current = null;
        headingBussolaRef.current = null;
        setHeading(null);
        setMostrarMarcadorUsuario(true);
        setMostrarInstrucao(true);
        setNavegacaoAtiva(true);
    }

    function encerrarNavegacao() {
        // Encerrar significa finalizar e remover o percurso atual do mapa.
        setNavegacaoAtiva(false);
        setHeading(null);
        ultimoHeadingRef.current = null;
        setMostrarMarcadorUsuario(false);
        // Limpa a linha da rota, o painel, as instruções e o destino selecionado.
        setGeometriaRota([]);
        setResumoRota(null);
        setInstrucoes([]);
        setLocalSelecionado(null);
        setErroRota("");
        setErroGPS("");
        setMostrarInstrucao(true);
        setTransporte("Carro");
    }

    const iconeUsuario = useMemo(() => {
        // O Marker está nas coordenadas reais do GPS. A seta é parte do
        // próprio marcador Leaflet, portanto acompanha pan, zoom e rotação.
        // Como o mapa gira em -heading, a seta gira em +heading para
        // apontar para a parte superior da tela (sentido de deslocamento).
        const anguloSeta = heading ?? 0;

        return divIcon({
            className: "tripia-user-location-icon",
            html: `
                <div style="
                    width: 46px;
                    height: 46px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    transform: rotate(${anguloSeta}deg);
                    transform-origin: center;
                    filter: drop-shadow(0 2px 4px rgba(0,0,0,.45));
                ">
                    <svg width="42" height="42" viewBox="0 0 48 48" aria-hidden="true">
                        <path
                            d="M24 3 L42 42 L24 33 L6 42 Z"
                            fill="#167D8D"
                            stroke="#ffffff"
                            stroke-width="4"
                            stroke-linejoin="round"
                        />
                    </svg>
                </div>
            `,
            iconSize: [46, 46],
            iconAnchor: [23, 23],
        });
    }, [heading]);

    const estiloRotacaoMapa = navegacaoAtiva && heading !== null
        ? {
              transform: `rotate(${-heading}deg)`,
              transformOrigin: "center center",
              transition: "transform 0.4s ease-out",
          }
        : {
              transform: "rotate(0deg)",
              transformOrigin: "center center",
              transition: "transform 0.4s ease-out",
          };

    return (
        <div className="relative h-full w-full overflow-hidden">
            <div
                className="absolute inset-0"
                style={{
                    ...estiloRotacaoMapa,
                    // Não aplicar scale: o zoom fica sob controle do Leaflet/usuário.
                }}
            >
                <MapContainer
                    center={[-14.235, -51.925]}
                    zoom={4}
                    scrollWheelZoom
                    zoomControl={false}
                    className="h-full w-full"
                >
                    <TileLayer
                        attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />

                    {!navegacaoAtiva && (
                        <ZoomControl position="bottomleft" />
                    )}

                    <AtualizarVisualizacao
                        localizacao={localizacao}
                        destinoSelecionado={destinoSelecionado}
                        localizacaoAtual={localizacaoAtual}
                        navegacaoAtiva={navegacaoAtiva}
                        heading={heading}
                    />

                    {mostrarMarcadorUsuario && localizacaoAtual && !navegacaoAtiva && (
                        <CircleMarker
                            center={[
                                localizacaoAtual.latitude,
                                localizacaoAtual.longitude,
                            ]}
                            radius={10}
                            pathOptions={{
                                color: "#ffffff",
                                fillColor: "#167D8D",
                                fillOpacity: 1,
                                weight: 4,
                            }}
                        >
                            <Popup>Você está aqui!</Popup>
                        </CircleMarker>
                    )}

                    {navegacaoAtiva && localizacaoAtual && (
                        <Marker
                            position={[
                                localizacaoAtual.latitude,
                                localizacaoAtual.longitude,
                            ]}
                            icon={iconeUsuario}
                            zIndexOffset={1000}
                            keyboard={false}
                        >
                            <Popup>Sua localização atual</Popup>
                        </Marker>
                    )}

                    {destinoSelecionado && (
                        <CircleMarker
                            center={[
                                destinoSelecionado.latitude,
                                destinoSelecionado.longitude,
                            ]}
                            radius={10}
                            pathOptions={{
                                color: "#ffffff",
                                fillColor: "#E89B35",
                                fillOpacity: 1,
                                weight: 4,
                            }}
                        >
                            <Popup>
                                <div className="min-w-[180px]">
                                    <strong className="text-sm">
                                        {destinoSelecionado.nome}
                                    </strong>
                                    {destinoSelecionado.endereco && (
                                        <p className="mt-2 text-sm">
                                            {destinoSelecionado.endereco}
                                        </p>
                                    )}
                                </div>
                            </Popup>
                        </CircleMarker>
                    )}

                    {!navegacaoAtiva &&
                        locaisProximos.map((local) => (
                            <Marker
                                key={local.id}
                                position={[local.latitude, local.longitude]}
                                icon={criarIconeLocal(local.categoria)}
                            >
                                <Popup>
                                    <div className="min-w-[220px] max-w-[260px] space-y-3">
                                        <div>
                                            <strong className="block text-base font-bold text-[#102A43]">
                                                {local.nome}
                                            </strong>
                                            <span className="mt-2 inline-block rounded-full bg-[#E8F5F5] px-3 py-1 text-xs font-semibold text-[#167D8D]">
                                                {formatarCategoria(local.categoria)}
                                            </span>
                                        </div>

                                        {(local.endereco ||
                                            local.bairro ||
                                            local.cidade) && (
                                            <div className="border-t border-gray-200 pt-2">
                                                <p className="mb-1 text-xs font-semibold text-gray-500">
                                                    ENDEREÇO
                                                </p>
                                                {local.endereco && (
                                                    <p className="text-sm text-gray-700">
                                                        {local.endereco}
                                                    </p>
                                                )}
                                                {local.bairro && (
                                                    <p className="text-sm text-gray-700">
                                                        {local.bairro}
                                                    </p>
                                                )}
                                                {local.cidade && (
                                                    <p className="text-sm text-gray-700">
                                                        {local.cidade}
                                                    </p>
                                                )}
                                            </div>
                                        )}

                                        {typeof local.distancia === "number" && (
                                            <div className="border-t border-gray-200 pt-2">
                                                <p className="text-sm font-bold text-[#167D8D]">
                                                    {formatarDistancia(local.distancia)} de distância
                                                </p>
                                            </div>
                                        )}

                                        <div className="border-t border-gray-200 pt-3">
                                            <button
                                                type="button"
                                                disabled={calculandoRota}
                                                onClick={() => void calcularRota(local)}
                                                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#102A43] px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-[#167D8D] disabled:cursor-not-allowed disabled:opacity-60"
                                            >
                                                {localCalculando === local.id
                                                    ? "Calculando rota..."
                                                    : "Traçar rota"}
                                            </button>
                                        </div>
                                    </div>
                                </Popup>
                            </Marker>
                        ))}

                    {geometriaRota.length >= 2 && (
                        <>
                            <Polyline
                                positions={geometriaRota}
                                pathOptions={{
                                    color: "#167D8D",
                                    weight: 6,
                                    opacity: 0.9,
                                }}
                            />
                            {!navegacaoAtiva && (
                                <AjustarMapaRota geometria={geometriaRota} />
                            )}
                        </>
                    )}
                </MapContainer>
            </div>

            {navegacaoAtiva && (
                <div className="pointer-events-none absolute bottom-1 left-2 z-[1000] rounded bg-white/80 px-1.5 py-0.5 text-[10px] text-gray-600">
                    © OpenStreetMap
                </div>
            )}

            {navegacaoAtiva && mostrarInstrucao && instrucoes.length > 0 && (
                <div className="absolute bottom-20 left-1/2 z-[1100] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl bg-[#102A43] px-4 py-3 pr-12 text-white shadow-xl">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#38BFC1]">
                        Próxima instrução
                    </p>
                    <p className="mt-1 text-base font-bold leading-snug">
                        {instrucoes[0].texto}
                    </p>
                    {instrucoes[1] && (
                        <p className="mt-1 text-xs text-blue-200">
                            Depois: {instrucoes[1].texto}
                        </p>
                    )}
                    <button
                        type="button"
                        onClick={() => setMostrarInstrucao(false)}
                        aria-label="Fechar instrução de navegação"
                        title="Ocultar instrução"
                        className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full text-lg text-white/80 transition hover:bg-white/15 hover:text-white"
                    >
                        ×
                    </button>
                </div>
            )}

            {navegacaoAtiva && heading === null && (
                <div className="absolute bottom-4 left-1/2 z-[1000] -translate-x-1/2 whitespace-nowrap rounded-full bg-white/95 px-4 py-2 text-xs font-semibold text-[#102A43] shadow-lg">
                    Aguardando direção do GPS ou bússola...
                </div>
            )}

            {resumoRota && (
                <div className="absolute left-4 top-[160px] z-[1200] max-h-[calc(100%-180px)] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-xl border border-line bg-surface p-4 shadow-xl">
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-xs font-semibold uppercase text-muted">
                                {navegacaoAtiva ? "Navegação em andamento" : "Rota calculada"}
                            </p>
                            <h3 className="mt-1 truncate font-bold text-titulo">
                                {resumoRota.destino}
                            </h3>
                        </div>
                        <button
                            type="button"
                            onClick={limparRota}
                            aria-label="Fechar rota"
                            className="shrink-0 rounded-md p-1 text-muted transition hover:bg-surface-alt hover:text-titulo"
                        >
                            ✕
                        </button>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-3">
                        <div className="rounded-lg bg-surface-alt p-3">
                            <p className="text-xs text-muted">Distância</p>
                            <p className="mt-1 font-bold text-destaque">
                                {formatarDistancia(resumoRota.distancia)}
                            </p>
                        </div>
                        <div className="rounded-lg bg-surface-alt p-3">
                            <p className="text-xs text-muted">Tempo estimado</p>
                            <p className="mt-1 font-bold text-destaque">
                                {formatarDuracao(resumoRota.duracao)}
                            </p>
                        </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 items-end gap-2">
                        <div className="min-w-0">
                            <label
                                htmlFor="modalidade-transporte"
                                className="mb-2 block text-xs font-semibold text-muted"
                            >
                                MEIO DE TRANSPORTE
                            </label>
                            <select
                                id="modalidade-transporte"
                                value={transporte}
                                disabled={calculandoRota || navegacaoAtiva}
                                onChange={(evento) => {
                                    const novaModalidade =
                                        evento.target.value as Transporte;
                                    if (localSelecionado) {
                                        void calcularRota(
                                            localSelecionado,
                                            novaModalidade
                                        );
                                    }
                                }}
                                className="h-11 w-full min-w-0 rounded-lg border border-line bg-surface-alt px-2 text-sm font-semibold text-titulo outline-none transition focus:border-destaque disabled:opacity-60"
                            >
                                <option value="Carro">🚗 Carro</option>
                                <option value="Moto">🏍️ Moto</option>
                                <option value="Ônibus">🚌 Ônibus</option>
                                <option value="Bicicleta">🚲 Bicicleta</option>
                                <option value="A pé">🚶 A pé</option>
                            </select>
                        </div>

                        <div className="min-w-0">
                            <span className="mb-2 block text-xs font-semibold text-muted">
                                NAVEGAÇÃO
                            </span>
                            {!navegacaoAtiva ? (
                                <button
                                    type="button"
                                    onClick={() => void iniciarNavegacao()}
                                    disabled={calculandoRota}
                                    className="h-11 w-full rounded-lg bg-[#167D8D] px-2 text-sm font-semibold text-white transition hover:bg-[#102A43] disabled:opacity-60"
                                >
                                    ▶ Iniciar
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={encerrarNavegacao}
                                    className="h-11 w-full rounded-lg border border-red-300 px-2 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                                >
                                    Encerrar
                                </button>
                            )}
                        </div>
                    </div>

                    {calculandoRota && (
                        <p className="mt-2 text-xs text-muted">
                            Recalculando percurso...
                        </p>
                    )}

                    {erroGPS && (
                        <p className="mt-2 text-sm text-red-600" role="alert">
                            {erroGPS}
                        </p>
                    )}

                    {erroRota && (
                        <p className="mt-2 text-sm text-red-600" role="alert">
                            {erroRota}
                        </p>
                    )}

                    {!navegacaoAtiva && instrucoes.length > 0 && (
                        <div className="mt-3 max-h-28 overflow-y-auto border-t border-line pt-2">
                            <p className="mb-1 text-xs font-semibold text-muted">
                                INSTRUÇÕES DA ROTA
                            </p>
                            {instrucoes.slice(0, 3).map((instrucao, indice) => (
                                <p
                                    key={`${indice}-${instrucao.tipo}`}
                                    className="text-xs text-muted"
                                >
                                    {indice + 1}. {instrucao.texto}
                                </p>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {erroGPS && navegacaoAtiva && (
                <div
                    role="alert"
                    className="absolute bottom-4 left-4 right-4 z-[1100] rounded-xl border border-red-200 bg-white p-3 text-sm text-red-700 shadow-lg"
                >
                    {erroGPS}
                </div>
            )}
        </div>
    );
}