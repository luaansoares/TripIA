
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { auth } from "@/lib/neon/auth";
import { db } from "@/db";
import {
    usuarios,
    preferenciasUsuario,
} from "@/db/schema";

const preferenciasPadrao = {
    transportes: ["Carro"],
    interesses: [],
    orcamento: "Economico",
};

type Preferencias = {
    transportes: string[];
    interesses: string[];
    orcamento: string;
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

function formatarPreferencias(configuracao: {
    transportes: unknown;
    interesses: unknown;
    orcamento: string;
}) {
    return {
        transportes: Array.isArray(configuracao.transportes)
            ? configuracao.transportes
            : preferenciasPadrao.transportes,
        interesses: Array.isArray(configuracao.interesses)
            ? configuracao.interesses
            : preferenciasPadrao.interesses,
        orcamento: configuracao.orcamento || preferenciasPadrao.orcamento,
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
            .from(preferenciasUsuario)
            .where(eq(preferenciasUsuario.userId, usuario.id))
            .limit(1);

        if (!configuracao) {
            await db
                .insert(preferenciasUsuario)
                .values({
                    userId: usuario.id,
                    ...preferenciasPadrao,
                })
                .onConflictDoNothing({
                    target: preferenciasUsuario.userId,
                });

            [configuracao] = await db
                .select()
                .from(preferenciasUsuario)
                .where(eq(preferenciasUsuario.userId, usuario.id))
                .limit(1);
        }

        return NextResponse.json({
            preferencias: formatarPreferencias(
                configuracao ?? preferenciasPadrao
            ),
        });
    } catch (error) {
        console.error("Erro ao carregar preferências:", error);

        return NextResponse.json(
            { erro: "Não foi possível carregar suas preferências." },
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
        const preferencias = dados?.preferencias as Preferencias | undefined;

        if (
            !preferencias ||
            !Array.isArray(preferencias.transportes) ||
            !preferencias.transportes.every(
                (item) => typeof item === "string"
            ) ||
            !Array.isArray(preferencias.interesses) ||
            !preferencias.interesses.every(
                (item) => typeof item === "string"
            ) ||
            typeof preferencias.orcamento !== "string" ||
            !preferencias.orcamento.trim()
        ) {
            return NextResponse.json(
                { erro: "As preferências informadas são inválidas." },
                { status: 400 }
            );
        }

        const valores = {
            transportes: preferencias.transportes,
            interesses: preferencias.interesses,
            orcamento: preferencias.orcamento.trim(),
        };

        await db
            .insert(preferenciasUsuario)
            .values({
                userId: usuario.id,
                ...valores,
            })
            .onConflictDoUpdate({
                target: preferenciasUsuario.userId,
                set: valores,
            });

        return NextResponse.json({
            mensagem: "Preferências salvas com sucesso!",
            preferencias: valores,
        });
    } catch (error) {
        console.error("Erro ao salvar preferências:", error);

        return NextResponse.json(
            { erro: "Não foi possível salvar suas preferências." },
            { status: 500 }
        );
    }
}
