
import { NextRequest, NextResponse, connection } from "next/server";

const CATEGORIAS: Record<string, string> = {
    atracoes:
    "tourism.attraction,leisure.park,entertainment.museum,entertainment.culture.theatre",

    restaurantes:
        "catering.restaurant,catering.cafe,catering.bar,catering.fast_food,catering.food_court,catering.pub",

    hoteis: "accommodation",

    hospitais: "healthcare.hospital",

    farmacias: "healthcare.pharmacy",

    postos: "service.vehicle.fuel",

    supermercados: "commercial.supermarket",
};

function calcularDistancia(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
) {
    const rad = (valor: number) => (valor * Math.PI) / 180;
    const R = 6371000;

    const dLat = rad(lat2 - lat1);
    const dLon = rad(lon2 - lon1);

    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(rad(lat1)) *
        Math.cos(rad(lat2)) *
        Math.sin(dLon / 2) ** 2;

    return 2 * R * Math.asin(Math.sqrt(a));
}

// Verifica se o resultado representa um estabelecimento válido.

function normalizarTexto(valor: string): string {
    return valor
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toLowerCase();
}

function ehEstabelecimentoValido(
    nome: string,
    categorias: string[],
    categoriaBusca: string,
    bairro: string
): boolean {
    const nomeNormalizado = normalizarTexto(nome);



    // Evita que bairros sejam apresentados como atrações turísticas.
    if (categoriaBusca === "atracoes") {
        const bairroNormalizado = normalizarTexto(bairro || "");

        if (
            bairroNormalizado &&
            nomeNormalizado === bairroNormalizado
        ) {
            return false;
        }
    }
    // Rejeita nomes vazios ou genéricos.
    if (
        !nomeNormalizado ||
        [
            "local sem nome",
            "sem local nome",
            "local desconhecido",
            "sem nome",
        ].includes(nomeNormalizado)
    ) {
        return false;
    }

    // Rejeita nomes que representam vias públicas.
    const padraoVia =
        /^(rua|avenida|av\.|travessa|rodovia|estrada|alameda|praca|ruela)\b/i;

    if (padraoVia.test(nomeNormalizado)) {
        return false;
    }

    const categoriasNormalizadas = categorias.map(normalizarTexto);

    const possuiCategoria = (...prefixos: string[]) =>
        categoriasNormalizadas.some((categoria) =>
            prefixos.some((prefixo) => categoria.startsWith(prefixo))
        );

    switch (categoriaBusca) {
        case "restaurantes":
            return possuiCategoria("catering.");

        case "hoteis":
            return possuiCategoria("accommodation");

        case "hospitais":
            return possuiCategoria("healthcare.hospital");

        case "farmacias":
            return possuiCategoria("healthcare.pharmacy");

        case "postos":
            return possuiCategoria("service.vehicle.fuel");

        case "supermercados":
            return possuiCategoria("commercial.supermarket");

        case "atracoes": {
            const possuiAtracao =
                possuiCategoria(
                    "tourism.",
                    "turismo.",
                    "heritage.",
                    "construcao.turismo",
                    "entertainment.",
                    "entretenimento.",
                    "beach",
                    "natural.",
                    "natureza.",
                    "leisure.",
                    "lazer."
                );

            const possuiReligiao =
                possuiCategoria(
                    "religion.",
                    "religiao."
                );

            

            // Locais religiosos só entram quando também
            // possuem classificação turística ou cultural.
            if (possuiReligiao && !possuiAtracao) {
                return false;
            }

            return possuiAtracao;
        }

        default:
            return false;
    }
}


// Remove estabelecimentos repetidos.
function removerDuplicados<T extends {
    nome: string;
    endereco: string;
    latitude: number;
    longitude: number;
    distancia: number;
}>(resultados: T[]): T[] {
    const encontrados = new Set<string>();

    return resultados.filter((resultado) => {
        const nome = resultado.nome
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim()
            .toLowerCase();

        const endereco = resultado.endereco
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim()
            .toLowerCase();

        const chave = endereco
            ? `${nome}|${endereco}`
            : `${nome}|${resultado.latitude.toFixed(5)}|${resultado.longitude.toFixed(5)}`;

        if (encontrados.has(chave)) {
            return false;
        }

        encontrados.add(chave);
        return true;
    });
}

