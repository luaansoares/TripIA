
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { auth } from "@/lib/neon/auth";
import { db } from "@/db";
import {
    usuarios,
    notificacoesUsuario,
} from "@/db/schema";

const notificacoesPadrao = {
    roteiros: true,
    viagens: true,
    novidades: false,
};

type Notificacoes = {
    roteiros: boolean;
    viagens: boolean;
    novidades: boolean;
};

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

function formatarNotificacoes(configuracao: {
    roteiros: boolean;
    viagens: boolean;
    novidades: boolean;
}): Notificacoes {
    return {
        roteiros: configuracao.roteiros,
        viagens: configuracao.viagens,
        novidades: configuracao.novidades,
    };
}

export async function GET() {
    try {
        const usuario = await obterUsuarioInterno();

        if (!usuario) {
            return NextResponse.json(
                { erro: "Você precisa estar autenticado." },
                { status: 401 }
            );
        }

        let [configuracao] = await db
            .select()
            .from(notificacoesUsuario)
            .where(eq(notificacoesUsuario.userId, usuario.id))
            .limit(1);

        if (!configuracao) {
            await db
                .insert(notificacoesUsuario)
                .values({
                    userId: usuario.id,
                    ...notificacoesPadrao,
                })
                .onConflictDoNothing({
                    target: notificacoesUsuario.userId,
                });

            [configuracao] = await db
                .select()
                .from(notificacoesUsuario)
                .where(eq(notificacoesUsuario.userId, usuario.id))
                .limit(1);
        }

        return NextResponse.json({
            notificacoes: formatarNotificacoes(
                configuracao ?? notificacoesPadrao
            ),
        });
    } catch (error) {
        console.error("Erro ao carregar notificações:", error);

        return NextResponse.json(
            { erro: "Não foi possível carregar suas notificações." },
            { status: 500 }
        );
    }
}

export async function PATCH(request: Request) {
    try {
        const usuario = await obterUsuarioInterno();

        if (!usuario) {
            return NextResponse.json(
                { erro: "Você precisa estar autenticado." },
                { status: 401 }
            );
        }

        const dados = await request.json();
        const notificacoes = dados?.notificacoes as Notificacoes | undefined;

        if (
            !notificacoes ||
            typeof notificacoes.roteiros !== "boolean" ||
            typeof notificacoes.viagens !== "boolean" ||
            typeof notificacoes.novidades !== "boolean"
        ) {
            return NextResponse.json(
                { erro: "As configurações de notificações são inválidas." },
                { status: 400 }
            );
        }

        await db
            .insert(notificacoesUsuario)
            .values({
                userId: usuario.id,
                ...notificacoes,
            })
            .onConflictDoUpdate({
                target: notificacoesUsuario.userId,
                set: notificacoes,
            });

        return NextResponse.json({
            mensagem: "Notificações salvas com sucesso!",
            notificacoes,
        });
    } catch (error) {
        console.error("Erro ao salvar notificações:", error);

        return NextResponse.json(
            { erro: "Não foi possível salvar suas notificações." },
            { status: 500 }
        );
    }
}
