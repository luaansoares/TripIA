import { NextRequest, NextResponse } from "next/server";

// Mantém TODOS os campos do local (nome, endereço, tipo, dia...) e garante
// apenas que latitude e longitude sejam números.
interface LocalRota {
    latitude: number;
    longitude: number;
    [campo: string]: any;
}

interface InstrucaoGeoapify {
    text?: string;
    type?: string;
    transition_instruction?: string;
}

interface EtapaGeoapify {
    distance?: number;
    time?: number;
    instruction?: InstrucaoGeoapify;
}

interface TrechoGeoapify {
    steps?: EtapaGeoapify[];
}

export async function POST(request: NextRequest) {
    try {
        const apiKey = process.env.GEOAPIFY_API_KEY;

        if (!apiKey) {
            return NextResponse.json(
                { erro: "Chave Geoapify não configurada." },
                { status: 500 }
            );
        }

        const { locais, transporte } = await request.json();

        if (!Array.isArray(locais)) {
            return NextResponse.json(
                { erro: "Lista de locais inválida." },
                { status: 400 }
            );
        }

        const locaisValidos: LocalRota[] = locais
            .filter(
                (local: LocalRota) =>
                    local &&
                    Number.isFinite(Number(local.latitude)) &&
                    Number.isFinite(Number(local.longitude)) &&
                    Number(local.latitude) >= -90 &&
                    Number(local.latitude) <= 90 &&
                    Number(local.longitude) >= -180 &&
                    Number(local.longitude) <= 180
            )
            .map((local: LocalRota) => ({
                ...local,
                latitude: Number(local.latitude),
                longitude: Number(local.longitude),
                // Garante os campos que a lista do mapa costuma exibir.
                nome: local.nome ?? local.name ?? "",
                endereco:
                    local.endereco ??
                    local.enderecoEncontrado ??
                    local.nome ??
                    "",
            }));

        if (locaisValidos.length < 2) {
            return NextResponse.json(
                {
                    erro: "São necessários pelo menos dois locais com coordenadas válidas.",
                },
                { status: 400 }
            );
        }

        // MONTAR OS PONTOS NA ORDEM LATITUDE, LONGITUDE
        const waypoints = locaisValidos
            .map(
                (local) =>
                    `${local.latitude},${local.longitude}`
            )
            .join("|");

        // DEFINIR O MEIO DE TRANSPORTE
        const modos: Record<string, string> = {
            Carro: "drive",
            Moto: "motorcycle",
            Ônibus: "bus",
            Bicicleta: "bicycle",
            "A pé": "walk",
        };

        const parametros = new URLSearchParams({
            waypoints,
            mode: modos[transporte] || "drive",
            optimize_stops: "false",
            type: "balanced",
            format: "json",
            lang: "pt-BR",
            details: "instruction_details",
            apiKey,
        });

        // CONSULTAR A API DE ROTAS DA GEOAPIFY
        const resposta = await fetch(
            `https://api.geoapify.com/v1/routing?${parametros.toString()}`,
            { cache: "no-store" }
        );

        const dados = await resposta.json();

        if (!resposta.ok) {
            console.error("Erro Geoapify:", dados);

            return NextResponse.json(
                {
                    erro: "Não foi possível calcular a rota.",
                    detalhes: dados,
                },
                { status: resposta.status }
            );
        }

        const rota = dados.results?.[0];

        if (
            !rota ||
            !Array.isArray(rota.geometry) ||
            !Array.isArray(rota.waypoints)
        ) {
            console.error("Resposta inesperada da Geoapify:", dados);

            return NextResponse.json(
                {
                    erro: "A Geoapify não retornou uma rota válida.",
                },
                { status: 502 }
            );
        }

        // RECUPERAR OS LOCAIS NA ORDEM DA ROTA (com todos os campos originais)
        const locaisOrdenados = rota.waypoints.map(
            (ponto: { original_index: number }) =>
                locaisValidos[ponto.original_index]
        );

        if (
            locaisOrdenados.length !== locaisValidos.length ||
            locaisOrdenados.some((local: LocalRota | undefined) => !local)
        ) {
            console.error(
                "Não foi possível recuperar a ordem dos locais:",
                rota.waypoints
            );

            return NextResponse.json(
                {
                    erro: "Não foi possível identificar a ordem dos locais.",
                },
                { status: 502 }
            );
        }

        // CONVERTER A GEOMETRIA PARA O FORMATO DO LEAFLET
        const pontosGeometria = rota.geometry.flat();

        const geometria: [number, number][] = pontosGeometria
            .filter(
                (ponto: { lat?: number; lon?: number }) =>
                    ponto &&
                    Number.isFinite(Number(ponto.lat)) &&
                    Number.isFinite(Number(ponto.lon))
            )
            .map((ponto: { lat: number; lon: number }) => [
                Number(ponto.lat),
                Number(ponto.lon),
            ]);

        if (geometria.length < 2) {
            console.error(
                "Geometria sem pontos suficientes:",
                rota.geometry
            );

            return NextResponse.json(
                {
                    erro: "A rota não possui coordenadas suficientes para desenhar.",
                },
                { status: 502 }
            );
        }

        // EXTRAIR INSTRUÇÕES DE NAVEGAÇÃO
        const trechos: TrechoGeoapify[] = Array.isArray(rota.legs)
            ? rota.legs
            : [];

        const instrucoes = trechos.flatMap((trecho) =>
            (trecho.steps ?? []).map((etapa) => ({
                texto:
                    etapa.instruction?.text ||
                    etapa.instruction?.transition_instruction ||
                    "Continue seguindo pela rota.",
                tipo: etapa.instruction?.type || "Straight",
                distancia: Number(etapa.distance ?? 0),
                duracao: Number(etapa.time ?? 0),
            }))
        );

        // RETORNAR ROTA, DISTÂNCIA, DURAÇÃO E INSTRUÇÕES
        return NextResponse.json({
            sucesso: true,
            locais: locaisOrdenados,
            geometria,
            distancia: rota.distance,
            duracao: rota.time,
            instrucoes,
        });

    } catch (error) {
        console.error("Erro ao calcular rota:", error);

        return NextResponse.json(
            {
                erro: "Não foi possível calcular a rota.",
            },
            { status: 500 }
        );
    }
}