export async function GET(request: NextRequest) {
    await connection();

    try {
        const apiKey = process.env.GEOAPIFY_API_KEY;

        if (!apiKey) {
            return NextResponse.json(
                { erro: "Chave da Geoapify não configurada." },
                { status: 500 }
            );
        }

        const params = request.nextUrl.searchParams;

        const latitude = Number(params.get("lat"));
        const longitude = Number(params.get("lon"));
        const categoria = params.get("categoria")?.toLowerCase() || "";
        const raio = Number(params.get("raio") || 5000);

        if (
            !Number.isFinite(latitude) ||
            latitude < -90 ||
            latitude > 90 ||
            !Number.isFinite(longitude) ||
            longitude < -180 ||
            longitude > 180
        ) {
            return NextResponse.json(
                { erro: "Coordenadas inválidas." },
                { status: 400 }
            );
        }

        if (!CATEGORIAS[categoria]) {
            return NextResponse.json(
                { erro: "Categoria não reconhecida." },
                { status: 400 }
            );
        }

        if (!Number.isFinite(raio) || raio < 500 || raio > 20000) {
            return NextResponse.json(
                { erro: "O raio deve estar entre 500 e 20000 metros." },
                { status: 400 }
            );
        }

        const categorias = CATEGORIAS[categoria];

        const parametros = new URLSearchParams({
            categories: categorias,
            filter: `circle:${longitude},${latitude},${raio}`,
            bias: `proximity:${longitude},${latitude}`,
            limit: "100",
            lang: "pt",
            apiKey,
        });

        const resposta = await fetch(
            `https://api.geoapify.com/v2/places?${parametros.toString()}`,
            { cache: "no-store" }
        );

        const dados = await resposta.json();

        if (!resposta.ok) {
            console.error("Erro Geoapify Places:", dados);

            return NextResponse.json(
                { erro: "Não foi possível buscar os locais próximos." },
                { status: resposta.status }
            );
        }


        

        

        const resultados = (dados.features || [])
            .map((feature: any) => {
                const propriedades = feature.properties || {};
                const coordenadas = feature.geometry?.coordinates || [];

                const lat = Number(
                    propriedades.lat ?? coordenadas[1]
                );

                const lon = Number(
                    propriedades.lon ?? coordenadas[0]
                );

                if (
                    !Number.isFinite(lat) ||
                    !Number.isFinite(lon)
                ) {
                    return null;
                }

                const distancia = calcularDistancia(
                    latitude,
                    longitude,
                    lat,
                    lon
                );

                return {
                    id: propriedades.place_id || `${lat},${lon}`,

                    nome:
                        propriedades.name ||
                        propriedades.address_line1 ||
                        "Local sem nome",

                    categoria: Array.isArray(propriedades.categories)
                        ? propriedades.categories
                        : [],

                    endereco:
                        propriedades.formatted ||
                        propriedades.address_line1 ||
                        "",

                    bairro:
                        propriedades.suburb ||
                        propriedades.district ||
                        "",

                    cidade: propriedades.city || "",

                    latitude: lat,
                    longitude: lon,

                    distancia: Math.round(distancia),
                };
            })
            // Remove resultados sem coordenadas válidas.
            .filter((resultado: any) => resultado !== null)

            // Remove ruas e resultados fora das categorias válidas.
            .filter((resultado: any) =>
                ehEstabelecimentoValido(
                    resultado.nome,
                    resultado.categoria,
                    categoria,
                    resultado.bairro
                )
            );

        // Remove estabelecimentos repetidos.
        const resultadosUnicos = removerDuplicados(resultados);

        // Ordena do estabelecimento mais próximo ao mais distante.
        resultadosUnicos.sort(
            (a, b) => a.distancia - b.distancia
        );

        return NextResponse.json({
            sucesso: true,
            categoria,
            total: resultadosUnicos.length,
            raio,
            resultados: resultadosUnicos,
        });

    } catch (error) {
        console.error("Erro na API de locais próximos:", error);

        return NextResponse.json(
            { erro: "Erro interno ao buscar locais próximos." },
            { status: 500 }
        );
    }
}
