
import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";

import { auth } from "@/lib/neon/auth";
import { db } from "@/db";
import { usuarios, viagens } from "@/db/schema";

// Mantém o formato de dados que a interface atual já utiliza.
function formatarViagem(viagem: typeof viagens.$inferSelect) {
    return {
        id: viagem.id,
        user_id: viagem.userId,
        titulo: viagem.titulo,
        origem: viagem.origem,
        destino: viagem.destino,
        data_ida: viagem.dataIda,
        data_volta: viagem.dataVolta,
        viajantes: viagem.viajantes,
        transporte: viagem.transporte,
        orcamento:
            viagem.orcamento === null
                ? null
                : Number(viagem.orcamento),
        preferencias: viagem.preferencias,
        observacoes: viagem.observacoes,
        roteiro: viagem.roteiro,
        locais: viagem.locais,
        status: viagem.status,
        created_at: viagem.criadoEm,
        updated_at: viagem.atualizadoEm,
    };
}

// Recupera o usuário Neon e localiza/cria seu perfil interno.
async function obterUsuarioInterno() {
    const { data: session, error } = await auth.getSession();

    if (error || !session?.user) {
        return null;
    }

    const usuarioAuth = session.user;

    if (!usuarioAuth.email) {
        return null;
    }

    const nome =
        usuarioAuth.name?.trim() ||
        usuarioAuth.email.split("@")[0];

    const [usuarioExistente] = await db
        .select()
        .from(usuarios)
        .where(eq(usuarios.neonAuthUserId, usuarioAuth.id))
        .limit(1);

    if (usuarioExistente) {
        return usuarioExistente;
    }

    const [novoUsuario] = await db
        .insert(usuarios)
        .values({
            neonAuthUserId: usuarioAuth.id,
            nome,
            email: usuarioAuth.email,
        })
        .onConflictDoNothing({
            target: usuarios.neonAuthUserId,
        })
        .returning();

    if (novoUsuario) {
        return novoUsuario;
    }

    // Protege contra duas requisições simultâneas de cadastro.
    const [usuarioRecuperado] = await db
        .select()
        .from(usuarios)
        .where(eq(usuarios.neonAuthUserId, usuarioAuth.id))
        .limit(1);

    return usuarioRecuperado ?? null;
}

function dataValida(data: unknown): data is string {
    if (
        typeof data !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(data)
    ) {
        return false;
    }

    const dataConvertida = new Date(`${data}T00:00:00.000Z`);

    return (
        !Number.isNaN(dataConvertida.getTime()) &&
        dataConvertida.toISOString().slice(0, 10) === data
    );
}

// GET — listar viagens do usuário autenticado.
export async function GET() {
    try {
        const usuario = await obterUsuarioInterno();

        if (!usuario) {
            return NextResponse.json(
                { erro: "Você precisa estar autenticado." },
                { status: 401 }
            );
        }

        const dados = await db
            .select()
            .from(viagens)
            .where(eq(viagens.userId, usuario.id))
            .orderBy(desc(viagens.criadoEm));

        return NextResponse.json({
            sucesso: true,
            viagens: dados.map(formatarViagem),
        });
    } catch (error) {
        console.error("Erro ao buscar viagens:", error);

        return NextResponse.json(
            { erro: "Ocorreu um erro ao consultar suas viagens." },
            { status: 500 }
        );
    }
}

