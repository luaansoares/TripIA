
import {
    pgTable,
    uuid,
    text,
    timestamp,
    date,
    integer,
    numeric,
    jsonb,
    boolean,
    index,
    uniqueIndex,
    check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// Usuários da aplicação vinculados ao Neon Auth
export const usuarios = pgTable(
    "usuarios",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        neonAuthUserId: text("neon_auth_user_id").notNull(),
        nome: text("nome").notNull(),
        email: text("email").notNull(),
        telefone: text("telefone"),
        cidade: text("cidade"),
        avatarUrl: text("avatar_url"),
        criadoEm: timestamp("criado_em", { withTimezone: true })
            .notNull()
            .defaultNow(),
        atualizadoEm: timestamp("atualizado_em", { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    (table) => [
        uniqueIndex("usuarios_neon_auth_user_id_unique").on(
            table.neonAuthUserId
        ),
        index("usuarios_email_idx").on(table.email),
    ]
);

// Viagens e roteiros
export const viagens = pgTable(
    "viagens",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        userId: uuid("user_id")
            .notNull()
            .references(() => usuarios.id, { onDelete: "cascade" }),

        titulo: text("titulo").notNull(),
        origem: text("origem").notNull(),
        destino: text("destino").notNull(),

        dataIda: date("data_ida").notNull(),
        dataVolta: date("data_volta").notNull(),

        viajantes: integer("viajantes").notNull(),
        transporte: text("transporte").notNull(),
        orcamento: numeric("orcamento", { precision: 12, scale: 2 }),

        // Mantemos JSON flexível para não perder dados na migração.
        preferencias: jsonb("preferencias"),
        observacoes: text("observacoes"),
        roteiro: text("roteiro").notNull(),
        locais: jsonb("locais"),

        status: text("status").notNull().default("planejada"),

        criadoEm: timestamp("created_at", { withTimezone: true })
            .notNull()
            .defaultNow(),
        atualizadoEm: timestamp("updated_at", { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    (table) => [
        index("viagens_user_id_idx").on(table.userId),
        index("viagens_status_idx").on(table.status),
        index("viagens_created_at_idx").on(table.criadoEm),
        check("viagens_viajantes_check", sql`${table.viajantes} BETWEEN 1 AND 8`),
        check(
            "viagens_status_check",
            sql`${table.status} IN ('planejada', 'em_andamento', 'concluida')`
        ),
        check(
            "viagens_datas_check",
            sql`${table.dataVolta} >= ${table.dataIda}`
        ),
    ]
);

// Configurações de idioma, moeda, região, data e aparência
export const configuracoesUsuario = pgTable(
    "configuracoes_usuario",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        userId: uuid("user_id")
            .notNull()
            .references(() => usuarios.id, { onDelete: "cascade" }),

        idioma: text("idioma").notNull().default("pt-BR"),
        moeda: text("moeda").notNull().default("BRL"),
        regiao: text("regiao").notNull().default("BR"),
        formatoData: text("formato_data").notNull().default("DD/MM/AAAA"),
        tema: text("tema").notNull().default("claro"),
    },
    (table) => [
        uniqueIndex("configuracoes_usuario_user_id_unique").on(table.userId),
    ]
);

// Preferências de viagem do usuário
export const preferenciasUsuario = pgTable(
    "preferencias_usuario",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        userId: uuid("user_id")
            .notNull()
            .references(() => usuarios.id, { onDelete: "cascade" }),

        transportes: jsonb("transportes")
            .$type<string[]>()
            .notNull()
            .default(sql`'["Carro"]'::jsonb`),

        interesses: jsonb("interesses")
            .$type<string[]>()
            .notNull()
            .default(sql`'[]'::jsonb`),

        orcamento: text("orcamento").notNull().default("Economico"),
    },
    (table) => [
        uniqueIndex("preferencias_usuario_user_id_unique").on(table.userId),
    ]
);

// Preferências de notificações
export const notificacoesUsuario = pgTable(
    "notificacoes_usuario",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        userId: uuid("user_id")
            .notNull()
            .references(() => usuarios.id, { onDelete: "cascade" }),

        roteiros: boolean("roteiros").notNull().default(true),
        viagens: boolean("viagens").notNull().default(true),
        novidades: boolean("novidades").notNull().default(false),
    },
    (table) => [
        uniqueIndex("notificacoes_usuario_user_id_unique").on(table.userId),
    ]
);
