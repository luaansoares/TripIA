
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { auth } from "@/lib/neon/auth";
import { db } from "@/db";
import {
    usuarios,
    configuracoesUsuario,
} from "@/db/schema";

const configuracaoPadrao = {
    idioma: "pt-BR",
    moeda: "BRL",
    regiao: "BR",
    formatoData: "DD/MM/AAAA",
};

const idiomas = ["pt-BR", "en", "es"];
const moedas = ["BRL", "USD", "EUR"];
const regioes = ["BR", "US", "PT", "ES"];
const formatosData = ["DD/MM/AAAA", "MM/DD/AAAA"];

type ConfiguracoesIdioma = typeof configuracaoPadrao;

async function obterUsuarioInterno() {
    const { data: sessao } = await auth.getSession();
    const usuarioAuth = sessao?.user;

    if (!usuarioAuth?.id || !usuarioAuth.email) {
        return null;
    }

    let [usuario] = await db
        .select()
        .from(usuarios)
        .where(eq(usuarios.neonAuthUserId, usuarioAuth.id))
        .limit(1);

    if (!usuario) {
        await db
            .insert(usuarios)
            .values({
                neonAuthUserId: usuarioAuth.id,
                nome:
                    usuarioAuth.name?.trim() ||
                    usuarioAuth.email.split("@")[0],
                email: usuarioAuth.email,
            })
            .onConflictDoNothing({
                target: usuarios.neonAuthUserId,
            });

        [usuario] = await db
            .select()
            .from(usuarios)
            .where(eq(usuarios.neonAuthUserId, usuarioAuth.id))
            .limit(1);
    }

    return usuario ?? null;
}

function formatarConfiguracoes(configuracao: {
    idioma: string;
    moeda: string;
    regiao: string;
    formatoData: string;
}): ConfiguracoesIdioma {
    return {
        idioma: configuracao.idioma,
        moeda: configuracao.moeda,
        regiao: configuracao.regiao,
        formatoData: configuracao.formatoData,
    };
}

export async function GET() {
    try {
        const usuario = await obterUsuarioInterno();

        if (!usuario) {
            return NextResponse.json(
                { erro: "Usuário não autenticado." },
                { status: 401 }
            );
        }

        let [configuracao] = await db
            .select()
            .from(configuracoesUsuario)
            .where(eq(configuracoesUsuario.userId, usuario.id))
            .limit(1);

        if (!configuracao) {
            await db
                .insert(configuracoesUsuario)
                .values({
                    userId: usuario.id,
                    ...configuracaoPadrao,
                })
                .onConflictDoNothing({
                    target: configuracoesUsuario.userId,
                });

            [configuracao] = await db
                .select()
                .from(configuracoesUsuario)
                .where(eq(configuracoesUsuario.userId, usuario.id))
                .limit(1);
        }

        return NextResponse.json({
            configuracoes: formatarConfiguracoes(
                configuracao ?? configuracaoPadrao
            ),
        });
    } catch (error) {
        console.error("Erro ao carregar idioma e região:", error);

        return NextResponse.json(
            { erro: "Erro ao carregar idioma e região." },
            { status: 500 }
        );
    }
}

export async function PATCH(request: Request) {
    try {
        const usuario = await obterUsuarioInterno();

        if (!usuario) {
            return NextResponse.json(
                { erro: "Usuário não autenticado." },
                { status: 401 }
            );
        }

        const dados = await request.json();
        const { idioma, moeda, regiao, formatoData } = dados ?? {};

        if (
            typeof idioma !== "string" ||
            !idiomas.includes(idioma) ||
            typeof moeda !== "string" ||
            !moedas.includes(moeda) ||
            typeof regiao !== "string" ||
            !regioes.includes(regiao) ||
            typeof formatoData !== "string" ||
            !formatosData.includes(formatoData)
        ) {
            return NextResponse.json(
                { erro: "Configurações inválidas." },
                { status: 400 }
            );
        }

        const configuracoes = {
            idioma,
            moeda,
            regiao,
            formatoData,
        };

        await db
            .insert(configuracoesUsuario)
            .values({
                userId: usuario.id,
                ...configuracoes,
            })
            .onConflictDoUpdate({
                target: configuracoesUsuario.userId,
                set: configuracoes,
            });

        return NextResponse.json({
            mensagem: "Configurações salvas com sucesso!",
            configuracoes,
        });
    } catch (error) {
        console.error("Erro ao salvar idioma e região:", error);

        return NextResponse.json(
            { erro: "Erro ao salvar idioma e região." },
            { status: 500 }
        );
    }
}
