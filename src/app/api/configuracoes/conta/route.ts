
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { auth } from "@/lib/neon/auth";
import { db } from "@/db";
import { usuarios } from "@/db/schema";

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

function montarUsuario(usuario: {
    id: string;
    nome: string;
    email: string;
    telefone: string | null;
    cidade: string | null;
    avatarUrl: string | null;
}) {
    return {
        id: usuario.id,
        nome: usuario.nome || "",
        email: usuario.email || "",
        telefone: usuario.telefone || "",
        cidade: usuario.cidade || "",
        avatarUrl: usuario.avatarUrl || "",
    };
}

// GET: carregar dados da conta
export async function GET() {
    try {
        const usuario = await obterUsuarioInterno();

        if (!usuario) {
            return NextResponse.json(
                { erro: "Usuário não autenticado." },
                { status: 401 }
            );
        }

        return NextResponse.json({
            usuario: montarUsuario(usuario),
        });
    } catch (error) {
        console.error("Erro ao buscar conta:", error);

        return NextResponse.json(
            { erro: "Não foi possível carregar os dados da conta." },
            { status: 500 }
        );
    }
}

// PATCH: atualizar nome, telefone e cidade
export async function PATCH(request: Request) {
    try {
        const usuario = await obterUsuarioInterno();

        if (!usuario) {
            return NextResponse.json(
                { erro: "Usuário não autenticado." },
                { status: 401 }
            );
        }

        const body = await request.json();

        const nome = String(body.nome ?? "").trim();
        const telefone = String(body.telefone ?? "").trim();
        const cidade = String(body.cidade ?? "").trim();

        if (nome.length < 2 || nome.length > 40) {
            return NextResponse.json(
                { erro: "O nome deve ter entre 2 e 40 caracteres." },
                { status: 400 }
            );
        }

        const digitosTelefone = telefone.replace(/\D/g, "");

        if (
            telefone &&
            (digitosTelefone.length < 10 ||
                digitosTelefone.length > 11)
        ) {
            return NextResponse.json(
                { erro: "Informe um telefone válido com DDD." },
                { status: 400 }
            );
        }

        if (cidade.length > 60) {
            return NextResponse.json(
                { erro: "A cidade deve ter no máximo 60 caracteres." },
                { status: 400 }
            );
        }

        const [usuarioAtualizado] = await db
            .update(usuarios)
            .set({
                nome,
                telefone,
                cidade,
            })
            .where(eq(usuarios.id, usuario.id))
            .returning();

        // Atualiza também o nome do usuário no Neon Auth.
        await auth.updateUser({ name: nome });

        return NextResponse.json({
            mensagem: "Dados atualizados com sucesso.",
            usuario: montarUsuario(usuarioAtualizado),
        });
    } catch (error) {
        console.error("Erro ao atualizar conta:", error);

        return NextResponse.json(
            { erro: "Ocorreu um erro ao atualizar os dados." },
            { status: 500 }
        );
    }
}

// DELETE: excluir a conta
export async function DELETE() {
    try {
        const usuario = await obterUsuarioInterno();

        if (!usuario) {
            return NextResponse.json(
                { erro: "Usuário não autenticado." },
                { status: 401 }
            );
        }

        // Exclui o usuário autenticado do Neon Auth.
        await auth.deleteUser();

        // Exclui o perfil interno.
        // As viagens e demais registros vinculados seguem
        // as regras de exclusão em cascata do banco.
        await db
            .delete(usuarios)
            .where(eq(usuarios.id, usuario.id));

        return NextResponse.json({
            mensagem: "Conta excluída com sucesso.",
        });
    } catch (error) {
        console.error("Erro ao excluir conta:", error);

        return NextResponse.json(
            { erro: "Ocorreu um erro ao excluir a conta." },
            { status: 500 }
        );
    }
}
