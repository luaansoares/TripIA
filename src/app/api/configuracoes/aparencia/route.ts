
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { auth } from "@/lib/neon/auth";
import { db } from "@/db";
import {
    usuarios,
    configuracoesUsuario,
} from "@/db/schema";

const temaPadrao = "claro";
const temasPermitidos = ["claro", "escuro", "automatico"] as const;

type Tema = (typeof temasPermitidos)[number];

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
        const nome =
            usuarioAuth.name?.trim() ||
            usuarioAuth.email.split("@")[0];

        await db
            .insert(usuarios)
            .values({
                neonAuthUserId: usuarioAuth.id,
                nome,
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

export async function GET() {
    try {
        const usuario = await obterUsuarioInterno();

        if (!usuario) {
            return NextResponse.json(
                { erro: "Usuário não autenticado." },
                { status: 401 }
            );
        }

        const [configuracao] = await db
            .select()
            .from(configuracoesUsuario)
            .where(eq(configuracoesUsuario.userId, usuario.id))
            .limit(1);

        return NextResponse.json({
            aparencia: {
                tema: configuracao?.tema ?? temaPadrao,
            },
        });
    } catch (error) {
        console.error("Erro ao carregar aparência:", error);

        return NextResponse.json(
            { erro: "Erro ao carregar as configurações de aparência." },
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
        const tema = dados?.tema;

        if (
            typeof tema !== "string" ||
            !temasPermitidos.includes(tema as Tema)
        ) {
            return NextResponse.json(
                { erro: "Tema selecionado inválido." },
                { status: 400 }
            );
        }

        await db
            .insert(configuracoesUsuario)
            .values({
                userId: usuario.id,
                tema: tema as Tema,
            })
            .onConflictDoUpdate({
                target: configuracoesUsuario.userId,
                set: {
                    tema: tema as Tema,
                },
            });

        return NextResponse.json({
            mensagem: "Aparência salva com sucesso!",
            aparencia: { tema },
        });
    } catch (error) {
        console.error("Erro ao salvar aparência:", error);

        return NextResponse.json(
            { erro: "Erro ao salvar as configurações de aparência." },
            { status: 500 }
        );
    }
}
