
"use server";

import { auth } from "@/lib/neon/auth";
import { redirect } from "next/navigation";

export async function cadastrar(formData: FormData) {
    const nome = String(formData.get("nome") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const senha = String(formData.get("senha") ?? "");

    if (!nome || !email || senha.length < 8) {
        redirect("/login?erro=dados_invalidos");
    }

    let erroCadastro: unknown;

    try {
        const { error } = await auth.signUp.email({
            name: nome,
            email,
            password: senha,
        });

        erroCadastro = error;
    } catch (error) {
        erroCadastro = error;
    }

    if (erroCadastro) {
        console.error("ERRO NEON CADASTRO:", erroCadastro);
        redirect("/login?erro=cadastro");
    }

    redirect("/login?sucesso=cadastro");
}

export async function entrar(formData: FormData) {
    const email = String(formData.get("email") ?? "").trim();
    const senha = String(formData.get("senha") ?? "");

    if (!email || !senha) {
        redirect("/login?erro=dados_invalidos");
    }

    let erroLogin: unknown;

    try {
        const { error } = await auth.signIn.email({
            email,
            password: senha,
        });

        erroLogin = error;
    } catch (error) {
        erroLogin = error;
    }

    if (erroLogin) {
        console.error("ERRO NEON LOGIN:", erroLogin);
        redirect("/login?erro=login");
    }

    redirect("/");
}
