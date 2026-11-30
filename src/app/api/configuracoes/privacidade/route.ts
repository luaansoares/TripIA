import { NextResponse, connection } from "next/server";
import { auth } from "@/lib/neon/auth";

export async function GET() {
    // Com Cache Components, o Next tenta pré-renderizar rotas GET no build.
    // Esta rota depende da sessão (cookies), então deve ser sempre dinâmica.
    // connection() avisa o Next disso ANTES de qualquer acesso a cookies,
    // fora do try/catch, para o catch não engolir o aviso do pré-render.
    await connection();

    try {
        const { data: sessao } = await auth.getSession();

        const usuario = sessao?.user;
        const sessaoAtual = sessao?.session;

        if (!usuario || !sessaoAtual) {
            return NextResponse.json(
                { erro: "Usuário não autenticado." },
                { status: 401 }
            );
        }

        const dadosPrivacidade = {
            conta: {
                email: usuario.email ?? null,
                emailVerificado: Boolean(usuario.emailVerified),
                dataCriacao: usuario.createdAt ?? null,
                ultimoAcesso: sessaoAtual.createdAt ?? null,
            },
        };

        return NextResponse.json(dadosPrivacidade, {
            status: 200,
        });
    } catch (error) {
        console.error(
            "Erro ao consultar dados de privacidade:",
            error
        );

        return NextResponse.json(
            { erro: "Não foi possível consultar os dados da conta." },
            { status: 500 }
        );
    }
}