// POST — salvar uma nova viagem.
export async function POST(request: NextRequest) {
    try {
        const usuario = await obterUsuarioInterno();

        if (!usuario) {
            return NextResponse.json(
                {
                    erro: "Você precisa estar autenticado para salvar uma viagem.",
                },
                { status: 401 }
            );
        }

        const dados = await request.json();

        const {
            origem,
            destino,
            ida,
            volta,
            viajantes,
            transporte,
            orcamento,
            preferencias,
            observacoes,
            roteiro,
            locais,
        } = dados;

        if (
            typeof origem !== "string" ||
            !origem.trim() ||
            typeof destino !== "string" ||
            !destino.trim() ||
            !dataValida(ida) ||
            !dataValida(volta) ||
            typeof roteiro !== "string" ||
            !roteiro.trim()
        ) {
            return NextResponse.json(
                {
                    erro: "Os dados obrigatórios da viagem estão incompletos.",
                },
                { status: 400 }
            );
        }

        const quantidadeViajantes = Number(viajantes);

        if (
            !Number.isInteger(quantidadeViajantes) ||
            quantidadeViajantes < 1 ||
            quantidadeViajantes > 8 ||
            volta < ida ||
            typeof transporte !== "string" ||
            !transporte.trim() ||
            !Array.isArray(preferencias) ||
            !Array.isArray(locais)
        ) {
            return NextResponse.json(
                { erro: "Os dados da viagem são inválidos." },
                { status: 400 }
            );
        }

        let valorOrcamento: number | null = null;

        if (orcamento !== null && orcamento !== undefined && orcamento !== "") {
            valorOrcamento = Number(orcamento);

            if (
                !Number.isFinite(valorOrcamento) ||
                valorOrcamento < 0
            ) {
                return NextResponse.json(
                    { erro: "Informe um orçamento válido." },
                    { status: 400 }
                );
            }
        }

        const titulo = `${origem.trim()} → ${destino.trim()}`;

        const [novaViagem] = await db
            .insert(viagens)
            .values({
                userId: usuario.id,
                titulo,
                origem: origem.trim(),
                destino: destino.trim(),
                dataIda: ida,
                dataVolta: volta,
                viajantes: quantidadeViajantes,
                transporte: transporte.trim(),
                orcamento: valorOrcamento === null ? null : String(valorOrcamento),
                preferencias,
                observacoes: observacoes || null,
                roteiro,
                locais,
                status: "planejada",
            })
            .returning();

        return NextResponse.json({
            sucesso: true,
            mensagem: "Viagem salva com sucesso!",
            viagem: formatarViagem(novaViagem),
        });
    } catch (error) {
        console.error("Erro ao salvar viagem:", error);

        return NextResponse.json(
            { erro: "Ocorreu um erro ao processar o salvamento." },
            { status: 500 }
        );
    }
}

