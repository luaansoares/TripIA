
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { auth } from "@/lib/neon/auth";
import { db } from "@/db";
import { usuarios } from "@/db/schema";
import { cloudinary } from "@/lib/cloudinary";



const TIPOS_PERMITIDOS = [
    "image/jpeg",
    "image/png",
    "image/webp",
];

const TAMANHO_MAXIMO = 2 * 1024 * 1024;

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

// POST: enviar ou substituir foto de perfil
export async function POST(request: Request) {
    try {
        const usuario = await obterUsuarioInterno();

        if (!usuario) {
            return NextResponse.json(
                { erro: "Usuário não autenticado." },
                { status: 401 }
            );
        }

        const formData = await request.formData();
        const arquivo = formData.get("foto");

        if (!(arquivo instanceof File)) {
            return NextResponse.json(
                { erro: "Nenhuma imagem foi enviada." },
                { status: 400 }
            );
        }

        if (!TIPOS_PERMITIDOS.includes(arquivo.type)) {
            return NextResponse.json(
                { erro: "Use uma imagem JPG, PNG ou WebP." },
                { status: 400 }
            );
        }

        if (arquivo.size > TAMANHO_MAXIMO) {
            return NextResponse.json(
                { erro: "A imagem deve ter no máximo 2 MB." },
                { status: 400 }
            );
        }

        const buffer = Buffer.from(await arquivo.arrayBuffer());

        const resultado = await new Promise<{
            secure_url: string;
            public_id: string;
        }>((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                {
                    folder: "tripia/avatars",
                    public_id: usuario.id,
                    overwrite: true,
                    resource_type: "image",
                    format: "webp",
                    transformation: [
                        {
                            width: 512,
                            height: 512,
                            crop: "limit",
                        },
                    ],
                },
                (error, result) => {
                    if (error || !result) {
                        reject(error ?? new Error("Falha no upload."));
                        return;
                    }

                    resolve({
                        secure_url: result.secure_url,
                        public_id: result.public_id,
                    });
                }
            );

            stream.end(buffer);
        });

        const avatarUrl = `${resultado.secure_url}?v=${Date.now()}`;

        await db
            .update(usuarios)
            .set({ avatarUrl })
            .where(eq(usuarios.id, usuario.id));

        return NextResponse.json({ avatarUrl });
    } catch (error) {
        console.error("Erro ao salvar foto:", error);

        return NextResponse.json(
            { erro: "Ocorreu um erro ao enviar a foto." },
            { status: 500 }
        );
    }
}

// DELETE: remover foto de perfil
export async function DELETE() {
    try {
        const usuario = await obterUsuarioInterno();

        if (!usuario) {
            return NextResponse.json(
                { erro: "Usuário não autenticado." },
                { status: 401 }
            );
        }

        await cloudinary.uploader.destroy(
            `tripia/avatars/${usuario.id}`,
            { resource_type: "image" }
        );

        await db
            .update(usuarios)
            .set({ avatarUrl: "" })
            .where(eq(usuarios.id, usuario.id));

        return NextResponse.json({
            mensagem: "Foto removida.",
        });
    } catch (error) {
        console.error("Erro ao remover foto:", error);

        return NextResponse.json(
            { erro: "Ocorreu um erro ao remover a foto." },
            { status: 500 }
        );
    }
}
