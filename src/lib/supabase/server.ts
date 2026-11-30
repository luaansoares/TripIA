import { auth } from "@/lib/neon/auth";

export async function createClient() {
    return auth;
}