// PATCH — atualizar dados, título ou status da viagem.
export async function PATCH(request: NextRequest) {
    try {
        const usuario = await obterUsuarioInterno();

        if (!usuario) {
            return NextResponse.json(
                { erro: "Você precisa estar autenticado." },
                { status: 401 }
            );
        }

        const dados = await request.json();
        const { id } = dados;

        if (typeof id !== "string" || !id.trim()) {
            return NextResponse.json(
                { erro: "ID da viagem inválido." },
                { status: 400 }
            );
        }

        const [viagemAtual] = await db
            .select()
            .from(viagens)
            .where(
                and(
                    eq(viagens.id, id),
                    eq(viagens.userId, usuario.id)
                )
            )
            .limit(1);

        if (!viagemAtual) {
            return NextResponse.json(
                { erro: "Viagem não encontrada." },
                { status: 404 }
            );
        }

        const atualizacao: Partial<typeof viagens.$inferInsert> = {};

        if (dados.titulo !== undefined) {
            if (
                typeof dados.titulo !== "string" ||
                !dados.titulo.trim() ||
                dados.titulo.trim().length > 100
            ) {
                return NextResponse.json(
                    {
                        erro: "Informe um nome válido de até 100 caracteres.",
                    },
                    { status: 400 }
                );
            }

            atualizacao.titulo = dados.titulo.trim();
        }

        if (dados.origem !== undefined) {
            if (
                typeof dados.origem !== "string" ||
                !dados.origem.trim()
            ) {
                return NextResponse.json(
                    { erro: "Informe uma origem válida." },
                    { status: 400 }
                );
            }

            atualizacao.origem = dados.origem.trim();
        }

        if (dados.destino !== undefined) {
            if (
                typeof dados.destino !== "string" ||
                !dados.destino.trim()
            ) {
                return NextResponse.json(
                    { erro: "Informe um destino válido." },
                    { status: 400 }
                );
            }

            atualizacao.destino = dados.destino.trim();
        }

        const dataIda =
            dados.data_ida !== undefined
                ? dados.data_ida
                : viagemAtual.dataIda;

        const dataVolta =
            dados.data_volta !== undefined
                ? dados.data_volta
                : viagemAtual.dataVolta;

        if (
            !dataValida(dataIda) ||
            !dataValida(dataVolta) ||
            dataVolta < dataIda
        ) {
            return NextResponse.json(
                { erro: "As datas da viagem são inválidas." },
                { status: 400 }
            );
        }

        if (dados.data_ida !== undefined) {
            atualizacao.dataIda = dataIda;
        }

        if (dados.data_volta !== undefined) {
            atualizacao.dataVolta = dataVolta;
        }

        if (dados.viajantes !== undefined) {
            const quantidade = Number(dados.viajantes);

            if (
                !Number.isInteger(quantidade) ||
                quantidade < 1 ||
                quantidade > 8
            ) {
                return NextResponse.json(
                    {
                        erro: "A quantidade de viajantes deve ser entre 1 e 8.",
                    },
                    { status: 400 }
                );
            }

            atualizacao.viajantes = quantidade;
        }

        if (dados.transporte !== undefined) {
            if (
                typeof dados.transporte !== "string" ||
                !dados.transporte.trim()
            ) {
                return NextResponse.json(
                    { erro: "Informe um transporte válido." },
                    { status: 400 }
                );
            }

            atualizacao.transporte = dados.transporte.trim();
        }

        if (dados.orcamento !== undefined) {
            if (dados.orcamento === null || dados.orcamento === "") {
                atualizacao.orcamento = null;
            } else {
                const valor = Number(dados.orcamento);

                if (!Number.isFinite(valor) || valor < 0) {
                    return NextResponse.json(
                        { erro: "Informe um orçamento válido." },
                        { status: 400 }
                    );
                }

                atualizacao.orcamento = String(valor);
            }
        }

        if (dados.preferencias !== undefined) {
            if (!Array.isArray(dados.preferencias)) {
                return NextResponse.json(
                    { erro: "As preferências devem ser uma lista." },
                    { status: 400 }
                );
            }

            atualizacao.preferencias = dados.preferencias;
        }

        if (dados.observacoes !== undefined) {
            if (
                dados.observacoes !== null &&
                typeof dados.observacoes !== "string"
            ) {
                return NextResponse.json(
                    { erro: "As observações devem ser um texto válido." },
                    { status: 400 }
                );
            }

            atualizacao.observacoes = dados.observacoes || null;
        }

        if (dados.status !== undefined) {
            const statusPermitidos = [
                "planejada",
                "em_andamento",
                "concluida",
            ];

            if (
                typeof dados.status !== "string" ||
                !statusPermitidos.includes(dados.status)
            ) {
                return NextResponse.json(
                    { erro: "Informe um status válido para a viagem." },
                    { status: 400 }
                );
            }

            atualizacao.status = dados.status;
        }

        if (Object.keys(atualizacao).length === 0) {
            return NextResponse.json(
                { erro: "Nenhuma alteração foi enviada." },
                { status: 400 }
            );
        }

        atualizacao.atualizadoEm = new Date();

        const [viagemAtualizada] = await db
            .update(viagens)
            .set(atualizacao)
            .where(
                and(
                    eq(viagens.id, id),
                    eq(viagens.userId, usuario.id)
                )
            )
            .returning();

        if (!viagemAtualizada) {
            return NextResponse.json(
                { erro: "Não foi possível atualizar a viagem." },
                { status: 404 }
            );
        }

        return NextResponse.json({
            sucesso: true,
            mensagem: "Viagem atualizada com sucesso!",
            viagem: formatarViagem(viagemAtualizada),
        });
    } catch (error) {
        console.error("Erro ao atualizar viagem:", error);

        return NextResponse.json(
            { erro: "Ocorreu um erro ao atualizar a viagem." },
            { status: 500 }
        );
    }
}

// DELETE — excluir somente viagens pertencentes ao usuário.
export async function DELETE(request: NextRequest) {
    try {
        const usuario = await obterUsuarioInterno();

        if (!usuario) {
            return NextResponse.json(
                { erro: "Você precisa estar autenticado." },
                { status: 401 }
            );
        }

        const dados = await request.json().catch(() => null);
        const id = dados?.id;

        if (typeof id !== "string" || !id.trim()) {
            return NextResponse.json(
                { erro: "ID da viagem inválido." },
                { status: 400 }
            );
        }

        const excluidas = await db
            .delete(viagens)
            .where(
                and(
                    eq(viagens.id, id),
                    eq(viagens.userId, usuario.id)
                )
            )
            .returning({ id: viagens.id });

        if (excluidas.length === 0) {
            return NextResponse.json(
                { erro: "Viagem não encontrada." },
                { status: 404 }
            );
        }

        return NextResponse.json({
            sucesso: true,
            mensagem: "Viagem excluída com sucesso!",
        });
    } catch (error) {
        console.error("Erro ao excluir viagem:", error);

        return NextResponse.json(
            { erro: "Ocorreu um erro ao excluir a viagem." },
            { status: 500 }
        );
    }
}
